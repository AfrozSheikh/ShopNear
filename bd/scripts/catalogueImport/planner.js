/**
 * Decides, read-only, what would happen to each merged product: create, update,
 * skip as duplicate, or send to review. Used identically by --dry-run and
 * --confirm-production (the writer only executes READY_FOR_IMPORT plans).
 */
import mongoose from 'mongoose';
import { validationResult } from 'express-validator';
import Brand from '../../src/models/catalog/Brand.js';
import CatalogCategory from '../../src/models/catalog/CatalogCategory.js';
import CatalogSubcategory from '../../src/models/catalog/CatalogSubcategory.js';
import MasterProduct from '../../src/models/catalog/MasterProduct.js';
import ProductVariant from '../../src/models/catalog/ProductVariant.js';
import catalogAdminService, { buildVariantDuplicateKey } from '../../src/services/catalog/catalogAdminService.js';
import { masterProductCreateValidation } from '../../src/middleware/catalogValidation.js';
import { buildDuplicateKey, escapeRegex, normalizeName } from '../../src/utils/catalog.js';
import { MAX_PRODUCT_DOC_BYTES, REVIEW_REASONS, STATUS, SYSTEM_UNIT } from './config.js';
import { dataUrlLength, hashDataUrl } from './imageProcessor.js';

const { BSON } = mongoose.mongo;
const PLACEHOLDER_ID = '000000000000000000000000';
const GALLERY_ENTRY_OVERHEAD = 128; // BSON keys, alt text, sortOrder, _id
const DOC_OVERHEAD = 512; // timestamps, _id, __v, defaults

const unique = (values) => [...new Set(values)];

const truncate = (text, max) => {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 40))}…`;
};

const sourceNote = (sources) => {
  const byFile = new Map();
  for (const { sourcePdf, pageNumber } of sources) {
    if (!byFile.has(sourcePdf)) byFile.set(sourcePdf, new Set());
    byFile.get(sourcePdf).add(pageNumber);
  }
  return `Imported from catalogue: ${[...byFile].map(([f, p]) => `${f} p.${[...p].sort((a, b) => a - b).join(',')}`).join('; ')}`;
};

/** Picks the price: explicit "Price" > "MRP" > unlabelled ₹ amount. Never derives one. */
export const resolvePrice = (prices) => {
  const explicit = unique(prices.price);
  const mrp = unique(prices.mrp);
  const currency = unique(prices.currency);
  const problems = [];

  if (explicit.length > 1) problems.push(`multiple prices: ${explicit.join(', ')}`);
  if (mrp.length > 1) problems.push(`multiple MRPs: ${mrp.join(', ')}`);
  const defaultPrice = explicit[0] ?? mrp[0] ?? (currency.length === 1 ? currency[0] : undefined);
  if (defaultPrice === undefined && currency.length > 1) problems.push(`multiple unlabelled amounts: ${currency.join(', ')}`);
  const mrpValue = mrp.length === 1 ? mrp[0] : undefined;
  if (defaultPrice !== undefined && mrpValue !== undefined && mrpValue < defaultPrice) {
    problems.push(`MRP ${mrpValue} is below price ${defaultPrice}`);
  }

  return {
    defaultPrice,
    mrp: mrpValue,
    priceSource: explicit.length ? 'price' : mrp.length ? 'mrp' : currency.length === 1 ? 'unlabelled_currency_amount' : null,
    problems,
  };
};

const buildAttributes = (product) => {
  const attributes = {};
  for (const [key, spec] of Object.entries(product.specs)) {
    if (key === 'sku' || key === 'barcode') continue;
    attributes[key] = spec.value;
  }
  if (product.modelNumber) attributes['model-number'] = product.modelNumber;
  if (product.productCode) attributes['product-code'] = product.productCode;
  if (product.colours.length === 1) attributes.colour = product.colours[0];
  if (product.colours.length > 1) attributes['available-colours'] = product.colours;
  if (product.features.length) attributes.features = product.features;
  return attributes;
};

const runValidation = async (payload) => {
  const req = { body: { ...payload } };
  for (const chain of masterProductCreateValidation) await chain.run(req);
  const result = validationResult(req);
  return result.isEmpty() ? [] : result.array().map((e) => `${e.path}: ${e.msg}`);
};

/**
 * Same-name products with different model numbers would share one duplicateKey
 * (brand::name::unit) and be merged into one MasterProduct. The documented rule:
 * append the printed model/code to the name — "<name> (<model>)" — only for them.
 */
export const disambiguateNames = (products) => {
  const groups = new Map();
  for (const product of products) {
    if (!product.productName) continue;
    const key = `${normalizeName(product.brandName || '')}::${normalizeName(product.productName)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(product);
  }
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    for (const product of group) {
      const code = product.modelNumber || product.productCode;
      if (code) {
        product.catalogueName = product.productName;
        product.productName = `${product.productName} (${code})`;
        product.nameDisambiguated = true;
      } else {
        product.duplicateNameConflict = true;
      }
    }
  }
};

export class Planner {
  constructor({ offline, user }) {
    this.offline = offline;
    this.user = user;
    this.cache = new Map();
  }

  async #cached(key, fn) {
    if (!this.cache.has(key)) this.cache.set(key, await fn());
    return this.cache.get(key);
  }

  async #findSubcategoriesNamed(name) {
    const base = normalizeName(name);
    const forms = unique([base, base.replace(/s$/, ''), `${base}s`]);
    return this.#cached(`subs:${base}`, () =>
      CatalogSubcategory.find({ normalizedName: { $in: forms } }).populate('categoryId', 'name isActive').lean()
    );
  }

  /** Resolves brand/category/subcategory to existing records or planned creations. */
  async resolveRefs(product, reasons) {
    const refs = { brand: null, category: null, subcategory: null, categorySource: product.categorySource };
    let { categoryName, subcategoryName } = product;

    if (!this.offline && (!categoryName || !subcategoryName)) {
      const lookupName = subcategoryName || product.sectionHeading;
      if (lookupName) {
        const matches = (await this.#findSubcategoriesNamed(lookupName)).filter(
          (s) => !categoryName || normalizeName(s.categoryId?.name) === normalizeName(categoryName)
        );
        if (matches.length === 1) {
          subcategoryName = matches[0].name;
          categoryName = matches[0].categoryId?.name;
          refs.categorySource = 'existing_subcategory_matching_heading';
        }
      }
    }

    if (product.brandName) {
      const doc = this.offline ? null : await this.#cached(`brand:${normalizeName(product.brandName)}`, () =>
        Brand.findOne({ normalizedName: normalizeName(product.brandName) }).lean());
      if (doc && !doc.isActive) reasons.push({ code: REVIEW_REASONS.MISSING_BRAND, detail: `Brand "${doc.name}" exists but is inactive` });
      refs.brand = { name: doc?.name || product.brandName, id: doc?._id || null, action: this.offline ? 'unchecked' : doc ? 'existing' : 'create' };
    }

    if (categoryName) {
      const doc = this.offline ? null : await this.#cached(`cat:${normalizeName(categoryName)}`, () =>
        CatalogCategory.findOne({ normalizedName: normalizeName(categoryName), parentId: null }).lean());
      if (doc && !doc.isActive) reasons.push({ code: REVIEW_REASONS.MISSING_CATEGORY, detail: `Category "${doc.name}" exists but is inactive` });
      refs.category = { name: doc?.name || categoryName, id: doc?._id || null, action: this.offline ? 'unchecked' : doc ? 'existing' : 'create' };
    }

    if (subcategoryName && refs.category) {
      const doc = this.offline || !refs.category.id ? null : await this.#cached(
        `sub:${refs.category.id}:${normalizeName(subcategoryName)}`,
        () => CatalogSubcategory.findOne({ categoryId: refs.category.id, normalizedName: normalizeName(subcategoryName) }).lean()
      );
      if (doc && !doc.isActive) reasons.push({ code: REVIEW_REASONS.MISSING_CATEGORY, detail: `Subcategory "${doc.name}" exists but is inactive` });
      refs.subcategory = { name: doc?.name || subcategoryName, id: doc?._id || null, action: this.offline ? 'unchecked' : doc ? 'existing' : 'create' };
    }

    // Only the operator's manifest may cause new categories to be created.
    if ((refs.category?.action === 'create' || refs.subcategory?.action === 'create') && product.categorySource !== 'manifest') {
      refs.category = null;
      refs.subcategory = null;
    }
    return refs;
  }

  async findExisting(product, identifiers, refs) {
    if (this.offline) return { existing: null, matchedBy: null };
    const duplicateKey = buildDuplicateKey({
      brandName: refs.brand?.name,
      productName: product.productName || '',
      unitType: SYSTEM_UNIT.unitType,
      unitValue: SYSTEM_UNIT.unitValue,
    });

    // Existing import rules: SKU → barcode → duplicateKey.
    const existing = await catalogAdminService.findMasterProductForImport({
      sku: identifiers.sku,
      barcode: identifiers.barcode,
      duplicateKey: product.productName ? duplicateKey : undefined,
    });
    if (existing) {
      const matchedBy =
        identifiers.sku && existing.identifiers?.sku === identifiers.sku ? 'sku'
          : identifiers.barcode && existing.identifiers?.barcode === identifiers.barcode ? 'barcode'
            : 'duplicateKey';
      return { existing, matchedBy, duplicateKey };
    }

    // Additional guard: same brand + printed model/code, even if the name changed.
    const code = product.modelNumber || product.productCode;
    if (code && refs.brand?.id) {
      const exact = new RegExp(`^${escapeRegex(code)}$`, 'i');
      const byModel = await MasterProduct.findOne({
        brandId: refs.brand.id,
        $or: [{ 'attributes.model-number': exact }, { 'attributes.product-code': exact }],
      });
      if (byModel) return { existing: byModel, matchedBy: 'brand+model', duplicateKey };
    }
    return { existing: null, matchedBy: null, duplicateKey };
  }

  /** Fits images under MAX_PRODUCT_DOC_BYTES; returns selected + omitted. */
  static fitImages({ baseBytes, images, needPrimary, altLength }) {
    let total = baseBytes;
    const selected = [];
    const omitted = [];
    images.forEach((image, index) => {
      let cost = dataUrlLength(image.galleryBytes) + altLength + GALLERY_ENTRY_OVERHEAD;
      const asPrimary = needPrimary && selected.length === 0;
      if (asPrimary) cost += dataUrlLength(image.primaryBytes) + 32;
      if (total + cost <= MAX_PRODUCT_DOC_BYTES) {
        selected.push({ ...image, asPrimary, order: index });
        total += cost;
      } else {
        omitted.push(image);
      }
    });
    return { selected, omitted, estimatedBytes: total };
  }

  async plan(product) {
    const reasons = [];
    const warnings = [];
    const refs = await this.resolveRefs(product, reasons);
    const identifiers = {
      sku: product.specs.sku?.value,
      barcode: product.specs.barcode?.value,
    };
    const attributes = buildAttributes(product);
    const price = resolvePrice(product.prices);
    const images = [...product.images].sort((a, b) => b.area - a.area);
    const { existing, matchedBy, duplicateKey } = await this.findExisting(product, identifiers, refs);

    const plan = {
      status: null,
      action: null,
      reasons,
      warnings,
      productName: product.productName,
      catalogueName: product.catalogueName || product.productName,
      modelNumber: product.modelNumber,
      productCode: product.productCode,
      brand: refs.brand,
      category: refs.category,
      subcategory: refs.subcategory,
      categorySource: refs.categorySource,
      sectionHeading: product.sectionHeading,
      sources: product.sources,
      duplicateCandidatesMerged: product.duplicateCandidates,
      attributes,
      identifiers,
      price,
      rawPrices: product.prices,
      allImages: images,
      aliases: product.aliases,
      description: product.descriptionLines.length ? truncate(product.descriptionLines.join(' '), 1000) : undefined,
      variants: product.colours.length > 1 ? product.colours.map((colour) => ({ variantName: colour, attributes: { colour } })) : [],
      images: { selected: [], omitted: [] },
      estimatedDocBytes: null,
      existingProductId: existing?._id || null,
      matchedBy,
      duplicateKey,
      qualityNotes: sourceNote(product.sources),
    };

    const conflictEntries = Object.entries(product.conflicts);
    if (conflictEntries.length) {
      reasons.push({
        code: REVIEW_REASONS.CONFLICTING_SPECIFICATIONS,
        detail: conflictEntries.map(([k, v]) => `${k}: ${v.join(' | ')}`).join('; '),
      });
    }
    if (product.duplicateNameConflict) {
      reasons.push({ code: REVIEW_REASONS.REQUIRED_FIELD_MISSING, detail: 'Several products share this name and this one has no model number to tell them apart' });
    }

    if (existing) {
      await this.#planUpdate(plan, product, existing, images);
    } else {
      await this.#planCreate(plan, product, images);
    }

    if (reasons.length) plan.status = STATUS.REVIEW_REQUIRED;
    else if (existing && !plan.action) plan.status = STATUS.SKIPPED_DUPLICATE;
    else plan.status = STATUS.READY_FOR_IMPORT;
    if (plan.status === STATUS.REVIEW_REQUIRED) plan.action = null;
    return plan;
  }

  async #planCreate(plan, product, images) {
    const { reasons } = plan;
    if (!product.productName) reasons.push({ code: REVIEW_REASONS.REQUIRED_FIELD_MISSING, detail: 'productName not found in catalogue' });
    if (!plan.brand) reasons.push({ code: REVIEW_REASONS.MISSING_BRAND, detail: 'No brand printed on the page and none set in catalogue-manifest.json' });
    if (!plan.category || !plan.subcategory) {
      reasons.push({
        code: REVIEW_REASONS.MISSING_CATEGORY,
        detail: `No category/subcategory resolved (section heading: ${product.sectionHeading ? `"${product.sectionHeading}"` : 'none'})`,
      });
    }
    if (plan.price.problems.length) reasons.push({ code: REVIEW_REASONS.PRICE_AMBIGUOUS, detail: plan.price.problems.join('; ') });
    else if (plan.price.defaultPrice === undefined) reasons.push({ code: REVIEW_REASONS.MISSING_REQUIRED_PRICE, detail: 'No price or MRP printed for this product' });

    const payload = {
      productName: product.productName || '',
      categoryId: plan.category?.id?.toString() || PLACEHOLDER_ID,
      subcategoryId: plan.subcategory?.id?.toString() || PLACEHOLDER_ID,
      brandId: plan.brand?.id?.toString() || (plan.brand ? PLACEHOLDER_ID : undefined),
      description: plan.description,
      ...SYSTEM_UNIT,
      defaultPrice: plan.price.defaultPrice ?? 0,
      mrp: plan.price.mrp,
      sku: plan.identifiers.sku,
      barcode: plan.identifiers.barcode,
      attributes: plan.attributes,
      qualityNotes: plan.qualityNotes,
    };
    const validationErrors = await runValidation(payload);
    if (validationErrors.length) reasons.push({ code: REVIEW_REASONS.VALIDATION_FAILED, detail: validationErrors.join('; ') });

    const baseBytes = BSON.calculateObjectSize({
      ...payload,
      normalizedName: normalizeName(payload.productName),
      slug: normalizeName(payload.productName),
      categoryPath: [new mongoose.Types.ObjectId()],
      aliases: plan.aliases,
      searchKeywords: [product.modelNumber, product.productCode, plan.identifiers.sku, plan.identifiers.barcode].filter(Boolean),
      duplicateKey: plan.duplicateKey || '',
      unit: { type: SYSTEM_UNIT.unitType, value: SYSTEM_UNIT.unitValue, label: SYSTEM_UNIT.unitLabel },
      pricing: { defaultPrice: payload.defaultPrice, currency: 'INR', taxInclusive: true, mrp: payload.mrp ?? payload.defaultPrice },
      catalogQuality: { status: 'approved', notes: plan.qualityNotes },
      createdBy: new mongoose.Types.ObjectId(),
      updatedBy: new mongoose.Types.ObjectId(),
    }) + DOC_OVERHEAD;

    const fit = Planner.fitImages({ baseBytes, images, needPrimary: true, altLength: payload.productName.length });
    plan.images = fit;
    plan.estimatedDocBytes = fit.estimatedBytes;
    plan.action = 'create';
    plan.createPayload = payload;
  }

  async #planUpdate(plan, product, existing, images) {
    const existingAttributes = existing.attributes instanceof Map ? Object.fromEntries(existing.attributes) : existing.attributes || {};

    const existingCode = existingAttributes['model-number'] || existingAttributes['product-code'];
    const ourCode = product.modelNumber || product.productCode;
    if (existingCode && ourCode && normalizeName(existingCode).replace(/\s+/g, '') !== normalizeName(ourCode).replace(/\s+/g, '')) {
      plan.reasons.push({
        code: REVIEW_REASONS.EXISTING_PRODUCT_CONFLICT,
        detail: `Matched existing product ${existing._id} by ${plan.matchedBy}, but its model is "${existingCode}" and the catalogue says "${ourCode}"`,
      });
      return;
    }

    // Never overwrite admin-maintained values; only add what is missing.
    const newAttributes = {};
    for (const [key, value] of Object.entries(plan.attributes)) {
      if (existingAttributes[key] === undefined) newAttributes[key] = value;
      else if (JSON.stringify(existingAttributes[key]) !== JSON.stringify(value)) {
        plan.warnings.push(`attribute "${key}" differs from existing value (kept existing): ${JSON.stringify(existingAttributes[key])} vs ${JSON.stringify(value)}`);
      }
    }
    if (plan.price.defaultPrice !== undefined && plan.price.defaultPrice !== existing.pricing?.defaultPrice) {
      plan.warnings.push(`catalogue price ${plan.price.defaultPrice} differs from existing price ${existing.pricing?.defaultPrice} (kept existing)`);
    }

    const existingGallery = existing.productImage?.gallery || [];
    const existingHashes = new Set(
      [existing.productImage?.primaryUrl, ...existingGallery.map((g) => g.url)].map(hashDataUrl).filter(Boolean)
    );
    const newImages = images.filter((img) => !existingHashes.has(img.hash));

    const existingVariants = await ProductVariant.find({ masterProductId: existing._id }).select('duplicateKey').lean();
    const variantKeys = new Set(existingVariants.map((v) => v.duplicateKey));
    plan.variants = plan.variants.filter((v) => !variantKeys.has(buildVariantDuplicateKey(existing._id, v.variantName, v.attributes)));

    const existingDoc = existing.toObject({ flattenMaps: true });
    const baseBytes = BSON.calculateObjectSize(existingDoc) + BSON.calculateObjectSize({ a: newAttributes }) + DOC_OVERHEAD;
    const fit = Planner.fitImages({
      baseBytes,
      images: newImages,
      needPrimary: !existing.productImage?.primaryUrl,
      altLength: existing.productName.length,
    });
    plan.images = fit;
    plan.estimatedDocBytes = fit.estimatedBytes;
    plan.existingProductName = existing.productName;
    plan.newAttributes = newAttributes;

    if (Object.keys(newAttributes).length || fit.selected.length || plan.variants.length) {
      plan.action = 'update';
    }
  }
}
