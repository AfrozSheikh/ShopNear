import catchAsync from '../utils/catchAsync.js';
import ContentReview from '../models/ContentReview.js';
import AuditLog from '../models/AuditLog.js';
import contentHealthService from '../services/contentHealthService.js';
import { AUDIT_ACTIONS } from '../config/constants.js';

// GET /admin/content/reviews — every recorded page review.
export const getContentReviews = catchAsync(async (req, res) => {
  const reviews = await ContentReview.find()
    .populate('reviewedBy', 'fullName email')
    .sort({ pageKey: 1 })
    .lean();

  res.status(200).json({ status: 'success', data: { reviews } });
});

// PUT /admin/content/reviews — record a review of one page. Input is
// validated by the route; notes are stored as plain text.
export const saveContentReview = catchAsync(async (req, res) => {
  const { pageKey, status, notes = '', nextReviewAt = null } = req.body;

  const before = await ContentReview.findOne({ pageKey }).lean();
  const review = await ContentReview.findOneAndUpdate(
    { pageKey },
    {
      pageKey,
      status,
      notes,
      nextReviewAt: nextReviewAt ? new Date(nextReviewAt) : null,
      lastReviewedAt: new Date(),
      reviewedBy: req.user._id,
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).populate('reviewedBy', 'fullName email');

  await AuditLog.log({
    user: { _id: req.user._id, email: req.user.email, role: req.user.role },
    action: before ? AUDIT_ACTIONS.UPDATE : AUDIT_ACTIONS.CREATE,
    entityType: 'ContentReview',
    entityId: review._id,
    changes: {
      before: before ? { status: before.status, notes: before.notes, nextReviewAt: before.nextReviewAt } : null,
      after: { status: review.status, notes: review.notes, nextReviewAt: review.nextReviewAt },
    },
    description: `Content review recorded for ${pageKey}`,
    metadata: { method: 'saveContentReview', ipAddress: req.ip },
  });

  res.status(200).json({ status: 'success', data: { review } });
});

// GET /admin/content/health — quality report for shop/product/service pages.
export const getContentHealth = catchAsync(async (req, res) => {
  const report = await contentHealthService.getReport();
  res.status(200).json({ status: 'success', data: report });
});
