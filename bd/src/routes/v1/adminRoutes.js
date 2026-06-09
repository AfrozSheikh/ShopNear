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
} from '../../controllers/adminController.js';
import { protect, restrictTo } from '../../middleware/auth.js';
import { USER_ROLES } from '../../config/constants.js';
import { validate, objectIdValidation } from '../../middleware/validation.js';
import { param } from 'express-validator';

const router = express.Router();

// Custom validation for userId param
const userIdValidation = [
  param('userId').isMongoId().withMessage('Invalid user ID format'),
];

// All admin routes require authentication and admin role
router.use(protect);
router.use(restrictTo(USER_ROLES.ADMIN));

// Dashboard
router.get('/dashboard/stats', getDashboardStats);
router.get('/analytics/overview', getAnalyticsOverview);
router.get('/system/health', getSystemHealth);

// User management
router.get('/users', getUsers);
router.patch('/users/:userId/status', validate(userIdValidation), updateUserStatus);
router.delete('/users/:userId', validate(userIdValidation), deleteUser);

// Shop management
router.get('/shops', getAllShops);
router.delete('/shops/:shopId', deleteShop);

// Service management
router.get('/services', getAllServices);
router.delete('/services/:serviceId', deleteService);

// Audit logs
router.get('/audit/logs', getAuditLogs);
router.get('/audit/summary', getAuditSummary);
router.post('/audit/cleanup', cleanupOldLogs);

export default router;
