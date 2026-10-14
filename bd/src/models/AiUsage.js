import mongoose from 'mongoose';

/**
 * One AI provider call: who asked, for what, how many tokens, and whether it
 * worked. Used for the daily token budget, cost estimates and the admin
 * usage view. No prompt or content text is stored here. Entries expire after
 * 400 days.
 */
const aiUsageSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    provider: String,
    model: String,
    contentType: String,
    entityType: String,
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'AiJob', default: null },
    inputTokens: { type: Number, default: 0 },
    outputTokens: { type: Number, default: 0 },
    costUsd: { type: Number, default: null },
    status: { type: String, enum: ['success', 'failed', 'rejected'], default: 'success' },
    error: { type: String, maxlength: 500 },
    durationMs: Number,
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'ai_usage_log' }
);

aiUsageSchema.index({ createdAt: 1 }, { expireAfterSeconds: 400 * 24 * 60 * 60, name: 'expire_after_400_days' });

const AiUsage = mongoose.model('AiUsage', aiUsageSchema);

export default AiUsage;
