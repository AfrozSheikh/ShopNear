/**
 * Seeds the master catalog from a data folder of hand-curated products:
 *
 *   <CODE>.json            { source, code, category, products: [...] }
 *   images/*.jpg           product pictures
 *
 *   CatalogCategory        (from the file's "category")
 *     └── CatalogSubcategory   (product "subcategory")
 *           └── ProductType    (product "productType")
 *   Brand                      (product "brand" — optional unless the folder requires it)
 *   MasterProduct              one per SKU, with its image
 *     └── ProductVariant       one per entry in product "variants" (e.g. pizza sizes)
 *
 * Used by seeds/clothingCatalog.js and seeds/foodCatalog.js, which run on every
 * server start (see config/database.js). Each product is seeded ONCE: its
 * "<code>:<sourceId>" is recorded in the catalog_seed_history collection, and
 * recorded products are skipped on later boots — so an admin's edits stick and a
 * product an admin deletes does not come back. A product that already exists
 * (same SKU or duplicateKey) is left untouched and just recorded. Adding a product
 * to the JSON and deploying is enough to get it into production.
 *
 * Product fields:
 *   sourceId, productName, subcategory, productType, sku     required
 *   unit { type, value, label? }                             required; type from CATALOG_UNIT_TYPES
 *   price, mrp, description, brand, image, gallery[]         optional
 *   attributes {}, aliases[]                                 optional; merged into the record
 *   variants [{ name, sku, price, mrp?, attributes? }]       optional
 *
 * PRICING — a product without a price (or with an unpriced variant) is seeded
 * isActive: false / 'needs_fix' (same rule as seedCatalogueProducts.js), so it
 * shows in the admin Catalog but not to shop owners until a price is set. A product
 * with variants takes its lowest variant price as its default price.
 */
import fs from 'fs';
import path from 'path';

import mongoose from 'mongoose';

import User from '../models/User.js';
import CatalogCategory from '../models/catalog/CatalogCategory.js';
import CatalogSubcategory from '../models/catalog/CatalogSubcategory.js';
import ProductType from '../models/catalog/ProductType.js';
import Brand from '../models/catalog/Brand.js';
import MasterProduct from '../models/catalog/MasterProduct.js';
import ProductVariant from '../models/catalog/ProductVariant.js';
import { USER_ROLES } from '../config/constants.js';
import { CATALOG_UNIT_TYPES } from '../config/catalogConstants.js';
import { imageToBase64, processImageAsJpeg } from '../middleware/upload.js';
import { buildVariantDuplicateKey } from '../services/catalog/catalogAdminService.js';
import { buildDuplicateKey, generateUniqueSlug, normalizeName } from '../utils/catalog.js';

const IMAGE = { size: 1200, quality: 85 };
const HISTORY_COLLECTION = 'catalog_seed_history';
const REQUIRED_FIELDS = ['sourceId', 'productName', 'category', 'subcategory', 'productType', 'sku'];

const text = (value) => String(value ?? '').trim();
const dedupe = (values) => [...new Set(values.map(text).filter(Boolean))];
const isDuplicateKeyError = (error) => error?.code === 11000;
const positive = (value) => (Number.isFinite(value) && value > 0 ? value : null);

// Image paths come from the JSON; never let one point outside the images folder.
const resolveImagePath = (dataDir, relativePath) => {
  const imagesDir = path.join(dataDir, 'images');
  const value = text(relativePath);
  const resolved = path.resolve(dataDir, value);
  if (path.isAbsolute(value) || !resolved.startsWith(imagesDir + path.sep)) {
    throw new Error(`image path is outside the images folder: ${value}`);
  }
  if (!fs.existsSync(resolved)) throw new Error(`image not found: ${value}`);
  return resolved;
};

/**
 * Reads and validates every <CODE>.json in the folder. Throws on the first bad
 * row, so a broken data file never half-seeds.
 */
export const loadCatalogFolder = (dataDir, { requiredFields = [] } = {}) => {
  if (!fs.existsSync(dataDir)) return [];

  const products = [];
  const skus = new Set();
  const claimSku = (where, sku) => {
    if (skus.has(sku)) throw new Error(`${where}: duplicate SKU "${sku}".`);
    skus.add(sku);
  };

  const files = fs.readdirSync(dataDir).filter((name) => name.endsWith('.json')).sort();
  for (const file of files) {
    const data = JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8'));
    (data.products || []).forEach((product, index) => {
      const where = product.sourceId || `${file} row ${index + 1}`;
      const merged = {
        category: data.category,
        ...product,
        sourceFile: data.source || file,
        seedKey: `${data.code || path.basename(file, '.json')}:${product.sourceId}`,
      };
      for (const field of [...REQUIRED_FIELDS, ...requiredFields]) {
        if (!text(merged[field])) throw new Error(`${where}: missing required field "${field}".`);
      }
      if (!CATALOG_UNIT_TYPES.includes(merged.unit?.type)) {
        throw new Error(`${where}: unsupported unit type "${merged.unit?.type}".`);
      }
      claimSku(where, text(merged.sku));
      (merged.variants || []).forEach((variant, vIndex) => {
        const vWhere = `${where} variant ${vIndex + 1}`;
        if (!text(variant.name)) throw new Error(`${vWhere}: missing required field "name".`);
        if (!text(variant.sku)) throw new Error(`${vWhere}: missing required field "sku".`);
        claimSku(vWhere, text(variant.sku));
      });
      [merged.image, ...(merged.gallery || [])].filter(Boolean).forEach((p) => resolveImagePath(dataDir, p));
      products.push(merged);
    });
  }
  return products;
};

// find-or-create helpers. A concurrent boot (two instances) can race on the
// unique indexes; the loser re-reads what the winner wrote.
const findOrCreate = async (Model, filter, doc, { dryRun, counter }) => {
  const existing = await Model.findOne(filter);
  if (existing) return existing;
  counter.created += 1;
  if (dryRun) return { _id: null, name: doc.name, ancestors: [] };
  try {
    return await Model.create(doc);
  } catch (error) {
    if (isDuplicateKeyError(error)) return Model.findOne(filter);
    throw error;
  }
};

const loadImage = async (dataDir, relativePath) => {
  const buffer = fs.readFileSync(resolveImagePath(dataDir, relativePath));
  const processed = await processImageAsJpeg(
    { buffer, mimetype: 'image/jpeg', originalname: path.basename(relativePath) },
    { width: IMAGE.size, height: IMAGE.size, quality: IMAGE.quality }
  );
  return imageToBase64(processed.buffer, processed.mimetype);
};

const buildImages = async (dataDir, product) => {
  if (!product.image) return { primaryUrl: undefined, gallery: [] };
  const gallery = [];
  for (const [index, galleryPath] of (product.gallery || []).entries()) {
    gallery.push({
      url: await loadImage(dataDir, galleryPath),
      alt: product.productName,
      sortOrder: index,
    });
  }
  return { primaryUrl: await loadImage(dataDir, product.image), gallery };
};

// A product's price, or for a product with variants the lowest variant price.
// null when anything is unpriced, which holds the product back.
const resolvePricing = (product) => {
  const variants = product.variants || [];
  if (!variants.length) {
    const price = positive(product.price);
    return { price, mrp: positive(product.mrp) || price };
  }
  const prices = variants.map((variant) => positive(variant.price));
  if (prices.some((price) => price === null)) return { price: null, mrp: null };
  const price = Math.min(...prices);
  return { price, mrp: price };
};

const createVariants = async (masterProduct, product, owner) => {
  for (const variant of product.variants || []) {
    const variantName = text(variant.name);
    const attributes = variant.attributes || {};
    const price = positive(variant.price);
    await ProductVariant.create({
      masterProductId: masterProduct._id,
      variantName,
      slug: await generateUniqueSlug(ProductVariant, `${masterProduct.productName} ${variantName}`, {
        extraFilter: { masterProductId: masterProduct._id },
      }),
      attributes,
      unit: masterProduct.unit,
      pricing: {
        defaultPrice: price || 0,
        currency: 'INR',
        taxInclusive: true,
        mrp: positive(variant.mrp) || price || 0,
      },
      identifiers: { sku: text(variant.sku) },
      duplicateKey: buildVariantDuplicateKey(masterProduct._id, variantName, attributes),
      ...owner,
    });
  }
};

/**
 * @param {object}   options
 * @param {string}   options.label           log prefix, e.g. "ClothingCatalog"
 * @param {string}   options.dataDir
 * @param {string[]} [options.requiredFields] extra required product fields, e.g. ["brand"]
 * @param {(product: object) => object} [options.buildAttributes]
 *   folder-specific attributes, merged over the product's own "attributes"
 * @param {(product: object) => {tags?: string[], keywords?: string[]}} [options.buildTerms]
 *   folder-specific tags and search keywords
 * @param {boolean}  [options.dryRun]        read only; report what would be created
 * @param {(msg: string) => void} [options.log]
 * @returns {Promise<object>} counts per record type, plus failures
 */
export const seedCatalogFolder = async ({
  label,
  dataDir,
  requiredFields = [],
  buildAttributes = () => ({}),
  buildTerms = () => ({}),
  dryRun = false,
  log = console.log,
}) => {
  const stats = {
    categories: { created: 0 },
    subcategories: { created: 0 },
    productTypes: { created: 0 },
    brands: { created: 0 },
    products: { created: 0, existing: 0, live: 0, held: 0 },
    variants: { created: 0 },
    failures: [],
  };

  const history = mongoose.connection.db.collection(HISTORY_COLLECTION);
  const allProducts = loadCatalogFolder(dataDir, { requiredFields });
  const seeded = new Set(
    (await history.find({ _id: { $in: allProducts.map((p) => p.seedKey) } }).project({ _id: 1 }).toArray())
      .map((doc) => doc._id)
  );
  // A normal boot (everything already seeded) ends here after one query.
  const products = allProducts.filter((product) => !seeded.has(product.seedKey));
  if (!products.length) return stats;

  const markSeeded = async (product, outcome) => {
    if (dryRun) return;
    await history.updateOne(
      { _id: product.seedKey },
      { $setOnInsert: { outcome, sku: text(product.sku), seededAt: new Date() } },
      { upsert: true }
    );
  };

  const admin = await User.findOne({ role: USER_ROLES.ADMIN, isActive: true });
  if (!admin) {
    throw new Error('No active admin user found. Run `npm run bootstrap` first — the catalog is admin-owned.');
  }
  const owner = { createdBy: admin._id, updatedBy: admin._id };
  const opts = (counter) => ({ dryRun, counter });

  const cache = new Map();
  const cached = async (key, create) => {
    if (!cache.has(key)) cache.set(key, await create());
    return cache.get(key);
  };

  for (const product of products) {
    try {
      const productName = text(product.productName);
      const sku = text(product.sku);

      const category = await cached(`c::${normalizeName(product.category)}`, () =>
        findOrCreate(
          CatalogCategory,
          { normalizedName: normalizeName(product.category), parentId: null },
          { name: text(product.category), parentId: null, ancestors: [], level: 0, path: [], isLeaf: false, isActive: true, ...owner },
          opts(stats.categories)
        )
      );
      const subcategory = await cached(`s::${category._id}::${normalizeName(product.subcategory)}`, () =>
        category._id
          ? findOrCreate(
              CatalogSubcategory,
              { categoryId: category._id, normalizedName: normalizeName(product.subcategory) },
              { categoryId: category._id, name: text(product.subcategory), isActive: true, ...owner },
              opts(stats.subcategories)
            )
          : (stats.subcategories.created += 1, { _id: null, name: text(product.subcategory) })
      );
      const productType = await cached(
        `t::${subcategory._id}::${normalizeName(product.subcategory)}::${normalizeName(product.productType)}`,
        () =>
          subcategory._id
            ? findOrCreate(
                ProductType,
                { categoryId: category._id, subcategoryId: subcategory._id, normalizedName: normalizeName(product.productType) },
                { name: text(product.productType), categoryId: category._id, subcategoryId: subcategory._id, isActive: true, ...owner },
                opts(stats.productTypes)
              )
            : (stats.productTypes.created += 1, { _id: null, name: text(product.productType) })
      );
      const brand = text(product.brand)
        ? await cached(`b::${normalizeName(product.brand)}`, () =>
            findOrCreate(
              Brand,
              { normalizedName: normalizeName(product.brand) },
              { name: text(product.brand), isActive: true, ...owner },
              opts(stats.brands)
            )
          )
        : null;

      const unitValue = Number(product.unit.value) || 1;
      const unit = {
        type: product.unit.type,
        value: unitValue,
        label: text(product.unit.label) || `${unitValue} ${product.unit.type}`,
      };
      const duplicateKey = buildDuplicateKey({
        brandName: brand?.name,
        productName,
        unitType: unit.type,
        unitValue: unit.value,
        subcategoryId: subcategory._id,
        sku,
      });

      const existing = await MasterProduct.exists({
        $or: [{ 'identifiers.sku': sku }, { duplicateKey }],
      });
      if (existing) {
        stats.products.existing += 1;
        await markSeeded(product, 'already_present');
        continue;
      }

      const { price, mrp } = resolvePricing(product);
      const isPriced = Boolean(price);
      const variantCount = (product.variants || []).length;

      stats.products.created += 1;
      stats.products[isPriced ? 'live' : 'held'] += 1;
      stats.variants.created += variantCount;
      if (dryRun) continue;

      const terms = buildTerms(product);
      const fields = {
        productName,
        categoryId: category._id,
        subcategoryId: subcategory._id,
        productTypeId: productType._id,
        brandId: brand?._id,
        categoryPath: [...(category.ancestors || []), category._id],
        attributes: Object.fromEntries(
          Object.entries({
            ...(product.attributes || {}),
            ...buildAttributes(product),
            'Source ID': product.sourceId,
            'Source Catalogue': product.sourceFile,
          }).filter(([, value]) => text(value))
        ),
        productImage: await buildImages(dataDir, product),
        description: text(product.description).slice(0, 1000),
        unit,
        pricing: { defaultPrice: price || 0, currency: 'INR', taxInclusive: true, mrp: mrp || 0 },
        identifiers: { sku },
        tags: dedupe([...(terms.tags || []), brand?.name, productType.name, subcategory.name]),
        aliases: dedupe([sku, product.sourceId, ...(product.aliases || [])]),
        searchKeywords: dedupe([
          ...(terms.keywords || []),
          brand?.name,
          productType.name,
          ...(product.aliases || []),
          ...(product.variants || []).map((variant) => variant.name),
          ...productName.split(/\s+/),
        ]),
        duplicateKey,
        catalogQuality: {
          status: isPriced ? 'approved' : 'needs_fix',
          notes: isPriced
            ? `Imported from ${product.sourceFile} (${product.sourceId}).`
            : `No price in ${product.sourceFile} (${product.sourceId}) — held back from the shop catalog until one is set.`,
        },
        isActive: isPriced,
        ...owner,
      };

      let masterProduct;
      try {
        const slug = await generateUniqueSlug(MasterProduct, `${brand ? `${brand.name} ` : ''}${productName}`);
        masterProduct = await MasterProduct.create({ ...fields, slug });
      } catch (error) {
        // Another instance created it between our check and insert.
        if (!isDuplicateKeyError(error)) throw error;
        stats.products.created -= 1;
        stats.products[isPriced ? 'live' : 'held'] -= 1;
        stats.variants.created -= variantCount;
        stats.products.existing += 1;
        await markSeeded(product, 'already_present');
        continue;
      }

      try {
        await createVariants(masterProduct, product, owner);
      } catch (error) {
        // Without its variants the product is incomplete, and a later boot would
        // see the SKU and skip it — so undo it and let the next boot retry.
        await ProductVariant.deleteMany({ masterProductId: masterProduct._id });
        await MasterProduct.deleteOne({ _id: masterProduct._id });
        stats.products.created -= 1;
        stats.products[isPriced ? 'live' : 'held'] -= 1;
        stats.variants.created -= variantCount;
        throw error;
      }
      await markSeeded(product, 'created');
    } catch (error) {
      stats.failures.push({ sourceId: product.sourceId, message: error.message });
    }
  }

  const p = stats.products;
  log(
    `[${label}] ${dryRun ? 'would create' : 'created'} ${p.created} product(s) ` +
      `(${p.live} live, ${p.held} held back without a price), ${p.existing} already present; ` +
      `new: ${stats.categories.created} category, ${stats.subcategories.created} subcategories, ` +
      `${stats.productTypes.created} product types, ${stats.brands.created} brands, ` +
      `${stats.variants.created} variants`
  );
  stats.failures.forEach((f) => log(`[${label}]   ${f.sourceId} failed: ${f.message}`));

  return stats;
};

export default seedCatalogFolder;
