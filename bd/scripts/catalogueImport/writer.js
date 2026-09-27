/**
 * Executes READY_FOR_IMPORT plans. Only reachable with --confirm-production.
 * All writes go through the existing catalogAdminService so its validation,
 * duplicate checks, slug generation and audit logging apply unchanged.
 */
import fs from 'fs/promises';
import Brand from '../../src/models/catalog/Brand.js';
import CatalogCategory from '../../src/models/catalog/CatalogCategory.js';
import CatalogSubcategory from '../../src/models/catalog/CatalogSubcategory.js';
import MasterProduct from '../../src/models/catalog/MasterProduct.js';
import catalogAdminService from '../../src/services/catalog/catalogAdminService.js';
import { imageToBase64 } from '../../src/middleware/upload.js';
import { normalizeName } from '../../src/utils/catalog.js';
import { MONGO_DOC_LIMIT_BYTES } from './config.js';

const readDataUrl = async (filePath) => imageToBase64(await fs.readFile(filePath), 'image/jpeg');

export class Writer {
  constructor({ user, log }) {
    this.user = user;
    this.log = log;
    this.refCache = new Map();
    this.created = { brands: [], categories: [], subcategories: [] };
  }

  async #ensure(cacheKey, find, create, bucket) {
    if (this.refCache.has(cacheKey)) return this.refCache.get(cacheKey);
    let doc = await find();
    if (!doc) {
      doc = await create();
      this.created[bucket].push({ id: doc._id, name: doc.name });
      this.log(`    created ${{ brands: 'brand', categories: 'category', subcategories: 'subcategory' }[bucket]} "${doc.name}"`);
    }
    this.refCache.set(cacheKey, doc._id);
    return doc._id;
  }

  async ensureRefs(plan) {
    const brandId = plan.brand
      ? await this.#ensure(
        `brand:${normalizeName(plan.brand.name)}`,
        () => Brand.findOne({ normalizedName: normalizeName(plan.brand.name) }),
        () => catalogAdminService.createBrand({ name: plan.brand.name }, this.user),
        'brands'
      )
      : undefined;
    const categoryId = await this.#ensure(
      `cat:${normalizeName(plan.category.name)}`,
      () => CatalogCategory.findOne({ normalizedName: normalizeName(plan.category.name), parentId: null }),
      () => catalogAdminService.createCategory({ name: plan.category.name }, this.user),
      'categories'
    );
    const subcategoryId = await this.#ensure(
      `sub:${categoryId}:${normalizeName(plan.subcategory.name)}`,
      () => CatalogSubcategory.findOne({ categoryId, normalizedName: normalizeName(plan.subcategory.name) }),
      () => catalogAdminService.createSubcategory({ categoryId, name: plan.subcategory.name }, this.user),
      'subcategories'
    );
    return { brandId, categoryId, subcategoryId };
  }

  async #createVariants(masterProductId, variants) {
    const created = [];
    for (const variant of variants) {
      const doc = await catalogAdminService.createProductVariant({ masterProductId, ...variant }, this.user);
      created.push(doc._id);
    }
    return created;
  }

  async #assertStoredSize(productId) {
    let size = null;
    try {
      [{ size } = {}] = await MasterProduct.aggregate([
        { $match: { _id: productId } },
        { $project: { size: { $bsonSize: '$$ROOT' } } },
      ]);
    } catch {
      return null; // $bsonSize needs MongoDB ≥4.4 (not available on e.g. DocumentDB)
    }
    if (size && size > MONGO_DOC_LIMIT_BYTES / 2) {
      this.log(`    WARNING: stored document ${productId} is ${size} bytes (over half the 16 MiB limit)`);
    }
    return size;
  }

  async create(plan) {
    const { brandId, categoryId, subcategoryId } = await this.ensureRefs(plan);
    const gallery = [];
    let primaryImageUrl;
    for (const image of plan.images.selected) {
      gallery.push(await readDataUrl(image.galleryPath));
      if (image.asPrimary) primaryImageUrl = await readDataUrl(image.primaryPath);
    }

    const product = await catalogAdminService.createMasterProduct(
      {
        ...plan.createPayload,
        brandId,
        categoryId,
        subcategoryId,
        aliases: plan.aliases,
        searchKeywords: [plan.modelNumber, plan.productCode].filter(Boolean),
        galleryUrls: gallery,
        primaryImageUrl,
      },
      this.user
    );
    const variantIds = await this.#createVariants(product._id, plan.variants);
    const storedBytes = await this.#assertStoredSize(product._id);
    return { productId: product._id, variantIds, storedBytes };
  }

  async update(plan) {
    const existing = await MasterProduct.findById(plan.existingProductId);
    const existingAttributes = existing.attributes instanceof Map ? Object.fromEntries(existing.attributes) : existing.attributes || {};
    const payload = {};

    if (Object.keys(plan.newAttributes).length) {
      payload.attributes = { ...existingAttributes, ...plan.newAttributes };
    }
    if (plan.images.selected.length) {
      const gallery = (existing.productImage?.gallery || [])
        .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
        .map((g) => g.url);
      for (const image of plan.images.selected) {
        gallery.push(await readDataUrl(image.galleryPath));
        if (image.asPrimary) payload.primaryImageUrl = await readDataUrl(image.primaryPath);
      }
      payload.galleryUrls = gallery;
    }

    if (Object.keys(payload).length) {
      await catalogAdminService.updateMasterProduct(existing._id, payload, this.user);
    }
    const variantIds = await this.#createVariants(existing._id, plan.variants);
    const storedBytes = await this.#assertStoredSize(existing._id);
    return { productId: existing._id, variantIds, storedBytes };
  }
}
