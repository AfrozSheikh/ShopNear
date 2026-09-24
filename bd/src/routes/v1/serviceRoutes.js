import express from 'express';
import {
  createService,
  createStandaloneService,
  getMyServices,
  getShopServices,
  getService,
  updateService,
  deleteService,
  getAvailableSlots,
  getAllServices,
  verifyService,
  getCategories,
  getAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../../controllers/serviceController.js';
import { protect, restrictTo, optionalAuth } from '../../middleware/auth.js';
import { USER_ROLES } from '../../config/constants.js';
import {
  validate,
  objectIdValidation,
  shopIdValidation,
  createServiceValidation,
  updateServiceValidation,
} from '../../middleware/validation.js';
import { uploadMultiple } from '../../middleware/upload.js';

const router = express.Router();

// ── Public GET routes ────────────────────────────────────────────────────────
router.get('/', getAllServices);
router.get('/shop/:shopId', optionalAuth, getShopServices);
router.get('/shop/:shopId/available-slots/:serviceId', getAvailableSlots);
router.get('/available-slots/:serviceId', getAvailableSlots); // standalone (no shop)

// Service categories
router.get('/categories', getCategories);
router.get('/categories/admin', protect, restrictTo(USER_ROLES.ADMIN), getAdminCategories);
router.post('/categories', protect, restrictTo(USER_ROLES.ADMIN), createCategory);
router.patch('/categories/:id', protect, restrictTo(USER_ROLES.ADMIN), updateCategory);
router.delete('/categories/:id', protect, restrictTo(USER_ROLES.ADMIN), deleteCategory);

// /owner/me must be registered BEFORE /:id so Express doesn't treat "me" as an id.
// It carries its own auth middleware so it doesn't need router.use(protect).
router.get('/owner/me', protect, restrictTo(USER_ROLES.SHOP_OWNER), getMyServices);

// Public single-service detail — also before router.use(protect)
router.get('/:id', optionalAuth, validate(objectIdValidation), getService);

// ── Protected mutation routes ─────────────────────────────────────────────────
router.use(protect);

// Admin verify service
router.patch('/:id/verify', restrictTo(USER_ROLES.ADMIN), validate(objectIdValidation), verifyService);

router.post('/', restrictTo(USER_ROLES.SHOP_OWNER), uploadMultiple, validate(createServiceValidation), createStandaloneService);
router.post('/shop/:shopId', restrictTo(USER_ROLES.SHOP_OWNER), validate(shopIdValidation), uploadMultiple, validate(createServiceValidation), createService);
router.patch('/:id', restrictTo(USER_ROLES.SHOP_OWNER), validate(objectIdValidation), uploadMultiple, validate(updateServiceValidation), updateService);
router.delete('/:id', restrictTo(USER_ROLES.SHOP_OWNER), deleteService);

export default router;
