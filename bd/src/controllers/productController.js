import catchAsync from '../utils/catchAsync.js';
import AppError from '../utils/AppError.js';
import ProductService from '../services/productService.js';
import { sanitizeObject } from '../utils/validators.js';
import { uploadMultiple, processImage } from '../middleware/upload.js';
import Product from '../models/Product.js';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '../config/constants.js';
import productProjectionService from '../services/projections/productProjectionService.js';
import { buildCatalogProductMatch } from '../utils/publicProductFilters.js';
import { escapeRegex } from '../utils/catalog.js';

export const getAllProducts = catchAsync(async (req, res, next) => {
  const {
    page = 1,
    limit = DEFAULT_PAGE_SIZE,
    category,
    inStock,
    search,
    minPrice,
    maxPrice,
    categoryId,
    subcategoryId,
    masterProductId,
    productVariantId,
    productTypeId,
    brandId,
    attributes,
    sortBy = 'createdAt',
    sortOrder = '-1',
  } = req.query;

  await productProjectionService.ensureBackfillCoverage();
  const visibilityMatch =
    await productProjectionService.getPublicProductVisibilityMatch();

  const parsedLimit = Math.min(parseInt(limit), MAX_PAGE_SIZE);
  const skip = (parseInt(page) - 1) * parsedLimit;

  // Base match filter
  const matchFilter = {
    isActive: true,
    ...visibilityMatch,
    ...buildCatalogProductMatch({
      categoryId,
      subcategoryId,
      masterProductId,
      productVariantId,
      productTypeId,
      brandId,
      attributes,
    }),
  };
  // Whole-value match: "other" must not also pull in "mother care".
  if (category) matchFilter.category = new RegExp(`^${escapeRegex(String(category))}$`, 'i');
  if (minPrice || maxPrice) {
    matchFilter.price = {};
    if (minPrice) matchFilter.price.$gte = parseFloat(minPrice);
    if (maxPrice) matchFilter.price.$lte = parseFloat(maxPrice);
  }
  if (search) matchFilter.$text = { $search: search };

  const pipeline = [
    { $match: matchFilter },
    // Join inventory to compute stock status
    {
      $lookup: {
        from: 'inventories',
        localField: '_id',
        foreignField: 'product',
        as: 'inventory',
      },
    },
    { $unwind: { path: '$inventory', preserveNullAndEmptyArrays: true } },
    {
      $addFields: {
        availableQuantity: { $ifNull: ['$inventory.availableQuantity', '$stock'] },
        isInStock: { $gt: [{ $ifNull: ['$inventory.availableQuantity', '$stock'] }, 0] },
      },
    },
    // Filter by stock if requested
    ...(inStock === 'true' ? [{ $match: { isInStock: true } }] : []),
    // Join shop details
    {
      $lookup: {
        from: 'shops',
        localField: 'shop',
        foreignField: '_id',
        as: 'shop',
      },
    },
    { $unwind: { path: '$shop', preserveNullAndEmptyArrays: true } },
    // Only products from active, approved shops
    {
      $match: {
        'shop.isActive': true,
        'shop.status': 'approved',
      },
    },
    // Strip the inventory doc and any private shop / internal fields before the
    // response. Shop owners' government ID, GST, contact-owner id and internal
    // audit fields must never reach a public product listing.
    {
      $project: {
        inventory: 0,
        createdBy: 0,
        updatedBy: 0,
        'meta.inventoryId': 0,
        'shop.governmentId': 0,
        'shop.gstNumber': 0,
        'shop.owner': 0,
        'shop.verifiedBy': 0,
        'shop.statusReason': 0,
        'shop.meta': 0,
        'shop.bookingSettings': 0,
        'shop.__v': 0,
      },
    },
    { $sort: { [sortBy]: parseInt(sortOrder) } },
    { $skip: skip },
    { $limit: parsedLimit },
  ];

  const countPipeline = [
    { $match: matchFilter },
    {
      $lookup: {
        from: 'inventories',
        localField: '_id',
        foreignField: 'product',
        as: 'inventory',
      },
    },
    { $unwind: { path: '$inventory', preserveNullAndEmptyArrays: true } },
    {
      $addFields: {
        availableQuantity: { $ifNull: ['$inventory.availableQuantity', '$stock'] },
        isInStock: { $gt: [{ $ifNull: ['$inventory.availableQuantity', '$stock'] }, 0] },
      },
    },
    ...(inStock === 'true' ? [{ $match: { isInStock: true } }] : []),
    {
      $lookup: {
        from: 'shops',
        localField: 'shop',
        foreignField: '_id',
        as: 'shop',
      },
    },
    { $unwind: { path: '$shop', preserveNullAndEmptyArrays: true } },
    {
      $match: {
        'shop.isActive': true,
        'shop.status': 'approved',
      },
    },
    { $count: 'total' },
  ];

  const [products, countResult] = await Promise.all([
    Product.aggregate(pipeline),
    Product.aggregate(countPipeline),
  ]);

  const total = countResult[0]?.total || 0;

  res.status(200).json({
    status: 'success',
    data: {
      products,
      pagination: {
        page: parseInt(page),
        limit: parsedLimit,
        total,
        pages: Math.ceil(total / parsedLimit),
      },
    },
  });
});

export const createProduct = catchAsync(async (req, res, next) => {
  try {
    const productData = sanitizeObject(req.body);
    const { shopId } = req.params;

    // Process images if uploaded
    let processedImages = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const processed = await processImage(file, {
          width: 500,
          height: 500,
          format: 'jpeg',
          quality: 80,
        });
        processedImages.push(processed);
      }
    }

    const product = await ProductService.createProduct(
      shopId,
      req.user.id,
      productData,
      processedImages
    );

    res.status(201).json({
      status: 'success',
      message: 'Product created successfully',
      data: { product },
    });
  } catch (error) {
    next(error);
  }
});

export const getShopProducts = catchAsync(async (req, res, next) => {
  const { shopId } = req.params;
  const result = await ProductService.getProductsByShop(shopId, req.query);

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const getProduct = catchAsync(async (req, res, next) => {
  const product = await ProductService.getProductById(req.params.id, true);

  res.status(200).json({
    status: 'success',
    data: { product },
  });
});

export const updateProduct = catchAsync(async (req, res, next) => {
  try {
    const updateData = sanitizeObject(req.body);
    
    // Process new images if uploaded
    let processedImages = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const processed = await processImage(file, {
          width: 500,
          height: 500,
          format: 'jpeg',
          quality: 80,
        });
        processedImages.push(processed);
      }
    }

    const product = await ProductService.updateProduct(
      req.params.id,
      req.user.id,
      updateData,
      processedImages
    );

    res.status(200).json({
      status: 'success',
      message: 'Product updated successfully',
      data: { product },
    });
  } catch (error) {
    next(error);
  }
});

export const deleteProduct = catchAsync(async (req, res, next) => {
  await ProductService.deleteProduct(req.params.id, req.user.id);

  res.status(200).json({
    status: 'success',
    message: 'Product deleted successfully',
  });
});

export const bulkUpsertProducts = catchAsync(async (req, res, next) => {
  const { shopId } = req.params;
  const { products } = req.body;

  if (!products || !Array.isArray(products)) {
    return next(new AppError('Please provide an array of products', 400));
  }

  const results = await ProductService.bulkUpsertProducts(
    shopId,
    req.user.id,
    products
  );

  res.status(200).json({
    status: 'success',
    message: 'Bulk operation completed',
    data: results,
  });
});

export const searchProducts = catchAsync(async (req, res, next) => {
  const { lat, lng, radius = 10 } = req.query;
  // q is optional for discovery near a location; the listing page sends `search`.
  const q = req.query.q || req.query.search;

  if (!lat || !lng) {
    return next(new AppError('Please provide latitude and longitude', 400));
  }

  const result = await ProductService.searchProducts(
    q,
    parseFloat(lat),
    parseFloat(lng),
    parseFloat(radius),
    req.query
  );

  res.status(200).json({
    status: 'success',
    data: result,
  });
});
