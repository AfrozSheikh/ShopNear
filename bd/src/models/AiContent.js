import mongoose from 'mongoose';
import { CONTENT_STATUSES } from '../config/ai.js';

/**
 * AI-assisted content for one entity and content type (e.g. the overview of
 * product X). Every generation and every human edit is a new version; the
 * page shows only the version that was published, and only while it still
 * validates against the live source data.
 *
 * Kept per version for auditing: who/what produced it (provider, model,
 * template id), the hash of the source data it was based on, its validation
 * result, and who reviewed and published it. The source data itself is not
 * stored (it is public listing data, re-read on demand).
 *
 * Manually written content on the entity (a product's own description, etc.)
 * is never touched: AI content lives here and is shown alongside it.
 */
const versionSchema = new mongoose.Schema(
  {
    version: { type: Number, required: true },
    origin: { type: String, enum: ['ai', 'human-edit', 'restore'], required: true },
    output: { type: mongoose.Schema.Types.Mixed, required: true },
    validation: { type: mongoose.Schema.Types.Mixed, required: true }, // { passed, issues[] }
    sourceDataHash: { type: String, required: true },
    templateId: String,
    provider: String,
    model: String,
    instructions: String,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const historySchema = new mongoose.Schema(
  {
    at: { type: Date, default: Date.now },
    action: String, // generated, edited, submitted, approved, published, unpublished, rejected, restored, archived, failed
    version: Number,
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    detail: String,
  },
  { _id: false }
);

const aiContentSchema = new mongoose.Schema(
  {
    entityType: { type: String, required: true },
    // Listing id, catalogue id, "<state>/<city>[/<category>]" or research slug.
    entityId: { type: String, required: true },
    contentType: { type: String, required: true },
    language: { type: String, default: 'en' },
    path: String, // the public page, for the dashboard
    status: { type: String, enum: CONTENT_STATUSES, default: 'draft' },
    versions: [versionSchema],
    currentVersion: Number, // the version under review / being edited
    publishedVersion: { type: Number, default: null },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
    publishedAt: Date,
    lastVerifiedAt: Date, // last time the published version re-validated against live data
    stale: { type: Boolean, default: false }, // source data changed since the published version
    hidden: { type: Boolean, default: false }, // published version no longer validates: not served
    history: [historySchema],
  },
  { timestamps: true }
);

aiContentSchema.index({ entityType: 1, entityId: 1, contentType: 1, language: 1 }, { unique: true });
aiContentSchema.index({ status: 1, updatedAt: -1 });
aiContentSchema.index({ contentType: 1, status: 1 });

export default mongoose.model('AiContent', aiContentSchema);
