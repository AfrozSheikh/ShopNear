import mongoose from 'mongoose';
import { CONTENT_REVIEW_STATUS } from '../config/constants.js';

/**
 * The review state of one hand-written public page (/faq, /privacy, ...).
 *
 * The page copy itself lives in the frontend components; this only records
 * when an admin last checked it against how the platform actually works, and
 * what they found. Database-driven pages (shops, products, services) keep
 * their own updatedAt and are checked by the content-health report instead.
 */
const contentReviewSchema = new mongoose.Schema(
  {
    // Public path of the page, e.g. "/faq". Matches frontend/src/content/pages.js.
    pageKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 100,
      match: /^\/[a-z0-9/-]*$/,
    },
    status: {
      type: String,
      enum: Object.values(CONTENT_REVIEW_STATUS),
      default: CONTENT_REVIEW_STATUS.FRESH,
    },
    lastReviewedAt: { type: Date, default: null },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    // Only set for page types reviewed on a schedule; event-driven pages
    // (legal, company info) leave it empty and are reviewed when things change.
    nextReviewAt: { type: Date, default: null },
    // Plain text. Rendered as text by the admin UI, never as HTML.
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: true }
);

const ContentReview = mongoose.model('ContentReview', contentReviewSchema);

export default ContentReview;
