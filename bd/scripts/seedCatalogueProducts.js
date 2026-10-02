/**
 * Seeds the master catalog with the products extracted from the brand catalogue
 * PDFs (fans, wires, lighting ...) in scripts/data/catalogue-products/.
 *
 *   scripts/data/catalogue-products/
 *     <CODE>.json            one file per source PDF: { source, brand, products: [...] }
 *     images/<code>/*.jpg    product pictures cropped from the PDFs
 *
 *   CatalogCategory  "Electricals"
 *     └── CatalogSubcategory   Ceiling Fans, Wires & Cables, LED Lighting, ...
 *           └── ProductType    Ceiling Fan, House Wire, LED Bulb, ...
 *   Brand                      Havells, Crompton, Atomberg, ...
 *   MasterProduct              one per model / priced variant, with its image
 *
 * Like seedElectronicsCatalog.js this fills the catalog shop owners PICK FROM; it
 * writes no ShopInventory rows. Images go through the same processImageAsJpeg()
 * sizes the admin upload uses (1200px) and are stored inline.
 *
 * PRICING — only printed MRPs were extracted. A product without one is seeded
 * isActive: false / catalogQuality 'needs_fix' (same rule as the electronics seed),
 * so it shows in the admin Catalog but not to shop owners until a price is set.
 *
 * Usage:
 *   node scripts/seedCatalogueProducts.js --dry-run
 *   node scripts/seedCatalogueProducts.js
 *   node scripts/seedCatalogueProducts.js --update     # also refresh existing products
 *   node scripts/seedCatalogueProducts.js --refresh-images  # replace only the images of existing products
 *   node scripts/seedCatalogueProducts.js --refresh-images --force-images  # even if the stored image is larger
 *   node scripts/seedCatalogueProducts.js --only HAV   # one source file
 *
 * Safe to re-run: products are matched on duplicateKey. Existing products are left
 * untouched (an admin may have edited them) unless --update is passed;
 * --refresh-images rewrites productImage only and keeps every other field. It never
 * creates products and only replaces images whose local file now has a larger pixel
 * area than what is stored (so an admin's larger upload is never overwritten), unless
 * --force-images is passed. See scripts/auditCatalogueImages.js for the workflow.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import sharp from 'sharp';

import User from '../src/models/User.js';
import CatalogCategory from '../src/models/catalog/CatalogCategory.js';
import CatalogSubcategory from '../src/models/catalog/CatalogSubcategory.js';
import ProductType from '../src/models/catalog/ProductType.js';
import Brand from '../src/models/catalog/Brand.js';
import MasterProduct from '../src/models/catalog/MasterProduct.js';
import { USER_ROLES } from '../src/config/constants.js';
import { imageToBase64, processImageAsJpeg } from '../src/middleware/upload.js';
import {
  buildDuplicateKey,
  generateUniqueSlug,
  normalizeName,
} from '../src/utils/catalog.js';

dotenv.config();

const scriptDir = path.dirname(fileURLToPath(import.meta.url));

const argValue = (flag) => {
  const index = process.argv.indexOf(flag);
  return index !== -1 ? process.argv[index + 1] : undefined;
};

const dryRun = process.argv.includes('--dry-run');
const updateExisting = process.argv.includes('--update');
const refreshImages = process.argv.includes('--refresh-images');
const forceImages = process.argv.includes('--force-images');
// --refresh-images only touches images, so it must not create taxonomy records either.
const noTaxonomyWrites = dryRun || (refreshImages && !updateExisting);
const onlyCode = argValue('--only');
const dataDir = path.resolve(argValue('--dir') || path.join(scriptDir, 'data', 'catalogue-products'));

const ROOT_CATEGORY = 'Electricals';
const UNIT = { type: 'piece', value: 1, label: '1 piece' };
// Product pages show primaryUrl as the main photo, so it is stored large enough to
// stay sharp on high-density screens. The gallery holds only the extra photos (other
// colours); repeating the primary there showed it twice and doubled the storage.
const PRIMARY_IMAGE = { size: 1200, quality: 85 };
const GALLERY_IMAGE = { size: 1200, quality: 85 };
const MAX_GALLERY = 2;

const stats = {
  subcategories: { created: 0, unchanged: 0 },
  productTypes: { created: 0, unchanged: 0 },
  brands: { created: 0, unchanged: 0 },
  products: {
    created: 0, updated: 0, skipped: 0, merged: 0, live: 0, held: 0, withImage: 0, sharedSku: 0,
    imagesRefreshed: 0, imagesUnchanged: 0, imagesKeptLarger: 0, notInDatabase: 0,
  },
};

// SKUs assigned during this run (a dry run writes nothing, so the DB can't tell).
const claimedSkus = new Set();

// --refresh-images --dry-run: one entry per product whose images would be replaced.
const refreshPreview = [];

const dedupe = (values) => [...new Set(values.filter(Boolean))];
const text = (value) => String(value ?? '').trim();

// Image paths come from the catalogue JSON; never let one point outside the
// catalogue images folder (e.g. "../../.env" or an absolute path).
const imagesDir = path.join(dataDir, 'images');
const resolveImagePath = (relativePath) => {
  const value = String(relativePath);
  const resolved = path.resolve(dataDir, value);
  if (path.isAbsolute(value) || !resolved.startsWith(imagesDir + path.sep)) {
    throw new Error(`image path is outside the catalogue images folder: ${value}`);
  }
  return resolved;
};

const loadSources = () => {
  if (!fs.existsSync(dataDir)) throw new Error(`Data folder not found: ${dataDir}`);

  const files = fs
    .readdirSync(dataDir)
    .filter((name) => name.endsWith('.json'))
    .filter((name) => !onlyCode || path.basename(name, '.json') === onlyCode)
    .sort();
  if (!files.length) throw new Error(`No catalogue JSON files in ${dataDir}`);

  const products = [];
  for (const file of files) {
    const data = JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8'));
    (data.products || []).forEach((product, index) => {
      const where = product.sourceId || `${file} row ${index + 1}`;
      for (const field of ['sourceId', 'productName', 'brand', 'subcategory', 'productType']) {
        if (!text(product[field])) throw new Error(`${where}: missing required field "${field}".`);
      }
      for (const imagePath of [product.image, ...(product.gallery || [])].filter(Boolean)) {
        resolveImagePath(imagePath);
        if (!fs.existsSync(path.join(dataDir, imagePath))) {
          throw new Error(`${where}: image not found: ${imagePath}`);
        }
      }
      products.push({ ...product, sourceFile: data.source || file });
    });
  }
  return { files, products };
};

// The same model can appear in a catalogue (picture, specs) and in a price list
// (MRP). Fold such entries into one product, keeping the first value of each field
// and filling gaps from the later ones.
const mergeDuplicates = (products) => {
  const byKey = new Map();
  for (const product of products) {
    const key = [
      normalizeName(product.brand),
      normalizeName(product.subcategory),
      normalizeName(product.productName),
      normalizeName(product.model || ''),
    ].join('::');
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, { ...product, attributes: { ...(product.attributes || {}) }, sourceIds: [product.sourceId] });
      continue;
    }
    stats.products.merged += 1;
    existing.sourceIds.push(product.sourceId);
    for (const field of ['model', 'description', 'highlights', 'variant', 'mrp', 'sellingPrice', 'warranty', 'image']) {
      if (existing[field] === null || existing[field] === undefined || existing[field] === '') {
        existing[field] = product[field];
      }
    }
    existing.gallery = dedupe([...(existing.gallery || []), ...(product.gallery || [])]);
    existing.attributes = { ...(product.attributes || {}), ...existing.attributes };
  }
  return [...byKey.values()];
};

const ensureCategory = async (name, admin) => {
  const existing = await CatalogCategory.findOne({ normalizedName: normalizeName(name), parentId: null });
  if (existing) return existing;
  if (noTaxonomyWrites) return { _id: null, name, ancestors: [] };

  return CatalogCategory.create({
    name,
    parentId: null,
    ancestors: [],
    level: 0,
    path: [],
    isLeaf: false,
    isActive: true,
    createdBy: admin._id,
    updatedBy: admin._id,
  });
};

const ensureSubcategory = async (name, category, admin) => {
  const existing = await CatalogSubcategory.findOne({
    categoryId: category._id,
    normalizedName: normalizeName(name),
  });
  if (existing) {
    stats.subcategories.unchanged += 1;
    return existing;
  }
  stats.subcategories.created += 1;
  if (noTaxonomyWrites) return { _id: null, name };

  return CatalogSubcategory.create({
    categoryId: category._id,
    name,
    isActive: true,
    createdBy: admin._id,
    updatedBy: admin._id,
  });
};

const ensureProductType = async (name, category, subcategory, admin) => {
  const existing = await ProductType.findOne({
    categoryId: category._id,
    subcategoryId: subcategory._id,
    normalizedName: normalizeName(name),
  });
  if (existing) {
    stats.productTypes.unchanged += 1;
    return existing;
  }
  stats.productTypes.created += 1;
  if (noTaxonomyWrites) return { _id: null, name };

  return ProductType.create({
    name,
    categoryId: category._id,
    subcategoryId: subcategory._id,
    isActive: true,
    createdBy: admin._id,
    updatedBy: admin._id,
  });
};

const ensureBrand = async (name, admin) => {
  const existing = await Brand.findOne({ normalizedName: normalizeName(name) });
  if (existing) {
    stats.brands.unchanged += 1;
    return existing;
  }
  stats.brands.created += 1;
  if (noTaxonomyWrites) return { _id: null, name };

  return Brand.create({
    name,
    isActive: true,
    createdBy: admin._id,
    updatedBy: admin._id,
  });
};

const loadImage = async (relativePath, { size, quality }) => {
  const buffer = fs.readFileSync(resolveImagePath(relativePath));
  const processed = await processImageAsJpeg(
    { buffer, mimetype: 'image/jpeg', originalname: path.basename(relativePath) },
    { width: size, height: size, quality }
  );
  return imageToBase64(processed.buffer, processed.mimetype);
};

const buildImages = async (product) => {
  if (!product.image) return { primaryUrl: undefined, gallery: [] };

  const galleryPaths = dedupe(product.gallery || [])
    .filter((galleryPath) => galleryPath !== product.image)
    .slice(0, MAX_GALLERY);
  const primaryUrl = await loadImage(product.image, PRIMARY_IMAGE);
  const gallery = [];
  for (const [index, galleryPath] of galleryPaths.entries()) {
    gallery.push({
      url: await loadImage(galleryPath, GALLERY_IMAGE),
      alt: product.productName,
      sortOrder: index,
    });
  }
  return { primaryUrl, gallery };
};

// Size of a stored image: an inline data URI, or a /media/<hash> URL an admin edit
// form saved back (its bytes live in media_blobs). null when it cannot be read.
const storedImageSize = async (url) => {
  if (typeof url !== 'string' || !url) return null;
  let buffer = null;
  const inline = url.match(/^data:image\/[a-z0-9.+-]+;base64,(.+)$/i);
  if (inline) buffer = Buffer.from(inline[1], 'base64');
  const media = url.match(/\/media\/([a-f0-9]{32})\.[a-z]+/);
  if (media) {
    const blob = await mongoose.connection.db.collection('media_blobs').findOne({ _id: media[1] });
    if (blob?.data) buffer = Buffer.from(blob.data.buffer ?? blob.data);
  }
  if (!buffer) return null;
  const meta = await sharp(buffer, { failOn: 'none' }).metadata().catch(() => null);
  return meta?.width && meta?.height ? { width: meta.width, height: meta.height } : null;
};

// Image quality is compared by PIXEL AREA (width × height), which treats landscape
// and portrait photos alike: 600 × 1200 (720,000 px) vs 800 × 900 (720,000 px) is a
// tie, and 700 × 1400 beats 1000 × 600. Width alone would wrongly call a tall photo
// worse. For a list of images the largest one counts. An unreadable image counts as 0.
const largestArea = async (urls) => {
  const sizes = await Promise.all(urls.filter(Boolean).map(storedImageSize));
  return Math.max(0, ...sizes.map((size) => (size ? size.width * size.height : 0)));
};

const sameImages = (current, next) =>
  (current?.primaryUrl || null) === (next.primaryUrl || null) &&
  JSON.stringify((current?.gallery || []).map((image) => image.url)) ===
    JSON.stringify(next.gallery.map((image) => image.url));

// --refresh-images: replace productImage of an EXISTING product and nothing else,
// and only when a local file now gives a sharper picture (larger pixel area for the
// primary image or the best gallery image). Re-encoding an unchanged low-res file
// (older seeds used other sizes, so the bytes never match) is not a reason to
// rewrite a product; nor is replacing a larger photo an admin uploaded.
const refreshProductImages = async (existing, product) => {
  if (!existing) {
    // Refreshing must never create products (an admin may have deleted it on purpose).
    stats.products.notInDatabase += 1;
    return;
  }
  const productImage = await buildImages(product);
  if (sameImages(existing.productImage, productImage)) {
    stats.products.imagesUnchanged += 1;
    return;
  }
  if (!forceImages) {
    const [storedPrimary, newPrimary, storedGallery, newGallery] = await Promise.all([
      largestArea([existing.productImage?.primaryUrl]),
      largestArea([productImage.primaryUrl]),
      largestArea((existing.productImage?.gallery || []).map((image) => image.url)),
      largestArea(productImage.gallery.map((image) => image.url)),
    ]);
    const newBest = Math.max(newPrimary, newGallery);
    const sharper = newPrimary > storedPrimary || newGallery > storedGallery;
    // Worse = the new primary is smaller, or a stored gallery photo is larger than
    // anything the local files provide (e.g. an admin upload) and would be lost.
    // Smaller stored gallery images (older seeds copied the primary there) are
    // simply superseded.
    const worse = newPrimary < storedPrimary || storedGallery > newBest;
    if (!sharper || worse) {
      if (worse) {
        stats.products.imagesKeptLarger += 1;
        console.log(
          `  kept ${product.sourceId}: stored images are larger (primary ${storedPrimary.toLocaleString('en-US')} px, ` +
            `best gallery ${storedGallery.toLocaleString('en-US')} px) than the local files (${newBest.toLocaleString('en-US')} px)`
        );
      } else {
        stats.products.imagesUnchanged += 1;
      }
      return;
    }
  }
  if (!dryRun) {
    // updateOne touches only productImage, so no other field (or save hook) is involved.
    await MasterProduct.updateOne({ _id: existing._id }, { $set: { productImage } });
  } else {
    await recordRefreshPreview(existing, product, productImage);
  }
  stats.products.imagesRefreshed += 1;
};

const sizeText = (size) => (size ? `${size.width}×${size.height}` : 'none');

// Largest image of a list, by pixel area (the rule largestArea uses).
const largestSize = async (urls) => {
  const sizes = (await Promise.all(urls.filter(Boolean).map(storedImageSize))).filter(Boolean);
  return sizes.sort((a, b) => b.width * b.height - a.width * a.height)[0] || null;
};

// Dry run only: what refreshProductImages would replace, for the preview list. Reads
// the stored and new image sizes; never writes.
const recordRefreshPreview = async (existing, product, productImage) => {
  const [oldPrimary, newPrimary, oldGallery, newGallery] = await Promise.all([
    storedImageSize(existing.productImage?.primaryUrl),
    storedImageSize(productImage.primaryUrl),
    largestSize((existing.productImage?.gallery || []).map((image) => image.url)),
    largestSize(productImage.gallery.map((image) => image.url)),
  ]);
  const files = dedupe([product.image, ...(product.gallery || [])]).map((file) =>
    String(file).replace(/^images\//, '')
  );
  refreshPreview.push({
    sourceId: product.sourceId,
    brand: text(product.brand),
    model: text(product.model),
    productName: text(product.productName),
    primary: `${sizeText(oldPrimary)} → ${sizeText(newPrimary)}`,
    gallery: oldGallery || newGallery ? `gallery ${sizeText(oldGallery)} → ${sizeText(newGallery)}` : '',
    files,
  });
};

// Printed specs plus provenance, so an admin can trace any product back to the
// exact catalogue page it came from.
// attributes is a Mongoose Map, whose keys may not contain "." or start with "$"
// (printed labels like "Conductor (Nos./Nom. Dia of Wire)" do).
const attributeKey = (key) => text(key).replace(/\./g, '').replace(/^\$+/, '').trim();

const buildAttributes = (product) => {
  const attributes = {};
  for (const [key, value] of Object.entries(product.attributes || {})) {
    if (attributeKey(key) && text(value)) attributes[attributeKey(key)] = text(value);
  }
  const extras = {
    Model: product.model,
    Colours: attributes.Colours ? undefined : product.variant,
    Highlights: product.highlights,
    Warranty: product.warranty,
    'Source Catalogue': product.sourceFile,
    'Source Page': product.sourcePage,
  };
  for (const [key, value] of Object.entries(extras)) {
    if (text(value)) attributes[key] = text(value);
  }
  return attributes;
};

const upsertProduct = async (product, refs, admin) => {
  const { category, subcategory, productType, brand } = refs;

  const productName = text(product.productName);
  const sku = text(product.model);
  const duplicateKey = buildDuplicateKey({
    brandName: brand.name,
    productName,
    unitType: UNIT.type,
    unitValue: UNIT.value,
    subcategoryId: subcategory._id,
    sku,
  });

  const existing = !subcategory._id ? null : await MasterProduct.findOne({ duplicateKey });
  if (refreshImages && !updateExisting) {
    await refreshProductImages(existing, product);
    return;
  }
  if (existing && !updateExisting) {
    stats.products.skipped += 1;
    return;
  }

  // identifiers.sku is unique, but price lists sometimes print one code on two rows
  // (colour options at different prices, misprints). The first product keeps it as
  // its SKU; later ones keep the code only in attributes.Model and aliases.
  const skuTaken =
    sku &&
    (claimedSkus.has(normalizeName(sku)) ||
      (await MasterProduct.exists({ 'identifiers.sku': sku, duplicateKey: { $ne: duplicateKey } })));
  if (sku && !skuTaken) claimedSkus.add(normalizeName(sku));
  if (skuTaken) stats.products.sharedSku += 1;

  const mrp = Number.isFinite(product.mrp) && product.mrp > 0 ? product.mrp : null;
  const sellingPrice =
    Number.isFinite(product.sellingPrice) && product.sellingPrice > 0 ? product.sellingPrice : mrp;
  const isPriced = Boolean(sellingPrice);

  if (mrp && sellingPrice > mrp) {
    throw new Error(`MRP (${mrp}) is below the selling price (${sellingPrice}).`);
  }

  const productImage = await buildImages(product);
  const countOutcome = (outcome) => {
    stats.products[outcome] += 1;
    if (productImage.primaryUrl) stats.products.withImage += 1;
    if (isPriced) stats.products.live += 1;
    else stats.products.held += 1;
  };

  const description = text(product.description || product.highlights).slice(0, 1000);

  const fields = {
    productName,
    normalizedName: normalizeName(productName),
    categoryId: category._id,
    subcategoryId: subcategory._id,
    productTypeId: productType._id,
    brandId: brand._id,
    categoryPath: [...(category.ancestors || []), category._id],
    attributes: buildAttributes(product),
    productImage,
    description,
    unit: { ...UNIT },
    pricing: {
      defaultPrice: sellingPrice || 0,
      currency: 'INR',
      taxInclusive: true,
      mrp: mrp || sellingPrice || 0,
    },
    identifiers: { sku: sku && !skuTaken ? sku : undefined },
    tags: dedupe([brand.name, productType.name, subcategory.name]),
    aliases: dedupe([sku, ...product.sourceIds]),
    searchKeywords: dedupe([brand.name, productType.name, sku, ...productName.split(/\s+/)]),
    duplicateKey,
    catalogQuality: {
      status: isPriced ? 'approved' : 'needs_fix',
      notes: isPriced
        ? `Imported from ${product.sourceFile}, page ${product.sourcePage}.`
        : `No price printed in ${product.sourceFile} (page ${product.sourcePage}) — held back from the shop catalog until one is set.`,
    },
    isActive: isPriced,
    updatedBy: admin._id,
  };

  if (existing) {
    if (!dryRun) {
      // The slug is already unique and may be referenced; leave it alone.
      existing.set(fields);
      await existing.save();
    }
    countOutcome('updated');
    return;
  }

  if (!dryRun) {
    const slug = await generateUniqueSlug(MasterProduct, `${brand.name} ${productName}`);
    await MasterProduct.create({ ...fields, slug, createdBy: admin._id });
  }
  countOutcome('created');
};

const run = async () => {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is not set in .env');
    process.exit(1);
  }

  const { files, products: rawProducts } = loadSources();
  const products = mergeDuplicates(rawProducts);

  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected to ${mongoose.connection.name}`);
  console.log(`Reading ${rawProducts.length} products from ${files.length} file(s) in ${dataDir}`);
  if (dryRun) console.log('DRY RUN — nothing will be written.');

  const admin = await User.findOne({ role: USER_ROLES.ADMIN, isActive: true });
  if (!admin) {
    throw new Error('No active admin user found. Run `npm run bootstrap` first — the catalog is admin-owned.');
  }
  console.log(`Attributing catalog records to admin ${admin.email}`);

  const category = await ensureCategory(ROOT_CATEGORY, admin);
  const subcategories = new Map();
  const productTypes = new Map();
  const brands = new Map();
  const failures = [];

  for (const product of products) {
    try {
      const subKey = normalizeName(product.subcategory);
      if (!subcategories.has(subKey)) {
        subcategories.set(subKey, await ensureSubcategory(text(product.subcategory), category, admin));
      }
      const subcategory = subcategories.get(subKey);

      const typeKey = `${subKey}::${normalizeName(product.productType)}`;
      if (!productTypes.has(typeKey)) {
        productTypes.set(
          typeKey,
          await ensureProductType(text(product.productType), category, subcategory, admin)
        );
      }
      const productType = productTypes.get(typeKey);

      const brandKey = normalizeName(product.brand);
      if (!brands.has(brandKey)) {
        brands.set(brandKey, await ensureBrand(text(product.brand), admin));
      }
      const brand = brands.get(brandKey);

      await upsertProduct(product, { category, subcategory, productType, brand }, admin);
    } catch (error) {
      failures.push({ sourceId: product.sourceId, message: error.message });
    }
  }

  const p = stats.products;
  if (refreshImages && dryRun) {
    console.log('\nImage refresh preview (nothing is written):');
    if (!refreshPreview.length) console.log('  no product would get a new image');
    for (const entry of refreshPreview) {
      const fields = [entry.sourceId, entry.brand, entry.model, entry.productName, entry.primary, entry.gallery, entry.files.join(', ')];
      console.log(`[DRY RUN] ${fields.filter(Boolean).join(' | ')}`);
    }
    const imageFiles = new Set(refreshPreview.flatMap((entry) => entry.files));
    console.log(`  ${refreshPreview.length} product(s) affected, using ${imageFiles.size} image file(s)`);
  }
  console.log('');
  console.log(`  category       ${category.name}`);
  console.log(`  subcategories  ${stats.subcategories.created} created, ${stats.subcategories.unchanged} existing`);
  console.log(`  product types  ${stats.productTypes.created} created, ${stats.productTypes.unchanged} existing`);
  console.log(`  brands         ${stats.brands.created} created, ${stats.brands.unchanged} existing`);
  console.log(`  products       ${p.created} created, ${p.updated} updated, ${p.skipped} already present (left untouched)`);
  if (refreshImages) {
    const how = forceImages ? 'replaced (--force-images)' : 'replaced with sharper files';
    console.log(`  images         ${p.imagesRefreshed} ${how}, ${p.imagesUnchanged} unchanged (no higher-resolution file)`);
    if (p.imagesKeptLarger) {
      console.log(`                 ${p.imagesKeptLarger} kept (stored image is larger than the local file; --force-images overrides)`);
    }
    if (p.notInDatabase) console.log(`                 ${p.notInDatabase} not in the database (refresh never creates products)`);
  }
  console.log(`                 ${p.merged} duplicate entries merged across catalogues`);
  console.log(`                 ${p.live} live, ${p.held} held back (no printed price), ${p.withImage} with image`);
  if (p.sharedSku) {
    console.log(`                 ${p.sharedSku} share a printed code with another product (kept as Model, not SKU)`);
  }

  if (failures.length) {
    console.log(`\n  ${failures.length} product(s) failed:`);
    failures.forEach((f) => console.log(`    ${f.sourceId}: ${f.message}`));
  }
  if (p.skipped && !updateExisting && !refreshImages) {
    console.log('\nPass --update to refresh products that already exist (overwrites admin edits),');
    console.log('or --refresh-images to replace only their images.');
  }
  console.log('\nNo shop inventory was written — shop owners stock these from their own dashboard.');

  await mongoose.disconnect();
  if (failures.length) process.exit(1);
};

run().catch(async (error) => {
  console.error('Failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
