import mongoose from 'mongoose';

/**
 * One version of an AiContent: generated, edited by an admin, restored, or
 * translated. Versions are never modified, so every published text can be
 * traced to its source data, model, prompt template and author.
 *
 * `sourceData` is the fact sheet's public facts (services/ai/sources.js) —
 * no personal or private data is ever part of it.
 */
const aiContentVersionSchema = new mongoose.Schema(
  {
    content: { type: mongoose.Schema.Types.ObjectId, ref: 'AiContent', required: true },
    version: { type: Number, required: true, min: 1 },
    origin: { type: String, enum: ['ai', 'edit', 'restore', 'translation'], required: true },
    mode: { type: String, default: 'new' }, // new | refresh | simplify | expand
    basedOnVersion: { type: Number, default: null },
    body: { type: mongoose.Schema.Types.Mixed, required: true },
    provider: { type: String, default: null },
    model: { type: String, default: null },
    templateId: { type: String, default: null },
    instructions: { type: String, maxlength: 500, default: '' },
    sourceData: { type: mongoose.Schema.Types.Mixed, default: null },
    sourceHash: { type: String, default: null },
    validation: {
      ok: Boolean,
      errors: [{ _id: false, code: String, message: String }],
      warnings: [{ _id: false, code: String, message: String }],
      stats: { type: mongoose.Schema.Types.Mixed },
      checkedAt: Date,
    },
    usage: { inputTokens: Number, outputTokens: Number, costUsd: Number },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, collection: 'ai_content_versions' }
);

aiContentVersionSchema.index({ content: 1, version: -1 }, { unique: true });

const AiContentVersion = mongoose.model('AiContentVersion', aiContentVersionSchema);

export default AiContentVersion;
