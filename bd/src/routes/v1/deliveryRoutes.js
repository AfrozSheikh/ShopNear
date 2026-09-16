import express from 'express';
import {
  getOrders,
  getOrder,
  getStats,
  updateOrderStatus,
} from '../../controllers/deliveryController.js';
import { protect, restrictTo } from '../../middleware/auth.js';
import { USER_ROLES } from '../../config/constants.js';

const router = express.Router();

// Every route here reads across all shops, so the gate is the whole router
// rather than each handler — a route added later is protected by default.
router.use(protect);
router.use(restrictTo(USER_ROLES.DELIVERY, USER_ROLES.ADMIN));

router.get('/stats', getStats);
router.get('/orders', getOrders);
router.get('/orders/:orderId', getOrder);
router.patch('/orders/:orderId/status', updateOrderStatus);

export default router;
