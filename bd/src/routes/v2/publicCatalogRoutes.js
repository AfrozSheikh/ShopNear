import express from 'express';
import {
  getPublicCatalogAttributes,
  getPublicCatalogCategories,
  getPublicCatalogProduct,
  getPublicCatalogProducts,
  getPublicCatalogProductTypes,
  getPublicCatalogSubcategories,
} from '../../controllers/catalog/publicCatalogController.js';
import {
  catalogListValidation,
  masterProductIdParamValidation,
  shopCatalogBrowseValidation,
} from '../../middleware/catalogValidation.js';
import { validate } from '../../middleware/validation.js';

const router = express.Router();

router.get('/categories', validate(catalogListValidation), getPublicCatalogCategories);
router.get('/subcategories', validate(shopCatalogBrowseValidation), getPublicCatalogSubcategories);
router.get('/products', validate(shopCatalogBrowseValidation), getPublicCatalogProducts);
router.get('/products/:productId', validate(masterProductIdParamValidation), getPublicCatalogProduct);
router.get('/product-types', validate(shopCatalogBrowseValidation), getPublicCatalogProductTypes);
router.get('/attributes', validate(shopCatalogBrowseValidation), getPublicCatalogAttributes);

export default router;
