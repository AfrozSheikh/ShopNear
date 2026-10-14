import mongoose from 'mongoose';
import { AI_CONTENT_STATUS, AI_CONTENT_MATRIX, AI_LANGUAGES } from '../config/ai.js';

/**
 * One piece of AI-assisted content for one entity, content type and language
 * (e.g. the English FAQ of a product). The text lives in AiContentVersion;
 * `publishedVersion` is what the public site shows. Generating, editing or
 * translating never changes the published version until an admin publishes.
 *
 * Stored in `ai_content_items` — the shared database already has an
 * `aicontents` collection from another branch with a different schema.
 */
const aiContentSchema = new mongoose.Schema(
  {
    entityType: { type: String, required: true, enum: Object.keys(AI_CONTENT_MATRIX) },
    // ObjectId string (product/shop/service) or a slug key (category,
    // location, comparison, research) — see services/ai/sources.js.
    entityId: { type: String, required: true, maxlength: 200 },
    entityPath: { type: String, required: true, maxlength: 300 },
    entityName: { type: String, maxlength: 300 },
    contentType: { type: String, required: true },
    language: { type: String, enum: Object.keys(AI_LANGUAGES), default: 'en' },
    status: { type: String, enum: Object.values(AI_CONTENT_STATUS), default: AI_CONTENT_STATUS.DRAFT },
    currentVersion: { type: Number, default: 0 },
    publishedVersion: { type: Number, default: null },
    // Latest validation result of the current version.
    errorCount: { type: Number, default: 0 },
    warningCount: { type: Number, default: 0 },
    errorCodes: { type: [String], default: [] },
    maxSimilarity: { type: Number, default: 0 },
    lastModel: { type: String, default: null },
    sensitive: { type: Boolean, default: false },
    // Content refresh: the source data changed after the published version was written.
    stale: { type: Boolean, default: false },
    staleReason: { type: String, default: null },
    publishedSourceHash: { type: String, default: null },
    lastVerifiedAt: { type: Date, default: null },
    lastSourceUpdate: { type: Date, default: null },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    reviewNote: { type: String, maxlength: 1000, default: '' },
    publishedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, collection: 'ai_content_items' }
);

aiContentSchema.index({ entityType: 1, entityId: 1, contentType: 1, language: 1 }, { unique: true });
aiContentSchema.index({ status: 1, updatedAt: -1 });
aiContentSchema.index({ stale: 1, status: 1 });

const AiContent = mongoose.model('AiContent', aiContentSchema);

export default AiContent;
