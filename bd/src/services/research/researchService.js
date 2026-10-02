/**
 * Original research: drafting, calculating, reviewing and publishing reports
 * built from ShopNear's own data (datasets.js), and serving the published
 * versions.
 *
 * Workflow: draft → (run calculation) → review → published → archived.
 *  - Each run stores a new frozen version; the public page shows only the
 *    version that was published, until an admin publishes a newer one.
 *  - Publishing requires every required check in qualityChecks() to pass, so
 *    a report built on too little data, without sources or limitations, or
 *    duplicating another published report cannot go out.
 *  - Every change is recorded in the report's own history (kept for as long
 *    as the report exists).
 */
import ResearchReport from '../../models/ResearchReport.js';
import AppError from '../../utils/AppError.js';
import { METHODOLOGY_VERSION, RESEARCH_THRESHOLDS, RESEARCH_TOPICS } from '../../config/research.js';
import { runDataset } from './datasets.js';
import { endOfDay, startOfDay } from '../../utils/researchStats.js';
import { notifyListingsChanged } from '../../utils/listingEvents.js';

const REVIEW_AFTER_DAYS = 90;
const CACHE_TTL_MS = 10 * 60 * 1000;

const slugify = (text) =>
  String(text || '')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100) || 'report';

const sameScope = (a = {}, b = {}) =>
  ['stateSlug', 'citySlug', 'catalogCategoryId'].every((k) => (a[k] || null) === (b[k] || null));

const overlaps = (a, b) => {
  if (!a.periodStart || !b.periodStart) return true; // point-in-time topics: same topic + scope is a duplicate
  return new Date(a.periodStart) <= new Date(b.periodEnd) && new Date(b.periodStart) <= new Date(a.periodEnd);
};

/**
 * The publishing checklist for one version of a report. Internal: shown to
 * admins, never presented to readers as a credibility score.
 */
export const qualityChecks = (report, version, { duplicateOf = null } = {}) => {
  const r = version?.result || {};
  const topic = RESEARCH_TOPICS[report.topic] || {};
  const visibleGroups = (r.rows || []).length;
  const checks = [
    { key: 'calculated', label: 'Figures calculated from ShopNear data', pass: Boolean(version), required: true },
    {
      key: 'sample',
      label: `At least ${RESEARCH_THRESHOLDS.minVisibleGroups} groups clear the privacy and sample thresholds`,
      pass: visibleGroups >= RESEARCH_THRESHOLDS.minVisibleGroups,
      required: true,
      detail: `${visibleGroups} reported, ${(r.suppressed || []).length} suppressed`,
    },
    { key: 'findings', label: 'Findings stated from the data', pass: (r.findings || []).length > 0, required: true },
    {
      key: 'period',
      label: topic.pointInTime ? 'Snapshot date recorded' : 'Data period is over (no partial period)',
      pass: topic.pointInTime ? Boolean(version?.dataEnd) : Boolean(report.periodEnd) && new Date(report.periodEnd) < new Date(),
      required: true,
    },
    { key: 'methodology', label: 'Methodology documented', pass: (r.methodology || []).length > 0, required: true },
    { key: 'sources', label: 'Data sources named', pass: (r.sources || []).length > 0, required: true },
    { key: 'limitations', label: 'Limitations stated', pass: (r.limitations || []).length + (report.extraLimitations || []).length > 0, required: true },
    { key: 'privacy', label: 'Only aggregates that clear the privacy thresholds', pass: !(r.rows || []).some((row) => row.customers != null && row.customers < RESEARCH_THRESHOLDS.minCustomersPerGroup), required: true },
    { key: 'editorial', label: 'Title and summary written', pass: Boolean(report.title?.trim() && report.summary?.trim()), required: true },
    { key: 'duplicate', label: 'Not a duplicate of another published report', pass: !duplicateOf, required: true, detail: duplicateOf ? `/research/${duplicateOf}` : undefined },
    { key: 'interpretation', label: 'Editorial interpretation (optional, shown separately from the data)', pass: Boolean(report.interpretation?.trim()), required: false },
  ];
  return { passed: checks.filter((c) => c.required).every((c) => c.pass), checks };
};

class ResearchService {
  constructor() {
    this.cache = new Map();
  }

  // Published research changed: drop cached reports, and let the sitemap (and
  // other public-page caches listening for changes) rebuild.
  invalidate() {
    this.cache.clear();
    notifyListingsChanged('research');
  }

  async cached(key, build) {
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value;
    const value = await build();
    this.cache.set(key, { at: Date.now(), value });
    return value;
  }

  topics() {
    return Object.entries(RESEARCH_TOPICS).map(([key, t]) => ({ key, ...t }));
  }

  async uniqueSlug(base, excludeId) {
    let slug = slugify(base);
    for (let i = 2; await ResearchReport.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) }); i += 1) {
      slug = `${slugify(base)}-${i}`;
    }
    return slug;
  }

  async duplicateOf(report) {
    const others = await ResearchReport.find({ _id: { $ne: report._id }, topic: report.topic, status: 'published' }, { slug: 1, scope: 1, periodStart: 1, periodEnd: 1 }).lean();
    return others.find((o) => sameScope(o.scope, report.scope) && overlaps(o, report))?.slug || null;
  }

  async find(id) {
    const report = await ResearchReport.findById(id);
    if (!report) throw new AppError('Research report not found', 404);
    return report;
  }

  // ── Admin ──────────────────────────────────────────────────────────────

  async list() {
    return ResearchReport.find({}, { versions: 0, history: 0 }).sort({ updatedAt: -1 }).lean();
  }

  async get(id) {
    const report = await this.find(id);
    const latest = report.versions[report.versions.length - 1];
    return {
      ...report.toObject(),
      latestQuality: latest ? qualityChecks(report, latest, { duplicateOf: await this.duplicateOf(report) }) : null,
    };
  }

  async create(data, user) {
    const topic = RESEARCH_TOPICS[data.topic];
    if (!topic?.available) throw new AppError('This research topic cannot be produced from ShopNear data.', 400);
    if (topic.requiresScope && !data.scope?.citySlug && !data.scope?.stateSlug) throw new AppError('This topic needs a place.', 400);
    if (!topic.pointInTime && (!data.periodStart || !data.periodEnd)) throw new AppError('This topic needs a data period.', 400);
    if (data.periodStart && data.periodEnd && new Date(data.periodStart) >= new Date(data.periodEnd)) throw new AppError('The period must end after it starts.', 400);
    const report = await ResearchReport.create({
      title: data.title,
      slug: await this.uniqueSlug(data.slug || data.title),
      summary: data.summary,
      topic: data.topic,
      scope: data.scope || {},
      // Whole days: from the start of the first to the end of the last (UTC).
      periodStart: topic.pointInTime ? undefined : startOfDay(data.periodStart),
      periodEnd: topic.pointInTime ? undefined : endOfDay(data.periodEnd),
      createdBy: user?._id,
      history: [{ action: 'created', by: user?._id, detail: `${data.topic}` }],
    });
    return report;
  }

  async update(id, data, user) {
    const report = await this.find(id);
    if (report.status === 'archived') throw new AppError('Restore the report before editing it.', 400);
    const wasPublished = report.publishedVersion != null;
    const editable = ['title', 'summary', 'interpretation', 'extraLimitations'];
    // What a report is about cannot change once it has been published: that
    // would be a different report under the same URL.
    if (!wasPublished) editable.push('scope', 'periodStart', 'periodEnd', 'slug');
    const changed = [];
    for (const key of editable) {
      if (data[key] === undefined) continue;
      if (key === 'slug') report.slug = await this.uniqueSlug(data.slug, report._id);
      else if (key === 'periodStart') report.periodStart = data.periodStart ? startOfDay(data.periodStart) : undefined;
      else if (key === 'periodEnd') report.periodEnd = data.periodEnd ? endOfDay(data.periodEnd) : undefined;
      else report[key] = data[key];
      changed.push(key);
    }
    if (!changed.length) return report;
    const dataChanged = changed.some((k) => ['scope', 'periodStart', 'periodEnd'].includes(k));
    if (dataChanged && report.status === 'review') report.status = 'draft';
    report.history.push({ action: 'updated', by: user?._id, detail: changed.join(', ') + (dataChanged ? ' (re-run the calculation)' : '') });
    if (wasPublished && changed.some((k) => k !== 'slug')) report.dateModified = new Date();
    await report.save();
    this.invalidate();
    return report;
  }

  async run(id, user) {
    const report = await this.find(id);
    if (report.status === 'archived') throw new AppError('Restore the report before recalculating it.', 400);
    let result;
    try {
      result = await runDataset(report.topic, { scope: report.scope || {}, periodStart: report.periodStart, periodEnd: report.periodEnd });
    } catch (error) {
      throw new AppError(error.message, 400);
    }
    const version = {
      version: (report.versions[report.versions.length - 1]?.version || 0) + 1,
      generatedAt: new Date(),
      methodologyVersion: METHODOLOGY_VERSION,
      dataStart: result.dataStart,
      dataEnd: result.dataEnd,
      result,
    };
    version.quality = qualityChecks(report, version, { duplicateOf: await this.duplicateOf(report) });
    report.versions.push(version);
    report.history.push({ action: 'run', by: user?._id, detail: `version ${version.version}: ${(result.rows || []).length} groups reported, ${(result.suppressed || []).length} suppressed` });
    await report.save();
    return report;
  }

  async submit(id, user) {
    const report = await this.find(id);
    if (report.status !== 'draft') throw new AppError('Only a draft can be submitted for review.', 400);
    if (!report.versions.length) throw new AppError('Run the calculation first.', 400);
    report.status = 'review';
    report.history.push({ action: 'submitted', by: user?._id });
    await report.save();
    return report;
  }

  async publish(id, user) {
    const report = await this.find(id);
    if (!['review', 'published'].includes(report.status)) throw new AppError('Submit the report for review before publishing.', 400);
    const latest = report.versions[report.versions.length - 1];
    const quality = qualityChecks(report, latest, { duplicateOf: await this.duplicateOf(report) });
    if (!quality.passed) {
      const failed = quality.checks.filter((c) => c.required && !c.pass).map((c) => c.label);
      throw new AppError(`Cannot publish: ${failed.join('; ')}.`, 400);
    }
    const now = new Date();
    const republish = report.publishedVersion != null;
    latest.publishedAt = now;
    latest.quality = quality;
    report.markModified('versions');
    report.publishedVersion = latest.version;
    report.status = 'published';
    if (!report.datePublished) report.datePublished = now;
    report.dateModified = now;
    report.history.push({ action: republish ? 'republished' : 'published', by: user?._id, detail: `version ${latest.version}` });
    await report.save();
    this.invalidate();
    return report;
  }

  async archive(id, user) {
    const report = await this.find(id);
    report.status = 'archived';
    report.history.push({ action: 'archived', by: user?._id });
    await report.save();
    this.invalidate();
    return report;
  }

  async restore(id, user) {
    const report = await this.find(id);
    if (report.status !== 'archived') throw new AppError('Only an archived report can be restored.', 400);
    report.status = report.publishedVersion != null ? 'review' : 'draft';
    report.history.push({ action: 'restored', by: user?._id });
    await report.save();
    this.invalidate();
    return report;
  }

  /** Never-published drafts may be deleted; anything once public is archived instead. */
  async remove(id) {
    const report = await this.find(id);
    if (report.publishedVersion != null) throw new AppError('A report that has been published is archived, not deleted.', 400);
    await report.deleteOne();
  }

  // ── Public ─────────────────────────────────────────────────────────────

  /** The public view of a report: its published version only. */
  publicView(report) {
    const version = report.versions.find((v) => v.version === report.publishedVersion);
    if (!version) return null;
    const topic = RESEARCH_TOPICS[report.topic] || {};
    return {
      slug: report.slug,
      title: report.title,
      summary: report.summary,
      topic: report.topic,
      topicLabel: topic.label,
      question: topic.question,
      pointInTime: Boolean(topic.pointInTime),
      scope: report.scope || {},
      interpretation: report.interpretation || null,
      archived: report.status === 'archived',
      datePublished: report.datePublished,
      dateModified: report.dateModified,
      version: version.version,
      versions: report.versions.filter((v) => v.publishedAt).map((v) => ({ version: v.version, publishedAt: v.publishedAt, dataStart: v.dataStart, dataEnd: v.dataEnd, methodologyVersion: v.methodologyVersion })),
      generatedAt: version.generatedAt,
      methodologyVersion: version.methodologyVersion,
      dataStart: version.dataStart,
      dataEnd: version.dataEnd,
      result: {
        ...version.result,
        limitations: [...(version.result.limitations || []), ...(report.extraLimitations || [])],
      },
    };
  }

  async getPublic(slug) {
    return this.cached(`slug:${slug}`, async () => {
      const report = await ResearchReport.findOne({ slug, status: { $in: ['published', 'archived'] }, publishedVersion: { $ne: null } });
      return report ? this.publicView(report) : null;
    });
  }

  /** Published reports, optionally those about a place or catalogue category. */
  async listPublic({ citySlug, stateSlug, catalogCategoryId, limit = 50 } = {}) {
    const key = `list:${citySlug || ''}:${stateSlug || ''}:${catalogCategoryId || ''}:${limit}`;
    return this.cached(key, async () => {
      const filter = { status: 'published', publishedVersion: { $ne: null } };
      if (citySlug) filter['scope.citySlug'] = citySlug;
      if (stateSlug) filter['scope.stateSlug'] = stateSlug;
      if (catalogCategoryId) filter['scope.catalogCategoryId'] = catalogCategoryId;
      const reports = await ResearchReport.find(filter, { versions: 0, history: 0 }).sort({ datePublished: -1 }).limit(Math.min(Number(limit) || 50, 100)).lean();
      return reports.map((r) => ({
        slug: r.slug,
        title: r.title,
        summary: r.summary,
        topic: r.topic,
        topicLabel: RESEARCH_TOPICS[r.topic]?.label,
        scope: r.scope || {},
        datePublished: r.datePublished,
        dateModified: r.dateModified,
      }));
    });
  }

  /** The published figures as CSV, with the source, period and method in header lines. */
  async csv(slug) {
    const view = await this.getPublic(slug);
    if (!view) return null;
    const esc = (v) => {
      const s = v == null ? '' : String(v);
      // Neutralise spreadsheet formulas and quote as needed.
      const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
      return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
    };
    const { result } = view;
    const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');
    const lines = [
      ['# ' + view.title],
      [`# Source: ${(result.sources || []).map((s) => s.label).join('; ')}`],
      [`# Data period: ${day(view.dataStart)} to ${day(view.dataEnd)}`],
      [`# Published version ${view.version}, generated ${day(view.generatedAt)}, methodology version ${view.methodologyVersion}`],
      [`# https://www.buyntra.in/research/${view.slug}`],
      result.columns.map((c) => (c.unit && !['count', 'date'].includes(c.unit) ? `${c.label} (${c.unit})` : c.label)),
      ...result.rows.map((row) => result.columns.map((c) => row[c.key])),
      ...(result.suppressed || []).map((s) => [s.label, `insufficient data: ${s.reason}`]),
    ];
    return lines.map((cells) => cells.map(esc).join(',')).join('\r\n') + '\r\n';
  }

  async sitemapEntries() {
    const reports = await ResearchReport.find({ status: 'published', publishedVersion: { $ne: null } }, { slug: 1, dateModified: 1 }).lean();
    return [
      ...(reports.length ? [{ path: '/research', updatedAt: reports.reduce((m, r) => (!m || r.dateModified > m ? r.dateModified : m), null) }] : []),
      ...reports.map((r) => ({ path: `/research/${r.slug}`, updatedAt: r.dateModified })),
    ];
  }

  /**
   * Published reports due a look (content refresh): not reviewed in
   * REVIEW_AFTER_DAYS, or a point-in-time snapshot older than that. A refresh
   * is a new run reviewed by an admin, never an automatic republish.
   */
  async dueForReview() {
    const cutoff = new Date(Date.now() - REVIEW_AFTER_DAYS * 86400000);
    const reports = await ResearchReport.find({ status: 'published', dateModified: { $lt: cutoff } }, { title: 1, slug: 1, dateModified: 1, topic: 1 }).lean();
    return { reviewAfterDays: REVIEW_AFTER_DAYS, reports };
  }
}

export default new ResearchService();
