import express from 'express';
import {
  getShopProducts,
  getProduct,
  searchProducts,
  getAllProducts,
  updateProduct,
  deleteProduct,
} from '../../controllers/productController.js';
import { protect, restrictTo, checkShopOwnership } from '../../middleware/auth.js';
import { USER_ROLES } from '../../config/constants.js';
import {
  validate,
  objectIdValidation,
  shopIdValidation,
} from '../../middleware/validation.js';
import AppError from '../../utils/AppError.js';

const router = express.Router();
const legacyWriteDeprecationMessage =
  'Manual shop product writes are retired. Use the admin master catalog and the /api/v2/shops/:shopId/inventory flow instead.';

const blockLegacyProductWrite = (req, res, next) => {
  next(new AppError(legacyWriteDeprecationMessage, 410));
};

// Catalog identity (name, images, brand, category, attributes) belongs to the
// admin master catalog. A shop owner still owns the commercial terms of their
// own listing, so those fields stay editable on legacy products — anything else
// in the body is dropped rather than silently applied.
const SHOP_EDITABLE_PRODUCT_FIELDS = [
  'price',
  'mrp',
  'unit',
  'quantity',
  'isActive',
];

const restrictToCommercialFields = (req, res, next) => {
  const filtered = {};

  for (const field of SHOP_EDITABLE_PRODUCT_FIELDS) {
    if (req.body[field] !== undefined) {
      filtered[field] = req.body[field];
    }
  }

  if (Object.keys(filtered).length === 0) {
    return next(
      new AppError(
        `Only ${SHOP_EDITABLE_PRODUCT_FIELDS.join(', ')} can be edited on a shop listing. ` +
          'Product names, images and catalog details are managed in the admin master catalog.',
        400
      )
    );
  }

  req.body = filtered;
  next();
};

// Public routes
router.get('/', getAllProducts);
router.get('/search', searchProducts);
router.get('/shop/:shopId', validate(shopIdValidation), getShopProducts);
router.get('/:id', validate(objectIdValidation), getProduct);

// Protected routes
router.use(protect);

// Shop owner routes
router.use(restrictTo(USER_ROLES.SHOP_OWNER));

router.post(
  '/shop/:shopId',
  validate(shopIdValidation),
  checkShopOwnership,
  blockLegacyProductWrite
);

router.post(
  '/shop/:shopId/bulk',
  validate(shopIdValidation),
  checkShopOwnership,
  blockLegacyProductWrite
);

// Creating products manually is retired, but a shop owner must still be able to
// correct the price of, or remove, a listing they already own. Both handlers
// check ownership before touching anything.
router
  .route('/:id')
  .patch(
    validate(objectIdValidation),
    restrictToCommercialFields,
    updateProduct
  )
  .delete(validate(objectIdValidation), deleteProduct);

export default router;
