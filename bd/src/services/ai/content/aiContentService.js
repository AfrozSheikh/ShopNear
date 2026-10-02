/**
 * AI-assisted content: generation, review workflow and serving.
 *
 *   verified source data (sources.js) ─► prompt template (templates.js)
 *     ─► provider (../providers) ─► validation (validate.js) ─► new version (draft)
 *     ─► admin edits / submits ─► approves ─► publishes ─► page
 *
 * Guarantees:
 *  - No generation without enough real data (sources.js decides; no AI call is made).
 *  - Nothing reaches a page without an admin approving and publishing it, and
 *    only while the published version still validates against the live data
 *    (re-checked when served; on failure it is hidden and flagged stale).
 *  - Regenerating or editing adds a version; the published one is untouched
 *    until an admin publishes another. Manually written entity text is never changed.
 *  - Limits: AI_CONTENT_ENABLED, a daily generation cap, a per-admin per-minute
 *    cap, and reuse of an identical recent generation instead of a new call.
 */
import AiContent from '../../../models/AiContent.js';
import AiUsage from '../../../models/AiUsage.js';
import AppError from '../../../utils/AppError.js';
import logger from '../../../utils/logger.js';
import { aiConfig, MODEL_PRICES } from '../../../config/ai.js';
import { todayInAppTz } from '../../../utils/appTime.js';
import { getProvider } from '../providers/index.js';
import { collectSource } from './sources.js';
import { TEMPLATES, SYSTEM_PROMPT, buildUserMessage } from './templates.js';
import { validateOutput } from './validate.js';

const REUSE_WINDOW_MS = 24 * 60 * 60 * 1000;
const VERIFY_EVERY_MS = 60 * 60 * 1000;
const CACHE_TTL_MS = 5 * 60 * 1000;
const MAIN_FIELD = ['overview', 'intro', 'executiveSummary'];

const mainText = (output) => MAIN_FIELD.map((f) => output?.[f]).find(Boolean) || '';
const costOf = (model, usage) => {
  const [inPrice, outPrice] = MODEL_PRICES[model] || MODEL_PRICES['claude-opus-5-5'];
  return Math.round(((usage.inputTokens * inPrice + usage.outputTokens * outPrice) / 1e6) * 10000) / 10000;
};
const latest = (doc) => doc.versions.find((v) => v.version === doc.currentVersion) || doc.versions[doc.versions.length - 1];

class AiContentService {
  constructor() {
    this.cache = new Map();
    // Tests and scripts may set a stand-in provider; normally the configured one is used.
    this.provider = null;
  }

  invalidate() {
    this.cache.clear();
  }

  template(contentType) {
    const template = TEMPLATES[contentType];
    if (!template) throw new AppError(`Unknown content type "${contentType}".`, 400);
    return template;
  }

  async find(id) {
    const doc = await AiContent.findById(id);
    if (!doc) throw new AppError('AI content not found', 404);
    return doc;
  }

  // ── Limits ─────────────────────────────────────────────────────────────

  async checkLimits(user, { bulk = false } = {}) {
    const config = aiConfig();
    if (!config.enabled) throw new AppError('AI content generation is turned off (AI_CONTENT_ENABLED).', 503);
    const dayStart = new Date(`${todayInAppTz()}T00:00:00+05:30`);
    const today = await AiUsage.countDocuments({ at: { $gte: dayStart } });
    if (today >= config.dailyLimit) throw new AppError(`Daily AI generation limit reached (${config.dailyLimit}). Try again tomorrow or raise AI_DAILY_GENERATION_LIMIT.`, 429);
    if (!bulk && user?._id) {
      const lastMinute = await AiUsage.countDocuments({ user: user._id, at: { $gte: new Date(Date.now() - 60000) } });
      if (lastMinute >= config.perMinute) throw new AppError('Too many generations in the last minute; wait a moment.', 429);
    }
  }

  /** Other content of the same type (main text), for the duplicate check. */
  async peers(contentType, excludeId) {
    const docs = await AiContent.find({ contentType, _id: { $ne: excludeId }, status: { $ne: 'archived' } }, { versions: 1, publishedVersion: 1, currentVersion: 1, entityId: 1 }).limit(300).lean();
    return docs.map((d) => {
      const v = d.versions.find((x) => x.version === (d.publishedVersion ?? d.currentVersion)) || d.versions[d.versions.length - 1];
      return { id: `${d.entityId}`, text: mainText(v?.output) };
    }).filter((p) => p.text);
  }

  // ── Generation ─────────────────────────────────────────────────────────

  /**
   * Generate a new draft version. Throws (no AI call) when generation is off,
   * a limit is reached, or the entity has too little real data.
   */
  async generate({ entityType, entityId, contentType, instructions = '', force = false }, user, { bulkJob = null } = {}) {
    const template = this.template(contentType);
    if (template.entityType !== entityType) throw new AppError(`${template.label} is for ${template.entityType} pages, not ${entityType}.`, 400);
    await this.checkLimits(user, { bulk: Boolean(bulkJob) });

    const source = await collectSource(entityType, entityId);
    if (!source.sufficient) throw new AppError(`Not generated: ${source.reason}`, 422);

    let doc = await AiContent.findOne({ entityType, entityId: String(entityId), contentType, language: 'en' });
    // The same data, template and note produced a draft recently: reuse it.
    const recent = doc && latest(doc);
    if (!force && recent?.origin === 'ai' && recent.sourceDataHash === source.hash && recent.templateId === template.id
      && (recent.instructions || '') === (instructions || '') && Date.now() - new Date(recent.createdAt) < REUSE_WINDOW_MS) {
      return { doc, reused: true };
    }

    const provider = this.provider || getProvider();
    const usageBase = { user: user?._id, entityType, entityId: String(entityId), contentType, provider: provider.name, bulkJob: bulkJob || undefined };
    let result;
    try {
      result = await provider.generateStructured({
        system: SYSTEM_PROMPT,
        user: buildUserMessage(template, source, instructions),
        schema: template.schema,
      });
    } catch (error) {
      await AiUsage.create({ ...usageBase, model: provider.model, outcome: 'error', errorCode: error.code || 'error' });
      logger.warn(`[AI] Generation failed for ${entityType}/${entityId} (${contentType}): ${error.message}`);
      throw new AppError(error.message || 'AI generation failed.', error.code === 'rate_limited' ? 429 : 502);
    }
    const outcome = result.stopReason === 'refusal' ? 'refused' : result.data ? 'ok' : 'invalid';
    await AiUsage.create({ ...usageBase, model: result.model, inputTokens: result.usage.inputTokens, outputTokens: result.usage.outputTokens, costUsd: costOf(result.model, result.usage), outcome });
    if (outcome === 'refused') throw new AppError('The AI provider declined to write this content.', 422);
    if (outcome === 'invalid') throw new AppError('The AI response was not valid JSON; nothing was stored.', 502);

    if (!doc) doc = new AiContent({ entityType, entityId: String(entityId), contentType, path: source.path, versions: [], history: [] });
    const validation = validateOutput(template, result.data, source, { others: await this.peers(contentType, doc._id) });
    const version = (doc.versions[doc.versions.length - 1]?.version || 0) + 1;
    doc.versions.push({
      version,
      origin: 'ai',
      output: result.data,
      validation,
      sourceDataHash: source.hash,
      templateId: template.id,
      provider: provider.name,
      model: result.model,
      instructions: instructions || undefined,
      createdBy: user?._id,
    });
    doc.currentVersion = version;
    doc.path = source.path;
    if (doc.status !== 'archived') doc.status = 'draft';
    doc.history.push({ action: 'generated', version, by: user?._id, detail: `${template.id} · ${result.model}${validation.passed ? '' : ` · ${validation.issues.filter((i) => i.severity === 'error').length} validation errors`}` });
    await doc.save();
    return { doc, reused: false };
  }

  // ── Review workflow ────────────────────────────────────────────────────

  /** An admin's edit becomes a new version, validated like a generation. */
  async edit(id, output, user) {
    const doc = await this.find(id);
    const template = this.template(doc.contentType);
    const source = await collectSource(doc.entityType, doc.entityId);
    if (!source.sufficient) throw new AppError(`The page no longer has enough data: ${source.reason}`, 422);
    const base = latest(doc)?.output || {};
    const merged = Object.fromEntries(Object.keys(template.schema.properties).map((k) => [k, output[k] !== undefined ? output[k] : base[k]]));
    const validation = validateOutput(template, merged, source, { others: await this.peers(doc.contentType, doc._id) });
    const version = doc.versions[doc.versions.length - 1].version + 1;
    doc.versions.push({ version, origin: 'human-edit', output: merged, validation, sourceDataHash: source.hash, templateId: latest(doc)?.templateId, createdBy: user?._id });
    doc.currentVersion = version;
    doc.status = 'draft';
    doc.history.push({ action: 'edited', version, by: user?._id });
    await doc.save();
    return doc;
  }

  async restore(id, versionNumber, user) {
    const doc = await this.find(id);
    const old = doc.versions.find((v) => v.version === Number(versionNumber));
    if (!old) throw new AppError('No such version.', 404);
    const template = this.template(doc.contentType);
    const source = await collectSource(doc.entityType, doc.entityId);
    if (!source.sufficient) throw new AppError(`The page no longer has enough data: ${source.reason}`, 422);
    const validation = validateOutput(template, old.output, source, { others: await this.peers(doc.contentType, doc._id) });
    const version = doc.versions[doc.versions.length - 1].version + 1;
    doc.versions.push({ version, origin: 'restore', output: old.output, validation, sourceDataHash: source.hash, templateId: old.templateId, provider: old.provider, model: old.model, createdBy: user?._id });
    doc.currentVersion = version;
    doc.status = 'draft';
    doc.history.push({ action: 'restored', version, by: user?._id, detail: `from version ${old.version}` });
    await doc.save();
    return doc;
  }

  async transition(id, action, user, { reason } = {}) {
    const doc = await this.find(id);
    const current = latest(doc);
    const need = (statuses, message) => { if (!statuses.includes(doc.status)) throw new AppError(message, 400); };
    switch (action) {
      case 'submit':
        need(['draft', 'rejected'], 'Only a draft can be submitted for review.');
        if (!current.validation?.passed) throw new AppError('Fix the validation errors (edit or regenerate) before submitting.', 400);
        doc.status = 'pending_review';
        break;
      case 'approve':
        need(['pending_review'], 'Only content pending review can be approved.');
        doc.status = 'approved';
        doc.reviewedBy = user?._id;
        doc.reviewedAt = new Date();
        break;
      case 'reject':
        need(['pending_review', 'approved', 'draft'], 'This content cannot be rejected now.');
        doc.status = 'rejected';
        break;
      case 'publish': {
        need(['approved'], 'Approve the content before publishing it.');
        // Re-check against the data as it is right now.
        const source = await collectSource(doc.entityType, doc.entityId);
        if (!source.sufficient) throw new AppError(`The page no longer has enough data: ${source.reason}`, 422);
        const check = validateOutput(this.template(doc.contentType), current.output, source);
        if (!check.passed) throw new AppError(`No longer matches the live data: ${check.issues.filter((i) => i.severity === 'error').map((i) => i.message).join(' ')}`, 422);
        doc.publishedVersion = current.version;
        doc.status = 'published';
        doc.hidden = false;
        doc.publishedAt = new Date();
        doc.lastVerifiedAt = new Date();
        doc.stale = source.hash !== current.sourceDataHash;
        break;
      }
      case 'unpublish':
        if (doc.publishedVersion == null) throw new AppError('Nothing is published.', 400);
        doc.publishedVersion = null;
        doc.status = 'draft';
        break;
      case 'archive':
        doc.publishedVersion = null;
        doc.status = 'archived';
        break;
      default:
        throw new AppError('Unknown action.', 400);
    }
    doc.history.push({ action: { submit: 'submitted', approve: 'approved', reject: 'rejected', publish: 'published', unpublish: 'unpublished', archive: 'archived' }[action], version: current?.version, by: user?._id, detail: reason });
    await doc.save();
    if (['publish', 'unpublish', 'archive'].includes(action)) this.invalidate();
    return doc;
  }

  // ── Serving ────────────────────────────────────────────────────────────

  /**
   * Published content for one entity, as pages show it. Each item is
   * re-validated against the live source data at most hourly (and whenever the
   * data changed); an item that no longer validates is hidden and flagged.
   */
  async getPublished(entityType, entityId) {
    const key = `${entityType}:${entityId}`;
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value;

    // The published version stays on the page while a newer draft is being
    // edited or reviewed (status then describes the draft, not the page).
    const docs = await AiContent.find({ entityType, entityId: String(entityId), publishedVersion: { $ne: null }, status: { $ne: 'archived' } });
    const items = [];
    let source = null;
    for (const doc of docs) {
      const version = doc.versions.find((v) => v.version === doc.publishedVersion);
      if (!version) continue;
      if (doc.hidden) continue;
      if (!doc.lastVerifiedAt || Date.now() - doc.lastVerifiedAt > VERIFY_EVERY_MS) {
        source = source || (await collectSource(entityType, entityId));
        const changed = !source.sufficient || source.hash !== version.sourceDataHash;
        const ok = !changed || (source.sufficient && validateOutput(this.template(doc.contentType), version.output, source).passed);
        doc.lastVerifiedAt = new Date();
        if (changed) doc.stale = true; // the data moved on: an admin should look
        if (!ok) {
          doc.hidden = true;
          doc.history.push({ action: 'hidden', version: version.version, detail: 'no longer matches the live data' });
        }
        await doc.save();
        if (!ok) continue;
      }
      items.push({
        contentType: doc.contentType,
        fields: version.output,
        publishedAt: doc.publishedAt,
        // Shown to readers: written with AI assistance, reviewed by Buyntra staff.
        aiAssisted: version.origin !== 'human-edit',
        humanReviewed: Boolean(doc.reviewedBy),
      });
    }
    const value = { entityType, entityId: String(entityId), items };
    this.cache.set(key, { at: Date.now(), value });
    return value;
  }

  // ── Dashboard ──────────────────────────────────────────────────────────

  async dashboard() {
    const [byStatus, stale, usage30, usageToday, failures] = await Promise.all([
      AiContent.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      AiContent.countDocuments({ stale: true, publishedVersion: { $ne: null } }),
      AiUsage.aggregate([{ $match: { at: { $gte: new Date(Date.now() - 30 * 86400000) } } }, { $group: { _id: null, calls: { $sum: 1 }, cost: { $sum: '$costUsd' }, input: { $sum: '$inputTokens' }, output: { $sum: '$outputTokens' } } }]),
      AiUsage.countDocuments({ at: { $gte: new Date(`${todayInAppTz()}T00:00:00+05:30`) } }),
      AiUsage.countDocuments({ at: { $gte: new Date(Date.now() - 30 * 86400000) }, outcome: { $ne: 'ok' } }),
    ]);
    // Drafts whose current version fails validation (needs an edit or a regeneration).
    const drafts = await AiContent.find({ status: { $in: ['draft', 'pending_review', 'approved'] } }, { versions: 1, currentVersion: 1 }).lean();
    const flagged = drafts.filter((d) => (d.versions.find((v) => v.version === d.currentVersion) || {}).validation?.passed === false).length;
    const hidden = await AiContent.countDocuments({ hidden: true, publishedVersion: { $ne: null } });
    const config = aiConfig();
    return {
      config: { enabled: config.enabled, provider: config.provider, model: config.model, bulkEnabled: config.bulkEnabled, dailyLimit: config.dailyLimit, bulkMaxItems: config.bulkMaxItems },
      statuses: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
      stalePublished: stale,
      hiddenPublished: hidden,
      withValidationErrors: flagged,
      usage: { today: usageToday, last30Days: usage30[0] || { calls: 0, cost: 0, input: 0, output: 0 }, failedLast30Days: failures },
      contentTypes: Object.entries(TEMPLATES).map(([key, t]) => ({ key, label: t.label, entityType: t.entityType, templateId: t.id })),
    };
  }

  async list({ contentType, status, entityType, stale, model, page = 1, limit = 25 } = {}) {
    const filter = {};
    if (contentType) filter.contentType = contentType;
    if (status) filter.status = status;
    if (entityType) filter.entityType = entityType;
    if (stale === 'true') filter.stale = true;
    if (model) filter['versions.model'] = model;
    const size = Math.min(Number(limit) || 25, 100);
    const [items, total] = await Promise.all([
      AiContent.find(filter, { history: 0 }).sort({ updatedAt: -1 }).skip((Math.max(Number(page) || 1, 1) - 1) * size).limit(size).lean(),
      AiContent.countDocuments(filter),
    ]);
    return {
      items: items.map((d) => {
        const v = d.versions.find((x) => x.version === d.currentVersion) || d.versions[d.versions.length - 1];
        return { _id: d._id, entityType: d.entityType, entityId: d.entityId, contentType: d.contentType, path: d.path, status: d.status, stale: d.stale, publishedVersion: d.publishedVersion, currentVersion: d.currentVersion, passed: v?.validation?.passed, model: v?.model, updatedAt: d.updatedAt, preview: mainText(v?.output).slice(0, 160) };
      }),
      total,
    };
  }

  /** The admin detail view: versions, history, and the live source data it is checked against. */
  async detail(id) {
    const doc = await AiContent.findById(id).populate('history.by', 'fullName email').populate('reviewedBy', 'fullName email').lean();
    if (!doc) throw new AppError('AI content not found', 404);
    const source = await collectSource(doc.entityType, doc.entityId);
    return { ...doc, source: { sufficient: source.sufficient, reason: source.reason, facts: source.facts, links: source.links, changed: source.hash && source.hash !== (doc.versions.find((v) => v.version === doc.currentVersion) || {}).sourceDataHash } };
  }
}

export default new AiContentService();
