import catchAsync from '../../utils/catchAsync.js';
import Product from '../../models/Product.js';
import MasterProduct from '../../models/catalog/MasterProduct.js';
import productProjectionService from '../../services/projections/productProjectionService.js';
import shopCatalogService from '../../services/catalog/shopCatalogService.js';
import { buildCatalogProductMatch } from '../../utils/publicProductFilters.js';
import { escapeRegex, parsePagination } from '../../utils/catalog.js';

const buildVisibleCatalogMatch = async (query = {}) => {
  await productProjectionService.ensureBackfillCoverage();
  const visibilityMatch =
    await productProjectionService.getPublicProductVisibilityMatch();
  const match = {
    isActive: true,
    ...visibilityMatch,
    ...buildCatalogProductMatch(query),
  };

  if (query.q?.trim()) {
    const regex = new RegExp(escapeRegex(query.q.trim()), 'i');
    match.$or = [{ name: regex }, { 'meta.productVariantName': regex }];
  }

  return match;
};

export const getPublicCatalogCategories = catchAsync(async (req, res) => {
  const categories = await shopCatalogService.getCategories(req.query);
  res.status(200).json({
    status: 'success',
    data: { categories },
  });
});

export const getPublicCatalogSubcategories = catchAsync(async (req, res) => {
  const subcategories = await shopCatalogService.getSubcategories(req.query);
  res.status(200).json({
    status: 'success',
    data: { subcategories },
  });
});

export const getPublicCatalogProductTypes = catchAsync(async (req, res) => {
  const productTypes = await shopCatalogService.getProductTypes(req.query);
  res.status(200).json({
    status: 'success',
    data: { productTypes },
  });
});

export const getPublicCatalogAttributes = catchAsync(async (req, res) => {
  const attributes = await shopCatalogService.getAttributeDefinitions(req.query);
  res.status(200).json({
    status: 'success',
    data: { attributes },
  });
});

export const getPublicCatalogProducts = catchAsync(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, {
    defaultLimit: 100,
    maxLimit: 100,
  });
  const visibleMatch = await buildVisibleCatalogMatch(req.query);
  const masterProductIds = (await Product.distinct('meta.masterProductId', visibleMatch))
    .filter(Boolean);

  const filter = {
    _id: { $in: masterProductIds },
    isActive: true,
  };

  if (req.query.categoryId) {
    filter.categoryId = req.query.categoryId;
  }
  if (req.query.subcategoryId) {
    filter.subcategoryId = req.query.subcategoryId;
  }
  if (req.query.q?.trim()) {
    filter.productName = new RegExp(escapeRegex(req.query.q.trim()), 'i');
  }

  const [products, total] = await Promise.all([
    MasterProduct.find(filter)
      .populate('categoryId', 'name slug')
      .populate('subcategoryId', 'name slug categoryId')
      .sort({ productName: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    MasterProduct.countDocuments(filter),
  ]);

  const result = {
    products,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    },
  };

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const getPublicCatalogProduct = catchAsync(async (req, res) => {
  const product = await shopCatalogService.getProductById(req.params.productId);
  const visibleMatch = await buildVisibleCatalogMatch({
    masterProductId: req.params.productId,
  });
  const visibleVariantIds = (
    await Product.distinct('meta.productVariantId', visibleMatch)
  )
    .filter(Boolean)
    .map((variantId) => String(variantId));
  const visibleVariantIdSet = new Set(visibleVariantIds);

  const filteredProduct = {
    ...product,
    variants: (product.variants || []).filter((variant) =>
      visibleVariantIdSet.has(String(variant._id))
    ),
  };

  res.status(200).json({
    status: 'success',
    data: { product: filteredProduct },
  });
});
