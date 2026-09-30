import express from 'express';
import {
  createShop,
  getMyShops,
  getShop,
  updateShop,
  deleteShop,
  searchNearbyShops,
  getShopStatistics,
  getShopPendingSummary,
  verifyShop,
  getPendingShops,
} from '../../controllers/shopController.js';
import {
  getAccount,
  onboardAccount,
  updateBankAccount,
  uploadAccountDocument,
  refreshAccount,
  getAccountTransactions,
} from '../../controllers/shopAccountController.js';
import { protect, restrictTo, checkShopOwnership } from '../../middleware/auth.js';
import { USER_ROLES } from '../../config/constants.js';
import {
  createShopValidation,
  shopDeliveryValidation,
  validate,
  objectIdValidation,
} from '../../middleware/validation.js';
import { uploadShopFields, upload } from '../../middleware/upload.js';

const router = express.Router();

// Middleware to parse multer body back into nested objects
const parseNestedBody = (req, res, next) => {
  if (req.body) {
    req.body.address = req.body.address || {};
    req.body.location = req.body.location || {};
    req.body.businessHours = req.body.businessHours || {};
    req.body.existingImages = [];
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
      if (key.startsWith('existingImages[')) {
        const match = key.match(/^existingImages\[(\d+)\]$/);
        if (match) {
          const index = parseInt(match[1]);
          req.body.existingImages[index] = req.body[key];
          delete req.body[key];
        }
      }
      if (key.startsWith('businessHours[')) {
        // Parse keys like businessHours[monday][open]
        const match = key.match(/^businessHours\[(\w+)\]\[(\w+)\]$/);
        if (match) {
          const day = match[1];
          const field = match[2];
          if (!req.body.businessHours[day]) {
            req.body.businessHours[day] = {};
          }
          let value = req.body[key];
          // Convert string 'true'/'false' to boolean for the closed field
          if (field === 'closed') {
            value = value === 'true';
          }
          req.body.businessHours[day][field] = value;
          delete req.body[key];
        }
      }
    }
    req.body.existingImages = req.body.existingImages.filter(Boolean);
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
  uploadShopFields,
  parseNestedBody,
  validate(createShopValidation),
  validate(shopDeliveryValidation),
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
    uploadShopFields,
    parseNestedBody,
    validate(shopDeliveryValidation),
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

router.get(
  '/:id/pending-summary',
  validate(objectIdValidation),
  checkShopOwnership,
  getShopPendingSummary
);

/* ----------------------- Razorpay Route (shop payouts) ---------------------- */
// The shopkeeper's "Account" area: onboard a linked account, submit bank/KYC, and
// view routed settlements. Ownership is enforced on every route.
router.get('/:id/account', validate(objectIdValidation), checkShopOwnership, getAccount);

router.get(
  '/:id/account/transactions',
  validate(objectIdValidation),
  checkShopOwnership,
  getAccountTransactions
);

router.post(
  '/:id/account/onboard',
  restrictTo(USER_ROLES.SHOP_OWNER),
  validate(objectIdValidation),
  checkShopOwnership,
  onboardAccount
);

router.patch(
  '/:id/account/bank',
  restrictTo(USER_ROLES.SHOP_OWNER),
  validate(objectIdValidation),
  checkShopOwnership,
  updateBankAccount
);

router.post(
  '/:id/account/documents',
  restrictTo(USER_ROLES.SHOP_OWNER),
  validate(objectIdValidation),
  checkShopOwnership,
  upload.single('document'),
  uploadAccountDocument
);

router.post(
  '/:id/account/refresh',
  validate(objectIdValidation),
  checkShopOwnership,
  refreshAccount
);

export default router;
