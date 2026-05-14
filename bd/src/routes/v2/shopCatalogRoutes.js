import express from 'express';
import {
  checkShopOwnership,
  protect,
  restrictToShopOwner,
} from '../../middleware/auth.js';
import { validate, shopIdValidation } from '../../middleware/validation.js';
import {
  catalogListValidation,
  masterProductIdParamValidation,
  shopCatalogBrowseValidation,
} from '../../middleware/catalogValidation.js';
import {
  getCatalogBrands,
  getCatalogCategories,
  getCatalogProduct,
  getCatalogProductTypes,
  getCatalogSubcategories,
  searchCatalogProducts,
} from '../../controllers/catalog/shopCatalogController.js';

const router = express.Router({ mergeParams: true });

router.use(protect);
router.use(restrictToShopOwner);
router.use(validate(shopIdValidation));
router.use(checkShopOwnership);

router.get(
  '/categories',
  validate(catalogListValidation),
  getCatalogCategories
);
router.get(
  '/subcategories',
  validate(shopCatalogBrowseValidation),
  getCatalogSubcategories
);
router.get(
  '/brands',
  validate(shopCatalogBrowseValidation),
  getCatalogBrands
);
router.get(
  '/product-types',
  validate(shopCatalogBrowseValidation),
  getCatalogProductTypes
);
router.get(
  '/products/search',
  validate(shopCatalogBrowseValidation),
  searchCatalogProducts
);
router.get(
  '/products/:productId',
  validate(masterProductIdParamValidation),
  getCatalogProduct
);

export default router;
