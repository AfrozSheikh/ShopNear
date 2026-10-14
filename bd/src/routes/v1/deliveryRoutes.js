import express from 'express';
import {
  getOrders,
  getOrder,
  getStats,
  updateOrderStatus,
  getPublicOrder,
  verifyPublicDeliveryOtp,
} from '../../controllers/deliveryController.js';
import { protect, restrictTo } from '../../middleware/auth.js';
import rateLimiters from '../../middleware/rateLimiter.js';
import { USER_ROLES } from '../../config/constants.js';

const router = express.Router();

// The delivery boy's page, opened from the WhatsApp link with no login — the
// unguessable token in the link is the only credential.
router.get('/public/:token', getPublicOrder);
router.post('/public/:token/verify', rateLimiters.deliveryOtp, verifyPublicDeliveryOtp);

// Every route below reads across all shops, so the gate is the rest of the
// router rather than each handler — a route added later is protected by default.
router.use(protect);
router.use(restrictTo(USER_ROLES.DELIVERY, USER_ROLES.ADMIN));

router.get('/stats', getStats);
router.get('/orders', getOrders);
router.get('/orders/:orderId', getOrder);
router.patch('/orders/:orderId/status', updateOrderStatus);

export default router;
