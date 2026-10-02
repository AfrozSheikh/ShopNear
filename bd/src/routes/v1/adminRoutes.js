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
import {
  adminResearchTopics,
  adminListResearch,
  adminGetResearch,
  adminCreateResearch,
  adminUpdateResearch,
  adminRunResearch,
  adminSubmitResearch,
  adminPublishResearch,
  adminArchiveResearch,
  adminRestoreResearch,
  adminDeleteResearch,
} from '../../controllers/researchController.js';
import { body } from 'express-validator';
import {
  aiDashboard, aiList, aiCandidates, aiDetail, aiGenerate, aiEdit, aiRestore, aiTransition,
  aiJobPreview, aiJobCreate, aiJobList, aiJobGet, aiJobCancel,
} from '../../controllers/aiContentController.js';
import rateLimiters from '../../middleware/rateLimiter.js';
import { ENTITY_TYPES } from '../../services/ai/content/sources.js';
import { TEMPLATES } from '../../services/ai/content/templates.js';
import { protect, restrictTo } from '../../middleware/auth.js';
import { USER_ROLES } from '../../config/constants.js';
import { validate, objectIdValidation } from '../../middleware/validation.js';
import { param, query } from 'express-validator';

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

// Original research (drafts, calculation runs, review, publishing)
const researchIdValidation = [param('id').isMongoId().withMessage('Invalid report ID')];
const placeSlug = (field) => body(field).optional({ values: 'falsy' }).isString().matches(/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u).isLength({ max: 80 });
const researchBodyValidation = [
  body('title').optional().isString().trim().isLength({ min: 5, max: 160 }),
  body('summary').optional().isString().isLength({ max: 600 }),
  body('interpretation').optional().isString().isLength({ max: 4000 }),
  body('extraLimitations').optional().isArray({ max: 10 }),
  body('extraLimitations.*').optional().isString().isLength({ max: 500 }),
  body('slug').optional().isString().matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).isLength({ max: 100 }),
  body('topic').optional().isString().isLength({ max: 40 }),
  placeSlug('scope.stateSlug'),
  placeSlug('scope.citySlug'),
  body('scope.placeName').optional().isString().isLength({ max: 120 }),
  body('scope.catalogCategoryId').optional({ values: 'falsy' }).isMongoId(),
  body('scope.catalogCategoryName').optional().isString().isLength({ max: 120 }),
  body('periodStart').optional({ values: 'falsy' }).isISO8601(),
  body('periodEnd').optional({ values: 'falsy' }).isISO8601(),
];
router.get('/research/topics', adminResearchTopics);
router.get('/research', adminListResearch);
router.post('/research', validate([body('title').isString().trim().isLength({ min: 5, max: 160 }), body('topic').isString(), ...researchBodyValidation]), adminCreateResearch);
router.get('/research/:id', validate(researchIdValidation), adminGetResearch);
router.put('/research/:id', validate([...researchIdValidation, ...researchBodyValidation]), adminUpdateResearch);
router.delete('/research/:id', validate(researchIdValidation), adminDeleteResearch);
router.post('/research/:id/run', validate(researchIdValidation), adminRunResearch);
router.post('/research/:id/submit', validate(researchIdValidation), adminSubmitResearch);
router.post('/research/:id/publish', validate(researchIdValidation), adminPublishResearch);
router.post('/research/:id/archive', validate(researchIdValidation), adminArchiveResearch);
router.post('/research/:id/restore', validate(researchIdValidation), adminRestoreResearch);

// AI-assisted content (generation, review, publishing, bulk jobs). Generation
// calls a paid AI provider: its own rate limit on top of the admin limit, and
// the service's daily cap.
const aiIdValidation = [param('id').isMongoId().withMessage('Invalid content ID')];
const contentTypeField = (field) => field.isIn(Object.keys(TEMPLATES)).withMessage('Unknown content type');
const entityIdField = body('entityId').isString().isLength({ min: 1, max: 160 }).matches(/^[\p{L}\p{N}]+(?:[-/][\p{L}\p{N}]+)*$/u);
router.get('/ai-content/dashboard', aiDashboard);
router.get('/ai-content/candidates', validate([contentTypeField(query('contentType'))]), aiCandidates);
router.post('/ai-content/generate', rateLimiters.aiGeneration, validate([
  body('entityType').isIn(ENTITY_TYPES), entityIdField, contentTypeField(body('contentType')),
  body('instructions').optional().isString().isLength({ max: 500 }), body('force').optional().isBoolean(),
]), aiGenerate);
router.post('/ai-content/jobs/preview', validate([contentTypeField(body('contentType')), body('entityIds').isArray({ min: 1, max: 500 })]), aiJobPreview);
router.post('/ai-content/jobs', rateLimiters.aiGeneration, validate([
  contentTypeField(body('contentType')), body('entityIds').isArray({ min: 1, max: 500 }), body('entityIds.*').isString().isLength({ max: 160 }),
  body('confirm').isInt({ min: 1 }), body('instructions').optional().isString().isLength({ max: 500 }),
]), aiJobCreate);
router.get('/ai-content/jobs', aiJobList);
router.get('/ai-content/jobs/:id', validate(aiIdValidation), aiJobGet);
router.post('/ai-content/jobs/:id/cancel', validate(aiIdValidation), aiJobCancel);
router.get('/ai-content', aiList);
router.get('/ai-content/:id', validate(aiIdValidation), aiDetail);
router.put('/ai-content/:id', validate([...aiIdValidation, body('output').isObject()]), aiEdit);
router.post('/ai-content/:id/restore', validate([...aiIdValidation, body('version').isInt({ min: 1 })]), aiRestore);
router.post('/ai-content/:id/:action', validate([...aiIdValidation, param('action').isIn(['submit', 'approve', 'reject', 'publish', 'unpublish', 'archive']), body('reason').optional().isString().isLength({ max: 300 })]), aiTransition);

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
