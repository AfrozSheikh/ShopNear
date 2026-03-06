import express from 'express';
import {
  createOrder,
  getMyOrders,
  getShopOrders,
  getOrder,
  acceptOrder,
  rejectOrder,
  completeOrder,
  cancelOrder,
  getOrderStatistics,
  rateOrder,
} from '../../controllers/orderController.js';
import { protect, restrictTo, checkShopOwnership } from '../../middleware/auth.js';
import { USER_ROLES } from '../../config/constants.js';
import {
  createOrderValidation,
  validate,
  objectIdValidation,
  shopIdValidation,
} from '../../middleware/validation.js';

const router = express.Router();

// Protected routes
router.use(protect);

// Customer routes
router.post('/', validate(createOrderValidation), createOrder);
router.get('/my-orders', getMyOrders);
router.patch('/:id/cancel', validate(objectIdValidation), cancelOrder);
router.post('/:id/rate', validate(objectIdValidation), rateOrder);

// Shop owner routes
router.get(
  '/shop/:shopId',
  validate(shopIdValidation),
  checkShopOwnership,
  getShopOrders
);

router.get(
  '/shop/:shopId/statistics',
  validate(shopIdValidation),
  checkShopOwnership,
  getOrderStatistics
);

router.patch(
  '/:orderId/shop/:shopId/accept',
  validate(shopIdValidation),
  checkShopOwnership,
  acceptOrder
);

router.patch(
  '/:orderId/shop/:shopId/reject',
  validate(shopIdValidation),
  checkShopOwnership,
  rejectOrder
);

router.patch(
  '/:orderId/shop/:shopId/complete',
  validate(shopIdValidation),
  checkShopOwnership,
  completeOrder
);

// Common routes
router.get('/:id', validate(objectIdValidation), getOrder);

export default router;