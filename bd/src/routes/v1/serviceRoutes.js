import express from 'express';
import {
  createService,
  getShopServices,
  getService,
  updateService,
  deleteService,
  getAvailableSlots,
  getAllServices,
} from '../../controllers/serviceController.js';
import { protect, restrictTo, checkShopOwnership } from '../../middleware/auth.js';
import { USER_ROLES } from '../../config/constants.js';
import { validate, objectIdValidation } from '../../middleware/validation.js';
import { uploadMultiple } from '../../middleware/upload.js';

const router = express.Router();

// Public routes
router.get('/', getAllServices);
router.get('/shop/:shopId', getShopServices);
router.get('/shop/:shopId/available-slots/:serviceId', getAvailableSlots);
router.get('/:id', validate(objectIdValidation), getService);

// Protected routes
router.use(protect);

router.post(
  '/shop/:shopId',
  restrictTo(USER_ROLES.SHOP_OWNER),
  uploadMultiple,
  createService
);

router.patch(
  '/:id',
  restrictTo(USER_ROLES.SHOP_OWNER),
  uploadMultiple,
  updateService
);

router.delete(
  '/:id',
  restrictTo(USER_ROLES.SHOP_OWNER),
  deleteService
);

export default router;
