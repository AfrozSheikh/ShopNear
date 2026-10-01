import catchAsync from '../../utils/catchAsync.js';
import catalogAdminService from '../../services/catalog/catalogAdminService.js';
import {
  imageToBase64,
  processImage,
  processImageAsJpeg,
  validateCatalogProductImage,
} from '../../middleware/upload.js';
import { parseStringArray } from '../../utils/catalog.js';
import AppError from '../../utils/AppError.js';

const toNullIfBlank = (value) => {
  if (value === undefined) {
    return undefined;
  }

  if (value === null || value === '' || value === 'null') {
    return null;
  }

  return value;
};

const extractSingleFile = (req, fieldNames) => {
  if (req.file) {
    return req.file;
  }

  for (const field of fieldNames) {
    const file = req.files?.[field]?.[0];
    if (file) {
      return file;
    }
  }

  return null;
};

const extractFileList = (req, fieldNames) => {
  for (const field of fieldNames) {
    if (req.files?.[field]?.length) {
      return req.files[field];
    }
  }

  return [];
};

const processSingleAsset = async (req, fieldNames) => {
  const file = extractSingleFile(req, fieldNames);
  if (!file) {
    return undefined;
  }

  if (!file.mimetype?.startsWith('image/')) {
    throw new AppError('Only image uploads are supported for catalog assets', 400);
  }

  const processed = await processImage(file, {
    width: 600,
    height: 600,
    format: 'jpeg',
    quality: 82,
  });

  return imageToBase64(processed.buffer, processed.mimetype);
};

const buildCategoryPayload = async (req) => ({
  ...req.body,
  parentId: toNullIfBlank(req.body.parentId),
  imageUrl: (await processSingleAsset(req, ['image'])) ?? req.body.imageUrl,
});

const buildBrandPayload = async (req) => ({
  ...req.body,
  logoUrl:
    (await processSingleAsset(req, ['logo', 'image'])) ?? req.body.logoUrl,
});

// Master products store uploaded images inline (base64), so every upload is
// forced to a JPEG and the total is capped well under MongoDB's 16 MB limit.
const MAX_MASTER_PRODUCT_IMAGE_BASE64 = 12 * 1024 * 1024;

const processMasterProductUpload = async (file, size, quality) => {
  if (!file.mimetype?.startsWith('image/')) {
    throw new AppError('Only image uploads are supported for catalog assets', 400);
  }
  const processed = await processImageAsJpeg(file, { width: size, height: size, quality });
  return imageToBase64(processed.buffer, processed.mimetype);
};

const buildMasterProductPayload = async (req) => {
  const galleryFiles = extractFileList(req, ['images', 'gallery']);
  const primaryFile = extractSingleFile(req, ['productImage']);

  // Check every file before processing any, so a bad gallery image fails fast.
  for (const file of [primaryFile, ...galleryFiles].filter(Boolean)) {
    await validateCatalogProductImage(file);
  }

  const galleryUploads = galleryFiles.length
    ? await Promise.all(galleryFiles.map((file) => processMasterProductUpload(file, 1200, 85)))
    : undefined;
  const primaryUpload = primaryFile
    ? await processMasterProductUpload(primaryFile, 1200, 85)
    : undefined;

  const totalSize = [primaryUpload, ...(galleryUploads || [])]
    .reduce((sum, url) => sum + (url?.length || 0), 0);
  if (totalSize > MAX_MASTER_PRODUCT_IMAGE_BASE64) {
    throw new AppError('Images are too large in total. Please upload fewer or smaller images.', 400);
  }

  const galleryUrls = galleryUploads;
  const primaryImageUrl = primaryUpload ?? req.body.primaryImageUrl;

  return {
    ...req.body,
    brandId: toNullIfBlank(req.body.brandId),
    productTypeId: toNullIfBlank(req.body.productTypeId),
    barcode: toNullIfBlank(req.body.barcode),
    sku: toNullIfBlank(req.body.sku),
    primaryImageUrl:
      primaryImageUrl || galleryUrls?.[0] || req.body.primaryImageUrl,
    galleryUrls:
      galleryUrls ??
      (req.body.galleryUrls ? parseStringArray(req.body.galleryUrls) : undefined),
  };
};

// A specification (variant) photo replaces the product photo on the product page
// when that specification is stocked, so it gets the same quality rules and 1200px
// rendition as master product photos (not the 600px category/brand asset path).
const processVariantImage = async (req) => {
  const file = extractSingleFile(req, ['image']);
  if (!file) return undefined;
  await validateCatalogProductImage(file);
  return processMasterProductUpload(file, 1200, 85);
};

const buildVariantPayload = async (req) => ({
  ...req.body,
  imageUrl: (await processVariantImage(req)) ?? req.body.imageUrl,
  masterProductId: toNullIfBlank(req.body.masterProductId),
  sku: toNullIfBlank(req.body.sku),
  barcode: toNullIfBlank(req.body.barcode),
});

export const listCategories = catchAsync(async (req, res) => {
  const result = await catalogAdminService.listCategories(req.query);
  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const createCategory = catchAsync(async (req, res) => {
  const category = await catalogAdminService.createCategory(
    await buildCategoryPayload(req),
    req.user
  );

  res.status(201).json({
    status: 'success',
    data: { category },
  });
});

export const getCategory = catchAsync(async (req, res) => {
  const category = await catalogAdminService.getCategoryById(req.params.categoryId);
  res.status(200).json({
    status: 'success',
    data: { category },
  });
});

export const updateCategory = catchAsync(async (req, res) => {
  const category = await catalogAdminService.updateCategory(
    req.params.categoryId,
    await buildCategoryPayload(req),
    req.user
  );

  res.status(200).json({
    status: 'success',
    data: { category },
  });
});

export const deleteCategory = catchAsync(async (req, res) => {
  await catalogAdminService.deleteCategory(req.params.categoryId, req.user);
  res.status(200).json({
    status: 'success',
    message: 'Category deleted successfully',
  });
});

export const updateCategoryStatus = catchAsync(async (req, res) => {
  const category = await catalogAdminService.updateCategoryStatus(
    req.params.categoryId,
    req.body.isActive,
    req.user
  );

  res.status(200).json({
    status: 'success',
    data: { category },
  });
});

export const listSubcategories = catchAsync(async (req, res) => {
  const result = await catalogAdminService.listSubcategories(req.query);
  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const createSubcategory = catchAsync(async (req, res) => {
  const subcategory = await catalogAdminService.createSubcategory(
    await buildCategoryPayload(req),
    req.user
  );

  res.status(201).json({
    status: 'success',
    data: { subcategory },
  });
});

export const getSubcategory = catchAsync(async (req, res) => {
  const subcategory = await catalogAdminService.getSubcategoryById(
    req.params.subcategoryId
  );

  res.status(200).json({
    status: 'success',
    data: { subcategory },
  });
});

export const updateSubcategory = catchAsync(async (req, res) => {
  const subcategory = await catalogAdminService.updateSubcategory(
    req.params.subcategoryId,
    await buildCategoryPayload(req),
    req.user
  );

  res.status(200).json({
    status: 'success',
    data: { subcategory },
  });
});

export const deleteSubcategory = catchAsync(async (req, res) => {
  await catalogAdminService.deleteSubcategory(req.params.subcategoryId, req.user);
  res.status(200).json({
    status: 'success',
    message: 'Subcategory deleted successfully',
  });
});

export const updateSubcategoryStatus = catchAsync(async (req, res) => {
  const subcategory = await catalogAdminService.updateSubcategoryStatus(
    req.params.subcategoryId,
    req.body.isActive,
    req.user
  );

  res.status(200).json({
    status: 'success',
    data: { subcategory },
  });
});

export const listProductTypes = catchAsync(async (req, res) => {
  const result = await catalogAdminService.listProductTypes(req.query);
  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const createProductType = catchAsync(async (req, res) => {
  const productType = await catalogAdminService.createProductType(
    req.body,
    req.user
  );

  res.status(201).json({
    status: 'success',
    data: { productType },
  });
});

export const updateProductType = catchAsync(async (req, res) => {
  const productType = await catalogAdminService.updateProductType(
    req.params.productTypeId,
    req.body,
    req.user
  );

  res.status(200).json({
    status: 'success',
    data: { productType },
  });
});

export const deleteProductType = catchAsync(async (req, res) => {
  await catalogAdminService.deleteProductType(req.params.productTypeId, req.user);
  res.status(200).json({
    status: 'success',
    message: 'Product type deleted successfully',
  });
});

export const updateProductTypeStatus = catchAsync(async (req, res) => {
  const productType = await catalogAdminService.updateProductTypeStatus(
    req.params.productTypeId,
    req.body.isActive,
    req.user
  );

  res.status(200).json({
    status: 'success',
    data: { productType },
  });
});

export const listAttributeDefinitions = catchAsync(async (req, res) => {
  const result = await catalogAdminService.listAttributeDefinitions(req.query);
  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const createAttributeDefinition = catchAsync(async (req, res) => {
  const attribute = await catalogAdminService.createAttributeDefinition(
    req.body,
    req.user
  );

  res.status(201).json({
    status: 'success',
    data: { attribute },
  });
});

export const updateAttributeDefinition = catchAsync(async (req, res) => {
  const attribute = await catalogAdminService.updateAttributeDefinition(
    req.params.attributeId,
    req.body,
    req.user
  );

  res.status(200).json({
    status: 'success',
    data: { attribute },
  });
});

export const deleteAttributeDefinition = catchAsync(async (req, res) => {
  await catalogAdminService.deleteAttributeDefinition(req.params.attributeId, req.user);
  res.status(200).json({
    status: 'success',
    message: 'Attribute definition deleted successfully',
  });
});

export const updateAttributeDefinitionStatus = catchAsync(async (req, res) => {
  const attribute = await catalogAdminService.updateAttributeDefinitionStatus(
    req.params.attributeId,
    req.body.isActive,
    req.user
  );

  res.status(200).json({
    status: 'success',
    data: { attribute },
  });
});

export const listBrands = catchAsync(async (req, res) => {
  const result = await catalogAdminService.listBrands(req.query);
  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const createBrand = catchAsync(async (req, res) => {
  const brand = await catalogAdminService.createBrand(
    await buildBrandPayload(req),
    req.user
  );

  res.status(201).json({
    status: 'success',
    data: { brand },
  });
});

export const getBrand = catchAsync(async (req, res) => {
  const brand = await catalogAdminService.getBrandById(req.params.brandId);
  res.status(200).json({
    status: 'success',
    data: { brand },
  });
});

export const updateBrand = catchAsync(async (req, res) => {
  const brand = await catalogAdminService.updateBrand(
    req.params.brandId,
    await buildBrandPayload(req),
    req.user
  );

  res.status(200).json({
    status: 'success',
    data: { brand },
  });
});

export const deleteBrand = catchAsync(async (req, res) => {
  await catalogAdminService.deleteBrand(req.params.brandId, req.user);
  res.status(200).json({
    status: 'success',
    message: 'Brand deleted successfully',
  });
});

export const updateBrandStatus = catchAsync(async (req, res) => {
  const brand = await catalogAdminService.updateBrandStatus(
    req.params.brandId,
    req.body.isActive,
    req.user
  );

  res.status(200).json({
    status: 'success',
    data: { brand },
  });
});

export const listMasterProducts = catchAsync(async (req, res) => {
  const result = await catalogAdminService.listMasterProducts(req.query);
  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const createMasterProduct = catchAsync(async (req, res) => {
  const product = await catalogAdminService.createMasterProduct(
    await buildMasterProductPayload(req),
    req.user
  );

  res.status(201).json({
    status: 'success',
    data: { product },
  });
});

export const importMasterProducts = catchAsync(async (req, res) => {
  const result = await catalogAdminService.importMasterProducts(
    {
      rows: Array.isArray(req.body.rows) ? req.body.rows : [],
      mode: req.body.mode,
    },
    req.user
  );

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const getMasterProduct = catchAsync(async (req, res) => {
  const product = await catalogAdminService.getMasterProductById(
    req.params.productId
  );

  res.status(200).json({
    status: 'success',
    data: { product },
  });
});

export const updateMasterProduct = catchAsync(async (req, res) => {
  const product = await catalogAdminService.updateMasterProduct(
    req.params.productId,
    await buildMasterProductPayload(req),
    req.user
  );

  res.status(200).json({
    status: 'success',
    data: { product },
  });
});

export const deleteMasterProduct = catchAsync(async (req, res) => {
  await catalogAdminService.deleteMasterProduct(req.params.productId, req.user);
  res.status(200).json({
    status: 'success',
    message: 'Master product deleted successfully',
  });
});

export const updateMasterProductStatus = catchAsync(async (req, res) => {
  const product = await catalogAdminService.updateMasterProductStatus(
    req.params.productId,
    req.body.isActive,
    req.user
  );

  res.status(200).json({
    status: 'success',
    data: { product },
  });
});

export const mergeMasterProduct = catchAsync(async (req, res) => {
  const result = await catalogAdminService.mergeMasterProduct(
    req.params.productId,
    req.body.targetProductId,
    req.user
  );

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const listProductVariants = catchAsync(async (req, res) => {
  const result = await catalogAdminService.listProductVariants(req.query);
  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const createProductVariant = catchAsync(async (req, res) => {
  const variant = await catalogAdminService.createProductVariant(
    await buildVariantPayload(req),
    req.user
  );

  res.status(201).json({
    status: 'success',
    data: { variant },
  });
});

export const getProductVariant = catchAsync(async (req, res) => {
  const variant = await catalogAdminService.getProductVariantById(
    req.params.variantId
  );

  res.status(200).json({
    status: 'success',
    data: { variant },
  });
});

export const updateProductVariant = catchAsync(async (req, res) => {
  const variant = await catalogAdminService.updateProductVariant(
    req.params.variantId,
    await buildVariantPayload(req),
    req.user
  );

  res.status(200).json({
    status: 'success',
    data: { variant },
  });
});

export const deleteProductVariant = catchAsync(async (req, res) => {
  await catalogAdminService.deleteProductVariant(req.params.variantId, req.user);
  res.status(200).json({
    status: 'success',
    message: 'Product variant deleted successfully',
  });
});

export const updateProductVariantStatus = catchAsync(async (req, res) => {
  const variant = await catalogAdminService.updateProductVariantStatus(
    req.params.variantId,
    req.body.isActive,
    req.user
  );

  res.status(200).json({
    status: 'success',
    data: { variant },
  });
});
