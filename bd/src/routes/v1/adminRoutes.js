import express from 'express';
import {
  getDashboardStats,
  getUsers,
  updateUserStatus,
  getAuditLogs,
  getAuditSummary,
  getSystemHealth,
  cleanupOldLogs,
  getAllShops,
} from '../../controllers/adminController.js';
import { protect, restrictTo } from '../../middleware/auth.js';
import { USER_ROLES } from '../../config/constants.js';
import { validate, objectIdValidation } from '../../middleware/validation.js';

const router = express.Router();

// All admin routes require authentication and admin role
router.use(protect);
router.use(restrictTo(USER_ROLES.ADMIN));

// Dashboard
router.get('/dashboard/stats', getDashboardStats);
router.get('/system/health', getSystemHealth);

// User management
router.get('/users', getUsers);
router.patch('/users/:userId/status', validate(objectIdValidation), updateUserStatus);

// Shop management
router.get('/shops', getAllShops);

// Audit logs
router.get('/audit/logs', getAuditLogs);
router.get('/audit/summary', getAuditSummary);
router.post('/audit/cleanup', cleanupOldLogs);

export default router;