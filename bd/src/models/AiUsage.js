import mongoose from 'mongoose';

/**
 * One row per AI provider call: what it cost and whether it worked. Used for
 * the daily limit, the admin dashboard and cost reporting. No prompts or
 * outputs are stored here.
 */
const aiUsageSchema = new mongoose.Schema(
  {
    at: { type: Date, default: Date.now },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    entityType: String,
    entityId: String,
    contentType: String,
    provider: String,
    model: String,
    inputTokens: { type: Number, default: 0 },
    outputTokens: { type: Number, default: 0 },
    costUsd: { type: Number, default: 0 },
    outcome: { type: String, enum: ['ok', 'invalid', 'refused', 'error'], required: true },
    errorCode: String,
    bulkJob: { type: mongoose.Schema.Types.ObjectId, ref: 'AiJob' },
  },
  { versionKey: false }
);

aiUsageSchema.index({ at: -1 });
// Usage rows are kept for a year.
aiUsageSchema.index({ at: 1 }, { expireAfterSeconds: 365 * 24 * 60 * 60 });

export default mongoose.model('AiUsage', aiUsageSchema);
