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
import { USER_ROLES } from '../../config/constants.js';

const router = express.Router();

// Public delivery verification routes (Accessible without login via WhatsApp / Delivery Link)
router.get('/public/:token', getPublicOrder);
router.post('/public/:token/verify', verifyPublicDeliveryOtp);

// Protected routes below
router.use(protect);
router.use(restrictTo(USER_ROLES.DELIVERY, USER_ROLES.ADMIN));

router.get('/stats', getStats);
router.get('/orders', getOrders);
router.get('/orders/:orderId', getOrder);
router.patch('/orders/:orderId/status', updateOrderStatus);

export default router;
