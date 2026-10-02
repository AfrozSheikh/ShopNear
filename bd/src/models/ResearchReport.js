import mongoose from 'mongoose';
import { REPORT_STATUSES } from '../config/research.js';

/**
 * An original-research report. The editorial parts (title, summary,
 * interpretation, extra limitations) are written by an admin; the figures are
 * never typed in — each run of the calculation stores a frozen, versioned
 * snapshot of aggregated results, and the public page shows the published
 * version only, so a report never changes silently when the data does.
 * Snapshots hold aggregates that cleared the privacy thresholds; no customer,
 * order or shop-level records.
 */

const versionSchema = new mongoose.Schema(
  {
    version: { type: Number, required: true },
    generatedAt: { type: Date, required: true },
    methodologyVersion: { type: Number, required: true },
    dataStart: Date,
    dataEnd: Date,
    // The calculated result: sample sizes, visible groups, suppressed groups
    // (label + reason only), findings, comparisons, notes.
    result: { type: mongoose.Schema.Types.Mixed, required: true },
    // The publishing checklist as evaluated for this version.
    quality: { type: mongoose.Schema.Types.Mixed, required: true },
    publishedAt: Date,
  },
  { _id: false }
);

const historySchema = new mongoose.Schema(
  {
    at: { type: Date, default: Date.now },
    action: { type: String, required: true }, // created, updated, run, submitted, published, archived, restored
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    detail: String,
  },
  { _id: false }
);

const researchReportSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 120 },
    summary: { type: String, trim: true, maxlength: 600 },
    topic: { type: String, required: true },
    // What the report is about. Location and category are stored as their
    // canonical slugs/ids so reports can be found from those pages.
    scope: {
      stateSlug: String,
      citySlug: String,
      placeName: String,
      catalogCategoryId: String,
      catalogCategoryName: String,
    },
    periodStart: Date,
    periodEnd: Date,
    // Editor's reading of the figures, shown separately from the observations.
    interpretation: { type: String, trim: true, maxlength: 4000 },
    // Limitations specific to this report, in addition to the topic's own.
    extraLimitations: [{ type: String, trim: true, maxlength: 500 }],
    status: { type: String, enum: REPORT_STATUSES, default: 'draft', index: true },
    versions: [versionSchema],
    // The version the public page shows (null until first published).
    publishedVersion: { type: Number, default: null },
    datePublished: Date,
    dateModified: Date,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    history: [historySchema],
  },
  { timestamps: true }
);

researchReportSchema.index({ status: 1, datePublished: -1 });
researchReportSchema.index({ 'scope.citySlug': 1, status: 1 });
researchReportSchema.index({ 'scope.catalogCategoryId': 1, status: 1 });

export default mongoose.model('ResearchReport', researchReportSchema);
