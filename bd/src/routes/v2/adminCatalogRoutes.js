import express from 'express';
import { protect, restrictTo } from '../../middleware/auth.js';
import { USER_ROLES } from '../../config/constants.js';
import { validate } from '../../middleware/validation.js';
import { upload } from '../../middleware/upload.js';
import {
  brandCreateValidation,
  brandIdParamValidation,
  brandUpdateValidation,
  catalogListValidation,
  categoryCreateValidation,
  categoryIdParamValidation,
  categoryUpdateValidation,
  masterProductCreateValidation,
  masterProductImportValidation,
  masterProductIdParamValidation,
  masterProductMergeValidation,
  masterProductUpdateValidation,
  productTypeCreateValidation,
  productTypeIdParamValidation,
  productTypeUpdateValidation,
  attributeDefinitionCreateValidation,
  attributeDefinitionIdParamValidation,
  attributeDefinitionUpdateValidation,
  productVariantCreateValidation,
  productVariantIdParamValidation,
  productVariantUpdateValidation,
  statusUpdateValidation,
  subcategoryCreateValidation,
  subcategoryIdParamValidation,
  subcategoryUpdateValidation,
} from '../../middleware/catalogValidation.js';
import {
  createBrand,
  createAttributeDefinition,
  createCategory,
  createMasterProduct,
  createProductType,
  createProductVariant,
  importMasterProducts,
  createSubcategory,
  deleteAttributeDefinition,
  deleteBrand,
  deleteCategory,
  deleteMasterProduct,
  deleteProductType,
  deleteProductVariant,
  deleteSubcategory,
  getProductVariant,
  getBrand,
  getCategory,
  getMasterProduct,
  getSubcategory,
  listAttributeDefinitions,
  listBrands,
  listCategories,
  listMasterProducts,
  listProductTypes,
  listProductVariants,
  mergeMasterProduct,
  listSubcategories,
  updateAttributeDefinition,
  updateAttributeDefinitionStatus,
  updateBrand,
  updateBrandStatus,
  updateCategory,
  updateCategoryStatus,
  updateMasterProduct,
  updateMasterProductStatus,
  updateProductType,
  updateProductTypeStatus,
  updateProductVariant,
  updateProductVariantStatus,
  updateSubcategory,
  updateSubcategoryStatus,
} from '../../controllers/catalog/adminCatalogController.js';

const router = express.Router();
const uploadCatalogAsset = upload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'logo', maxCount: 1 },
]);
const uploadMasterProductAssets = upload.fields([
  { name: 'productImage', maxCount: 1 },
  { name: 'images', maxCount: 5 },
  { name: 'gallery', maxCount: 5 },
]);

router.use(protect);
router.use(restrictTo(USER_ROLES.ADMIN));

router
  .route('/categories')
  .get(validate(catalogListValidation), listCategories)
  .post(uploadCatalogAsset, validate(categoryCreateValidation), createCategory);

router
  .route('/categories/:categoryId')
  .get(validate(categoryIdParamValidation), getCategory)
  .patch(
    uploadCatalogAsset,
    validate([...categoryIdParamValidation, ...categoryUpdateValidation]),
    updateCategory
  )
  .delete(validate(categoryIdParamValidation), deleteCategory);

router.patch(
  '/categories/:categoryId/status',
  validate([...categoryIdParamValidation, ...statusUpdateValidation]),
  updateCategoryStatus
);

router
  .route('/subcategories')
  .get(validate(catalogListValidation), listSubcategories)
  .post(
    uploadCatalogAsset,
    validate(subcategoryCreateValidation),
    createSubcategory
  );

router
  .route('/subcategories/:subcategoryId')
  .get(validate(subcategoryIdParamValidation), getSubcategory)
  .patch(
    uploadCatalogAsset,
    validate([...subcategoryIdParamValidation, ...subcategoryUpdateValidation]),
    updateSubcategory
  )
  .delete(validate(subcategoryIdParamValidation), deleteSubcategory);

router.patch(
  '/subcategories/:subcategoryId/status',
  validate([...subcategoryIdParamValidation, ...statusUpdateValidation]),
  updateSubcategoryStatus
);

router
  .route('/product-types')
  .get(validate(catalogListValidation), listProductTypes)
  .post(validate(productTypeCreateValidation), createProductType);

router
  .route('/product-types/:productTypeId')
  .patch(
    validate([...productTypeIdParamValidation, ...productTypeUpdateValidation]),
    updateProductType
  )
  .delete(validate(productTypeIdParamValidation), deleteProductType);

router.patch(
  '/product-types/:productTypeId/status',
  validate([...productTypeIdParamValidation, ...statusUpdateValidation]),
  updateProductTypeStatus
);

router
  .route('/attributes')
  .get(validate(catalogListValidation), listAttributeDefinitions)
  .post(validate(attributeDefinitionCreateValidation), createAttributeDefinition);

router
  .route('/attributes/:attributeId')
  .patch(
    validate([
      ...attributeDefinitionIdParamValidation,
      ...attributeDefinitionUpdateValidation,
    ]),
    updateAttributeDefinition
  )
  .delete(validate(attributeDefinitionIdParamValidation), deleteAttributeDefinition);

router.patch(
  '/attributes/:attributeId/status',
  validate([...attributeDefinitionIdParamValidation, ...statusUpdateValidation]),
  updateAttributeDefinitionStatus
);

router
  .route('/brands')
  .get(validate(catalogListValidation), listBrands)
  .post(uploadCatalogAsset, validate(brandCreateValidation), createBrand);

router
  .route('/brands/:brandId')
  .get(validate(brandIdParamValidation), getBrand)
  .patch(
    uploadCatalogAsset,
    validate([...brandIdParamValidation, ...brandUpdateValidation]),
    updateBrand
  )
  .delete(validate(brandIdParamValidation), deleteBrand);

router.patch(
  '/brands/:brandId/status',
  validate([...brandIdParamValidation, ...statusUpdateValidation]),
  updateBrandStatus
);

router
  .route('/products')
  .get(validate(catalogListValidation), listMasterProducts)
  .post(
    uploadMasterProductAssets,
    validate(masterProductCreateValidation),
    createMasterProduct
  );

router.post(
  '/products/import',
  validate(masterProductImportValidation),
  importMasterProducts
);

router
  .route('/products/:productId')
  .get(validate(masterProductIdParamValidation), getMasterProduct)
  .patch(
    uploadMasterProductAssets,
    validate([...masterProductIdParamValidation, ...masterProductUpdateValidation]),
    updateMasterProduct
  )
  .delete(validate(masterProductIdParamValidation), deleteMasterProduct);

router.patch(
  '/products/:productId/status',
  validate([...masterProductIdParamValidation, ...statusUpdateValidation]),
  updateMasterProductStatus
);

router.post(
  '/products/:productId/merge',
  validate([...masterProductIdParamValidation, ...masterProductMergeValidation]),
  mergeMasterProduct
);

router
  .route('/variants')
  .get(validate(catalogListValidation), listProductVariants)
  .post(
    uploadCatalogAsset,
    validate(productVariantCreateValidation),
    createProductVariant
  );

router
  .route('/variants/:variantId')
  .get(validate(productVariantIdParamValidation), getProductVariant)
  .patch(
    uploadCatalogAsset,
    validate([...productVariantIdParamValidation, ...productVariantUpdateValidation]),
    updateProductVariant
  )
  .delete(validate(productVariantIdParamValidation), deleteProductVariant);

router.patch(
  '/variants/:variantId/status',
  validate([...productVariantIdParamValidation, ...statusUpdateValidation]),
  updateProductVariantStatus
);

export default router;
