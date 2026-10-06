import mongoose from 'mongoose';
import Brand from '../../models/catalog/Brand.js';
import CatalogCategory from '../../models/catalog/CatalogCategory.js';
import CatalogSubcategory from '../../models/catalog/CatalogSubcategory.js';
import MasterProduct from '../../models/catalog/MasterProduct.js';
import ProductType from '../../models/catalog/ProductType.js';
import ProductVariant from '../../models/catalog/ProductVariant.js';
import Inventory from '../../models/Inventory.js';
import Product from '../../models/Product.js';
import Shop from '../../models/Shop.js';
import ShopInventory from '../../models/inventory/ShopInventory.js';
import { INVENTORY_AVAILABILITY_STATUSES } from '../../config/catalogConstants.js';
import logger from '../../utils/logger.js';
import {
  humanizeSpecificationKey,
  isInternalSpecificationKey,
  specificationKey,
} from '../../utils/catalog.js';

export const PROJECTION_SOURCE = 'shop_inventory_v2';
const PROJECTION_SCHEMA_VERSION = 3;

const BACKFILL_TTL_MS = 60 * 1000;

// How many storefront projections are rebuilt at once when a catalog record
// changes. Each rebuild reads the master product (whose images are stored
// inline) and writes them into the projection, so one at a time made a
// widely stocked product take longer to save than the client would wait.
const SYNC_CONCURRENCY = 5;

const runWithConcurrency = async (items, limit, worker) => {
  let next = 0;
  const lanes = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const item = items[next];
      next += 1;
      await worker(item);
    }
  });
  await Promise.all(lanes);
};

// Master products with a background resync queued or running (see
// queueMasterProductSync).
const backgroundMasterSyncs = new Map();
const VISIBILITY_TTL_MS = 30 * 1000;

const LEGACY_PRODUCT_UNIT_MAP = {
  pcs: 'piece',
  ltr: 'liter',
  pack: 'packet',
};

const LEGACY_ALLOWED_UNITS = new Set([
  'piece',
  'kg',
  'g',
  'liter',
  'ml',
  'dozen',
  'box',
  'packet',
  'bottle',
  'plate',
  'bundle',
  'roll',
  'meter',
  'yard',
  'quintal',
  'nos',
  'set',
  'pair',
]);

const buildLegacyProductMatch = () => ({
  $or: [
    { 'meta.sourceModel': { $exists: false } },
    { 'meta.sourceModel': { $ne: PROJECTION_SOURCE } },
  ],
});

const normalizeLegacyUnit = (unitType) => {
  const normalized = LEGACY_PRODUCT_UNIT_MAP[unitType] || unitType || 'piece';
  return LEGACY_ALLOWED_UNITS.has(normalized) ? normalized : 'piece';
};

const buildProjectedImages = (masterProduct, productVariant = null, inventory = null) => {
  const images = [];
  const seen = new Set();

  const addImage = (url, alt, isPrimary = false) => {
    if (!url || seen.has(url)) {
      return;
    }

    seen.add(url);
    images.push({
      url,
      isPrimary,
      uploadedAt: new Date(),
    });
  };

  // The shop's own photos lead, then the catalog's.
  (inventory?.listing?.images || []).forEach((image) => {
    addImage(image.url, image.alt || masterProduct.productName, false);
  });

  addImage(productVariant?.image?.url, productVariant?.image?.alt, true);

  addImage(
    masterProduct.productImage?.primaryUrl,
    masterProduct.productName,
    true
  );

  (masterProduct.productImage?.gallery || [])
    .sort((left, right) => (left.sortOrder || 0) - (right.sortOrder || 0))
    .forEach((image) => {
      addImage(image.url, image.alt || masterProduct.productName, false);
    });

  // Exactly one primary: the first image, which is the shop's own when it has one.
  images.forEach((image, index) => {
    image.isPrimary = index === 0;
  });

  return images;
};

const buildPriceFields = (inventory, masterProduct, productVariant = null) => {
  const priceSource = productVariant || masterProduct;
  const effectivePrice =
    inventory.pricing?.effectivePrice ?? priceSource.pricing?.defaultPrice ?? 0;
  const sellingPrice = inventory.pricing?.discountPrice ?? effectivePrice;
  const mrp = Math.max(priceSource.pricing?.mrp ?? effectivePrice, effectivePrice);

  return {
    price: sellingPrice,
    mrp,
  };
};

// Catalog attributes (master, then variant) form the baseline spec sheet; the
// shop's own specification rows override any entry whose label normalizes to
// the same key and append the rest. A row marked `hidden` drops that entry
// entirely, so the customer never sees it, and importer bookkeeping
// ("Source Page" etc.) is never projected at all. `catalogAttributes` stays a flat map so the
// public attribute filters keep working, while `specifications` carries the
// ordered, display-ready list the storefront renders.
export const buildSpecificationState = ({ inventory, masterProduct, productVariant }) => {
  const baseAttributes = {
    ...(masterProduct.attributes || {}),
    ...(productVariant?.attributes || {}),
  };

  const specifications = new Map();
  const catalogAttributes = {};

  Object.entries(baseAttributes).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '' || isInternalSpecificationKey(key)) {
      return;
    }

    catalogAttributes[key] = value;
    specifications.set(specificationKey(key) || key, {
      key,
      label: humanizeSpecificationKey(key),
      value,
      source: 'catalog',
    });
  });

  (inventory.specifications || []).forEach((spec) => {
    const normalizedKey = spec?.key || specificationKey(spec?.label);
    const value = spec?.value;

    if (!normalizedKey || !spec?.label || isInternalSpecificationKey(normalizedKey)) {
      return;
    }

    if (spec.hidden) {
      const hiddenKey = specifications.get(normalizedKey)?.key || normalizedKey;
      specifications.delete(normalizedKey);
      delete catalogAttributes[hiddenKey];
      return;
    }

    if (value === undefined || value === null || value === '') {
      return;
    }

    // Reuse the catalog's own attribute key when overriding, so existing
    // attribute filters still match the overridden listing.
    const attributeKey = specifications.get(normalizedKey)?.key || normalizedKey;
    catalogAttributes[attributeKey] = value;
    specifications.set(normalizedKey, {
      key: attributeKey,
      label: spec.label,
      value,
      source: 'shop',
    });
  });

  return {
    catalogAttributes,
    specifications: Array.from(specifications.values()),
  };
};

const buildProjectionMeta = ({
  inventory,
  masterProduct,
  productVariant,
  shop,
  brand,
  category,
  subcategory,
  productType,
}) => ({
  sourceModel: PROJECTION_SOURCE,
  schemaVersion: PROJECTION_SCHEMA_VERSION,
  inventoryId: inventory._id,
  masterProductId: masterProduct._id,
  productVariantId: productVariant?._id,
  productVariantName: productVariant?.variantName,
  availabilityStatus: inventory.availabilityStatus,
  priceMode: inventory.pricing?.mode,
  brandId: brand?._id || masterProduct.brandId || undefined,
  brandName: brand?.name,
  catalogCategoryId: category?._id || masterProduct.categoryId,
  catalogCategoryName: category?.name,
  catalogSubcategoryId: subcategory?._id || masterProduct.subcategoryId,
  catalogSubcategoryName: subcategory?.name,
  catalogProductTypeId: productType?._id || masterProduct.productTypeId,
  catalogProductTypeName: productType?.name,
  ...buildSpecificationState({ inventory, masterProduct, productVariant }),
  shopBusinessCategory: shop.businessCategory,
});

// Public view of per-combination stock: what the customer page needs to grey
// out sold-out picks and show each combination's price.
const buildProjectedCombinations = (inventory, listingPrice) =>
  inventory.trackVariantStock
    ? (inventory.variantStock || []).map((row) => ({
      signature: row.signature,
      selection: row.selection,
      availableQuantity: row.isActive === false
        ? 0
        : Math.max(0, (row.stockQuantity || 0) - (row.reservedQuantity || 0)),
      price: row.price ?? listingPrice,
      isActive: row.isActive !== false,
    }))
    : [];

const buildProjectedProduct = ({
  inventory,
  masterProduct,
  productVariant,
  shop,
  brand,
  category,
  subcategory,
  productType,
}) => {
  const isPubliclyAvailable =
    masterProduct.isActive &&
    (!productVariant || productVariant.isActive) &&
    inventory.isActive &&
    inventory.availabilityStatus === INVENTORY_AVAILABILITY_STATUSES.AVAILABLE;
  const { price, mrp } = buildPriceFields(inventory, masterProduct, productVariant);
  const displayName = productVariant
    ? `${masterProduct.productName} - ${productVariant.variantName}`
    : masterProduct.productName;
  const displayUnit = productVariant?.unit || masterProduct.unit;

  return {
    shop: shop._id,
    name: displayName,
    description: inventory.listing?.description || masterProduct.description,
    category: shop.businessCategory,
    subCategory: subcategory?.name,
    price,
    mrp,
    unit: normalizeLegacyUnit(displayUnit?.type),
    quantity: displayUnit?.value || 1,
    images: buildProjectedImages(masterProduct, productVariant, inventory),
    sku: productVariant?.identifiers?.sku || masterProduct.identifiers?.sku,
    barcode: productVariant?.identifiers?.barcode || masterProduct.identifiers?.barcode,
    brand: brand?.name,
    tags: masterProduct.tags || [],
    isActive: isPubliclyAvailable,
    isFeatured: Boolean(inventory.merchandising?.featuredRank),
    taxRate: 0,
    options: inventory.options || [],
    variantCombinations: buildProjectedCombinations(inventory, price),
    meta: buildProjectionMeta({
      inventory,
      masterProduct,
      productVariant,
      shop,
      brand,
      category,
      subcategory,
      productType,
    }),
    createdBy: inventory.createdBy,
    updatedBy: inventory.updatedBy || inventory.createdBy,
  };
};

const buildProjectedInventory = ({ inventory, masterProduct, productVariant = null }) => ({
  shop: inventory.shopId,
  product: inventory._id,
  quantity: inventory.stock?.stockQuantity || 0,
  reservedQuantity: inventory.stock?.reservedQuantity || 0,
  availableQuantity: inventory.stock?.availableQuantity || 0,
  lowStockThreshold: inventory.stock?.minimumStockAlert || 0,
  reorderPoint: inventory.stock?.reorderPoint || 0,
  maxStockLevel: inventory.stock?.maxStockLevel,
  locationInShop: inventory.operational?.locationInShop,
  batchNumber: inventory.operational?.batchNumber,
  expiryDate: inventory.operational?.expiryDate,
  isActive: Boolean(
    inventory.isActive &&
      masterProduct.isActive &&
      (!productVariant || productVariant.isActive) &&
      inventory.availabilityStatus === INVENTORY_AVAILABILITY_STATUSES.AVAILABLE
  ),
  lastUpdatedBy: inventory.updatedBy || inventory.createdBy,
  lastUpdatedAt: inventory.updatedAt || new Date(),
  meta: {
    sourceModel: PROJECTION_SOURCE,
    schemaVersion: PROJECTION_SCHEMA_VERSION,
    inventoryId: inventory._id,
    masterProductId: masterProduct._id,
    productVariantId: inventory.productVariantId,
    availabilityStatus: inventory.availabilityStatus,
  },
});

class ProductProjectionService {
  constructor() {
    this.backfillPromise = null;
    this.lastBackfillAt = 0;
    this.visibilityCache = {
      value: {},
      expiresAt: 0,
    };
  }

  clearVisibilityCache() {
    this.visibilityCache = {
      value: {},
      expiresAt: 0,
    };
  }

  async syncProjectionForInventory(
    inventoryId,
    { inventoryDoc = null, session = null } = {}
  ) {
    const inventory =
      inventoryDoc || (await ShopInventory.findById(inventoryId).lean());

    if (!inventory) {
      return null;
    }

    const [masterProduct, productVariant, shop] = await Promise.all([
      MasterProduct.findById(inventory.masterProductId).lean(),
      inventory.productVariantId
        ? ProductVariant.findById(inventory.productVariantId).lean()
        : null,
      Shop.findById(inventory.shopId).lean(),
    ]);

    if (!masterProduct || !shop) {
      return null;
    }

    const [brand, category, subcategory, productType] = await Promise.all([
      masterProduct.brandId ? Brand.findById(masterProduct.brandId).lean() : null,
      masterProduct.categoryId
        ? CatalogCategory.findById(masterProduct.categoryId).lean()
        : null,
      masterProduct.subcategoryId
        ? CatalogSubcategory.findById(masterProduct.subcategoryId).lean()
        : null,
      masterProduct.productTypeId
        ? ProductType.findById(masterProduct.productTypeId).lean()
        : null,
    ]);

    const projectedProduct = buildProjectedProduct({
      inventory,
      masterProduct,
      productVariant,
      shop,
      brand,
      category,
      subcategory,
      productType,
    });
    const projectedInventory = buildProjectedInventory({
      inventory,
      masterProduct,
      productVariant,
    });

    const options = {
      upsert: true,
      new: true,
      runValidators: true,
      setDefaultsOnInsert: true,
      ...(session ? { session } : {}),
    };

    await Product.findByIdAndUpdate(
      inventory._id,
      {
        $set: projectedProduct,
        $setOnInsert: {
          createdAt: inventory.createdAt,
        },
      },
      options
    );

    await Inventory.findOneAndUpdate(
      {
        shop: inventory.shopId,
        product: inventory._id,
      },
      {
        $set: projectedInventory,
        $setOnInsert: {
          createdAt: inventory.createdAt,
        },
      },
      options
    );

    this.clearVisibilityCache();
    return inventory._id;
  }

  // Counterpart to syncProjectionForInventory: a shop inventory row that no
  // longer exists must not leave a public Product behind, or the listing keeps
  // showing on the storefront with nothing backing it. The projected Product
  // shares the inventory's _id, which is what ties these three together.
  async removeProjectionForInventory(inventoryId, { shopId = null, session = null } = {}) {
    const options = session ? { session } : {};

    await Product.deleteOne({ _id: inventoryId }, options);
    await Inventory.deleteMany(
      {
        product: inventoryId,
        ...(shopId ? { shop: shopId } : {}),
      },
      options
    );

    this.clearVisibilityCache();
    return inventoryId;
  }

  async syncProjectionsForMasterProduct(masterProductId) {
    const inventories = await ShopInventory.find({ masterProductId })
      .select('_id')
      .lean();

    await runWithConcurrency(inventories, SYNC_CONCURRENCY, (inventory) =>
      this.syncProjectionForInventory(inventory._id)
    );

    return inventories.length;
  }

  /**
   * Resync a master product's projections after the response has been sent.
   * Saves that arrive while a resync is running are folded into one more pass,
   * so the projections always end on the latest saved record.
   */
  queueMasterProductSync(masterProductId) {
    const key = String(masterProductId);
    const queued = backgroundMasterSyncs.get(key);
    if (queued) {
      queued.again = true;
      return;
    }

    const entry = { again: false };
    backgroundMasterSyncs.set(key, entry);

    setImmediate(async () => {
      try {
        do {
          entry.again = false;
          try {
            const count = await this.syncProjectionsForMasterProduct(key);
            logger.info(`Resynced ${count} storefront listing(s) for master product ${key}`);
          } catch (error) {
            logger.error(`Background resync failed for master product ${key}: ${error.message}`);
          }
        } while (entry.again);
      } finally {
        backgroundMasterSyncs.delete(key);
      }
    });
  }

  async syncProjectionsForBrand(brandId) {
    const masterProductIds = await MasterProduct.find({ brandId })
      .distinct('_id');

    if (masterProductIds.length === 0) {
      return 0;
    }

    const inventories = await ShopInventory.find({
      masterProductId: { $in: masterProductIds },
    })
      .select('_id')
      .lean();

    await runWithConcurrency(inventories, SYNC_CONCURRENCY, (inventory) =>
      this.syncProjectionForInventory(inventory._id)
    );

    return inventories.length;
  }

  async backfillMissingInventoryProjections(limit = 250) {
    const missing = await ShopInventory.aggregate([
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: '_id',
          as: 'projectedProduct',
        },
      },
      {
        $lookup: {
          from: 'inventories',
          let: {
            inventoryId: '$_id',
            shopId: '$shopId',
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$shop', '$$shopId'] },
                    { $eq: ['$product', '$$inventoryId'] },
                  ],
                },
              },
            },
            { $limit: 1 },
          ],
          as: 'projectedInventory',
        },
      },
      {
        $match: {
          $or: [
            { 'projectedProduct.0': { $exists: false } },
            { 'projectedInventory.0': { $exists: false } },
            { 'projectedProduct.meta.schemaVersion': { $ne: PROJECTION_SCHEMA_VERSION } },
            { 'projectedInventory.meta.schemaVersion': { $ne: PROJECTION_SCHEMA_VERSION } },
          ],
        },
      },
      { $limit: limit },
      {
        $project: {
          _id: 1,
        },
      },
    ]);

    for (const inventory of missing) {
      await this.syncProjectionForInventory(inventory._id);
    }

    return missing.length;
  }

  async ensureBackfillCoverage(limit = 250) {
    if (
      this.backfillPromise ||
      Date.now() - this.lastBackfillAt < BACKFILL_TTL_MS
    ) {
      return this.backfillPromise || 0;
    }

    this.backfillPromise = this.backfillMissingInventoryProjections(limit).finally(
      () => {
        this.lastBackfillAt = Date.now();
        this.backfillPromise = null;
      }
    );

    return this.backfillPromise;
  }

  async ensureProjectedProductById(productId) {
    if (!mongoose.isValidObjectId(productId)) {
      return null;
    }

    return this.syncProjectionForInventory(productId);
  }

  async getPublicProductVisibilityMatch({ shopId } = {}) {
    if (shopId) {
      const [hasV2Inventory, hasActiveLegacyProducts] = await Promise.all([
        ShopInventory.exists({ shopId }),
        Product.exists({
          shop: shopId,
          isActive: true,
          ...buildLegacyProductMatch(),
        }),
      ]);

      if (hasV2Inventory && !hasActiveLegacyProducts) {
        return { 'meta.sourceModel': PROJECTION_SOURCE };
      }

      return {};
    }

    if (Date.now() < this.visibilityCache.expiresAt) {
      return this.visibilityCache.value;
    }

    const migratedShopIds = await ShopInventory.distinct('shopId');
    if (migratedShopIds.length === 0) {
      this.visibilityCache = {
        value: {},
        expiresAt: Date.now() + VISIBILITY_TTL_MS,
      };
      return this.visibilityCache.value;
    }

    const mixedShopIds = await Product.distinct('shop', {
      shop: { $in: migratedShopIds },
      isActive: true,
      ...buildLegacyProductMatch(),
    });

    const mixedShopIdSet = new Set(mixedShopIds.map((id) => String(id)));
    const fullyMigratedShopIds = migratedShopIds.filter(
      (id) => !mixedShopIdSet.has(String(id))
    );

    const value = fullyMigratedShopIds.length
      ? {
          $or: [
            { 'meta.sourceModel': PROJECTION_SOURCE },
            { shop: { $nin: fullyMigratedShopIds } },
          ],
        }
      : {};

    this.visibilityCache = {
      value,
      expiresAt: Date.now() + VISIBILITY_TTL_MS,
    };

    return value;
  }

  async getVisiblePublicProductIds(productIds = []) {
    if (!Array.isArray(productIds) || productIds.length === 0) {
      return new Set();
    }

    const visibilityMatch = await this.getPublicProductVisibilityMatch();
    const visibleProducts = await Product.find({
      _id: { $in: productIds },
      isActive: true,
      ...visibilityMatch,
    })
      .select('_id')
      .lean();

    return new Set(visibleProducts.map((product) => String(product._id)));
  }
}

export default new ProductProjectionService();
