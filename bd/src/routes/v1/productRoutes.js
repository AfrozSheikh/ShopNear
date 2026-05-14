import express from 'express';
import {
  getShopProducts,
  getProduct,
  searchProducts,
  getAllProducts,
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

router
  .route('/:id')
  .patch(
    validate(objectIdValidation),
    blockLegacyProductWrite
  )
  .delete(
    validate(objectIdValidation),
    blockLegacyProductWrite
  );

export default router;
