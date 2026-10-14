import mongoose from 'mongoose';

/**
 * A bulk generation job: a list of entities to generate one content type
 * for. Processed one item at a time by services/ai/aiJobRunner.js; progress
 * is saved after every item, so a restart resumes where it stopped. Results
 * are drafts — a job never publishes anything.
 */
const aiJobSchema = new mongoose.Schema(
  {
    entityType: { type: String, required: true },
    contentType: { type: String, required: true },
    language: { type: String, default: 'en' },
    mode: { type: String, default: 'new' },
    selection: { type: String, enum: ['missing', 'stale', 'selected'], required: true },
    status: { type: String, enum: ['queued', 'running', 'completed', 'cancelled'], default: 'queued' },
    items: [
      {
        _id: false,
        entityId: String,
        name: String,
        status: { type: String, enum: ['pending', 'done', 'skipped', 'failed'], default: 'pending' },
        attempts: { type: Number, default: 0 },
        message: { type: String, maxlength: 500 },
      },
    ],
    counts: { done: { type: Number, default: 0 }, skipped: { type: Number, default: 0 }, failed: { type: Number, default: 0 }, pending: { type: Number, default: 0 } },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    // Why a queued job is waiting (e.g. the daily token budget was reached).
    pausedReason: { type: String, default: null },
    startedAt: Date,
    finishedAt: Date,
  },
  { timestamps: true, collection: 'ai_generation_jobs' }
);

aiJobSchema.index({ status: 1, createdAt: -1 });

const AiJob = mongoose.model('AiJob', aiJobSchema);

export default AiJob;
