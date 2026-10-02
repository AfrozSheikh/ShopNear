import AuditLog from '../../models/AuditLog.js';
import CatalogCategory from '../../models/catalog/CatalogCategory.js';
import CatalogSubcategory from '../../models/catalog/CatalogSubcategory.js';
import Brand from '../../models/catalog/Brand.js';
import AttributeDefinition from '../../models/catalog/AttributeDefinition.js';
import MasterProduct from '../../models/catalog/MasterProduct.js';
import ProductType from '../../models/catalog/ProductType.js';
import ProductVariant from '../../models/catalog/ProductVariant.js';
import ShopInventory from '../../models/inventory/ShopInventory.js';
import AppError from '../../utils/AppError.js';
import {
  buildDuplicateKey,
  escapeRegex,
  generateUniqueSlug,
  normalizeName,
  parsePagination,
  parseStringArray,
} from '../../utils/catalog.js';
import { AUDIT_ACTIONS } from '../../config/constants.js';
import { PRICE_MODES } from '../../config/catalogConstants.js';
import productProjectionService from '../projections/productProjectionService.js';

// Master product images are stored inline as base64 data URLs. Copying them
// into every audit entry (twice on an update: before and after) made each save
// write several megabytes of history, so audit entries keep a short marker.
const withoutInlineImages = (value) => {
  if (typeof value === 'string') {
    return value.startsWith('data:')
      ? `[inline image, ~${Math.round((value.length * 3) / 4 / 1024)} KB]`
      : value;
  }
  if (Array.isArray(value)) return value.map(withoutInlineImages);
  if (value && typeof value === 'object' && value.constructor === Object) {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, withoutInlineImages(entry)])
    );
  }
  return value;
};

const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

// Two master products are the same catalog record only when brand, name, unit,
// subcategory and SKU all match. Matching on the fields (instead of the stored
// duplicateKey string) keeps the check working for records saved before the key
// format included subcategory and SKU.
const buildMasterProductDuplicateFilter = ({
  brandId,
  productName,
  unitType,
  unitValue,
  subcategoryId,
  sku,
}) => {
  const normalizedSku = String(sku ?? '').trim();
  const numericUnitValue = Number(unitValue);

  return {
    normalizedName: normalizeName(productName),
    'unit.type': unitType,
    'unit.value': Number.isFinite(numericUnitValue) ? numericUnitValue : unitValue,
    subcategoryId,
    brandId: brandId || null,
    'identifiers.sku': normalizedSku || { $in: [null, ''] },
  };
};

const duplicateMasterProductError = (duplicate) => {
  const sku = duplicate.identifiers?.sku;
  const qualifier = sku ? `SKU "${sku}"` : 'no SKU';

  return new AppError(
    `"${duplicate.productName}" already exists in this subcategory with the same unit and ${qualifier}. ` +
      'Edit that product, or give this one its own SKU (or a different unit) to keep it as a separate catalog record.',
    409
  );
};

const rethrowMasterProductWriteError = (error) => {
  if (error?.code !== 11000) {
    throw error;
  }

  const field = Object.keys(error.keyValue || {})[0];

  if (field === 'identifiers.sku') {
    throw new AppError(
      `SKU "${error.keyValue[field]}" is already used by another master product. Every master product needs its own SKU.`,
      409
    );
  }

  if (field === 'identifiers.barcode') {
    throw new AppError(
      `Barcode "${error.keyValue[field]}" is already used by another master product.`,
      409
    );
  }

  if (field === 'duplicateKey') {
    throw new AppError(
      'A matching master product already exists. Edit that product, or give this one its own SKU (or a different unit) to keep it as a separate catalog record.',
      409
    );
  }

  throw error;
};

const buildImageField = (url, alt) => {
  if (!url) {
    return undefined;
  }

  return {
    url,
    alt: alt || '',
  };
};

const dedupeStrings = (values = []) => {
  const seen = new Set();

  return values.filter((value) => {
    const normalized = normalizeName(value);
    if (!normalized || seen.has(normalized)) {
      return false;
    }

    seen.add(normalized);
    return true;
  });
};

const buildPaginationResult = (page, limit, total) => ({
  page,
  limit,
  total,
  pages: Math.ceil(total / limit) || 1,
});

const isBlankNumber = (value) =>
  value === undefined ||
  value === null ||
  value === '' ||
  value === 'null' ||
  (typeof value === 'number' && Number.isNaN(value));

// Form/multipart bodies send numbers as strings, and a left-blank optional
// field arrives as '' (or NaN after express-validator's toFloat). Convert the
// numeric master-product fields once so '' never reaches a price comparison or
// gets saved as NaN. A blank field is dropped; `blankNumericFields` reports
// which ones were sent blank so update can treat a cleared MRP as "same as
// default price", exactly like create does.
const MASTER_PRODUCT_NUMERIC_FIELDS = ['defaultPrice', 'mrp', 'unitValue'];
const normalizeMasterProductNumbers = (payload = {}) => {
  const normalized = { ...payload };
  const blankNumericFields = new Set();
  for (const field of MASTER_PRODUCT_NUMERIC_FIELDS) {
    if (!hasOwn(normalized, field)) continue;
    if (isBlankNumber(normalized[field])) {
      blankNumericFields.add(field);
      delete normalized[field];
      continue;
    }
    const numeric = Number(normalized[field]);
    if (Number.isNaN(numeric)) {
      throw new AppError(`${field} must be a number`, 400);
    }
    normalized[field] = numeric;
  }
  return { normalized, blankNumericFields };
};

const assertPriceRange = (defaultPrice, mrp) => {
  if (mrp !== undefined && mrp !== null && mrp < defaultPrice) {
    throw new AppError('MRP cannot be less than default price', 400);
  }
};

const parseJsonObject = (value, fieldName = 'JSON field') => {
  if (value === undefined || value === null || value === '') {
    return {};
  }

  if (typeof value === 'object' && !Array.isArray(value)) {
    return value;
  }

  try {
    const parsed = JSON.parse(value);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Expected object');
    }

    return parsed;
  } catch (error) {
    throw new AppError(`${fieldName} must be a valid JSON object`, 400);
  }
};

const valueOrFallback = (value, fallback) =>
  value === undefined ||
  value === null ||
  value === '' ||
  (typeof value === 'number' && Number.isNaN(value))
    ? fallback
    : value;

export const buildVariantDuplicateKey = (masterProductId, variantName, attributes = {}) =>
  [
    String(masterProductId),
    normalizeName(variantName),
    Object.keys(attributes)
      .sort()
      .map((key) => `${normalizeName(key)}:${normalizeName(String(attributes[key]))}`)
      .join('|'),
  ].join('::');

class CatalogAdminService {
  async listCategories(query = {}) {
    const { page, limit, skip } = parsePagination(query);
    const filter = { parentId: null };

    if (query.isActive !== undefined) {
      filter.isActive = query.isActive;
    }

    if (query.search) {
      const regex = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [{ name: regex }, { slug: regex }];
    }

    const [categories, total] = await Promise.all([
      CatalogCategory.find(filter)
        .sort({ sortOrder: 1, name: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      CatalogCategory.countDocuments(filter),
    ]);

    return {
      categories,
      pagination: buildPaginationResult(page, limit, total),
    };
  }

  async createCategory(payload, user) {
    if (payload.parentId) {
      throw new AppError(
        'Nested categories are not allowed. Create a subcategory instead.',
        400
      );
    }

    const normalizedName = normalizeName(payload.name);
    const parentId = null;
    const existing = await CatalogCategory.findOne({ normalizedName, parentId });
    if (existing) {
      throw new AppError('Category with this name already exists', 409);
    }

    const slug = await generateUniqueSlug(
      CatalogCategory,
      payload.slug || payload.name,
      { extraFilter: { parentId } }
    );

    const category = await CatalogCategory.create({
      parentId,
      ancestors: [],
      level: 0,
      path: [],
      name: payload.name.trim(),
      normalizedName,
      slug,
      image: buildImageField(payload.imageUrl, payload.imageAlt || payload.name),
      description: payload.description?.trim(),
      sortOrder: payload.sortOrder ?? 0,
      createdBy: user._id,
      updatedBy: user._id,
    });

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.CREATE,
      entityType: 'CatalogCategory',
      entityId: category._id,
      changes: { after: category.toObject() },
      metadata: { method: 'createCategory' },
      description: `Created catalog category ${category.name}`,
    });

    return category;
  }

  async getCategoryById(categoryId) {
    const category = await CatalogCategory.findById(categoryId)
      .populate('parentId', 'name slug level isActive')
      .lean();
    if (!category) {
      throw new AppError('Category not found', 404);
    }

    return category;
  }

  async updateCategory(categoryId, payload, user) {
    const category = await CatalogCategory.findById(categoryId);
    if (!category) {
      throw new AppError('Category not found', 404);
    }

    const before = category.toObject();

    const hasParentChange = hasOwn(payload, 'parentId');
    const nextParentId = hasParentChange ? (payload.parentId || null) : category.parentId;

    if (nextParentId) {
      throw new AppError(
        'Nested categories are not allowed. Create a subcategory instead.',
        400
      );
    }

    if (payload.name || hasParentChange) {
      const normalizedName = normalizeName(payload.name);
      const existing = await CatalogCategory.findOne({
        normalizedName: payload.name ? normalizedName : category.normalizedName,
        parentId: nextParentId,
        _id: { $ne: categoryId },
      });

      if (existing) {
        throw new AppError('Category with this name already exists', 409);
      }

      if (payload.name) {
        category.name = payload.name.trim();
        category.normalizedName = normalizedName;
      }
    }

    if (payload.slug || payload.name || hasParentChange) {
      category.slug = await generateUniqueSlug(
        CatalogCategory,
        payload.slug || category.name,
        { excludeId: categoryId, extraFilter: { parentId: nextParentId || null } }
      );
    }

    if (hasParentChange) {
      category.parentId = nextParentId;
    }

    if (hasParentChange || payload.name || payload.slug) {
      category.ancestors = [];
      category.level = 0;
      category.path = [];
    }

    if (hasOwn(payload, 'imageUrl')) {
      category.image = buildImageField(
        payload.imageUrl,
        payload.imageAlt || category.name
      );
    }

    if (hasOwn(payload, 'description')) {
      category.description = payload.description?.trim();
    }

    if (payload.sortOrder !== undefined) {
      category.sortOrder = payload.sortOrder;
    }

    category.updatedBy = user._id;
    await category.save();

    if (hasParentChange) {
      const touchedParentIds = [before.parentId, nextParentId].filter(Boolean);
      await Promise.all(
        touchedParentIds.map(async (parentCategoryId) => {
          const childCount = await CatalogCategory.countDocuments({
            parentId: parentCategoryId,
          });
          await CatalogCategory.findByIdAndUpdate(parentCategoryId, {
            isLeaf: childCount === 0,
          });
        })
      );
    }

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.UPDATE,
      entityType: 'CatalogCategory',
      entityId: category._id,
      changes: { before, after: category.toObject() },
      metadata: { method: 'updateCategory' },
      description: `Updated catalog category ${category.name}`,
    });

    return category;
  }

  async deleteCategory(categoryId, user) {
    const category = await CatalogCategory.findById(categoryId);
    if (!category) {
      throw new AppError('Category not found', 404);
    }

    const [childCount, subcategoryCount, productCount] = await Promise.all([
      CatalogCategory.countDocuments({ parentId: categoryId }),
      CatalogSubcategory.countDocuments({ categoryId }),
      MasterProduct.countDocuments({ categoryId }),
    ]);

    if (childCount > 0 || subcategoryCount > 0 || productCount > 0) {
      throw new AppError(
        'Category is already referenced. Deactivate it instead of deleting it.',
        400
      );
    }

    const before = category.toObject();
    await category.deleteOne();

    if (before.parentId) {
      const siblingCount = await CatalogCategory.countDocuments({
        parentId: before.parentId,
      });
      await CatalogCategory.findByIdAndUpdate(before.parentId, {
        isLeaf: siblingCount === 0,
      });
    }

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.DELETE,
      entityType: 'CatalogCategory',
      entityId: categoryId,
      changes: { before, after: null },
      metadata: { method: 'deleteCategory' },
      description: `Deleted catalog category ${before.name}`,
    });
  }

  async updateCategoryStatus(categoryId, isActive, user) {
    const category = await CatalogCategory.findById(categoryId);
    if (!category) {
      throw new AppError('Category not found', 404);
    }

    const before = category.toObject();
    category.isActive = isActive;
    category.updatedBy = user._id;
    await category.save();

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.UPDATE,
      entityType: 'CatalogCategory',
      entityId: category._id,
      changes: { before, after: category.toObject() },
      metadata: { method: 'updateCategoryStatus' },
      description: `${isActive ? 'Activated' : 'Deactivated'} category ${category.name}`,
    });

    return category;
  }

  async listSubcategories(query = {}) {
    const { page, limit, skip } = parsePagination(query);
    const filter = {};

    if (query.isActive !== undefined) {
      filter.isActive = query.isActive;
    }

    if (query.categoryId) {
      filter.categoryId = query.categoryId;
    }

    if (query.search) {
      const regex = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [{ name: regex }, { slug: regex }];
    }

    const [subcategories, total] = await Promise.all([
      CatalogSubcategory.find(filter)
        .populate('categoryId', 'name slug isActive')
        .sort({ sortOrder: 1, name: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      CatalogSubcategory.countDocuments(filter),
    ]);

    return {
      subcategories,
      pagination: buildPaginationResult(page, limit, total),
    };
  }

  async createSubcategory(payload, user) {
    const category = await CatalogCategory.findOne({
      _id: payload.categoryId,
      isActive: true,
    });

    if (!category) {
      throw new AppError('Parent category not found or inactive', 404);
    }

    const normalizedName = normalizeName(payload.name);
    const duplicate = await CatalogSubcategory.findOne({
      categoryId: payload.categoryId,
      normalizedName,
    });

    if (duplicate) {
      throw new AppError(
        'Subcategory with this name already exists in the selected category',
        409
      );
    }

    const slug = await generateUniqueSlug(
      CatalogSubcategory,
      payload.slug || payload.name,
      { extraFilter: { categoryId: payload.categoryId } }
    );

    const subcategory = await CatalogSubcategory.create({
      categoryId: payload.categoryId,
      name: payload.name.trim(),
      normalizedName,
      slug,
      image: buildImageField(payload.imageUrl, payload.imageAlt || payload.name),
      sortOrder: payload.sortOrder ?? 0,
      createdBy: user._id,
      updatedBy: user._id,
    });

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.CREATE,
      entityType: 'CatalogSubcategory',
      entityId: subcategory._id,
      changes: { after: subcategory.toObject() },
      metadata: { method: 'createSubcategory' },
      description: `Created catalog subcategory ${subcategory.name}`,
    });

    return subcategory.populate('categoryId', 'name slug isActive');
  }

  async getSubcategoryById(subcategoryId) {
    const subcategory = await CatalogSubcategory.findById(subcategoryId)
      .populate('categoryId', 'name slug isActive')
      .lean();

    if (!subcategory) {
      throw new AppError('Subcategory not found', 404);
    }

    return subcategory;
  }

  async updateSubcategory(subcategoryId, payload, user) {
    const subcategory = await CatalogSubcategory.findById(subcategoryId);
    if (!subcategory) {
      throw new AppError('Subcategory not found', 404);
    }

    const before = subcategory.toObject();
    const nextCategoryId = payload.categoryId || subcategory.categoryId.toString();
    let movedToCategory = null;

    if (payload.categoryId) {
      const category = await CatalogCategory.findOne({
        _id: payload.categoryId,
        isActive: true,
      });

      if (!category) {
        throw new AppError('Parent category not found or inactive', 404);
      }

      if (subcategory.categoryId.toString() !== category._id.toString()) {
        movedToCategory = category;
      }
      subcategory.categoryId = payload.categoryId;
    }

    if (payload.name) {
      const normalizedName = normalizeName(payload.name);
      const duplicate = await CatalogSubcategory.findOne({
        categoryId: nextCategoryId,
        normalizedName,
        _id: { $ne: subcategoryId },
      });

      if (duplicate) {
        throw new AppError(
          'Subcategory with this name already exists in the selected category',
          409
        );
      }

      subcategory.name = payload.name.trim();
      subcategory.normalizedName = normalizedName;
    }

    if (payload.slug || payload.name || payload.categoryId) {
      subcategory.slug = await generateUniqueSlug(
        CatalogSubcategory,
        payload.slug || subcategory.name,
        {
          excludeId: subcategoryId,
          extraFilter: { categoryId: subcategory.categoryId },
        }
      );
    }

    if (hasOwn(payload, 'imageUrl')) {
      subcategory.image = buildImageField(
        payload.imageUrl,
        payload.imageAlt || subcategory.name
      );
    }

    if (payload.sortOrder !== undefined) {
      subcategory.sortOrder = payload.sortOrder;
    }

    subcategory.updatedBy = user._id;
    await subcategory.save();

    if (movedToCategory) {
      // Master products carry their own categoryId/categoryPath; without this they
      // keep pointing at the old parent and drop out of category+subcategory filters.
      const masterProductIds = await MasterProduct.find({
        subcategoryId: subcategory._id,
      }).distinct('_id');

      if (masterProductIds.length > 0) {
        await MasterProduct.updateMany(
          { _id: { $in: masterProductIds } },
          {
            $set: {
              categoryId: movedToCategory._id,
              categoryPath: [
                ...(movedToCategory.ancestors || []),
                movedToCategory._id,
              ],
            },
          }
        );

        // Legacy Product projections copy category meta from the master product.
        for (const masterProductId of masterProductIds) {
          await productProjectionService.syncProjectionsForMasterProduct(
            masterProductId
          );
        }
      }
    }

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.UPDATE,
      entityType: 'CatalogSubcategory',
      entityId: subcategory._id,
      changes: { before, after: subcategory.toObject() },
      metadata: { method: 'updateSubcategory' },
      description: `Updated catalog subcategory ${subcategory.name}`,
    });

    return subcategory.populate('categoryId', 'name slug isActive');
  }

  async deleteSubcategory(subcategoryId, user) {
    const subcategory = await CatalogSubcategory.findById(subcategoryId);
    if (!subcategory) {
      throw new AppError('Subcategory not found', 404);
    }

    const productCount = await MasterProduct.countDocuments({ subcategoryId });
    if (productCount > 0) {
      throw new AppError(
        'Subcategory is already referenced. Deactivate it instead of deleting it.',
        400
      );
    }

    const before = subcategory.toObject();
    await subcategory.deleteOne();

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.DELETE,
      entityType: 'CatalogSubcategory',
      entityId: subcategoryId,
      changes: { before, after: null },
      metadata: { method: 'deleteSubcategory' },
      description: `Deleted catalog subcategory ${before.name}`,
    });
  }

  async updateSubcategoryStatus(subcategoryId, isActive, user) {
    const subcategory = await CatalogSubcategory.findById(subcategoryId);
    if (!subcategory) {
      throw new AppError('Subcategory not found', 404);
    }

    const before = subcategory.toObject();
    subcategory.isActive = isActive;
    subcategory.updatedBy = user._id;
    await subcategory.save();

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.UPDATE,
      entityType: 'CatalogSubcategory',
      entityId: subcategory._id,
      changes: { before, after: subcategory.toObject() },
      metadata: { method: 'updateSubcategoryStatus' },
      description: `${isActive ? 'Activated' : 'Deactivated'} subcategory ${subcategory.name}`,
    });

    return subcategory.populate('categoryId', 'name slug isActive');
  }

  async listProductTypes(query = {}) {
    const { page, limit, skip } = parsePagination(query);
    const filter = {};

    if (query.isActive !== undefined) {
      filter.isActive = query.isActive;
    }
    if (query.categoryId) {
      filter.categoryId = query.categoryId;
    }
    if (query.subcategoryId) {
      filter.subcategoryId = query.subcategoryId;
    }
    if (query.search) {
      const regex = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [{ name: regex }, { slug: regex }];
    }

    const [productTypes, total] = await Promise.all([
      ProductType.find(filter)
        .populate('categoryId', 'name slug isActive')
        .populate('subcategoryId', 'name slug isActive categoryId')
        .sort({ sortOrder: 1, name: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ProductType.countDocuments(filter),
    ]);

    return {
      productTypes,
      pagination: buildPaginationResult(page, limit, total),
    };
  }

  async createProductType(payload, user) {
    const category = await CatalogCategory.findOne({
      _id: payload.categoryId,
      isActive: true,
    });
    if (!category) {
      throw new AppError('Category not found or inactive', 404);
    }

    if (payload.subcategoryId) {
      const subcategory = await CatalogSubcategory.findOne({
        _id: payload.subcategoryId,
        categoryId: payload.categoryId,
        isActive: true,
      });
      if (!subcategory) {
        throw new AppError('Subcategory not found or inactive', 404);
      }
    }

    const normalizedName = normalizeName(payload.name);
    const duplicate = await ProductType.findOne({
      categoryId: payload.categoryId,
      subcategoryId: payload.subcategoryId || null,
      normalizedName,
    });
    if (duplicate) {
      throw new AppError('Product type already exists in this catalog branch', 409);
    }

    const slug = await generateUniqueSlug(ProductType, payload.slug || payload.name, {
      extraFilter: {
        categoryId: payload.categoryId,
        subcategoryId: payload.subcategoryId || null,
      },
    });

    const productType = await ProductType.create({
      categoryId: payload.categoryId,
      subcategoryId: payload.subcategoryId || undefined,
      name: payload.name.trim(),
      normalizedName,
      slug,
      description: payload.description?.trim(),
      sortOrder: payload.sortOrder ?? 0,
      createdBy: user._id,
      updatedBy: user._id,
    });

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.CREATE,
      entityType: 'ProductType',
      entityId: productType._id,
      changes: { after: productType.toObject() },
      metadata: { method: 'createProductType' },
      description: `Created product type ${productType.name}`,
    });

    return productType.populate([
      { path: 'categoryId', select: 'name slug isActive' },
      { path: 'subcategoryId', select: 'name slug isActive categoryId' },
    ]);
  }

  async updateProductType(productTypeId, payload, user) {
    const productType = await ProductType.findById(productTypeId);
    if (!productType) {
      throw new AppError('Product type not found', 404);
    }

    const before = productType.toObject();
    const nextCategoryId = payload.categoryId || productType.categoryId.toString();
    const nextSubcategoryId = hasOwn(payload, 'subcategoryId')
      ? payload.subcategoryId || null
      : productType.subcategoryId?.toString();

    const category = await CatalogCategory.findOne({
      _id: nextCategoryId,
      isActive: true,
    });
    if (!category) {
      throw new AppError('Category not found or inactive', 404);
    }

    if (nextSubcategoryId) {
      const subcategory = await CatalogSubcategory.findOne({
        _id: nextSubcategoryId,
        categoryId: nextCategoryId,
        isActive: true,
      });
      if (!subcategory) {
        throw new AppError('Subcategory not found or inactive', 404);
      }
    }

    const nextName = payload.name || productType.name;
    const normalizedName = normalizeName(nextName);
    const duplicate = await ProductType.findOne({
      categoryId: nextCategoryId,
      subcategoryId: nextSubcategoryId || null,
      normalizedName,
      _id: { $ne: productTypeId },
    });
    if (duplicate) {
      throw new AppError('Product type already exists in this catalog branch', 409);
    }

    productType.categoryId = nextCategoryId;
    productType.subcategoryId = nextSubcategoryId || undefined;
    productType.name = nextName.trim();
    productType.normalizedName = normalizedName;

    if (payload.slug || payload.name || payload.categoryId || hasOwn(payload, 'subcategoryId')) {
      productType.slug = await generateUniqueSlug(
        ProductType,
        payload.slug || productType.name,
        {
          excludeId: productTypeId,
          extraFilter: {
            categoryId: nextCategoryId,
            subcategoryId: nextSubcategoryId || null,
          },
        }
      );
    }

    if (hasOwn(payload, 'description')) {
      productType.description = payload.description?.trim();
    }
    if (payload.sortOrder !== undefined) {
      productType.sortOrder = payload.sortOrder;
    }

    productType.updatedBy = user._id;
    await productType.save();

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.UPDATE,
      entityType: 'ProductType',
      entityId: productType._id,
      changes: { before, after: productType.toObject() },
      metadata: { method: 'updateProductType' },
      description: `Updated product type ${productType.name}`,
    });

    return productType.populate([
      { path: 'categoryId', select: 'name slug isActive' },
      { path: 'subcategoryId', select: 'name slug isActive categoryId' },
    ]);
  }

  async deleteProductType(productTypeId, user) {
    const productType = await ProductType.findById(productTypeId);
    if (!productType) {
      throw new AppError('Product type not found', 404);
    }

    const [attributeCount, productCount] = await Promise.all([
      AttributeDefinition.countDocuments({ productTypeId }),
      MasterProduct.countDocuments({ productTypeId }),
    ]);
    if (attributeCount > 0 || productCount > 0) {
      throw new AppError(
        'Product type is already referenced. Deactivate it instead of deleting it.',
        400
      );
    }

    const before = productType.toObject();
    await productType.deleteOne();

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.DELETE,
      entityType: 'ProductType',
      entityId: productTypeId,
      changes: { before, after: null },
      metadata: { method: 'deleteProductType' },
      description: `Deleted product type ${before.name}`,
    });
  }

  async updateProductTypeStatus(productTypeId, isActive, user) {
    const productType = await ProductType.findById(productTypeId);
    if (!productType) {
      throw new AppError('Product type not found', 404);
    }

    const before = productType.toObject();
    productType.isActive = isActive;
    productType.updatedBy = user._id;
    await productType.save();

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.UPDATE,
      entityType: 'ProductType',
      entityId: productType._id,
      changes: { before, after: productType.toObject() },
      metadata: { method: 'updateProductTypeStatus' },
      description: `${isActive ? 'Activated' : 'Deactivated'} product type ${productType.name}`,
    });

    return productType;
  }

  async listAttributeDefinitions(query = {}) {
    const { page, limit, skip } = parsePagination(query);
    const filter = {};

    if (query.isActive !== undefined) {
      filter.isActive = query.isActive;
    }
    if (query.productTypeId) {
      filter.productTypeId = query.productTypeId;
    }
    if (query.search) {
      const regex = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [{ name: regex }, { key: regex }];
    }

    const [attributes, total] = await Promise.all([
      AttributeDefinition.find(filter)
        .populate('productTypeId', 'name slug categoryId subcategoryId isActive')
        .sort({ sortOrder: 1, name: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AttributeDefinition.countDocuments(filter),
    ]);

    return {
      attributes,
      pagination: buildPaginationResult(page, limit, total),
    };
  }

  async createAttributeDefinition(payload, user) {
    const productType = await ProductType.findOne({
      _id: payload.productTypeId,
      isActive: true,
    });
    if (!productType) {
      throw new AppError('Product type not found or inactive', 404);
    }

    const key = payload.key ? normalizeName(payload.key).replace(/\s+/g, '_') : undefined;
    const attribute = await AttributeDefinition.create({
      productTypeId: payload.productTypeId,
      name: payload.name.trim(),
      key,
      dataType: payload.dataType || 'text',
      unit: payload.unit?.trim(),
      options: dedupeStrings(parseStringArray(payload.options)),
      isRequired: payload.isRequired === true || payload.isRequired === 'true',
      isFilterable: payload.isFilterable !== false && payload.isFilterable !== 'false',
      isVariantAttribute:
        payload.isVariantAttribute === true || payload.isVariantAttribute === 'true',
      sortOrder: payload.sortOrder ?? 0,
      createdBy: user._id,
      updatedBy: user._id,
    });

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.CREATE,
      entityType: 'AttributeDefinition',
      entityId: attribute._id,
      changes: { after: attribute.toObject() },
      metadata: { method: 'createAttributeDefinition' },
      description: `Created attribute ${attribute.name}`,
    });

    return attribute.populate('productTypeId', 'name slug categoryId subcategoryId isActive');
  }

  async updateAttributeDefinition(attributeId, payload, user) {
    const attribute = await AttributeDefinition.findById(attributeId);
    if (!attribute) {
      throw new AppError('Attribute definition not found', 404);
    }

    const before = attribute.toObject();
    if (payload.productTypeId) {
      const productType = await ProductType.findOne({
        _id: payload.productTypeId,
        isActive: true,
      });
      if (!productType) {
        throw new AppError('Product type not found or inactive', 404);
      }
      attribute.productTypeId = payload.productTypeId;
    }
    if (payload.name) {
      attribute.name = payload.name.trim();
      attribute.normalizedName = normalizeName(payload.name);
    }
    if (payload.key) {
      attribute.key = normalizeName(payload.key).replace(/\s+/g, '_');
    }
    if (payload.dataType) attribute.dataType = payload.dataType;
    if (hasOwn(payload, 'unit')) attribute.unit = payload.unit?.trim();
    if (hasOwn(payload, 'options')) {
      attribute.options = dedupeStrings(parseStringArray(payload.options));
    }
    if (hasOwn(payload, 'isRequired')) attribute.isRequired = payload.isRequired;
    if (hasOwn(payload, 'isFilterable')) attribute.isFilterable = payload.isFilterable;
    if (hasOwn(payload, 'isVariantAttribute')) {
      attribute.isVariantAttribute = payload.isVariantAttribute;
    }
    if (payload.sortOrder !== undefined) attribute.sortOrder = payload.sortOrder;

    attribute.updatedBy = user._id;
    await attribute.save();

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.UPDATE,
      entityType: 'AttributeDefinition',
      entityId: attribute._id,
      changes: { before, after: attribute.toObject() },
      metadata: { method: 'updateAttributeDefinition' },
      description: `Updated attribute ${attribute.name}`,
    });

    return attribute.populate('productTypeId', 'name slug categoryId subcategoryId isActive');
  }

  async deleteAttributeDefinition(attributeId, user) {
    const attribute = await AttributeDefinition.findById(attributeId);
    if (!attribute) {
      throw new AppError('Attribute definition not found', 404);
    }

    const before = attribute.toObject();
    await attribute.deleteOne();

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.DELETE,
      entityType: 'AttributeDefinition',
      entityId: attributeId,
      changes: { before, after: null },
      metadata: { method: 'deleteAttributeDefinition' },
      description: `Deleted attribute ${before.name}`,
    });
  }

  async updateAttributeDefinitionStatus(attributeId, isActive, user) {
    const attribute = await AttributeDefinition.findById(attributeId);
    if (!attribute) {
      throw new AppError('Attribute definition not found', 404);
    }

    const before = attribute.toObject();
    attribute.isActive = isActive;
    attribute.updatedBy = user._id;
    await attribute.save();

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.UPDATE,
      entityType: 'AttributeDefinition',
      entityId: attribute._id,
      changes: { before, after: attribute.toObject() },
      metadata: { method: 'updateAttributeDefinitionStatus' },
      description: `${isActive ? 'Activated' : 'Deactivated'} attribute ${attribute.name}`,
    });

    return attribute;
  }

  async listBrands(query = {}) {
    const { page, limit, skip } = parsePagination(query);
    const filter = {};

    if (query.isActive !== undefined) {
      filter.isActive = query.isActive;
    }

    if (query.search) {
      const regex = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [{ name: regex }, { slug: regex }];
    }

    const [brands, total] = await Promise.all([
      Brand.find(filter).sort({ name: 1 }).skip(skip).limit(limit).lean(),
      Brand.countDocuments(filter),
    ]);

    return {
      brands,
      pagination: buildPaginationResult(page, limit, total),
    };
  }

  async createBrand(payload, user) {
    const normalizedName = normalizeName(payload.name);
    const duplicate = await Brand.findOne({ normalizedName });
    if (duplicate) {
      throw new AppError('Brand with this name already exists', 409);
    }

    const slug = await generateUniqueSlug(Brand, payload.slug || payload.name);

    const brand = await Brand.create({
      name: payload.name.trim(),
      normalizedName,
      slug,
      logo: buildImageField(payload.logoUrl, payload.logoAlt || payload.name),
      description: payload.description?.trim(),
      createdBy: user._id,
      updatedBy: user._id,
    });

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.CREATE,
      entityType: 'Brand',
      entityId: brand._id,
      changes: { after: brand.toObject() },
      metadata: { method: 'createBrand' },
      description: `Created brand ${brand.name}`,
    });

    return brand;
  }

  async getBrandById(brandId) {
    const brand = await Brand.findById(brandId).lean();
    if (!brand) {
      throw new AppError('Brand not found', 404);
    }

    return brand;
  }

  async updateBrand(brandId, payload, user) {
    const brand = await Brand.findById(brandId);
    if (!brand) {
      throw new AppError('Brand not found', 404);
    }

    const before = brand.toObject();

    if (payload.name) {
      const normalizedName = normalizeName(payload.name);
      const duplicate = await Brand.findOne({
        normalizedName,
        _id: { $ne: brandId },
      });

      if (duplicate) {
        throw new AppError('Brand with this name already exists', 409);
      }

      brand.name = payload.name.trim();
      brand.normalizedName = normalizedName;
    }

    if (payload.slug || payload.name) {
      brand.slug = await generateUniqueSlug(
        Brand,
        payload.slug || brand.name,
        { excludeId: brandId }
      );
    }

    if (hasOwn(payload, 'logoUrl')) {
      brand.logo = buildImageField(
        payload.logoUrl,
        payload.logoAlt || brand.name
      );
    }

    if (hasOwn(payload, 'description')) {
      brand.description = payload.description?.trim();
    }

    brand.updatedBy = user._id;
    await brand.save();

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.UPDATE,
      entityType: 'Brand',
      entityId: brand._id,
      changes: { before, after: brand.toObject() },
      metadata: { method: 'updateBrand' },
      description: `Updated brand ${brand.name}`,
    });

    await productProjectionService.syncProjectionsForBrand(brand._id);

    return brand;
  }

  async deleteBrand(brandId, user) {
    const brand = await Brand.findById(brandId);
    if (!brand) {
      throw new AppError('Brand not found', 404);
    }

    const productCount = await MasterProduct.countDocuments({ brandId });
    if (productCount > 0) {
      throw new AppError(
        'Brand is already referenced. Deactivate it instead of deleting it.',
        400
      );
    }

    const before = brand.toObject();
    await brand.deleteOne();

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.DELETE,
      entityType: 'Brand',
      entityId: brandId,
      changes: { before, after: null },
      metadata: { method: 'deleteBrand' },
      description: `Deleted brand ${before.name}`,
    });
  }

  async updateBrandStatus(brandId, isActive, user) {
    const brand = await Brand.findById(brandId);
    if (!brand) {
      throw new AppError('Brand not found', 404);
    }

    const before = brand.toObject();
    brand.isActive = isActive;
    brand.updatedBy = user._id;
    await brand.save();

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.UPDATE,
      entityType: 'Brand',
      entityId: brand._id,
      changes: { before, after: brand.toObject() },
      metadata: { method: 'updateBrandStatus' },
      description: `${isActive ? 'Activated' : 'Deactivated'} brand ${brand.name}`,
    });

    await productProjectionService.syncProjectionsForBrand(brand._id);

    return brand;
  }

  async listMasterProducts(query = {}) {
    const { page, limit, skip } = parsePagination(query);
    const filter = {};

    if (query.isActive !== undefined) {
      filter.isActive = query.isActive;
    }
    if (query.categoryId) {
      filter.categoryId = query.categoryId;
    }
    if (query.subcategoryId) {
      filter.subcategoryId = query.subcategoryId;
    }
    if (query.catalogStatus) {
      filter['catalogQuality.status'] = query.catalogStatus;
    }
    if (query.brandId) {
      filter.brandId = query.brandId;
    }
    if (query.search) {
      const normalizedSearch = normalizeName(query.search);
      const prefixRegex = new RegExp(`^${escapeRegex(normalizedSearch)}`);
      const identifierRegex = new RegExp(
        `^${escapeRegex(query.search.trim())}`,
        'i'
      );
      const keywordRegex = new RegExp(escapeRegex(query.search.trim()), 'i');
      filter.$or = [
        { normalizedName: prefixRegex },
        { 'identifiers.sku': identifierRegex },
        { 'identifiers.barcode': identifierRegex },
        { tags: keywordRegex },
        { aliases: keywordRegex },
        { searchKeywords: keywordRegex },
      ];
    }

    const [products, total] = await Promise.all([
      MasterProduct.find(filter)
        .populate('categoryId', 'name slug isActive')
        .populate('subcategoryId', 'name slug isActive categoryId')
        .populate('brandId', 'name slug isActive')
        .sort({ productName: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      MasterProduct.countDocuments(filter),
    ]);

    return {
      products,
      pagination: buildPaginationResult(page, limit, total),
    };
  }

  async createMasterProduct(rawPayload, user) {
    const { normalized: payload } = normalizeMasterProductNumbers(rawPayload);
    if (payload.defaultPrice === undefined) {
      throw new AppError('Default price is required', 400);
    }
    if (payload.unitValue === undefined) {
      throw new AppError('Unit value is required', 400);
    }

    const category = await CatalogCategory.findOne({
      _id: payload.categoryId,
      isActive: true,
    });
    if (!category) {
      throw new AppError('Category not found or inactive', 404);
    }

    const subcategory = await CatalogSubcategory.findOne({
      _id: payload.subcategoryId,
      categoryId: payload.categoryId,
      isActive: true,
    });
    if (!subcategory) {
      throw new AppError(
        'Subcategory not found, inactive, or not linked to the selected category',
        404
      );
    }

    let brand = null;
    if (payload.brandId) {
      brand = await Brand.findOne({ _id: payload.brandId, isActive: true });
      if (!brand) {
        throw new AppError('Brand not found or inactive', 404);
      }
    }

    const sku = String(payload.sku ?? '').trim();
    const duplicateKey = buildDuplicateKey({
      brandName: brand?.name,
      productName: payload.productName,
      unitType: payload.unitType,
      unitValue: payload.unitValue,
      subcategoryId: payload.subcategoryId,
      sku,
    });

    const duplicate = await MasterProduct.findOne(
      buildMasterProductDuplicateFilter({
        brandId: payload.brandId,
        productName: payload.productName,
        unitType: payload.unitType,
        unitValue: payload.unitValue,
        subcategoryId: payload.subcategoryId,
        sku,
      })
    )
      .select('productName identifiers')
      .lean();

    if (duplicate) {
      throw duplicateMasterProductError(duplicate);
    }

    const slug = await generateUniqueSlug(
      MasterProduct,
      payload.slug ||
        `${brand?.name || ''} ${payload.productName} ${payload.unitValue} ${payload.unitType}`
    );

    const tags = dedupeStrings(parseStringArray(payload.tags));
    const aliases = dedupeStrings(parseStringArray(payload.aliases));
    const searchKeywords = dedupeStrings([
      ...parseStringArray(payload.searchKeywords),
      ...tags,
      ...aliases,
      payload.sku,
      payload.barcode,
    ]);

    const gallery = (payload.galleryUrls || []).map((url, index) => ({
      url,
      alt: payload.productName,
      sortOrder: index,
    }));

    assertPriceRange(payload.defaultPrice, payload.mrp);
    const attributes = parseJsonObject(payload.attributes, 'attributes');

    let product;
    try {
      product = await MasterProduct.create({
        productName: payload.productName.trim(),
        normalizedName: normalizeName(payload.productName),
        slug,
        categoryId: payload.categoryId,
        subcategoryId: payload.subcategoryId,
        brandId: payload.brandId || undefined,
        categoryPath: [
          ...(category.ancestors || []),
          category._id,
        ],
        attributes,
        productImage: {
          primaryUrl: payload.primaryImageUrl || gallery[0]?.url,
          gallery,
        },
        description: payload.description?.trim(),
        unit: {
          type: payload.unitType,
          value: payload.unitValue,
          label: payload.unitLabel || `${payload.unitValue} ${payload.unitType}`,
        },
        pricing: {
          defaultPrice: payload.defaultPrice,
          currency: payload.currency || 'INR',
          taxInclusive: payload.taxInclusive ?? true,
          mrp: payload.mrp ?? payload.defaultPrice,
        },
        identifiers: {
          barcode: payload.barcode?.trim() || undefined,
          sku: sku || undefined,
        },
        tags,
        aliases,
        searchKeywords,
        duplicateKey,
        catalogQuality: {
          status: payload.catalogStatus || 'approved',
          notes: payload.qualityNotes,
          reviewedBy: payload.catalogStatus ? user._id : undefined,
          reviewedAt: payload.catalogStatus ? new Date() : undefined,
        },
        createdBy: user._id,
        updatedBy: user._id,
      });
    } catch (error) {
      rethrowMasterProductWriteError(error);
    }

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.CREATE,
      entityType: 'MasterProduct',
      entityId: product._id,
      changes: { after: withoutInlineImages(product.toObject()) },
      metadata: { method: 'createMasterProduct' },
      description: `Created master product ${product.productName}`,
    });

    return this.getMasterProductById(product._id);
  }

  async getMasterProductById(productId) {
    const product = await MasterProduct.findById(productId)
      .populate('categoryId', 'name slug isActive')
      .populate('subcategoryId', 'name slug isActive categoryId')
      .populate('brandId', 'name slug isActive')
      .lean();

    if (!product) {
      throw new AppError('Master product not found', 404);
    }

    return product;
  }

  async updateMasterProduct(productId, rawPayload, user) {
    const { normalized: payload, blankNumericFields } =
      normalizeMasterProductNumbers(rawPayload);
    const product = await MasterProduct.findById(productId);
    if (!product) {
      throw new AppError('Master product not found', 404);
    }

    const before = product.toObject();
    const nextCategoryId = payload.categoryId || product.categoryId?.toString();
    const nextSubcategoryId =
      payload.subcategoryId || product.subcategoryId?.toString();
    // The controller always sets brandId (undefined when the form did not send it);
    // only an explicit value — an id, or null/'' to clear — may change the brand.
    const hasBrandId = hasOwn(payload, 'brandId') && payload.brandId !== undefined;
    const nextBrandId = hasBrandId ? payload.brandId : product.brandId?.toString();

    const category = await CatalogCategory.findOne({
      _id: nextCategoryId,
      isActive: true,
    });
    if (!category) {
      throw new AppError('Category not found or inactive', 404);
    }

    const subcategory = await CatalogSubcategory.findOne({
      _id: nextSubcategoryId,
      categoryId: nextCategoryId,
      isActive: true,
    });
    if (!subcategory) {
      throw new AppError(
        'Subcategory not found, inactive, or not linked to the selected category',
        404
      );
    }

    let brand = null;
    if (nextBrandId) {
      brand = await Brand.findOne({ _id: nextBrandId, isActive: true });
      if (!brand) {
        throw new AppError('Brand not found or inactive', 404);
      }
    }

    const nextProductName = payload.productName || product.productName;
    const nextUnitType = payload.unitType || product.unit.type;
    const nextUnitValue = payload.unitValue ?? product.unit.value;
    const nextSku = String(
      (hasOwn(payload, 'sku') ? payload.sku : product.identifiers?.sku) ?? ''
    ).trim();

    const duplicateKey = buildDuplicateKey({
      brandName: brand?.name,
      productName: nextProductName,
      unitType: nextUnitType,
      unitValue: nextUnitValue,
      subcategoryId: nextSubcategoryId,
      sku: nextSku,
    });

    const duplicate = await MasterProduct.findOne({
      ...buildMasterProductDuplicateFilter({
        brandId: nextBrandId,
        productName: nextProductName,
        unitType: nextUnitType,
        unitValue: nextUnitValue,
        subcategoryId: nextSubcategoryId,
        sku: nextSku,
      }),
      _id: { $ne: productId },
    })
      .select('productName identifiers')
      .lean();

    if (duplicate) {
      throw duplicateMasterProductError(duplicate);
    }

    product.productName = nextProductName.trim();
    product.normalizedName = normalizeName(nextProductName);
    product.categoryId = nextCategoryId;
    product.subcategoryId = nextSubcategoryId;
    product.brandId = nextBrandId || undefined;
    product.categoryPath = [...(category.ancestors || []), category._id];
    product.duplicateKey = duplicateKey;

    // The edit form always sends productName, so its presence is not a change: keep
    // the existing slug (a public URL) unless the name or brand really changed.
    const nameChanged = normalizeName(nextProductName) !== normalizeName(before.productName);
    const brandChanged = String(nextBrandId || '') !== String(before.brandId || '');
    if (payload.slug || nameChanged || brandChanged) {
      product.slug = await generateUniqueSlug(
        MasterProduct,
        payload.slug ||
          `${brand?.name || ''} ${product.productName} ${nextUnitValue} ${nextUnitType}`,
        { excludeId: productId }
      );
    }

    if (hasOwn(payload, 'description')) {
      product.description = payload.description?.trim();
    }

    if (
      payload.unitType ||
      payload.unitValue !== undefined ||
      payload.unitLabel
    ) {
      product.unit = {
        type: nextUnitType,
        value: nextUnitValue,
        label: payload.unitLabel || `${nextUnitValue} ${nextUnitType}`,
      };
    }

    const mrpCleared = blankNumericFields.has('mrp');
    if (
      payload.defaultPrice !== undefined ||
      payload.currency ||
      payload.taxInclusive !== undefined ||
      payload.mrp !== undefined ||
      mrpCleared
    ) {
      const nextDefaultPrice =
        payload.defaultPrice ?? product.pricing.defaultPrice;
      // A cleared MRP means "same as the default price" (as on create).
      const nextMrp = mrpCleared
        ? nextDefaultPrice
        : payload.mrp ?? product.pricing.mrp;
      assertPriceRange(nextDefaultPrice, nextMrp);

      product.pricing = {
        defaultPrice: nextDefaultPrice,
        currency: payload.currency || product.pricing.currency || 'INR',
        taxInclusive: payload.taxInclusive ?? product.pricing.taxInclusive,
        mrp: nextMrp,
      };
    }

    if (payload.barcode !== undefined || payload.sku !== undefined) {
      product.identifiers = {
        barcode: payload.barcode?.trim() || undefined,
        sku: payload.sku?.trim() || undefined,
      };
    }

    if (payload.tags !== undefined) {
      product.tags = dedupeStrings(parseStringArray(payload.tags));
    }
    if (payload.aliases !== undefined) {
      product.aliases = dedupeStrings(parseStringArray(payload.aliases));
    }
    if (payload.searchKeywords !== undefined) {
      product.searchKeywords = dedupeStrings(
        parseStringArray(payload.searchKeywords)
      );
    }
    if (payload.attributes !== undefined) {
      product.attributes = parseJsonObject(payload.attributes, 'attributes');
    }
    if (payload.catalogStatus || payload.qualityNotes !== undefined) {
      product.catalogQuality = {
        status: payload.catalogStatus || product.catalogQuality?.status || 'approved',
        notes: payload.qualityNotes ?? product.catalogQuality?.notes,
        reviewedBy: user._id,
        reviewedAt: new Date(),
      };
    }

    if (
      hasOwn(payload, 'primaryImageUrl') ||
      hasOwn(payload, 'galleryUrls')
    ) {
      const gallery = (payload.galleryUrls || []).map((url, index) => ({
        url,
        alt: product.productName,
        sortOrder: index,
      }));

      product.productImage = {
        primaryUrl:
          payload.primaryImageUrl !== undefined
            ? payload.primaryImageUrl
            : product.productImage?.primaryUrl,
        gallery:
          payload.galleryUrls !== undefined
            ? gallery
            : (product.productImage?.gallery || []),
      };
    }

    product.updatedBy = user._id;

    try {
      await product.save();
    } catch (error) {
      rethrowMasterProductWriteError(error);
    }

    if (
      payload.defaultPrice !== undefined &&
      payload.defaultPrice !== before.pricing.defaultPrice
    ) {
      await ShopInventory.updateMany(
        {
          masterProductId: product._id,
          'pricing.mode': PRICE_MODES.DEFAULT,
        },
        {
          $set: {
            'pricing.effectivePrice': product.pricing.defaultPrice,
            'pricing.useDefaultPrice': true,
            'pricing.lastPriceSyncAt': new Date(),
          },
        }
      );
    }

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.UPDATE,
      entityType: 'MasterProduct',
      entityId: product._id,
      changes: withoutInlineImages({ before, after: product.toObject() }),
      metadata: { method: 'updateMasterProduct' },
      description: `Updated master product ${product.productName}`,
    });

    // Every shop listing of this product carries a copy of it (images
    // included), so a widely stocked product can take a while to resync.
    // Don't hold the admin's save on it.
    productProjectionService.queueMasterProductSync(product._id);

    return this.getMasterProductById(product._id);
  }

  async deleteMasterProduct(productId, user) {
    const product = await MasterProduct.findById(productId);
    if (!product) {
      throw new AppError('Master product not found', 404);
    }

    const inventoryCount = await ShopInventory.countDocuments({
      masterProductId: productId,
    });

    if (inventoryCount > 0) {
      throw new AppError(
        'Master product is already used in shop inventory. Deactivate it instead of deleting it.',
        400
      );
    }

    const before = product.toObject();
    await product.deleteOne();

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.DELETE,
      entityType: 'MasterProduct',
      entityId: productId,
      changes: withoutInlineImages({ before, after: null }),
      metadata: { method: 'deleteMasterProduct' },
      description: `Deleted master product ${before.productName}`,
    });
  }

  async updateMasterProductStatus(productId, isActive, user) {
    const product = await MasterProduct.findById(productId);
    if (!product) {
      throw new AppError('Master product not found', 404);
    }

    const before = product.toObject();
    product.isActive = isActive;
    product.updatedBy = user._id;
    await product.save();

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.UPDATE,
      entityType: 'MasterProduct',
      entityId: product._id,
      changes: withoutInlineImages({ before, after: product.toObject() }),
      metadata: { method: 'updateMasterProductStatus' },
      description: `${isActive ? 'Activated' : 'Deactivated'} master product ${product.productName}`,
    });

    await productProjectionService.syncProjectionsForMasterProduct(product._id);

    return product;
  }

  async mergeMasterProduct(sourceProductId, targetProductId, user) {
    if (String(sourceProductId) === String(targetProductId)) {
      throw new AppError('Source and target products must be different', 400);
    }

    const [sourceProduct, targetProduct] = await Promise.all([
      MasterProduct.findById(sourceProductId),
      MasterProduct.findById(targetProductId),
    ]);

    if (!sourceProduct) {
      throw new AppError('Source master product not found', 404);
    }
    if (!targetProduct) {
      throw new AppError('Target master product not found', 404);
    }

    const sourceInventories = await ShopInventory.find({
      masterProductId: sourceProductId,
    });
    const moved = [];
    const skipped = [];

    for (const inventory of sourceInventories) {
      const conflict = await ShopInventory.findOne({
        shopId: inventory.shopId,
        masterProductId: targetProductId,
        ...(inventory.productVariantId
          ? { productVariantId: inventory.productVariantId }
          : { productVariantId: { $exists: false } }),
        _id: { $ne: inventory._id },
      }).lean();

      if (conflict) {
        skipped.push({
          inventoryId: inventory._id,
          shopId: inventory.shopId,
          reason: 'Target product already exists for this shop',
        });
        continue;
      }

      inventory.masterProductId = targetProductId;
      inventory.updatedBy = user._id;
      await inventory.save();
      moved.push(inventory._id);
      await productProjectionService.syncProjectionForInventory(inventory._id, {
        inventoryDoc: inventory.toObject(),
      });
    }

    const before = sourceProduct.toObject();
    sourceProduct.isActive = false;
    sourceProduct.catalogQuality = {
      ...(sourceProduct.catalogQuality || {}),
      status: 'rejected',
      notes: `Merged into ${targetProduct.productName} (${targetProduct._id})`,
      reviewedBy: user._id,
      reviewedAt: new Date(),
    };
    sourceProduct.updatedBy = user._id;
    await sourceProduct.save();

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.UPDATE,
      entityType: 'MasterProduct',
      entityId: sourceProduct._id,
      changes: withoutInlineImages({ before, after: sourceProduct.toObject() }),
      metadata: {
        method: 'mergeMasterProduct',
        targetProductId,
        movedCount: moved.length,
        skippedCount: skipped.length,
      },
      description: `Merged master product ${before.productName} into ${targetProduct.productName}`,
    });

    return {
      sourceProductId,
      targetProductId,
      moved,
      skipped,
    };
  }

  async listProductVariants(query = {}) {
    const { page, limit, skip } = parsePagination(query);
    const filter = {};

    if (query.isActive !== undefined) {
      filter.isActive = query.isActive;
    }
    if (query.masterProductId) {
      filter.masterProductId = query.masterProductId;
    }
    if (query.search) {
      const regex = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [
        { variantName: regex },
        { 'identifiers.sku': regex },
        { 'identifiers.barcode': regex },
      ];
    }

    const [variants, total] = await Promise.all([
      ProductVariant.find(filter)
        .populate('masterProductId', 'productName slug categoryId subcategoryId pricing unit isActive')
        .sort({ variantName: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ProductVariant.countDocuments(filter),
    ]);

    return {
      variants,
      pagination: buildPaginationResult(page, limit, total),
    };
  }

  async createProductVariant(payload, user) {
    const masterProduct = await MasterProduct.findOne({
      _id: payload.masterProductId,
      isActive: true,
    });
    if (!masterProduct) {
      throw new AppError('Master product not found or inactive', 404);
    }

    const attributes = parseJsonObject(payload.attributes, 'attributes');
    const duplicateKey = buildVariantDuplicateKey(
      payload.masterProductId,
      payload.variantName,
      attributes
    );
    const duplicate = await ProductVariant.findOne({ duplicateKey });
    if (duplicate) {
      throw new AppError('A matching variant already exists', 409);
    }

    const defaultPrice = valueOrFallback(
      payload.defaultPrice,
      masterProduct.pricing?.defaultPrice
    );
    const mrp = valueOrFallback(payload.mrp, masterProduct.pricing?.mrp ?? defaultPrice);
    assertPriceRange(defaultPrice, mrp);

    const variant = await ProductVariant.create({
      masterProductId: payload.masterProductId,
      variantName: payload.variantName.trim(),
      slug: await generateUniqueSlug(
        ProductVariant,
        `${masterProduct.productName} ${payload.variantName}`,
        { extraFilter: { masterProductId: payload.masterProductId } }
      ),
      attributes,
      unit: {
        type: valueOrFallback(payload.unitType, masterProduct.unit?.type),
        value: valueOrFallback(payload.unitValue, masterProduct.unit?.value),
        label:
          valueOrFallback(
            payload.unitLabel,
            masterProduct.unit?.label ||
              `${valueOrFallback(payload.unitValue, masterProduct.unit?.value)} ${valueOrFallback(payload.unitType, masterProduct.unit?.type)}`
          ),
      },
      pricing: {
        defaultPrice,
        currency: valueOrFallback(payload.currency, masterProduct.pricing?.currency || 'INR'),
        taxInclusive: payload.taxInclusive ?? masterProduct.pricing?.taxInclusive ?? true,
        mrp,
      },
      identifiers: {
        sku: payload.sku?.trim(),
        barcode: payload.barcode?.trim(),
      },
      image: buildImageField(payload.imageUrl, payload.variantName),
      duplicateKey,
      createdBy: user._id,
      updatedBy: user._id,
    });

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.CREATE,
      entityType: 'ProductVariant',
      entityId: variant._id,
      changes: { after: variant.toObject() },
      metadata: { method: 'createProductVariant' },
      description: `Created variant ${variant.variantName}`,
    });

    return this.getProductVariantById(variant._id);
  }

  async getProductVariantById(variantId) {
    const variant = await ProductVariant.findById(variantId)
      .populate('masterProductId', 'productName slug categoryId subcategoryId pricing unit isActive')
      .lean();
    if (!variant) {
      throw new AppError('Product variant not found', 404);
    }

    return variant;
  }

  async updateProductVariant(variantId, payload, user) {
    const variant = await ProductVariant.findById(variantId);
    if (!variant) {
      throw new AppError('Product variant not found', 404);
    }

    const before = variant.toObject();
    const nextMasterProductId =
      payload.masterProductId || variant.masterProductId.toString();
    const masterProduct = await MasterProduct.findOne({
      _id: nextMasterProductId,
      isActive: true,
    });
    if (!masterProduct) {
      throw new AppError('Master product not found or inactive', 404);
    }

    const nextAttributes = hasOwn(payload, 'attributes')
      ? parseJsonObject(payload.attributes, 'attributes')
      : Object.fromEntries(variant.attributes || []);
    const nextVariantName = payload.variantName || variant.variantName;
    const duplicateKey = buildVariantDuplicateKey(
      nextMasterProductId,
      nextVariantName,
      nextAttributes
    );
    const duplicate = await ProductVariant.findOne({
      duplicateKey,
      _id: { $ne: variantId },
    });
    if (duplicate) {
      throw new AppError('A matching variant already exists', 409);
    }

    variant.masterProductId = nextMasterProductId;
    variant.variantName = nextVariantName.trim();
    variant.normalizedName = normalizeName(nextVariantName);
    variant.attributes = nextAttributes;
    variant.duplicateKey = duplicateKey;

    if (payload.slug || payload.variantName || payload.masterProductId) {
      variant.slug = await generateUniqueSlug(
        ProductVariant,
        payload.slug || `${masterProduct.productName} ${variant.variantName}`,
        { excludeId: variantId, extraFilter: { masterProductId: nextMasterProductId } }
      );
    }

    if (payload.unitType || payload.unitValue !== undefined || payload.unitLabel) {
      variant.unit = {
        type: payload.unitType || variant.unit?.type || masterProduct.unit?.type,
        value: valueOrFallback(
          payload.unitValue,
          variant.unit?.value ?? masterProduct.unit?.value
        ),
        label:
          payload.unitLabel ||
          variant.unit?.label ||
          masterProduct.unit?.label,
      };
    }

    if (
      payload.defaultPrice !== undefined ||
      payload.currency ||
      payload.taxInclusive !== undefined ||
      payload.mrp !== undefined
    ) {
      const nextDefaultPrice = valueOrFallback(
        payload.defaultPrice,
        variant.pricing?.defaultPrice ?? masterProduct.pricing?.defaultPrice
      );
      const nextMrp = valueOrFallback(
        payload.mrp,
        variant.pricing?.mrp ?? masterProduct.pricing?.mrp ?? nextDefaultPrice
      );
      assertPriceRange(nextDefaultPrice, nextMrp);

      variant.pricing = {
        defaultPrice: nextDefaultPrice,
        currency: payload.currency || variant.pricing?.currency || masterProduct.pricing?.currency || 'INR',
        taxInclusive: payload.taxInclusive ?? variant.pricing?.taxInclusive ?? true,
        mrp: nextMrp,
      };
    }

    if (payload.sku !== undefined || payload.barcode !== undefined) {
      variant.identifiers = {
        sku: payload.sku?.trim() || undefined,
        barcode: payload.barcode?.trim() || undefined,
      };
    }
    if (hasOwn(payload, 'imageUrl')) {
      variant.image = buildImageField(payload.imageUrl, variant.variantName);
    }

    variant.updatedBy = user._id;
    await variant.save();

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.UPDATE,
      entityType: 'ProductVariant',
      entityId: variant._id,
      changes: { before, after: variant.toObject() },
      metadata: { method: 'updateProductVariant' },
      description: `Updated variant ${variant.variantName}`,
    });

    await productProjectionService.syncProjectionsForMasterProduct(nextMasterProductId);

    return this.getProductVariantById(variant._id);
  }

  async deleteProductVariant(variantId, user) {
    const variant = await ProductVariant.findById(variantId);
    if (!variant) {
      throw new AppError('Product variant not found', 404);
    }

    const inventoryCount = await ShopInventory.countDocuments({
      productVariantId: variantId,
    });
    if (inventoryCount > 0) {
      throw new AppError(
        'Product variant is already used in shop inventory. Deactivate it instead of deleting it.',
        400
      );
    }

    const before = variant.toObject();
    await variant.deleteOne();

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.DELETE,
      entityType: 'ProductVariant',
      entityId: variantId,
      changes: { before, after: null },
      metadata: { method: 'deleteProductVariant' },
      description: `Deleted variant ${before.variantName}`,
    });
  }

  async updateProductVariantStatus(variantId, isActive, user) {
    const variant = await ProductVariant.findById(variantId);
    if (!variant) {
      throw new AppError('Product variant not found', 404);
    }

    const before = variant.toObject();
    variant.isActive = isActive;
    variant.updatedBy = user._id;
    await variant.save();

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.UPDATE,
      entityType: 'ProductVariant',
      entityId: variant._id,
      changes: { before, after: variant.toObject() },
      metadata: { method: 'updateProductVariantStatus' },
      description: `${isActive ? 'Activated' : 'Deactivated'} variant ${variant.variantName}`,
    });

    await productProjectionService.syncProjectionsForMasterProduct(
      variant.masterProductId
    );

    return variant;
  }

  async findMasterProductForImport(row = {}) {
    if (row.productId) {
      return MasterProduct.findById(row.productId);
    }

    if (row._id) {
      return MasterProduct.findById(row._id);
    }

    if (row.sku) {
      const product = await MasterProduct.findOne({
        'identifiers.sku': String(row.sku).trim(),
      });
      if (product) {
        return product;
      }
    }

    if (row.barcode) {
      const product = await MasterProduct.findOne({
        'identifiers.barcode': String(row.barcode).trim(),
      });
      if (product) {
        return product;
      }
    }

    if (row.duplicateKey) {
      const product = await MasterProduct.findOne({
        duplicateKey: row.duplicateKey,
      });
      if (product) {
        return product;
      }
    }

    if (!row.productName || !row.unitType || row.unitValue === undefined) {
      return null;
    }

    return MasterProduct.findOne(
      buildMasterProductDuplicateFilter({
        brandId: row.brandId,
        productName: row.productName,
        unitType: row.unitType,
        unitValue: row.unitValue,
        subcategoryId: row.subcategoryId,
        sku: row.sku,
      })
    );
  }

  async importMasterProducts(payload = {}, user) {
    const rows = Array.isArray(payload.rows) ? payload.rows : [];
    if (!rows.length) {
      throw new AppError('At least one import row is required', 400);
    }

    const mode = payload.mode === 'upsert' ? 'upsert' : 'create_only';
    const results = {
      mode,
      created: [],
      updated: [],
      failed: [],
    };

    for (const [index, row] of rows.entries()) {
      const rowNumber = index + 1;

      try {
        const existing =
          mode === 'upsert'
            ? await this.findMasterProductForImport(row)
            : null;

        if (existing) {
          const product = await this.updateMasterProduct(existing._id, row, user);
          results.updated.push({
            rowNumber,
            productId: product._id,
            productName: product.productName,
          });
          continue;
        }

        const product = await this.createMasterProduct(row, user);
        results.created.push({
          rowNumber,
          productId: product._id,
          productName: product.productName,
        });
      } catch (error) {
        results.failed.push({
          rowNumber,
          productName: row.productName || null,
          error: error.message,
        });
      }
    }

    return {
      ...results,
      summary: {
        totalRows: rows.length,
        createdCount: results.created.length,
        updatedCount: results.updated.length,
        failedCount: results.failed.length,
      },
    };
  }
}

export default new CatalogAdminService();
