import express from 'express';
import {
  createProduct,
  getShopProducts,
  getProduct,
  updateProduct,
  deleteProduct,
  bulkUpsertProducts,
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
import { uploadMultiple } from '../../middleware/upload.js';

const router = express.Router();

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
  uploadMultiple,
  createProduct
);

router.post(
  '/shop/:shopId/bulk',
  validate(shopIdValidation),
  checkShopOwnership,
  bulkUpsertProducts
);

router
  .route('/:id')
  .patch(
    validate(objectIdValidation),
    uploadMultiple,
    updateProduct
  )
  .delete(
    validate(objectIdValidation),
    deleteProduct
  );

export default router;