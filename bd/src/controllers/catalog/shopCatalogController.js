import catchAsync from '../../utils/catchAsync.js';
import shopCatalogService from '../../services/catalog/shopCatalogService.js';

export const getCatalogCategories = catchAsync(async (req, res) => {
  const categories = await shopCatalogService.getCategories(req.query);
  res.status(200).json({
    status: 'success',
    data: { categories },
  });
});

export const getCatalogSubcategories = catchAsync(async (req, res) => {
  const subcategories = await shopCatalogService.getSubcategories(req.query);
  res.status(200).json({
    status: 'success',
    data: { subcategories },
  });
});

export const getCatalogBrands = catchAsync(async (req, res) => {
  const brands = await shopCatalogService.getBrands(req.query);
  res.status(200).json({
    status: 'success',
    data: { brands },
  });
});

export const getCatalogProductTypes = catchAsync(async (req, res) => {
  const productTypes = await shopCatalogService.getProductTypes(req.query);
  res.status(200).json({
    status: 'success',
    data: { productTypes },
  });
});

export const searchCatalogProducts = catchAsync(async (req, res) => {
  const result = await shopCatalogService.searchProducts(req.query, {
    shopId: req.params.shopId,
  });
  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const getCatalogProduct = catchAsync(async (req, res) => {
  const product = await shopCatalogService.getProductById(req.params.productId);
  res.status(200).json({
    status: 'success',
    data: { product },
  });
});
