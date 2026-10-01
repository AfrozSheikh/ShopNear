import AuditLog from '../../models/AuditLog.js';
import MasterProduct from '../../models/catalog/MasterProduct.js';
import ProductVariant from '../../models/catalog/ProductVariant.js';
import InventoryMovement from '../../models/inventory/InventoryMovement.js';
import ShopInventory from '../../models/inventory/ShopInventory.js';
import ProductTrendScore from '../../models/ProductTrendScore.js';
import AppError from '../../utils/AppError.js';
import {
  escapeRegex,
  normalizeName,
  normalizeSpecifications,
  parsePagination,
  toObjectId,
} from '../../utils/catalog.js';
import {
  buildCombinationMatrix,
  normalizeProductOptions,
  resolveSelectedVariants,
  sumCombinationStock,
  variantSignature,
} from '../../utils/productOptions.js';
import { AUDIT_ACTIONS } from '../../config/constants.js';
import {
  INVENTORY_AVAILABILITY_STATUSES,
  INVENTORY_MOVEMENT_TYPES,
  PRICE_MODES,
} from '../../config/catalogConstants.js';
import productProjectionService from '../projections/productProjectionService.js';

const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

const normalizeOptionalNumber = (value, fieldName) => {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  const numberValue = Number(value);
  if (!Number.isFinite(numberValue)) {
    throw new AppError(`${fieldName} must be a valid number`, 400);
  }

  return numberValue;
};

const getCatalogPriceSource = (masterProduct, productVariant = null) =>
  productVariant || masterProduct;

const buildPricingState = (
  masterProduct,
  payload = {},
  existingPricing = {},
  productVariant = null
) => {
  const priceSource = getCatalogPriceSource(masterProduct, productVariant);
  const useDefaultPrice = hasOwn(payload, 'useDefaultPrice')
    ? payload.useDefaultPrice
    : existingPricing.useDefaultPrice !== false;

  const customPrice = normalizeOptionalNumber(
    hasOwn(payload, 'customPrice')
      ? payload.customPrice
      : existingPricing.customPrice,
    'customPrice'
  );

  const mode = useDefaultPrice ? PRICE_MODES.DEFAULT : PRICE_MODES.CUSTOM;
  const effectivePrice = useDefaultPrice
    ? priceSource.pricing.defaultPrice
    : customPrice;

  if (!useDefaultPrice && (customPrice === undefined || customPrice === null)) {
    throw new AppError(
      'customPrice is required when useDefaultPrice is false',
      400
    );
  }

  const discountPrice = normalizeOptionalNumber(
    hasOwn(payload, 'discountPrice')
      ? payload.discountPrice
      : existingPricing.discountPrice,
    'discountPrice'
  );

  if (
    discountPrice !== undefined &&
    discountPrice !== null &&
    discountPrice > effectivePrice
  ) {
    throw new AppError(
      'discountPrice cannot exceed the final selling price',
      400
    );
  }

  return {
    mode,
    useDefaultPrice,
    customPrice: useDefaultPrice ? undefined : customPrice,
    discountPrice,
    effectivePrice,
    lastPriceSyncAt: new Date(),
  };
};

const buildStockState = (payload = {}, existingStock = {}) => {
  const stockQuantity = hasOwn(payload, 'stockQuantity')
    ? payload.stockQuantity
    : (existingStock.stockQuantity || 0);
  const reservedQuantity = existingStock.reservedQuantity || 0;

  if (stockQuantity < reservedQuantity) {
    throw new AppError(
      'stockQuantity cannot be less than reservedQuantity',
      400
    );
  }

  return {
    stockQuantity,
    reservedQuantity,
    availableQuantity: Math.max(0, stockQuantity - reservedQuantity),
    minimumStockAlert: hasOwn(payload, 'minimumStockAlert')
      ? payload.minimumStockAlert
      : (existingStock.minimumStockAlert ?? 5),
    reorderPoint: hasOwn(payload, 'reorderPoint')
      ? payload.reorderPoint
      : (existingStock.reorderPoint ?? 10),
    maxStockLevel: hasOwn(payload, 'maxStockLevel')
      ? payload.maxStockLevel
      : existingStock.maxStockLevel,
  };
};

export const MAX_LISTING_IMAGES = 6;

const toBoolean = (value) => value === true || value === 'true';

const describeSelection = (row) => row.selection.map((pick) => pick.value).join(' / ');

// Works out the options and per-combination stock the listing will have after
// this request. Absent fields keep what is stored. Stock held for open orders
// is protected: tracking cannot be switched while anything is reserved, and a
// combination with reserved units cannot be removed or set below what is held.
const buildVariantState = (payload = {}, existing = {}) => {
  const options = hasOwn(payload, 'options')
    ? normalizeProductOptions(payload.options)
    : (existing.options || []);
  const wasTracking = Boolean(existing.trackVariantStock);
  const track = hasOwn(payload, 'trackVariantStock')
    ? toBoolean(payload.trackVariantStock)
    : wasTracking;
  const reserved = existing.stock?.reservedQuantity || 0;

  if (track !== wasTracking && reserved > 0) {
    throw new AppError(
      'Per-combination stock cannot be switched while units are reserved for open orders. Finish or cancel those orders first.',
      409
    );
  }

  if (!track) {
    return { options, trackVariantStock: false, variantStock: [] };
  }

  if (!options.length) {
    throw new AppError('Add at least one attribute to track stock per combination', 400);
  }

  // A tracked listing always sells one exact combination, so every attribute
  // is required.
  const trackedOptions = options.map((option) => ({ ...option, required: true }));
  const previous = wasTracking ? (existing.variantStock || []) : [];
  const matrix = buildCombinationMatrix(trackedOptions, previous);
  const kept = new Set(matrix.map((row) => row.signature));

  previous.forEach((row) => {
    if (!kept.has(row.signature) && (row.reservedQuantity || 0) > 0) {
      throw new AppError(
        `${describeSelection(row)} has units reserved for open orders and cannot be removed yet`,
        409
      );
    }
  });

  if (Array.isArray(payload.variantStock)) {
    const bySignature = new Map(matrix.map((row) => [row.signature, row]));

    payload.variantStock.forEach((input) => {
      if (!input || typeof input !== 'object') return;
      let signature = typeof input.signature === 'string' ? input.signature : null;
      if (input.selection && typeof input.selection === 'object') {
        const picks = Array.isArray(input.selection)
          ? Object.fromEntries(input.selection.map((pick) => [pick.key, pick.value]))
          : input.selection;
        signature = variantSignature(resolveSelectedVariants(trackedOptions, picks, 'this listing'));
      }
      const row = signature ? bySignature.get(signature) : null;
      if (!row) return;

      if (hasOwn(input, 'stockQuantity')) {
        const quantity = Number(input.stockQuantity);
        if (!Number.isInteger(quantity) || quantity < 0) {
          throw new AppError('Combination stock must be a whole number of 0 or more', 400);
        }
        if (quantity < row.reservedQuantity) {
          throw new AppError(
            `${describeSelection(row)} has ${row.reservedQuantity} units reserved; stock cannot go below that`,
            400
          );
        }
        row.stockQuantity = quantity;
      }

      if (hasOwn(input, 'price')) {
        const price = normalizeOptionalNumber(input.price, 'Combination price');
        if (price !== undefined && price < 0) {
          throw new AppError('Combination price cannot be negative', 400);
        }
        row.price = price;
      }

      if (hasOwn(input, 'isActive')) {
        row.isActive = toBoolean(input.isActive);
      }

      row.availableQuantity = Math.max(0, row.stockQuantity - row.reservedQuantity);
    });
  }

  return { options: trackedOptions, trackVariantStock: true, variantStock: matrix };
};

const buildListingDescription = (payload, existing) => {
  if (!hasOwn(payload, 'listingDescription')) return existing?.description;
  const text = String(payload.listingDescription ?? '').trim();
  return text ? text.slice(0, 1000) : undefined;
};

const buildInventoryAggregationBase = (match) => [
  { $match: match },
  {
    $lookup: {
      from: 'product_variants',
      localField: 'productVariantId',
      foreignField: '_id',
      as: 'productVariant',
    },
  },
  {
    $lookup: {
      from: 'master_products',
      localField: 'masterProductId',
      foreignField: '_id',
      as: 'masterProduct',
    },
  },
  { $unwind: '$masterProduct' },
  {
    $lookup: {
      from: 'catalog_categories',
      localField: 'masterProduct.categoryId',
      foreignField: '_id',
      as: 'category',
    },
  },
  {
    $lookup: {
      from: 'catalog_subcategories',
      localField: 'masterProduct.subcategoryId',
      foreignField: '_id',
      as: 'subcategory',
    },
  },
  {
    $lookup: {
      from: 'catalog_brands',
      localField: 'masterProduct.brandId',
      foreignField: '_id',
      as: 'brand',
    },
  },
  {
    $addFields: {
      category: { $arrayElemAt: ['$category', 0] },
      subcategory: { $arrayElemAt: ['$subcategory', 0] },
      brand: { $arrayElemAt: ['$brand', 0] },
      productVariant: { $arrayElemAt: ['$productVariant', 0] },
      effectivePrice: {
        $ifNull: [
          '$pricing.effectivePrice',
          {
            $ifNull: [
              '$productVariant.pricing.defaultPrice',
              '$masterProduct.pricing.defaultPrice',
            ],
          },
        ],
      },
    },
  },
];

const buildInventoryProjection = () => ({
  _id: 1,
  shopId: 1,
  masterProductId: 1,
  productVariantId: 1,
  pricing: 1,
  stock: 1,
  availabilityStatus: 1,
  isActive: 1,
  specifications: 1,
  options: 1,
  trackVariantStock: 1,
  variantStock: 1,
  listing: 1,
  merchandising: 1,
  operational: 1,
  createdAt: 1,
  updatedAt: 1,
  effectivePrice: 1,
  masterProduct: {
    _id: '$masterProduct._id',
    productName: '$masterProduct.productName',
    slug: '$masterProduct.slug',
    description: '$masterProduct.description',
    attributes: '$masterProduct.attributes',
    unit: '$masterProduct.unit',
    pricing: '$masterProduct.pricing',
    identifiers: '$masterProduct.identifiers',
    productImage: '$masterProduct.productImage',
  },
  productVariant: {
    _id: '$productVariant._id',
    variantName: '$productVariant.variantName',
    slug: '$productVariant.slug',
    attributes: '$productVariant.attributes',
    unit: '$productVariant.unit',
    pricing: '$productVariant.pricing',
    identifiers: '$productVariant.identifiers',
    image: '$productVariant.image',
  },
  category: {
    _id: '$category._id',
    name: '$category.name',
    slug: '$category.slug',
  },
  subcategory: {
    _id: '$subcategory._id',
    name: '$subcategory.name',
    slug: '$subcategory.slug',
  },
  brand: {
    _id: '$brand._id',
    name: '$brand.name',
    slug: '$brand.slug',
  },
});

class ShopInventoryV2Service {
  async listInventory(shopId, query = {}) {
    const { page, limit, skip } = parsePagination(query);
    const match = { shopId: toObjectId(shopId) };

    if (query.isActive !== undefined) {
      match.isActive = query.isActive;
    }

    if (query.search) {
      const normalizedSearch = normalizeName(query.search);
      const prefixRegex = new RegExp(`^${escapeRegex(normalizedSearch)}`);
      const identifierRegex = new RegExp(
        `^${escapeRegex(query.search.trim())}`,
        'i'
      );
      const keywordRegex = new RegExp(escapeRegex(query.search.trim()), 'i');
      const masterProductFilter = { isActive: true };

      if (query.categoryId) {
        masterProductFilter.categoryId = toObjectId(query.categoryId);
      }

      if (query.subcategoryId) {
        masterProductFilter.subcategoryId = toObjectId(query.subcategoryId);
      }

      if (query.masterProductId) {
        masterProductFilter._id = toObjectId(query.masterProductId);
      }

      if (query.brandId) {
        masterProductFilter.brandId = toObjectId(query.brandId);
      }

      masterProductFilter.$or = [
        { normalizedName: prefixRegex },
        { 'identifiers.sku': identifierRegex },
        { 'identifiers.barcode': identifierRegex },
        { tags: keywordRegex },
        { aliases: keywordRegex },
        { searchKeywords: keywordRegex },
      ];

      const matchedProductIds = await MasterProduct.find(masterProductFilter)
        .select('_id')
        .limit(250)
        .lean();

      if (!matchedProductIds.length) {
        return {
          inventory: [],
          pagination: {
            page,
            limit,
            total: 0,
            pages: 1,
          },
        };
      }

      match.masterProductId = {
        $in: matchedProductIds.map((product) => product._id),
      };
    }

    const pipeline = buildInventoryAggregationBase(match);

    if (query.categoryId) {
      pipeline.push({
        $match: { 'masterProduct.categoryId': toObjectId(query.categoryId) },
      });
    }

    if (query.subcategoryId) {
      pipeline.push({
        $match: {
          'masterProduct.subcategoryId': toObjectId(query.subcategoryId),
        },
      });
    }

    if (query.masterProductId) {
      pipeline.push({
        $match: {
          'masterProduct._id': toObjectId(query.masterProductId),
        },
      });
    }

    if (query.brandId) {
      pipeline.push({
        $match: { 'masterProduct.brandId': toObjectId(query.brandId) },
      });
    }

    if (query.outOfStock === true || query.outOfStock === 'true') {
      pipeline.push({ $match: { 'stock.availableQuantity': 0 } });
    }

    if (query.lowStock === true || query.lowStock === 'true') {
      pipeline.push({
        $match: {
          $expr: { $lte: ['$stock.availableQuantity', '$stock.minimumStockAlert'] },
        },
      });
    }

    pipeline.push(
      { $sort: { updatedAt: -1, _id: -1 } },
      { $skip: skip },
      { $limit: limit },
      { $project: buildInventoryProjection() }
    );

    // Totals across ALL matching items (not just the current page), so the
    // dashboard summary stays correct for shops with more items than one page.
    const availableQuantity = { $ifNull: ['$stock.availableQuantity', 0] };
    const summaryPipeline = [...pipeline];
    summaryPipeline.splice(-4, 4);
    summaryPipeline.push({
      $group: {
        _id: null,
        total: { $sum: 1 },
        totalUnits: { $sum: { $ifNull: ['$stock.stockQuantity', 0] } },
        totalValue: {
          $sum: {
            $multiply: [
              availableQuantity,
              { $ifNull: ['$pricing.discountPrice', { $ifNull: ['$effectivePrice', 0] }] },
            ],
          },
        },
        outOfStock: { $sum: { $cond: [{ $lte: [availableQuantity, 0] }, 1, 0] } },
        lowStock: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $gt: [availableQuantity, 0] },
                  { $lte: [availableQuantity, { $ifNull: ['$stock.minimumStockAlert', 5] }] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    });

    const [inventory, summaryResult] = await Promise.all([
      ShopInventory.aggregate(pipeline),
      ShopInventory.aggregate(summaryPipeline),
    ]);

    const { total = 0, totalUnits = 0, totalValue = 0, lowStock = 0, outOfStock = 0 } =
      summaryResult[0] || {};

    return {
      inventory,
      summary: { totalItems: total, totalUnits, totalValue, lowStock, outOfStock },
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async createInventory(shopId, payload, user) {
    const masterProduct = await MasterProduct.findOne({
      _id: payload.masterProductId,
      isActive: true,
    });

    if (!masterProduct) {
      throw new AppError('Master product not found or inactive', 404);
    }

    let productVariant = null;
    if (payload.productVariantId) {
      productVariant = await ProductVariant.findOne({
        _id: payload.productVariantId,
        masterProductId: payload.masterProductId,
        isActive: true,
      });

      if (!productVariant) {
        throw new AppError('Product variant not found or inactive', 404);
      }
    }

    const existing = await ShopInventory.findOne({
      shopId,
      masterProductId: payload.masterProductId,
      ...(payload.productVariantId
        ? { productVariantId: payload.productVariantId }
        : { productVariantId: { $exists: false } }),
    });

    if (existing) {
      throw new AppError(
        'This product already exists in the selected shop inventory',
        409
      );
    }

    const pricing = buildPricingState(masterProduct, payload, {}, productVariant);
    const variantState = buildVariantState(payload);
    const stock = buildStockState(
      variantState.trackVariantStock
        ? { ...payload, stockQuantity: sumCombinationStock(variantState.variantStock).stockQuantity }
        : payload
    );

    const inventory = await ShopInventory.create({
      shopId,
      masterProductId: payload.masterProductId,
      productVariantId: payload.productVariantId || undefined,
      pricing,
      stock,
      availabilityStatus:
        payload.availabilityStatus ||
        INVENTORY_AVAILABILITY_STATUSES.AVAILABLE,
      specifications: normalizeSpecifications(payload.specifications),
      ...variantState,
      listing: {
        description: buildListingDescription(payload),
        images: [],
      },
      merchandising: {
        featuredRank: payload.featuredRank,
        shelfLabel: payload.shelfLabel,
      },
      operational: {
        locationInShop: payload.locationInShop,
        batchNumber: payload.batchNumber,
        expiryDate: payload.expiryDate,
      },
      createdBy: user._id,
      updatedBy: user._id,
    });

    if (stock.stockQuantity > 0) {
      await InventoryMovement.create({
        shopInventoryId: inventory._id,
        shopId,
        masterProductId: payload.masterProductId,
        productVariantId: payload.productVariantId || undefined,
        type: INVENTORY_MOVEMENT_TYPES.SET,
        quantityDelta: stock.stockQuantity,
        beforeQuantity: 0,
        afterQuantity: stock.stockQuantity,
        reason: payload.reason || 'Initial inventory creation',
        source: 'dashboard',
        createdBy: user._id,
      });
    }

    await productProjectionService.syncProjectionForInventory(inventory._id, {
      inventoryDoc: inventory.toObject(),
    });

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.CREATE,
      entityType: 'ShopInventory',
      entityId: inventory._id,
      changes: { after: inventory.toObject() },
      metadata: { method: 'createInventoryV2' },
      shop: shopId,
      description: `Created shop inventory for ${masterProduct.productName}`,
    });

    return this.getInventoryById(shopId, inventory._id);
  }

  async getInventoryById(shopId, inventoryId) {
    const pipeline = buildInventoryAggregationBase({
      _id: toObjectId(inventoryId),
      shopId: toObjectId(shopId),
    });

    pipeline.push({ $project: buildInventoryProjection() });

    const [inventory] = await ShopInventory.aggregate(pipeline);
    if (!inventory) {
      throw new AppError('Inventory item not found', 404);
    }

    return inventory;
  }

  async updateInventory(shopId, inventoryId, payload, user) {
    const inventory = await ShopInventory.findOne({
      _id: inventoryId,
      shopId,
    });
    if (!inventory) {
      throw new AppError('Inventory item not found', 404);
    }

    const [masterProduct, productVariant] = await Promise.all([
      MasterProduct.findById(inventory.masterProductId),
      inventory.productVariantId
        ? ProductVariant.findById(inventory.productVariantId)
        : null,
    ]);
    if (!masterProduct) {
      throw new AppError('Master product not found', 404);
    }

    const before = inventory.toObject();
    const oldQuantity = inventory.stock.stockQuantity;

    inventory.pricing = buildPricingState(
      masterProduct,
      payload,
      inventory.pricing,
      productVariant
    );

    // Options and per-combination stock move together: the combination table
    // is rebuilt from whatever the options are after this request.
    const touchesVariants = ['options', 'trackVariantStock', 'variantStock'].some((key) =>
      hasOwn(payload, key)
    );
    const variantState = touchesVariants ? buildVariantState(payload, before) : null;
    const tracking = variantState
      ? variantState.trackVariantStock
      : Boolean(inventory.trackVariantStock);
    // A tracked listing's stock is the sum of its combinations, never set directly.
    const stockPayload = { ...payload };
    if (tracking) {
      delete stockPayload.stockQuantity;
    }

    if (
      stockPayload.stockQuantity !== undefined ||
      stockPayload.minimumStockAlert !== undefined ||
      stockPayload.reorderPoint !== undefined ||
      stockPayload.maxStockLevel !== undefined
    ) {
      inventory.stock = buildStockState(stockPayload, inventory.stock);
    }

    if (payload.availabilityStatus) {
      inventory.availabilityStatus = payload.availabilityStatus;
    }

    if (payload.isActive !== undefined) {
      inventory.isActive = payload.isActive;
    }

    // Absent means "leave the existing overrides alone"; an empty array is how
    // the dashboard clears every override the owner had added.
    if (hasOwn(payload, 'specifications')) {
      inventory.specifications = normalizeSpecifications(payload.specifications);
    }

    // Same contract for customer options: absent keeps them, [] removes them all.
    if (variantState) {
      inventory.options = variantState.options;
      inventory.trackVariantStock = variantState.trackVariantStock;
      inventory.variantStock = variantState.variantStock;
    }

    if (hasOwn(payload, 'listingDescription')) {
      inventory.set('listing.description', buildListingDescription(payload, inventory.listing));
    }

    // The owner's photos, kept and ordered as listed; ids not listed are
    // removed. New photos arrive through addListingImages.
    if (Array.isArray(payload.listingImageIds)) {
      const byId = new Map((inventory.listing?.images || []).map((image) => [String(image._id), image]));
      const ordered = payload.listingImageIds
        .map((id) => byId.get(String(id)))
        .filter(Boolean)
        .map((image) => image.toObject());
      inventory.set('listing.images', ordered);
    }

    inventory.merchandising = {
      featuredRank: hasOwn(payload, 'featuredRank')
        ? payload.featuredRank
        : inventory.merchandising?.featuredRank,
      shelfLabel: hasOwn(payload, 'shelfLabel')
        ? payload.shelfLabel
        : inventory.merchandising?.shelfLabel,
    };

    inventory.operational = {
      locationInShop: hasOwn(payload, 'locationInShop')
        ? payload.locationInShop
        : inventory.operational?.locationInShop,
      batchNumber: hasOwn(payload, 'batchNumber')
        ? payload.batchNumber
        : inventory.operational?.batchNumber,
      expiryDate: hasOwn(payload, 'expiryDate')
        ? payload.expiryDate
        : inventory.operational?.expiryDate,
    };

    inventory.updatedBy = user._id;
    await inventory.save();

    const newQuantity = inventory.stock.stockQuantity;
    if (newQuantity !== oldQuantity) {
      await InventoryMovement.create({
        shopInventoryId: inventory._id,
        shopId,
        masterProductId: inventory.masterProductId,
        productVariantId: inventory.productVariantId || undefined,
        type: INVENTORY_MOVEMENT_TYPES.SET,
        quantityDelta: newQuantity - oldQuantity,
        beforeQuantity: oldQuantity,
        afterQuantity: newQuantity,
        reason: payload.reason || (tracking ? 'Combination stock update' : 'Inventory update'),
        source: 'dashboard',
        createdBy: user._id,
      });
    }

    await productProjectionService.syncProjectionForInventory(inventory._id, {
      inventoryDoc: inventory.toObject(),
    });

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.UPDATE,
      entityType: 'ShopInventory',
      entityId: inventory._id,
      changes: { before, after: inventory.toObject() },
      metadata: { method: 'updateInventoryV2' },
      shop: shopId,
      description: `Updated shop inventory for ${masterProduct.productName}`,
    });

    return this.getInventoryById(shopId, inventory._id);
  }

  async updateStock(shopId, inventoryId, payload, user) {
    const inventory = await ShopInventory.findOne({
      _id: inventoryId,
      shopId,
    });

    if (!inventory) {
      throw new AppError('Inventory item not found', 404);
    }

    const [masterProduct, productVariant] = await Promise.all([
      MasterProduct.findById(inventory.masterProductId),
      inventory.productVariantId
        ? ProductVariant.findById(inventory.productVariantId)
        : null,
    ]);
    if (!masterProduct) {
      throw new AppError('Master product not found', 404);
    }

    if (inventory.trackVariantStock) {
      throw new AppError(
        'This product tracks stock per combination. Update the stock of each combination instead.',
        400
      );
    }

    const before = inventory.toObject();
    const oldQuantity = inventory.stock.stockQuantity;
    const adjustmentType =
      payload.adjustmentType || INVENTORY_MOVEMENT_TYPES.SET;

    let newQuantity = oldQuantity;
    if (adjustmentType === INVENTORY_MOVEMENT_TYPES.ADD) {
      newQuantity = oldQuantity + payload.quantity;
    } else if (adjustmentType === INVENTORY_MOVEMENT_TYPES.REMOVE) {
      newQuantity = oldQuantity - payload.quantity;
    } else {
      newQuantity = payload.quantity;
    }

    if (newQuantity < 0) {
      throw new AppError('Stock quantity cannot become negative', 400);
    }

    if (newQuantity < inventory.stock.reservedQuantity) {
      throw new AppError(
        'New stock quantity cannot be less than reserved quantity',
        400
      );
    }

    inventory.stock.stockQuantity = newQuantity;
    inventory.stock.availableQuantity = Math.max(
      0,
      newQuantity - inventory.stock.reservedQuantity
    );
    inventory.updatedBy = user._id;
    await inventory.save();

    await productProjectionService.syncProjectionForInventory(inventory._id, {
      inventoryDoc: inventory.toObject(),
    });

    await InventoryMovement.create({
      shopInventoryId: inventory._id,
      shopId,
      masterProductId: inventory.masterProductId,
      type: adjustmentType,
      quantityDelta: newQuantity - oldQuantity,
      beforeQuantity: oldQuantity,
      afterQuantity: newQuantity,
      reason: payload.reason,
      source: 'dashboard',
      createdBy: user._id,
    });

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.INVENTORY_UPDATE,
      entityType: 'ShopInventory',
      entityId: inventory._id,
      changes: { before, after: inventory.toObject() },
      metadata: {
        method: 'updateInventoryStockV2',
        adjustmentType,
      },
      shop: shopId,
      description: `Updated stock for ${masterProduct.productName}`,
    });

    return this.getInventoryById(shopId, inventory._id);
  }

  async updatePricing(shopId, inventoryId, payload, user) {
    const inventory = await ShopInventory.findOne({
      _id: inventoryId,
      shopId,
    });

    if (!inventory) {
      throw new AppError('Inventory item not found', 404);
    }

    const [masterProduct, productVariant] = await Promise.all([
      MasterProduct.findById(inventory.masterProductId),
      inventory.productVariantId
        ? ProductVariant.findById(inventory.productVariantId)
        : null,
    ]);
    if (!masterProduct) {
      throw new AppError('Master product not found', 404);
    }

    const before = inventory.toObject();
    inventory.pricing = buildPricingState(
      masterProduct,
      payload,
      inventory.pricing,
      productVariant
    );
    inventory.updatedBy = user._id;
    await inventory.save();

    await productProjectionService.syncProjectionForInventory(inventory._id, {
      inventoryDoc: inventory.toObject(),
    });

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.UPDATE,
      entityType: 'ShopInventory',
      entityId: inventory._id,
      changes: { before, after: inventory.toObject() },
      metadata: { method: 'updateInventoryPricingV2' },
      shop: shopId,
      description: `Updated pricing for ${masterProduct.productName}`,
    });

    return this.getInventoryById(shopId, inventory._id);
  }

  async updateStatus(shopId, inventoryId, payload, user) {
    const inventory = await ShopInventory.findOne({
      _id: inventoryId,
      shopId,
    });

    if (!inventory) {
      throw new AppError('Inventory item not found', 404);
    }

    const masterProduct = await MasterProduct.findById(inventory.masterProductId);
    if (!masterProduct) {
      throw new AppError('Master product not found', 404);
    }

    const before = inventory.toObject();

    if (payload.availabilityStatus) {
      inventory.availabilityStatus = payload.availabilityStatus;
    }

    if (payload.isActive !== undefined) {
      inventory.isActive = payload.isActive;
    }

    inventory.updatedBy = user._id;
    await inventory.save();

    await productProjectionService.syncProjectionForInventory(inventory._id, {
      inventoryDoc: inventory.toObject(),
    });

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.UPDATE,
      entityType: 'ShopInventory',
      entityId: inventory._id,
      changes: { before, after: inventory.toObject() },
      metadata: { method: 'updateInventoryStatusV2' },
      shop: shopId,
      description: `Updated availability for ${masterProduct.productName}`,
    });

    return this.getInventoryById(shopId, inventory._id);
  }

  // Takes a listing off the shop entirely. This is a hard delete rather than an
  // isActive flip because the (shopId, masterProductId, productVariantId) index
  // is unique and createInventory rejects duplicates regardless of isActive —
  // a soft delete would leave the owner unable to ever re-add the product.
  // Safe to do: order items snapshot name/price/unit at checkout, so past
  // orders keep rendering after the listing is gone.
  async removeInventory(shopId, inventoryId, user) {
    const inventory = await ShopInventory.findOne({
      _id: inventoryId,
      shopId,
    });

    if (!inventory) {
      throw new AppError('Inventory item not found', 404);
    }

    const masterProduct = await MasterProduct.findById(inventory.masterProductId);
    const before = inventory.toObject();

    await ShopInventory.deleteOne({ _id: inventory._id });

    // The public Product/Inventory projections and the trend score are all
    // keyed off this inventory id; leaving them behind keeps a dead listing
    // visible to customers.
    await productProjectionService.removeProjectionForInventory(inventory._id, {
      shopId: inventory.shopId,
    });
    await ProductTrendScore.deleteMany({ product: inventory._id });
    await InventoryMovement.deleteMany({ shopInventoryId: inventory._id });

    await AuditLog.log({
      user,
      action: AUDIT_ACTIONS.DELETE,
      entityType: 'ShopInventory',
      entityId: inventory._id,
      changes: { before, after: null },
      metadata: { method: 'deleteShopInventoryV2' },
      shop: shopId,
      description: `Removed ${masterProduct?.productName || 'product'} from shop inventory`,
    });

    return { _id: inventory._id };
  }

  // Appends the owner's own photos (already processed to data URIs by the
  // controller) to the listing, up to MAX_LISTING_IMAGES in total.
  async addListingImages(shopId, inventoryId, images, user) {
    const inventory = await ShopInventory.findOne({ _id: inventoryId, shopId });
    if (!inventory) {
      throw new AppError('Inventory item not found', 404);
    }

    const current = inventory.listing?.images || [];
    if (!images.length) {
      throw new AppError('Choose at least one photo to upload', 400);
    }
    if (current.length + images.length > MAX_LISTING_IMAGES) {
      throw new AppError(`A listing can have at most ${MAX_LISTING_IMAGES} of your own photos`, 400);
    }

    inventory.set('listing.images', [
      ...current.map((image) => image.toObject()),
      ...images.map((url) => ({ url, uploadedAt: new Date() })),
    ]);
    inventory.updatedBy = user._id;
    await inventory.save();

    await productProjectionService.syncProjectionForInventory(inventory._id, {
      inventoryDoc: inventory.toObject(),
    });

    return this.getInventoryById(shopId, inventory._id);
  }

  async getLowStockAlerts(shopId) {
    const pipeline = buildInventoryAggregationBase({
      shopId: toObjectId(shopId),
      isActive: true,
      availabilityStatus: INVENTORY_AVAILABILITY_STATUSES.AVAILABLE,
    });

    pipeline.push(
      {
        $match: {
          $expr: { $lte: ['$stock.availableQuantity', '$stock.minimumStockAlert'] },
        },
      },
      { $sort: { 'stock.availableQuantity': 1, updatedAt: -1 } },
      { $project: buildInventoryProjection() }
    );

    return ShopInventory.aggregate(pipeline);
  }

  async bulkUpsertInventory(shopId, payload, user) {
    const results = {
      created: [],
      updated: [],
      failed: [],
    };

    for (const item of payload.items) {
      try {
        let result;

        if (item.inventoryId) {
          result = await this.updateInventory(shopId, item.inventoryId, item, user);
          results.updated.push(result._id);
          continue;
        }

        const existing = await ShopInventory.findOne({
          shopId,
          masterProductId: item.masterProductId,
          ...(item.productVariantId
            ? { productVariantId: item.productVariantId }
            : { productVariantId: { $exists: false } }),
        }).lean();

        if (existing) {
          result = await this.updateInventory(shopId, existing._id, item, user);
          results.updated.push(result._id);
        } else {
          result = await this.createInventory(shopId, item, user);
          results.created.push(result._id);
        }
      } catch (error) {
        results.failed.push({
          masterProductId: item.masterProductId,
          error: error.message,
        });
      }
    }

    return results;
  }
}

export default new ShopInventoryV2Service();
