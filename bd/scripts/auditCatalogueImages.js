/**
 * READ-ONLY resolution audit for catalogue product images.
 *
 * Many catalogue photos were cropped out of PDF price lists and are far too small
 * to look sharp on a phone. This script finds them; it never modifies an image,
 * a catalogue JSON file or a database record.
 *
 * QUALITY RULE — the same one the admin upload enforces (CATALOG_IMAGE_RULES in
 * src/middleware/upload.js): an image is low resolution when its LONGEST SIDE is
 * below --min-side (default 800px). Landscape (1200 × 600) and portrait
 * (700 × 1400) photos both pass; 700 × 700 does not.
 *
 *   --min-side=N    preferred: longest side must be at least N px (default 800)
 *   --min-width=N   legacy (kept for existing usage): WIDTH must be at least N px.
 *                   Stricter for portrait photos. When given without --min-side,
 *                   only the width rule applies; when both are given, an image
 *                   must pass both.
 *
 *   LOCAL IMAGE PROBLEM
 *     A source file in scripts/data/catalogue-products/images/<brand>/ fails the
 *     rule. Fix: replace the file (same filename) with a genuine high-resolution
 *     manufacturer photo.
 *
 *   DATABASE PRODUCT USING LOW-RES IMAGE   (with --db)
 *     A master catalog product's stored image fails the rule. The "Fix" column says
 *     whether its local source file still needs replacing, was already replaced
 *     (just run --refresh-images), or has no local source (upload a new photo in
 *     Admin → Catalog).
 *
 * Usage (from bd/):
 *   npm run audit-catalogue-images                           # local files, 800px longest side
 *   node scripts/auditCatalogueImages.js --min-side=1000
 *   node scripts/auditCatalogueImages.js --min-width=800     # legacy width-only rule
 *   node scripts/auditCatalogueImages.js --only=fiana        # one brand folder
 *   node scripts/auditCatalogueImages.js --db                # also live DB products
 *   node scripts/auditCatalogueImages.js --db --include-inactive
 *   node scripts/auditCatalogueImages.js --json              # also write a JSON report
 *
 * Reports are written to bd/reports/ (git-ignored):
 *   catalogue-image-resolution-report.csv
 *   catalogue-db-image-resolution-report.csv   (--db)
 *   catalogue-image-resolution-report.json     (--json)
 *
 * Replacing bad images safely:
 *   1. npm run audit-catalogue-images -- --db
 *   2. Open reports/catalogue-image-resolution-report.csv, filter LOCAL IMAGE PROBLEM
 *   3. Get high-resolution photos from the manufacturer/brand (never upscale)
 *   4. Overwrite the files in images/<brand>/ keeping the SAME filenames
 *   5. node scripts/seedCatalogueProducts.js --refresh-images --dry-run   (preview)
 *      node scripts/seedCatalogueProducts.js --refresh-images [--only CODE]
 *   6. npm run audit-catalogue-images                  (local files now pass)
 *   7. npm run audit-catalogue-images -- --db          (live products now pass)
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import sharp from 'sharp';

dotenv.config();

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(scriptDir, 'data', 'catalogue-products');
const IMAGES_DIR = path.join(DATA_DIR, 'images');
const REPORT_DIR = path.resolve(scriptDir, '..', 'reports');
const IMAGE_EXTENSIONS = /\.(jpe?g|png|webp)$/i;
const BANDS = [600, 800, 1000];
const DEFAULT_MIN_SIDE = 800;

const LOCAL_PROBLEM = 'LOCAL IMAGE PROBLEM';
const DB_PROBLEM = 'DATABASE PRODUCT USING LOW-RES IMAGE';

// ---------------------------------------------------------------- arguments
const flag = (name) => process.argv.includes(`--${name}`);
const option = (name) => {
  const prefix = `--${name}=`;
  const inline = process.argv.find((arg) => arg.startsWith(prefix));
  if (inline) return inline.slice(prefix.length);
  const index = process.argv.indexOf(`--${name}`);
  return index !== -1 ? process.argv[index + 1] : undefined;
};

const pixelOption = (name) => {
  const raw = option(name);
  if (raw === undefined) return null;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > 20000) {
    console.error(`--${name} must be a whole number of pixels, e.g. --${name}=800`);
    process.exit(1);
  }
  return value;
};

const minWidth = pixelOption('min-width');
const minSide = pixelOption('min-side') ?? (minWidth ? null : DEFAULT_MIN_SIDE);
const ruleText = [minSide && `longest side >= ${minSide}px`, minWidth && `width >= ${minWidth}px`]
  .filter(Boolean)
  .join(' and ');
// The failing condition, for output ("longest side < 800px").
const failText = [minSide && `longest side < ${minSide}px`, minWidth && `width < ${minWidth}px`]
  .filter(Boolean)
  .join(' or ');

// --only is matched against the real folder names, never joined into a path.
const onlyBrand = option('only')?.toLowerCase();
const withDb = flag('db');
const includeInactive = flag('include-inactive');
const writeJson = flag('json');

// ---------------------------------------------------------------- helpers
const longest = (dims) => (dims ? Math.max(dims.width, dims.height) : null);

// Why an image fails the rule, or '' when it passes.
const failureReason = (dims) => {
  if (!dims) return 'image could not be read';
  const reasons = [];
  if (minSide && longest(dims) < minSide) reasons.push(`longest side ${longest(dims)}px < ${minSide}px`);
  if (minWidth && dims.width < minWidth) reasons.push(`width ${dims.width}px < ${minWidth}px`);
  return reasons.join('; ');
};

// Bands are by longest side, matching the quality rule.
const band = (side) => {
  if (!side) return 'unknown';
  if (side < 600) return '<600';
  if (side < 800) return '600-799';
  if (side < 1000) return '800-999';
  return '>=1000';
};

const kb = (bytes) => (bytes == null ? '' : (bytes / 1024).toFixed(1));

const csvCell = (value) => {
  const textValue = value === null || value === undefined ? '' : String(value);
  return /[",\r\n]/.test(textValue) ? `"${textValue.replace(/"/g, '""')}"` : textValue;
};

const writeCsv = (file, columns, rows) => {
  const lines = [columns.map((c) => csvCell(c.label)).join(',')];
  for (const row of rows) lines.push(columns.map((c) => csvCell(row[c.key])).join(','));
  fs.writeFileSync(file, `${lines.join('\n')}\n`, 'utf8');
};

const emptyCounts = () => ({ total: 0, unreadable: 0, below600: 0, below800: 0, below1000: 0, atLeast1000: 0, failing: 0 });

const count = (counts, dims) => {
  counts.total += 1;
  if (!dims) {
    counts.unreadable += 1;
    return;
  }
  const side = longest(dims);
  if (side < 600) counts.below600 += 1;
  if (side < 800) counts.below800 += 1;
  if (side < 1000) counts.below1000 += 1;
  else counts.atLeast1000 += 1;
  if (failureReason(dims)) counts.failing += 1;
};

const printCounts = (title, counts) => {
  console.log(`\n${title}`);
  console.log(`  Total images:                ${counts.total}`);
  for (const limit of BANDS) {
    console.log(`  Longest side < ${limit}px:`.padEnd(31) + counts[`below${limit}`]);
  }
  console.log(`  Longest side >= 1000px:      ${counts.atLeast1000}`);
  console.log(`  Below minimum (${failText}): ${counts.failing}`);
  if (counts.unreadable) console.log(`  Unreadable:                  ${counts.unreadable}`);
};

const printBrandTable = (byBrand) => {
  const header = ['Brand', 'Total', '<600', '<800', '<1000', '>=1000', 'Failing'];
  const rows = [...byBrand.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([brand, c]) => [brand, c.total, c.below600, c.below800, c.below1000, c.atLeast1000, c.failing]);
  const widths = header.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)));
  const line = (cells) => cells.map((cell, i) => (i ? String(cell).padStart(widths[i]) : String(cell).padEnd(widths[i]))).join('  ');
  console.log('  (columns are longest-side bands)');
  console.log(`  ${line(header)}`);
  rows.forEach((row) => console.log(`  ${line(row)}`));
};

// Header-only read: sharp does not decode pixels for metadata().
const dimensions = async (input) => {
  const meta = await sharp(input, { failOn: 'none' }).metadata().catch(() => null);
  if (!meta?.width || !meta?.height) return null;
  const rotated = meta.orientation >= 5;
  return { width: rotated ? meta.height : meta.width, height: rotated ? meta.width : meta.height, format: meta.format };
};

const sizeColumns = (dims) => ({
  width: dims?.width ?? null,
  height: dims?.height ?? null,
  longestSide: longest(dims),
  pixelArea: dims ? dims.width * dims.height : null,
  band: band(longest(dims)),
});

// ---------------------------------------------------------------- catalogue JSON
// sourceId → image paths, and image path → products using it. Only used for
// reporting; paths outside the images folder are ignored.
const loadCatalogueIndex = () => {
  const bySourceId = new Map();
  const byImage = new Map();
  if (!fs.existsSync(DATA_DIR)) return { bySourceId, byImage };

  for (const file of fs.readdirSync(DATA_DIR).filter((name) => name.endsWith('.json'))) {
    let data;
    try {
      data = JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));
    } catch {
      console.warn(`  (skipping unreadable ${file})`);
      continue;
    }
    for (const product of data.products || []) {
      const images = [product.image, ...(product.gallery || [])]
        .filter((p) => typeof p === 'string' && p.startsWith('images/') && !p.includes('..'))
        .map((p) => p.slice('images/'.length));
      if (product.sourceId) bySourceId.set(product.sourceId, { primary: images[0] || null, images });
      for (const image of images) {
        if (!byImage.has(image)) byImage.set(image, []);
        byImage.get(image).push([product.model, product.productName].filter(Boolean).join(' — '));
      }
    }
  }
  return { bySourceId, byImage };
};

// ---------------------------------------------------------------- part 1: local files
const listImageFiles = (dir, relative = '') => {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) continue; // never follow links out of the folder
    const rel = relative ? `${relative}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...listImageFiles(path.join(dir, entry.name), rel));
    else if (entry.isFile() && IMAGE_EXTENSIONS.test(entry.name)) files.push(rel);
  }
  return files;
};

const auditLocal = async (catalogue) => {
  if (!fs.existsSync(IMAGES_DIR)) throw new Error('Catalogue image folder not found (scripts/data/catalogue-products/images).');

  let files = listImageFiles(IMAGES_DIR);
  if (onlyBrand) files = files.filter((rel) => rel.split('/')[0].toLowerCase() === onlyBrand);
  if (onlyBrand && !files.length) throw new Error(`No images found for brand folder "${onlyBrand}".`);

  const rows = [];
  const byRelPath = new Map();
  const totals = emptyCounts();
  const byBrand = new Map();

  for (const rel of files.sort()) {
    const parts = rel.split('/');
    const brand = parts.length > 1 ? parts[0] : '(root)';
    const full = path.join(IMAGES_DIR, ...parts);
    const size = fs.statSync(full).size;
    const dims = await dimensions(full);
    const reason = failureReason(dims);
    const products = catalogue.byImage.get(rel) || [];

    const row = {
      brand,
      filename: parts.slice(1).join('/') || parts[0],
      ...sizeColumns(dims),
      sizeKb: kb(size),
      passes: !reason,
      status: !dims ? 'UNREADABLE' : reason ? LOCAL_PROBLEM : 'OK',
      reason,
      usedBy: products.length,
      products: products.join('; '),
      fix: reason
        ? `Replace with a genuine manufacturer photo (${ruleText}; 1000–1200px recommended), same filename, then run --refresh-images`
        : '',
    };
    rows.push(row);
    byRelPath.set(rel, row);

    count(totals, dims);
    if (!byBrand.has(brand)) byBrand.set(brand, emptyCounts());
    count(byBrand.get(brand), dims);
  }

  return { rows, byRelPath, totals, byBrand };
};

// ---------------------------------------------------------------- part 2: database
const describeRef = (url) => {
  if (/^data:/i.test(url)) return `inline base64 (${kb(Math.floor((url.length * 3) / 4))} KB)`;
  return url.length > 200 ? `${url.slice(0, 200)}…` : url;
};

const storedDimensions = async (url, db) => {
  const inline = url.match(/^data:image\/[a-z0-9.+-]+;base64,(.+)$/i);
  if (inline) return { dims: await dimensions(Buffer.from(inline[1], 'base64')) };
  const media = url.match(/\/media\/([a-f0-9]{32})\.[a-z]+/);
  if (media) {
    const blob = await db.collection('media_blobs').findOne({ _id: media[1] }, { projection: { data: 1 } });
    if (!blob?.data) return { dims: null, note: 'media file missing' };
    return { dims: await dimensions(Buffer.from(blob.data.buffer ?? blob.data)) };
  }
  if (/^https?:\/\//i.test(url)) return { dims: null, note: 'external URL, not downloaded' };
  return { dims: null, note: 'unrecognised image reference' };
};

// Only called for images that fail the rule.
const fixFor = (localRow) => {
  if (!localRow) return 'No local source file — upload a new photo in Admin → Catalog';
  if (localRow.passes) {
    return `Local file already replaced (${localRow.width} × ${localRow.height}) — run seedCatalogueProducts.js --refresh-images`;
  }
  return `Replace images/${localRow.brand}/${localRow.filename} (${localRow.width ?? '?'} × ${localRow.height ?? '?'}), then run --refresh-images`;
};

const auditDatabase = async (catalogue, local) => {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set in .env (needed for --db).');

  // Raw collections only: loading the Mongoose models would let autoIndex try to
  // build indexes, and this audit must stay read-only.
  await mongoose.connect(process.env.MONGODB_URI, { autoIndex: false, autoCreate: false });
  const db = mongoose.connection.db;
  console.log(`\nConnected to database "${db.databaseName}" (read-only audit)`);

  const brands = new Map(
    (await db.collection('catalog_brands').find({}, { projection: { name: 1 } }).toArray())
      .map((brand) => [String(brand._id), brand.name])
  );

  const filter = includeInactive ? {} : { isActive: true };
  const cursor = db.collection('master_products').find(filter, {
    projection: { productName: 1, brandId: 1, isActive: 1, productImage: 1, aliases: 1 },
    batchSize: 50,
  });

  const rows = [];
  const totals = emptyCounts();
  const byBrand = new Map();
  let products = 0;
  let productsBelow = 0;
  let productsWithoutImage = 0;

  for await (const product of cursor) {
    products += 1;
    const brand = brands.get(String(product.brandId)) || '(no brand)';

    // Local source: the seed stores catalogue sourceIds in aliases.
    const source = (product.aliases || []).map((alias) => catalogue.bySourceId.get(alias)).find(Boolean);

    const refs = [
      product.productImage?.primaryUrl && { role: 'primary', url: product.productImage.primaryUrl },
      ...(product.productImage?.gallery || [])
        .filter((image) => image?.url)
        .map((image, index) => ({ role: `gallery ${index + 1}`, url: image.url })),
    ].filter(Boolean);

    if (!refs.length) {
      productsWithoutImage += 1;
      continue;
    }

    let anyBelow = false;
    for (const [index, ref] of refs.entries()) {
      const { dims, note } = await storedDimensions(ref.url, db);
      const reason = dims ? failureReason(dims) : '';
      anyBelow ||= Boolean(reason);

      // Older seeds repeated the primary in the gallery, so with a single source
      // image every stored image must come from it.
      const localRel =
        ref.role === 'primary'
          ? source?.primary
          : source?.images?.[index] ?? (source?.images?.length === 1 ? source.images[0] : null);
      const localRow = localRel ? local.byRelPath.get(localRel) : null;

      rows.push({
        productId: String(product._id),
        productName: product.productName,
        brand,
        active: product.isActive ? 'yes' : 'no',
        role: ref.role,
        image: describeRef(ref.url),
        ...sizeColumns(dims),
        status: !dims ? `NOT CHECKED (${note || 'unreadable'})` : reason ? DB_PROBLEM : 'OK',
        reason,
        localSource: localRow ? `${localRow.brand}/${localRow.filename}` : '',
        localSize: localRow?.width ? `${localRow.width} × ${localRow.height}` : '',
        fix: reason ? fixFor(localRow) : '',
      });

      if (dims) {
        count(totals, dims);
        if (!byBrand.has(brand)) byBrand.set(brand, emptyCounts());
        count(byBrand.get(brand), dims);
      }
    }
    if (anyBelow) productsBelow += 1;
  }

  await mongoose.disconnect();
  return { rows, totals, byBrand, products, productsBelow, productsWithoutImage };
};

// ---------------------------------------------------------------- run
const run = async () => {
  console.log(`Catalogue image audit — rule: ${ruleText} (read-only)`);
  const catalogue = loadCatalogueIndex();
  const local = await auditLocal(catalogue);

  fs.mkdirSync(REPORT_DIR, { recursive: true });
  writeCsv(
    path.join(REPORT_DIR, 'catalogue-image-resolution-report.csv'),
    [
      { key: 'brand', label: 'Catalogue' },
      { key: 'filename', label: 'Filename' },
      { key: 'width', label: 'Width' },
      { key: 'height', label: 'Height' },
      { key: 'longestSide', label: 'Longest Side' },
      { key: 'pixelArea', label: 'Pixel Area' },
      { key: 'sizeKb', label: 'File Size (KB)' },
      { key: 'band', label: 'Longest Side Band' },
      { key: 'status', label: 'Resolution Status' },
      { key: 'reason', label: 'Reason' },
      { key: 'usedBy', label: 'Used By Products' },
      { key: 'products', label: 'Products' },
      { key: 'fix', label: 'Fix' },
    ],
    local.rows
  );

  printCounts('LOCAL CATALOGUE IMAGES (scripts/data/catalogue-products/images)', local.totals);
  console.log('\n  By brand folder:');
  printBrandTable(local.byBrand);
  const failingLocal = local.rows.filter((row) => !row.passes);
  const affected = failingLocal.reduce((sum, row) => sum + row.usedBy, 0);
  console.log(`\n  ${failingLocal.length} × ${LOCAL_PROBLEM} (${failText}), used by ${affected} catalogue product entries`);

  let dbResult = null;
  if (withDb) {
    dbResult = await auditDatabase(catalogue, local);
    writeCsv(
      path.join(REPORT_DIR, 'catalogue-db-image-resolution-report.csv'),
      [
        { key: 'productId', label: 'Product ID' },
        { key: 'productName', label: 'Product Name' },
        { key: 'brand', label: 'Brand' },
        { key: 'active', label: 'Active' },
        { key: 'role', label: 'Image' },
        { key: 'image', label: 'Image URL/Reference' },
        { key: 'width', label: 'Width' },
        { key: 'height', label: 'Height' },
        { key: 'longestSide', label: 'Longest Side' },
        { key: 'pixelArea', label: 'Pixel Area' },
        { key: 'band', label: 'Longest Side Band' },
        { key: 'status', label: 'Resolution Status' },
        { key: 'reason', label: 'Reason' },
        { key: 'localSource', label: 'Local Source File' },
        { key: 'localSize', label: 'Local Source Size' },
        { key: 'fix', label: 'Fix' },
      ],
      dbResult.rows
    );

    printCounts(`DATABASE PRODUCT IMAGES (${includeInactive ? 'all' : 'active'} master products)`, dbResult.totals);
    if (dbResult.byBrand.size) {
      console.log('\n  By brand:');
      printBrandTable(dbResult.byBrand);
    }
    console.log(`\n  Products checked:    ${dbResult.products} (${dbResult.productsWithoutImage} without an image)`);
    console.log(`  ${dbResult.productsBelow} product(s) × ${DB_PROBLEM} (${failText})`);
    const notChecked = dbResult.rows.filter((row) => row.status.startsWith('NOT CHECKED')).length;
    if (notChecked) console.log(`  ${notChecked} image(s) not checked (external URL or missing media)`);
  }

  if (writeJson) {
    const summarise = (byBrand) => Object.fromEntries([...byBrand.entries()].sort(([a], [b]) => a.localeCompare(b)));
    const report = {
      generatedAt: new Date().toISOString(),
      rule: { minLongestSide: minSide, minWidth, description: ruleText },
      local: { summary: local.totals, byBrand: summarise(local.byBrand), images: local.rows },
      database: dbResult && {
        summary: dbResult.totals,
        byBrand: summarise(dbResult.byBrand),
        products: dbResult.products,
        productsFailing: dbResult.productsBelow,
        productsWithoutImage: dbResult.productsWithoutImage,
        images: dbResult.rows,
      },
    };
    fs.writeFileSync(path.join(REPORT_DIR, 'catalogue-image-resolution-report.json'), JSON.stringify(report, null, 2));
  }

  console.log('\nReports written to bd/reports/:');
  console.log('  catalogue-image-resolution-report.csv');
  if (withDb) console.log('  catalogue-db-image-resolution-report.csv');
  if (writeJson) console.log('  catalogue-image-resolution-report.json');
};

run().catch(async (error) => {
  console.error(`Audit failed: ${error.message}`);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
