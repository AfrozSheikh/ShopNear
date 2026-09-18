import express from 'express';
import {
  verifyPayment,
  abandonPayment,
  handleWebhook,
  getPayment,
  getMyPayments,
  getPaymentStatistics,
  processRefund,
} from '../../controllers/paymentController.js';
import { protect, restrictTo, checkShopOwnership } from '../../middleware/auth.js';
import { USER_ROLES } from '../../config/constants.js';
import {
  abandonPaymentValidation,
  validate,
  objectIdValidation,
  verifyPaymentValidation,
} from '../../middleware/validation.js';

const router = express.Router();

// Public webhook route (no auth)
router.post('/webhook', handleWebhook);

// Protected routes
router.use(protect);

// Customer routes
router.post('/verify', validate(verifyPaymentValidation), verifyPayment);
router.post('/abandon', validate(abandonPaymentValidation), abandonPayment);
router.get('/my-payments', getMyPayments);
router.get('/:id', validate(objectIdValidation), getPayment);

// Shop owner routes
router.get(
  '/shop/:shopId/statistics',
  restrictTo(USER_ROLES.SHOP_OWNER),
  validate(objectIdValidation),
  checkShopOwnership,
  getPaymentStatistics
);

// Admin routes
router.post(
  '/:paymentId/refund',
  restrictTo(USER_ROLES.ADMIN),
  validate(objectIdValidation),
  processRefund
);

export default router;
