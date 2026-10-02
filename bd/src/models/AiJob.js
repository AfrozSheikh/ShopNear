import mongoose from 'mongoose';

/**
 * A bulk generation job: items processed one at a time by the in-process
 * worker (services/ai/content/bulkWorker.js), which resumes unfinished jobs
 * after a restart. Each item ends as a draft for review, never published.
 */
const itemSchema = new mongoose.Schema(
  {
    entityType: { type: String, required: true },
    entityId: { type: String, required: true },
    status: { type: String, enum: ['pending', 'done', 'failed', 'skipped'], default: 'pending' },
    attempts: { type: Number, default: 0 },
    error: String,
    contentId: { type: mongoose.Schema.Types.ObjectId, ref: 'AiContent' },
  },
  { _id: false }
);

const aiJobSchema = new mongoose.Schema(
  {
    contentType: { type: String, required: true },
    status: { type: String, enum: ['queued', 'running', 'done', 'cancelled'], default: 'queued', index: true },
    items: [itemSchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    instructions: String,
    startedAt: Date,
    finishedAt: Date,
  },
  { timestamps: true }
);

export default mongoose.model('AiJob', aiJobSchema);
