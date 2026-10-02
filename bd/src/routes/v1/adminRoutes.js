import express from 'express';
import {
  getDashboardStats,
  getAnalyticsOverview,
  getUsers,
  updateUserStatus,
  getAuditLogs,
  getAuditSummary,
  getSystemHealth,
  cleanupOldLogs,
  getAllShops,
  getAllServices,
  deleteUser,
  deleteShop,
  deleteService,
  // Read-only observatory
  getShopById,
  getShopOrders,
  getOrderById,
  getShopServices,
  getAllOrdersAdmin,
  getAllAppointmentsAdmin,
  getAppointmentByIdAdmin,
  getContentHealth,
} from '../../controllers/adminController.js';
import { getReferralReport } from '../../controllers/referralController.js';
import { getProgrammaticSeoAudit } from '../../controllers/seoController.js';
import { protect, restrictTo } from '../../middleware/auth.js';
import { USER_ROLES } from '../../config/constants.js';
import { validate, objectIdValidation } from '../../middleware/validation.js';
import { param } from 'express-validator';

const router = express.Router();

// Custom validation for userId param
const userIdValidation = [
  param('userId').isMongoId().withMessage('Invalid user ID format'),
];

const shopIdValidation = [
  param('shopId').isMongoId().withMessage('Invalid shop ID format'),
];

const appointmentIdValidation = [
  param('appointmentId').isMongoId().withMessage('Invalid appointment ID format'),
];

const orderIdValidation = [
  param('orderId').isMongoId().withMessage('Invalid order ID format'),
];

// All admin routes require authentication and admin role
router.use(protect);
router.use(restrictTo(USER_ROLES.ADMIN));

// Dashboard
router.get('/dashboard/stats', getDashboardStats);
router.get('/analytics/overview', getAnalyticsOverview);
router.get('/analytics/referrals', getReferralReport);
router.get('/system/health', getSystemHealth);
router.get('/content/health', getContentHealth);
router.get('/seo/programmatic', getProgrammaticSeoAudit);

// User management
router.get('/users', getUsers);
router.patch('/users/:userId/status', validate(userIdValidation), updateUserStatus);
router.delete('/users/:userId', validate(userIdValidation), deleteUser);

// Shop management (verification + read)
router.get('/shops', getAllShops);
router.get('/shops/:shopId', validate(shopIdValidation), getShopById);
router.get('/shops/:shopId/orders', validate(shopIdValidation), getShopOrders);
router.get('/shops/:shopId/orders/:orderId', validate([...shopIdValidation, ...orderIdValidation]), getOrderById);
router.get('/shops/:shopId/services', validate(shopIdValidation), getShopServices);
router.delete('/shops/:shopId', deleteShop);

// Platform-wide orders
router.get('/orders', getAllOrdersAdmin);
router.get('/orders/:orderId', validate(orderIdValidation), getOrderById);

// Platform-wide service orders (appointment bookings), kept apart from product orders
router.get('/appointments', getAllAppointmentsAdmin);
router.get('/appointments/:appointmentId', validate(appointmentIdValidation), getAppointmentByIdAdmin);

// Service management
router.get('/services', getAllServices);
router.delete('/services/:serviceId', deleteService);

// Audit logs
router.get('/audit/logs', getAuditLogs);
router.get('/audit/summary', getAuditSummary);
router.post('/audit/cleanup', cleanupOldLogs);

export default router;
