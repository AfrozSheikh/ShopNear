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
} from '../../controllers/adminController.js';
import { getContentReviews, saveContentReview, getContentHealth } from '../../controllers/contentController.js';
import { protect, restrictTo } from '../../middleware/auth.js';
import { USER_ROLES, CONTENT_REVIEW_STATUS } from '../../config/constants.js';
import { validate, objectIdValidation } from '../../middleware/validation.js';
import { param, body, query } from 'express-validator';
import { getReferralReport } from '../../controllers/referralController.js';
import programmaticSeoService from '../../services/programmaticSeoService.js';
import {
  adminListResearch,
  adminResearchTopics,
  adminGetResearch,
  adminGetSnapshot,
  adminCreateResearch,
  adminUpdateResearch,
  adminGenerateResearch,
  adminResearchAction,
  adminDeleteResearch,
} from '../../controllers/researchController.js';
import { RESEARCH_DATASETS, PERIOD_PRESETS } from '../../config/research.js';
import rateLimiters from '../../middleware/rateLimiter.js';
import {
  aiConfigInfo, aiDashboard, aiList, aiGet, aiEntity, aiGenerate, aiEdit, aiRestore, aiRevalidate, aiTranslate,
  aiTransition, aiFreshness, aiBulkPreview, aiBulkCreate, aiBulkList, aiBulkGet, aiBulkCancel,
} from '../../controllers/aiContentController.js';
import { entityIdValidator as aiEntityIdValidator } from './aiContentRoutes.js';
import { AI_CONTENT_MATRIX, AI_CONTENT_STATUS, AI_LANGUAGES } from '../../config/ai.js';
import catchAsync from '../../utils/catchAsync.js';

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
router.get('/system/health', getSystemHealth);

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

// Content review — review state of the hand-written pages, and a quality
// report for shop/product/service listings.
const contentReviewValidation = [
  body('pageKey').isString().trim().matches(/^\/[a-z0-9/-]{0,99}$/).withMessage('pageKey must be a site path like /faq'),
  body('status').isIn(Object.values(CONTENT_REVIEW_STATUS)).withMessage('Invalid review status'),
  body('notes').optional().isString().trim().isLength({ max: 1000 }).withMessage('Notes can be at most 1000 characters'),
  body('nextReviewAt').optional({ nullable: true }).isISO8601().withMessage('nextReviewAt must be a date'),
];
router.get('/content/reviews', getContentReviews);
router.put('/content/reviews', validate(contentReviewValidation), saveContentReview);
router.get('/content/health', getContentHealth);

// Referral traffic (anonymous daily counters; see services/referralService.js)
router.get('/analytics/referrals', getReferralReport);

// Programmatic SEO registry: templates, candidate pages and index decisions
router.get('/seo/programmatic', catchAsync(async (req, res) => {
  res.status(200).json({ status: 'success', data: await programmaticSeoService.getRegistry() });
}));

// Original research. Admins choose a fixed dataset, scope and period; there
// is no free-form query. Text is stored as plain text.
const researchId = [param('id').isMongoId().withMessage('Invalid research ID')];
const researchText = [
  body('title').optional().isString().trim().isLength({ min: 10, max: 110 }).withMessage('Title must be 10–110 characters'),
  body('slug').optional({ values: 'falsy' }).isString().trim().isLength({ max: 80 }).matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).withMessage('URL may use lowercase letters, numbers and hyphens'),
  body('summary').optional().isString().trim().isLength({ max: 300 }),
  body('researchQuestion').optional().isString().trim().isLength({ max: 300 }),
  body('interpretation').optional().isString().trim().isLength({ max: 3000 }),
  body('extraLimitations').optional().isString().trim().isLength({ max: 1500 }),
  body('scope').optional().isObject(),
  body('scope.catalogCategoryId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid category'),
  body('scope.location').optional({ values: 'falsy' }).isString().matches(/^[a-z0-9-]+\/[a-z0-9-]+$/).withMessage('Invalid location'),
  body('period').optional().isObject(),
  body('period.preset').optional().isIn(PERIOD_PRESETS).withMessage('Invalid period'),
  body('period.start').optional({ values: 'falsy' }).matches(/^\d{4}-\d{2}$/).withMessage('Start month must be YYYY-MM'),
  body('period.end').optional({ values: 'falsy' }).matches(/^\d{4}-\d{2}$/).withMessage('End month must be YYYY-MM'),
];
router.get('/research', adminListResearch);
router.get('/research/topics', adminResearchTopics);
router.post('/research', validate([
  body('title').isString().trim().isLength({ min: 10, max: 110 }).withMessage('Title must be 10–110 characters'),
  body('dataset').isIn(Object.keys(RESEARCH_DATASETS)).withMessage('Choose a dataset'),
  ...researchText,
]), adminCreateResearch);
router.get('/research/:id', validate(researchId), adminGetResearch);
router.get('/research/:id/versions/:version', validate([...researchId, param('version').isInt({ min: 1 })]), adminGetSnapshot);
router.put('/research/:id', validate([...researchId, ...researchText]), adminUpdateResearch);
// Runs database aggregations: rate-limited.
router.post('/research/:id/generate', rateLimiters.researchGenerate, validate(researchId), adminGenerateResearch);
router.post('/research/:id/:action', validate([
  ...researchId,
  param('action').isIn(['submit', 'return', 'publish', 'archive', 'restore']).withMessage('Unknown action'),
  body('version').optional().isInt({ min: 1 }),
]), adminResearchAction);
router.delete('/research/:id', validate(researchId), adminDeleteResearch);

// AI-assisted content. Generation and translation call a paid provider:
// admin-only, validated, length-limited and rate-limited per admin.
const aiId = [param('id').isMongoId().withMessage('Invalid content ID')];
const aiEntityTypes = Object.keys(AI_CONTENT_MATRIX);
router.get('/ai-content/config', aiConfigInfo);
router.get('/ai-content/dashboard', aiDashboard);
router.get('/ai-content', validate([
  query('entityType').optional().isIn(aiEntityTypes),
  query('status').optional().isIn(Object.values(AI_CONTENT_STATUS)),
  query('language').optional().isIn(Object.keys(AI_LANGUAGES)),
  query('contentType').optional().isString().isLength({ max: 40 }),
  query('flagged').optional().isIn(['hallucination', 'similar', 'errors']),
  query('stale').optional().isIn(['true', 'false']),
  query('model').optional().isString().isLength({ max: 80 }),
  query('reviewer').optional().isMongoId(),
  query('from').optional().isISO8601(),
  query('to').optional().isISO8601(),
  query('q').optional().isString().trim().isLength({ max: 80 }),
  query('page').optional().isInt({ min: 1, max: 1000 }).toInt(),
]), aiList);
router.get('/ai-content/entity', validate([
  query('type').isIn(aiEntityTypes),
  aiEntityIdValidator('id', 'type'),
]), aiEntity);
router.post('/ai-content/generate', rateLimiters.aiGenerate, validate([
  body('entityType').isIn(aiEntityTypes),
  aiEntityIdValidator('entityId', 'entityType', body),
  body('contentType').isString().isLength({ max: 40 }),
  body('mode').optional().isIn(['new', 'refresh', 'simplify', 'expand']),
  body('instructions').optional().isString().trim().isLength({ max: 500 }).withMessage('Instructions are limited to 500 characters'),
  body('force').optional().isBoolean(),
]), aiGenerate);
router.post('/ai-content/freshness', rateLimiters.researchGenerate, aiFreshness);
router.post('/ai-content/bulk/preview', validate([
  body('entityType').isIn(aiEntityTypes),
  body('contentType').isString().isLength({ max: 40 }),
  body('selection').isIn(['missing', 'stale', 'selected']),
  body('entityIds').optional().isArray({ max: 1000 }),
]), aiBulkPreview);
router.post('/ai-content/bulk', rateLimiters.aiGenerate, validate([
  body('entityType').isIn(aiEntityTypes),
  body('contentType').isString().isLength({ max: 40 }),
  body('selection').isIn(['missing', 'stale', 'selected']),
  body('entityIds').optional().isArray({ max: 1000 }),
  body('confirm').isBoolean(),
]), aiBulkCreate);
router.get('/ai-content/bulk', aiBulkList);
router.get('/ai-content/bulk/:id', validate(aiId), aiBulkGet);
router.post('/ai-content/bulk/:id/cancel', validate(aiId), aiBulkCancel);
router.get('/ai-content/:id', validate(aiId), aiGet);
// Edited content is size-limited by the output schema; 20 KB covers any of them.
router.post('/ai-content/:id/edit', validate([...aiId, body('body').isObject(), body('body').custom((v) => JSON.stringify(v).length <= 20000).withMessage('Content is too long')]), aiEdit);
router.post('/ai-content/:id/restore', validate([...aiId, body('version').isInt({ min: 1 })]), aiRestore);
router.post('/ai-content/:id/revalidate', validate(aiId), aiRevalidate);
router.post('/ai-content/:id/translate', rateLimiters.aiGenerate, validate([...aiId, body('language').isIn(['hi', 'mr'])]), aiTranslate);
router.post('/ai-content/:id/:action', validate([
  ...aiId,
  param('action').isIn(['submit', 'approve', 'reject', 'publish', 'unpublish', 'archive', 'reopen']),
  body('note').optional().isString().trim().isLength({ max: 1000 }),
]), aiTransition);

// Audit logs
router.get('/audit/logs', getAuditLogs);
router.get('/audit/summary', getAuditSummary);
router.post('/audit/cleanup', cleanupOldLogs);

export default router;
