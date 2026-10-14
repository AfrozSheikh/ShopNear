import mongoose from 'mongoose';
import { RESEARCH_STATUS, RESEARCH_DATASETS, PERIOD_PRESETS } from '../config/research.js';

/**
 * One piece of original research: what is studied (dataset + scope + period)
 * and the editorial text around it. The numbers live in versioned
 * ResearchSnapshot documents; `publishedVersion` points at the one the public
 * page shows, so a published report never changes when the data does.
 *
 * Text fields are plain text (rendered as text, never as HTML).
 *
 * Stored in `research_reports` (not `researchreports`, which another branch's
 * schema already uses in the shared database).
 */
const researchReportSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 110 },
    // Fixed once the report has been published, so citations keep working.
    slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 80, match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/ },
    summary: { type: String, trim: true, maxlength: 300, default: '' },
    researchQuestion: { type: String, trim: true, maxlength: 300, default: '' },
    dataset: { type: String, required: true, enum: Object.keys(RESEARCH_DATASETS) },
    scope: {
      catalogCategoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'CatalogCategory', default: null },
      categorySlug: { type: String, default: null },
      categoryName: { type: String, default: null },
      stateSlug: { type: String, default: null },
      citySlug: { type: String, default: null },
      cityName: { type: String, default: null },
      stateName: { type: String, default: null },
    },
    period: {
      preset: { type: String, enum: PERIOD_PRESETS, default: 'last_quarter' },
      // Custom periods only, 'YYYY-MM'.
      start: { type: String, default: null, match: /^\d{4}-\d{2}$/ },
      end: { type: String, default: null, match: /^\d{4}-\d{2}$/ },
    },
    // Editorial text, shown under "Interpretation" — clearly apart from the data.
    interpretation: { type: String, trim: true, maxlength: 3000, default: '' },
    // Extra, report-specific limitations (the dataset adds its own).
    extraLimitations: { type: String, trim: true, maxlength: 1500, default: '' },
    status: { type: String, enum: Object.values(RESEARCH_STATUS), default: RESEARCH_STATUS.DRAFT },
    latestVersion: { type: Number, default: 0 },
    publishedVersion: { type: Number, default: null },
    datePublished: { type: Date, default: null }, // first publication
    dateModified: { type: Date, default: null }, // last publication of a new version or text change
    everPublished: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, collection: 'research_reports' }
);

researchReportSchema.index({ slug: 1 }, { unique: true });
researchReportSchema.index({ status: 1, dateModified: -1 });
researchReportSchema.index({ status: 1, 'scope.categorySlug': 1, 'scope.citySlug': 1 });

const ResearchReport = mongoose.model('ResearchReport', researchReportSchema);

export default ResearchReport;
