import mongoose from 'mongoose';

/**
 * The calculated results of one research report at one point in time.
 * Every "Run calculation" creates a new version; versions are never edited,
 * so any published number can be traced to when and how it was produced.
 *
 * `result` holds only aggregated figures (see utils/research.js builders) —
 * never customer, order or booking records, and never database ids.
 */
const researchSnapshotSchema = new mongoose.Schema(
  {
    report: { type: mongoose.Schema.Types.ObjectId, ref: 'ResearchReport', required: true },
    version: { type: Number, required: true, min: 1 },
    dataset: { type: String, required: true },
    methodologyVersion: { type: Number, required: true },
    generatedAt: { type: Date, required: true },
    generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    scopeLabel: { type: String, default: '' },
    // Data period (null for point-in-time snapshots such as listed prices).
    period: { start: String, end: String, label: String, months: [String] },
    previousPeriod: { start: String, end: String, label: String, months: [String] },
    asOf: { type: String, default: null }, // 'YYYY-MM-DD' for point-in-time snapshots
    sources: [{ _id: false, name: String, type: { type: String }, description: String }],
    result: { type: mongoose.Schema.Types.Mixed, required: true },
    // What changed against the previously published version (key figures only).
    changes: { type: [mongoose.Schema.Types.Mixed], default: [] },
    checks: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { timestamps: true, collection: 'research_snapshots' }
);

researchSnapshotSchema.index({ report: 1, version: -1 }, { unique: true });

const ResearchSnapshot = mongoose.model('ResearchSnapshot', researchSnapshotSchema);

export default ResearchSnapshot;
