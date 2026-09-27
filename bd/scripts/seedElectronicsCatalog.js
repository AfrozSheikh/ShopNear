/**
 * Seeds the shared master catalog (categories, subcategories, product types,
 * brands and master products) from scripts/data/electronics-catalog.json.
 *
 * This fills the catalog that shop owners PICK FROM. It deliberately writes no
 * ShopInventory rows and touches no shop: stocking one of these products is the
 * owner's action, in their own dashboard, against their own shop.
 *
 *   CatalogCategory  "Electronics"
 *     └── CatalogSubcategory   Mobiles, Laptops, Televisions, ... (10)
 *           └── ProductType    Smartphone, Laptop, TV, ...       (10)
 *   Brand                      Apple, Samsung, boAt, ...         (26)
 *   MasterProduct                                                (100)
 *
 * PRICING — the source workbook shipped with no prices at all. A master product
 * with pricing.defaultPrice = 0 is dangerous: shopInventoryV2Service resolves a
 * shop's effectivePrice straight from it whenever useDefaultPrice is true, and
 * nothing in the write path rejects a zero, so the owner would publish a free
 * listing without ever being warned. So an unpriced product is seeded
 * isActive: false and catalogQuality.status 'needs_fix', which keeps it out of
 * shopCatalogService (it filters on isActive) until someone sets a real price.
 * Fill the price into the JSON and re-run: the product is updated and flipped
 * live in the same pass.
 *
 * Usage:
 *   node scripts/seedElectronicsCatalog.js --dry-run
 *   node scripts/seedElectronicsCatalog.js
 *   node scripts/seedElectronicsCatalog.js --file scripts/data/electronics-catalog.json
 *
 * Safe to re-run: every record is matched on its natural key (normalized name,
 * or duplicateKey for master products) and updated in place, never duplicated.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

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
const dataFile = path.resolve(
  argValue('--file') || path.join(scriptDir, 'data', 'electronics-catalog.json')
);
const reportFile = path.resolve(
  argValue('--report') || path.join(scriptDir, '..', 'tmp', 'electronics-unpriced.csv')
);

// Electronics are sold one at a time; the schema still demands a unit.
const UNIT = { type: 'piece', value: 1, label: '1 piece' };

const stats = {
  categories: { created: 0, updated: 0, unchanged: 0 },
  subcategories: { created: 0, updated: 0, unchanged: 0 },
  productTypes: { created: 0, updated: 0, unchanged: 0 },
  brands: { created: 0, updated: 0, unchanged: 0 },
  products: { created: 0, updated: 0, unchanged: 0, held: 0, live: 0 },
};

const dedupe = (values) => [...new Set(values.filter(Boolean))];

const loadData = () => {
  if (!fs.existsSync(dataFile)) {
    throw new Error(`Data file not found: ${dataFile}`);
  }

  const parsed = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  const products = parsed.products;

  if (!Array.isArray(products) || !products.length) {
    throw new Error(`${dataFile} contains no products.`);
  }

  products.forEach((product, index) => {
    const where = product.sourceId || `row ${index + 1}`;
    for (const field of ['productName', 'brand', 'subcategory', 'productType']) {
      if (!String(product[field] || '').trim()) {
        throw new Error(`${where}: missing required field "${field}".`);
      }
    }
  });

  return parsed;
};

const ensureCategory = async (name, admin) => {
  const normalizedName = normalizeName(name);
  const existing = await CatalogCategory.findOne({ normalizedName, parentId: null });

  if (existing) {
    stats.categories.unchanged += 1;
    return existing;
  }

  stats.categories.created += 1;
  if (dryRun) return { _id: null, name, ancestors: [] };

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
  const normalizedName = normalizeName(name);
  const existing = await CatalogSubcategory.findOne({
    categoryId: category._id,
    normalizedName,
  });

  if (existing) {
    stats.subcategories.unchanged += 1;
    return existing;
  }

  stats.subcategories.created += 1;
  if (dryRun) return { _id: null, name };

  return CatalogSubcategory.create({
    categoryId: category._id,
    name,
    isActive: true,
    createdBy: admin._id,
    updatedBy: admin._id,
  });
};

const ensureProductType = async (name, category, subcategory, admin) => {
  const normalizedName = normalizeName(name);
  const existing = await ProductType.findOne({
    categoryId: category._id,
    subcategoryId: subcategory._id,
    normalizedName,
  });

  if (existing) {
    stats.productTypes.unchanged += 1;
    return existing;
  }

  stats.productTypes.created += 1;
  if (dryRun) return { _id: null, name };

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
  const normalizedName = normalizeName(name);
  const existing = await Brand.findOne({ normalizedName });

  if (existing) {
    stats.brands.unchanged += 1;
    return existing;
  }

  stats.brands.created += 1;
  if (dryRun) return { _id: null, name };

  return Brand.create({
    name,
    isActive: true,
    createdBy: admin._id,
    updatedBy: admin._id,
  });
};

// Everything the sheet knows that is not part of the product's commercial
// identity goes here, so none of it is lost even though the schema has no
// column for it.
const buildAttributes = (product) => {
  const attributes = { ...(product.attributes || {}) };

  const extras = {
    'Source ID': product.sourceId,
    Model: product.model,
    Variant: product.variant,
    Highlights: product.highlights,
    Warranty: product.warranty,
    Manufacturer: product.manufacturer,
    'HSN Code': product.hsnCode,
    'GST %': product.gstPercent === null || product.gstPercent === undefined
      ? undefined
      : String(product.gstPercent),
    'Official Source': product.officialSource,
  };

  for (const [key, value] of Object.entries(extras)) {
    if (value !== undefined && value !== null && String(value).trim()) {
      attributes[key] = String(value).trim();
    }
  }

  return attributes;
};

// Official product photo from scripts/data/electronics-images/<sourceId>.jpg when
// one was collected, processed like an admin upload (primary 600px, gallery 900px).
const buildProductImage = async (product) => {
  const file = path.join(scriptDir, 'data', 'electronics-images', `${product.sourceId}.jpg`);
  if (!fs.existsSync(file)) {
    return { primaryUrl: product.primaryImageUrl || undefined, gallery: [] };
  }
  const render = async (size, quality) => {
    const processed = await processImageAsJpeg(
      { buffer: fs.readFileSync(file), mimetype: 'image/jpeg', originalname: path.basename(file) },
      { width: size, height: size, quality }
    );
    return imageToBase64(processed.buffer, processed.mimetype);
  };
  return {
    primaryUrl: await render(600, 82),
    gallery: [{ url: await render(900, 84), alt: product.productName, sortOrder: 0 }],
  };
};

const upsertProduct = async (product, refs, admin) => {
  const { category, subcategory, productType, brand } = refs;

  const sku = String(product.model || '').trim();
  const duplicateKey = buildDuplicateKey({
    brandName: brand.name,
    productName: product.productName,
    unitType: UNIT.type,
    unitValue: UNIT.value,
    subcategoryId: subcategory._id,
    sku,
  });

  // A price of 0 would become a free public listing the moment a shop stocks
  // the product with useDefaultPrice, so an unpriced record is held back.
  const sellingPrice = Number.isFinite(product.sellingPrice) ? product.sellingPrice : 0;
  const mrp = Number.isFinite(product.mrp) ? product.mrp : sellingPrice;
  const isPriced = sellingPrice > 0;

  if (mrp < sellingPrice) {
    throw new Error(
      `${product.sourceId}: MRP (${mrp}) is below the selling price (${sellingPrice}).`
    );
  }

  const searchKeywords = dedupe([
    ...String(product.searchKeywords || '').split(/[,\s]+/),
    brand.name,
    product.productType,
    sku,
  ]);

  const description = String(product.description || product.shortDescription || '')
    .trim()
    .slice(0, 1000);

  const fields = {
    productName: product.productName.trim(),
    normalizedName: normalizeName(product.productName),
    categoryId: category._id,
    subcategoryId: subcategory._id,
    productTypeId: productType._id,
    brandId: brand._id,
    categoryPath: [...(category.ancestors || []), category._id],
    attributes: buildAttributes(product),
    productImage: await buildProductImage(product),
    description,
    unit: { ...UNIT },
    pricing: {
      defaultPrice: sellingPrice,
      currency: 'INR',
      taxInclusive: true,
      mrp,
    },
    identifiers: { sku: sku || undefined },
    tags: dedupe([brand.name, product.productType, subcategory.name]),
    aliases: dedupe([sku, product.sourceId]),
    searchKeywords,
    duplicateKey,
    catalogQuality: {
      status: isPriced ? 'approved' : 'needs_fix',
      notes: isPriced
        ? product.verificationNote || undefined
        : `No price in the source workbook — held back from the shop catalog until one is set. ${
            product.verificationNote || ''
          }`.trim(),
    },
    isActive: isPriced,
    updatedBy: admin._id,
  };

  if (isPriced) stats.products.live += 1;
  else stats.products.held += 1;

  const existing = await MasterProduct.findOne({ duplicateKey });

  if (existing) {
    stats.products.updated += 1;
    if (dryRun) return;

    // The slug is already unique and may be referenced; leave it alone.
    existing.set(fields);
    await existing.save();
    return;
  }

  stats.products.created += 1;
  if (dryRun) return;

  // Two rows in the workbook share a slug, so this resolves collisions.
  const slug = await generateUniqueSlug(
    MasterProduct,
    product.slug || `${brand.name} ${product.productName}`
  );

  await MasterProduct.create({ ...fields, slug, createdBy: admin._id });
};

const writeUnpricedReport = (products) => {
  const unpriced = products.filter((p) => !Number.isFinite(p.sellingPrice) || p.sellingPrice <= 0);
  if (!unpriced.length) return null;

  const escape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const lines = [
    'sourceId,brand,productName,model,subcategory,mrp,sellingPrice',
    ...unpriced.map((p) =>
      [p.sourceId, p.brand, p.productName, p.model, p.subcategory, '', '']
        .map(escape)
        .join(',')
    ),
  ];

  fs.mkdirSync(path.dirname(reportFile), { recursive: true });
  fs.writeFileSync(reportFile, `${lines.join('\n')}\n`, 'utf8');
  return { file: reportFile, count: unpriced.length };
};

const run = async () => {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is not set in .env');
    process.exit(1);
  }

  const data = loadData();

  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected to ${mongoose.connection.name}`);
  console.log(`Reading ${data.products.length} products from ${dataFile}`);
  if (dryRun) console.log('DRY RUN — nothing will be written.');

  // createdBy is required across the catalog models, and these records are
  // admin-owned reference data.
  const admin = await User.findOne({ role: USER_ROLES.ADMIN, isActive: true });
  if (!admin) {
    throw new Error(
      'No active admin user found. Run `npm run bootstrap` first — the catalog is admin-owned.'
    );
  }
  console.log(`Attributing catalog records to admin ${admin.email}`);

  const category = await ensureCategory(data.rootCategory || 'Electronics', admin);

  // Each subcategory in this workbook has exactly one product type, so the two
  // are resolved together and cached by their pair.
  const subcategories = new Map();
  const productTypes = new Map();
  const brands = new Map();

  const failures = [];

  for (const product of data.products) {
    try {
      if (!subcategories.has(product.subcategory)) {
        subcategories.set(
          product.subcategory,
          await ensureSubcategory(product.subcategory, category, admin)
        );
      }
      const subcategory = subcategories.get(product.subcategory);

      const typeKey = `${product.subcategory}::${product.productType}`;
      if (!productTypes.has(typeKey)) {
        productTypes.set(
          typeKey,
          await ensureProductType(product.productType, category, subcategory, admin)
        );
      }
      const productType = productTypes.get(typeKey);

      if (!brands.has(product.brand)) {
        brands.set(product.brand, await ensureBrand(product.brand, admin));
      }
      const brand = brands.get(product.brand);

      await upsertProduct(product, { category, subcategory, productType, brand }, admin);
    } catch (error) {
      failures.push({ sourceId: product.sourceId, message: error.message });
    }
  }

  console.log('');
  console.log(`  category       ${category.name}`);
  console.log(`  subcategories  ${stats.subcategories.created} created, ${stats.subcategories.unchanged} existing`);
  console.log(`  product types  ${stats.productTypes.created} created, ${stats.productTypes.unchanged} existing`);
  console.log(`  brands         ${stats.brands.created} created, ${stats.brands.unchanged} existing`);
  console.log(`  products       ${stats.products.created} created, ${stats.products.updated} updated`);
  console.log(`                 ${stats.products.live} live, ${stats.products.held} held back (no price)`);

  if (failures.length) {
    console.log(`\n  ${failures.length} row(s) failed:`);
    failures.forEach((f) => console.log(`    ${f.sourceId}: ${f.message}`));
  }

  const report = writeUnpricedReport(data.products);
  if (report) {
    console.log(`\n${report.count} product(s) have no price and are NOT visible to shop owners.`);
    console.log(`Fill the prices listed in ${report.file},`);
    console.log('copy them into the JSON data file, and re-run to publish them.');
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
