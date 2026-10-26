import express from 'express';
import {
  createOrder,
  quoteOrder,
  getMyOrders,
  getShopOrders,
  getOrder,
  acceptOrder,
  rejectOrder,
  completeOrder,
  cancelOrder,
  getOrderStatistics,
  rateOrder,
  updateFulfillmentStatus,
  recordOrderPayment,
  setDeliveryEstimate,
} from '../../controllers/orderController.js';
import { downloadInvoice } from '../../controllers/invoiceController.js';
import { protect, restrictTo, checkShopOwnership } from '../../middleware/auth.js';
import { USER_ROLES } from '../../config/constants.js';
import rateLimiters from '../../middleware/rateLimiter.js';
import {
  createOrderValidation,
  quoteOrderValidation,
  recordOrderPaymentValidation,
  deliveryEstimateValidation,
  validate,
  objectIdValidation,
  shopIdValidation,
  orderIdValidation,
} from '../../middleware/validation.js';

const router = express.Router();

// Protected routes
router.use(protect);

// Customer-only routes (admin & shop_owner cannot buy)
router.post('/', restrictTo(USER_ROLES.CUSTOMER), validate(createOrderValidation), createOrder);
router.post(
  '/quote',
  rateLimiters.orderQuote,
  restrictTo(USER_ROLES.CUSTOMER),
  validate(quoteOrderValidation),
  quoteOrder
);
router.get('/my-orders', restrictTo(USER_ROLES.CUSTOMER), getMyOrders);
router.patch('/:orderId/cancel', restrictTo(USER_ROLES.CUSTOMER), cancelOrder);
router.post('/:id/rate', restrictTo(USER_ROLES.CUSTOMER), validate(objectIdValidation), rateOrder);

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
  validate([...shopIdValidation, ...orderIdValidation]),
  checkShopOwnership,
  acceptOrder
);

router.patch(
  '/:orderId/shop/:shopId/reject',
  validate([...shopIdValidation, ...orderIdValidation]),
  checkShopOwnership,
  rejectOrder
);

router.patch(
  '/:orderId/shop/:shopId/complete',
  validate([...shopIdValidation, ...orderIdValidation]),
  checkShopOwnership,
  completeOrder
);

router.post(
  '/:orderId/shop/:shopId/payments',
  validate([...shopIdValidation, ...orderIdValidation, ...recordOrderPaymentValidation]),
  checkShopOwnership,
  recordOrderPayment
);

// Fulfillment lifecycle — advancing order through stages (shop owner)
router.patch(
  '/:orderId/shop/:shopId/fulfillment-status',
  validate([...shopIdValidation, ...orderIdValidation]),
  checkShopOwnership,
  updateFulfillmentStatus
);

// Expected delivery time quoted by the shop after accepting
router.patch(
  '/:orderId/shop/:shopId/delivery-time',
  validate([...shopIdValidation, ...orderIdValidation, ...deliveryEstimateValidation]),
  checkShopOwnership,
  setDeliveryEstimate
);

// Common routes
router.get('/:id', validate(objectIdValidation), getOrder);

// Invoice download (customer, shop owner, or admin)
router.get('/:orderId/invoice', downloadInvoice);

export default router;
