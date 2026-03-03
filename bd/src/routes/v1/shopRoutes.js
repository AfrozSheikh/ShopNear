import express from 'express';
import {
  createShop,
  getMyShops,
  getShop,
  updateShop,
  deleteShop,
  searchNearbyShops,
  getShopStatistics,
  verifyShop,
  getPendingShops,
} from '../../controllers/shopController.js';
import { protect, restrictTo, checkShopOwnership } from '../../middleware/auth.js';
import { USER_ROLES } from '../../config/constants.js';
import {
  createShopValidation,
  validate,
  objectIdValidation,
} from '../../middleware/validation.js';
import { uploadMultiple } from '../../middleware/upload.js';

const router = express.Router();

// Middleware to parse multer body back into nested objects
const parseNestedBody = (req, res, next) => {
  if (req.body) {
    req.body.address = req.body.address || {};
    req.body.location = req.body.location || {};
    for (const key in req.body) {
      if (key.startsWith('address[')) {
        const subKey = key.replace('address[', '').replace(']', '');
        req.body.address[subKey] = req.body[key];
        delete req.body[key];
      }
      if (key.startsWith('location[')) {
        const subKey = key.replace('location[', '').replace(']', '');
        req.body.location[subKey] = parseFloat(req.body[key]);
        delete req.body[key];
      }
    }
    // Convert flat location to GeoJSON Point
    if (req.body.location.lat && req.body.location.lng) {
      req.body.location = {
        type: 'Point',
        coordinates: [req.body.location.lng, req.body.location.lat]
      };
    }
  }
  next();
};

// Public routes
router.get('/search', searchNearbyShops);
router.get('/:id', validate(objectIdValidation), getShop);

// Protected routes
router.use(protect);

// Admin routes (Higher priority to avoid shadowing)
router.get('/admin/pending', restrictTo(USER_ROLES.ADMIN), getPendingShops);
router.patch('/:id/verify', restrictTo(USER_ROLES.ADMIN), validate(objectIdValidation), verifyShop);

// Shop owner routes
router.post(
  '/',
  restrictTo(USER_ROLES.SHOP_OWNER),
  uploadMultiple,
  parseNestedBody,
  validate(createShopValidation),
  createShop
);

router.get(
  '/owner/me',
  restrictTo(USER_ROLES.SHOP_OWNER),
  getMyShops
);

router
  .route('/:id')
  .patch(
    validate(objectIdValidation),
    checkShopOwnership,
    uploadMultiple,
    parseNestedBody,
    updateShop
  )
  .delete(
    validate(objectIdValidation),
    checkShopOwnership,
    deleteShop
  );

router.get(
  '/:id/statistics',
  validate(objectIdValidation),
  checkShopOwnership,
  getShopStatistics
);

export default router;