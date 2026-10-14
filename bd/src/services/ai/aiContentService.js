/**
 * AI content: generation, validation, versions, review workflow, translation,
 * freshness and the published read used by public pages.
 *
 *   fact sheet (sources.js) → prompt (prompts.js) → provider → schema check
 *   → validation (utils/aiValidation.js) → new version (draft)
 *   → submit → approve → publish   (never automatic, except validated
 *     metadata when AI_AUTO_PUBLISH_METADATA=true and not sensitive)
 *
 * Generating, editing, restoring or translating always adds a version; the
 * published version only changes when an admin publishes. Public pages read
 * stored, published content — they never call an AI provider.
 */
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import AiContent from '../../models/AiContent.js';
import AiContentVersion from '../../models/AiContentVersion.js';
import AiUsage from '../../models/AiUsage.js';
import AuditLog from '../../models/AuditLog.js';
import AppError from '../../utils/AppError.js';
import logger from '../../utils/logger.js';
import { AUDIT_ACTIONS } from '../../config/constants.js';
import { aiConfig, AI_CONTENT_STATUS as S, AI_CONTENT_MATRIX, AI_LANGUAGES, AI_DISPLAYED_LANGUAGES } from '../../config/ai.js';
import { getProvider } from './providers/index.js';
import { buildPrompt, buildTranslationPrompt, OUTPUT_SCHEMAS } from './prompts.js';
import { buildFactSheet, knownNames } from './sources.js';
import { conformToSchema, validateAiContent, contentText, stableStringify } from '../../utils/aiValidation.js';

const APP_TIMEZONE = process.env.APP_TIMEZONE || 'Asia/Kolkata';
const REUSE_WINDOW_MS = 24 * 60 * 60 * 1000;
const PUBLIC_TTL_MS = 10 * 60 * 1000;
const PUBLIC_CACHE_MAX = 2000;
const SIMILARITY_SAMPLE = 300;
// Validation codes that mean the text states something the data does not support.
const HALLUCINATION_CODES = ['number', 'entity', 'claim_superlative', 'claim_guarantee', 'claim_delivery_time', 'claim_free_delivery', 'claim_returns_warranty', 'claim_reviews', 'claim_credentials', 'claim_discount', 'claim_medical', 'claim_payment', 'claim_availability'];

const hashOf = (sheet) => crypto.createHash('sha256').update(stableStringify({ facts: sheet.facts, links: sheet.links })).digest('hex');
const startOfTodayIst = () => {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIMEZONE }).format(new Date());
  return new Date(`${ymd}T00:00:00+05:30`);
};

class AiContentService {
  constructor() {
    this.publicCache = new Map();
  }

  // ── Cost controls ──────────────────────────────────────────────────────────
  costOf(usage) {
    const c = aiConfig();
    if (c.priceInputPerMTok === null || c.priceOutputPerMTok === null) return null;
    return Math.round(((usage.inputTokens * c.priceInputPerMTok + usage.outputTokens * c.priceOutputPerMTok) / 1e6) * 10000) / 10000;
  }

  async tokensToday() {
    const [row] = await AiUsage.aggregate([
      { $match: { createdAt: { $gte: startOfTodayIst() } } },
      { $group: { _id: null, tokens: { $sum: { $add: ['$inputTokens', '$outputTokens'] } }, requests: { $sum: 1 } } },
    ]);
    return { tokens: row?.tokens || 0, requests: row?.requests || 0 };
  }

  async checkBudget() {
    const { tokens } = await this.tokensToday();
    if (tokens >= aiConfig().dailyTokenBudget) {
      throw new AppError('The daily AI token budget has been reached. Generation resumes tomorrow (or raise AI_DAILY_TOKEN_BUDGET).', 429);
    }
  }

  async logUsage(entry) {
    try {
      await AiUsage.create(entry);
    } catch (error) {
      logger.warn(`AI usage log failed: ${error.message}`);
    }
  }

  // ── Helpers ────────────────────────────────────────────────────────────────
  assertSupported(entityType, contentType) {
    if (!AI_CONTENT_MATRIX[entityType]?.includes(contentType)) {
      throw new AppError(`${contentType} content is not available for ${entityType} pages.`, 400);
    }
  }

  async audit(user, action, item, description, changes = null) {
    if (!user?._id) return;
    await AuditLog.log({
      user: { _id: user._id, email: user.email, role: user.role },
      action,
      entityType: 'AiContent',
      entityId: item._id,
      changes,
      description,
      metadata: { method: 'aiContent' },
    });
  }

  /** Text of other content of the same type, to detect near-duplicates. */
  async similarityPool(item) {
    const others = await AiContent.find({
      _id: { $ne: item._id },
      entityType: item.entityType,
      contentType: item.contentType,
      language: item.language,
      currentVersion: { $gt: 0 },
      status: { $ne: S.REJECTED },
    }).sort({ updatedAt: -1 }).limit(SIMILARITY_SAMPLE).select('entityName currentVersion publishedVersion').lean();
    if (!others.length) return [];
    const versions = await AiContentVersion.find({
      $or: others.map((o) => ({ content: o._id, version: o.publishedVersion || o.currentVersion })),
    }).select('content body').lean();
    const name = new Map(others.map((o) => [String(o._id), o.entityName]));
    return versions.map((v) => ({ label: `"${name.get(String(v.content))}"`, text: contentText(v.body) }));
  }

  async runValidation(item, body, sheet, originalBody = null) {
    const [known, others] = await Promise.all([knownNames(), this.similarityPool(item)]);
    return {
      ...validateAiContent({
        contentType: item.contentType,
        body,
        sheet,
        language: item.language,
        known,
        others,
        similarityThreshold: aiConfig().similarityThreshold,
        originalBody,
      }),
      checkedAt: new Date(),
    };
  }

  applyValidation(item, validation) {
    item.errorCount = validation.errors.length;
    item.warningCount = validation.warnings.length;
    item.errorCodes = [...new Set(validation.errors.map((e) => e.code))];
    item.maxSimilarity = validation.stats?.maxSimilarity || 0;
  }

  async findOrCreate({ sheet, contentType, language, user }) {
    const key = { entityType: sheet.entity.type, entityId: sheet.entity.id, contentType, language };
    let item = await AiContent.findOne(key);
    if (!item) item = new AiContent({ ...key, entityPath: sheet.entity.path, entityName: sheet.entity.name, createdBy: user?._id });
    item.entityPath = sheet.entity.path;
    item.entityName = sheet.entity.name;
    item.sensitive = Boolean(sheet.sensitive);
    item.lastSourceUpdate = sheet.sourceUpdatedAt || item.lastSourceUpdate;
    return item;
  }

  async addVersion(item, data) {
    const version = item.currentVersion + 1;
    const doc = await AiContentVersion.create({ content: item._id, version, ...data });
    item.currentVersion = version;
    // A new version always needs review, even if an older one is live.
    item.status = S.DRAFT;
    item.reviewNote = '';
    this.applyValidation(item, data.validation);
    await item.save();
    return doc;
  }

  async callProvider({ prompt, context, user, contentType, entityType, jobId }) {
    await this.checkBudget();
    const provider = getProvider();
    const started = Date.now();
    try {
      const result = await provider.generateStructured({ ...prompt, context });
      const usage = { ...result.usage, costUsd: this.costOf(result.usage) };
      await this.logUsage({ user: user?._id, provider: provider.name, model: result.model, contentType, entityType, job: jobId, ...usage, status: 'success', durationMs: Date.now() - started });
      return { ...result, usage, providerName: provider.name };
    } catch (error) {
      await this.logUsage({ user: user?._id, provider: provider.name, model: aiConfig().model, contentType, entityType, job: jobId, status: 'failed', error: String(error.message).slice(0, 500), durationMs: Date.now() - started });
      throw error;
    }
  }

  // ── Generate ───────────────────────────────────────────────────────────────
  /**
   * Generates a new version. Never publishes (except validated metadata when
   * auto-publish is on). Existing content, including the live version, is kept.
   */
  async generate({ entityType, entityId, contentType, mode = 'new', instructions = '', force = false, user = null, jobId = null }) {
    this.assertSupported(entityType, contentType);
    const sheet = await buildFactSheet(entityType, entityId);
    if (!sheet.eligibility.ok) {
      throw new AppError(`Not enough real data for useful content: ${sheet.eligibility.reasons.join(' ')}`, 422);
    }
    const sourceHash = hashOf(sheet);
    const item = await this.findOrCreate({ sheet, contentType, language: 'en', user });
    if (!item.isNew) await item.save();

    const current = item.currentVersion ? await AiContentVersion.findOne({ content: item._id, version: item.currentVersion }).lean() : null;
    if (mode !== 'new' && !current) throw new AppError('There is no content to refresh, simplify or expand yet.', 400);

    // Duplicate-generation prevention: same data, prompt and instructions within 24h.
    const prompt = buildPrompt({ contentType, sheet, language: 'en', mode, instructions, current: current?.body });
    if (!force && current && current.origin === 'ai' && current.sourceHash === sourceHash && current.templateId === prompt.templateId
      && (current.instructions || '') === instructions && current.mode === mode && Date.now() - new Date(current.createdAt) < REUSE_WINDOW_MS) {
      return { item: item.toObject(), version: current, reused: true };
    }

    const result = await this.callProvider({ prompt, context: { contentType, sheet, language: 'en', mode, body: current?.body }, user, contentType, entityType, jobId });
    const { value: body, errors: schemaErrors } = conformToSchema(result.data, OUTPUT_SCHEMAS[contentType]);
    if (schemaErrors.length) {
      await this.logUsage({ user: user?._id, provider: result.providerName, model: result.model, contentType, entityType, job: jobId, status: 'rejected', error: `Malformed output: ${schemaErrors.slice(0, 3).join('; ')}` });
      throw new AppError(`The AI output did not have the expected structure (${schemaErrors.slice(0, 3).join('; ')}). Nothing was saved.`, 502);
    }
    if (item.isNew) await item.save();
    const validation = await this.runValidation(item, body, sheet);
    const version = await this.addVersion(item, {
      origin: 'ai', mode, basedOnVersion: current?.version || null, body,
      provider: result.providerName, model: result.model, templateId: prompt.templateId,
      instructions, sourceData: { entity: sheet.entity, facts: sheet.facts, links: sheet.links }, sourceHash,
      validation, usage: result.usage, createdBy: user?._id,
    });
    item.lastModel = result.model;
    await item.save();
    await this.audit(user, AUDIT_ACTIONS.CREATE, item, `AI ${contentType} generated (v${version.version}, ${mode}) for ${entityType} ${sheet.entity.name}`,
      { after: { version: version.version, model: result.model, template: prompt.templateId, errors: validation.errors.length } });

    const c = aiConfig();
    if (contentType === 'metadata' && c.autoPublishMetadata && validation.ok && !item.sensitive) {
      await this.publishVersion(item, version, { _id: null }, 'Published automatically (validated metadata; AI_AUTO_PUBLISH_METADATA)');
    }
    return { item: item.toObject(), version: version.toObject(), reused: false };
  }

  // ── Human edits and restores ───────────────────────────────────────────────
  async edit(id, rawBody, user) {
    const item = await this.getOr404(id);
    const { value: body, errors } = conformToSchema(rawBody, OUTPUT_SCHEMAS[item.contentType]);
    if (errors.length) throw new AppError(`Invalid content: ${errors.slice(0, 3).join('; ')}`, 400);
    const sheet = await buildFactSheet(item.entityType, item.entityId);
    const original = item.language !== 'en' ? await this.englishBodyFor(item) : null;
    const validation = await this.runValidation(item, body, sheet, original);
    const version = await this.addVersion(item, {
      origin: 'edit', basedOnVersion: item.currentVersion, body, sourceData: { entity: sheet.entity, facts: sheet.facts, links: sheet.links },
      sourceHash: hashOf(sheet), validation, createdBy: user._id,
    });
    await this.audit(user, AUDIT_ACTIONS.UPDATE, item, `AI content edited by hand (v${version.version})`);
    return version.toObject();
  }

  async restoreVersion(id, versionNumber, user) {
    const item = await this.getOr404(id);
    const old = await AiContentVersion.findOne({ content: item._id, version: Number(versionNumber) }).lean();
    if (!old) throw new AppError('Version not found', 404);
    const sheet = await buildFactSheet(item.entityType, item.entityId);
    const original = item.language !== 'en' ? await this.englishBodyFor(item) : null;
    // Re-validated against today's data: an old text may no longer be true.
    const validation = await this.runValidation(item, old.body, sheet, original);
    const version = await this.addVersion(item, {
      origin: 'restore', basedOnVersion: old.version, body: old.body, provider: old.provider, model: old.model, templateId: old.templateId,
      sourceData: { entity: sheet.entity, facts: sheet.facts, links: sheet.links }, sourceHash: hashOf(sheet), validation, createdBy: user._id,
    });
    await this.audit(user, AUDIT_ACTIONS.UPDATE, item, `AI content v${old.version} restored as v${version.version}`);
    return version.toObject();
  }

  /** Re-runs validation of the current version against today's data. */
  async revalidate(id) {
    const item = await this.getOr404(id);
    const v = await AiContentVersion.findOne({ content: item._id, version: item.currentVersion });
    if (!v) throw new AppError('Nothing to validate yet', 400);
    const sheet = await buildFactSheet(item.entityType, item.entityId);
    v.validation = await this.runValidation(item, v.body, sheet, item.language !== 'en' ? await this.englishBodyFor(item) : null);
    await v.save();
    this.applyValidation(item, v.validation);
    await item.save();
    return v.toObject();
  }

  // ── Translation (stored and reviewed; not shown until i18n exists) ─────────
  async englishBodyFor(item) {
    const en = await AiContent.findOne({ entityType: item.entityType, entityId: item.entityId, contentType: item.contentType, language: 'en' }).lean();
    const v = en && await AiContentVersion.findOne({ content: en._id, version: en.publishedVersion || en.currentVersion }).lean();
    return v?.body || null;
  }

  async translate(id, language, user) {
    if (!AI_LANGUAGES[language] || language === 'en') throw new AppError('Choose Hindi or Marathi.', 400);
    const source = await this.getOr404(id);
    if (source.language !== 'en') throw new AppError('Translate from the English version.', 400);
    if (!source.publishedVersion && ![S.APPROVED, S.PUBLISHED].includes(source.status)) {
      throw new AppError('Only reviewed English content can be translated: approve or publish it first.', 400);
    }
    const original = await AiContentVersion.findOne({ content: source._id, version: source.publishedVersion || source.currentVersion }).lean();
    const sheet = await buildFactSheet(source.entityType, source.entityId);
    const target = await this.findOrCreate({ sheet, contentType: source.contentType, language, user });
    if (target.isNew) await target.save();
    const prompt = buildTranslationPrompt({ contentType: source.contentType, body: original.body, sheet, language });
    const result = await this.callProvider({ prompt, context: { contentType: 'translation', sheet, language, body: original.body }, user, contentType: `translation:${language}`, entityType: source.entityType });
    const { value: body, errors } = conformToSchema(result.data, OUTPUT_SCHEMAS[source.contentType]);
    if (errors.length) throw new AppError(`The translation did not have the expected structure (${errors.slice(0, 3).join('; ')}). Nothing was saved.`, 502);
    const validation = await this.runValidation(target, body, sheet, original.body);
    const version = await this.addVersion(target, {
      origin: 'translation', basedOnVersion: original.version, body, provider: result.providerName, model: result.model,
      templateId: prompt.templateId, sourceData: { entity: sheet.entity, facts: sheet.facts, links: sheet.links }, sourceHash: hashOf(sheet),
      validation, usage: result.usage, createdBy: user._id,
    });
    await this.audit(user, AUDIT_ACTIONS.CREATE, target, `AI translation into ${AI_LANGUAGES[language]} (v${version.version}) from English v${original.version}`);
    return { item: target.toObject(), version: version.toObject() };
  }

  // ── Review workflow ────────────────────────────────────────────────────────
  async publishVersion(item, version, user, note = '') {
    item.status = S.PUBLISHED;
    item.publishedVersion = version.version;
    item.publishedSourceHash = version.sourceHash;
    item.publishedAt = new Date();
    item.stale = false;
    item.staleReason = null;
    item.lastVerifiedAt = new Date();
    if (note) item.reviewNote = note;
    await item.save();
    this.invalidate(item);
    await this.audit(user, AUDIT_ACTIONS.APPROVE, item, `AI content v${version.version} published${note ? ` — ${note}` : ''}`);
  }

  async transition(id, action, { note = '' } = {}, user) {
    const item = await this.getOr404(id);
    const from = item.status;
    const current = item.currentVersion ? await AiContentVersion.findOne({ content: item._id, version: item.currentVersion }) : null;
    const need = (cond, message) => { if (!cond) throw new AppError(message, 400); };

    if (action === 'submit') {
      need(from === S.DRAFT && current, 'Only a draft can be sent for review.');
    } else if (action === 'approve' || action === 'publish') {
      need(current, 'There is nothing to approve yet.');
      need(action === 'approve' ? from === S.PENDING_REVIEW : from === S.APPROVED, action === 'approve' ? 'Send the draft for review first.' : 'Approve the content before publishing.');
      // Re-check against today's data: the entity must still be public and eligible,
      // and the text must still be true.
      let sheet;
      try {
        sheet = await buildFactSheet(item.entityType, item.entityId);
      } catch {
        throw new AppError('The page this content is for is no longer public.', 400);
      }
      need(sheet.eligibility.ok, `The page no longer has enough data: ${sheet.eligibility.reasons.join(' ')}`);
      current.validation = await this.runValidation(item, current.body, sheet, item.language !== 'en' ? await this.englishBodyFor(item) : null);
      await current.save();
      this.applyValidation(item, current.validation);
      need(current.validation.ok, `It fails validation against the current data: ${current.validation.errors.slice(0, 3).map((e) => e.message).join('; ')}. Edit or regenerate it.`);
      if (action === 'publish') {
        current.sourceHash = hashOf(sheet);
        await current.save();
        await this.publishVersion(item, current, user, note);
        return item.toObject();
      }
      item.reviewedBy = user._id;
      item.reviewedAt = new Date();
    } else if (action === 'reject') {
      need([S.DRAFT, S.PENDING_REVIEW, S.APPROVED].includes(from), 'Only unpublished drafts can be rejected.');
      need(note.trim(), 'Say why it is rejected, so the next version can do better.');
      item.reviewedBy = user._id;
      item.reviewedAt = new Date();
    } else if (action === 'unpublish') {
      need(item.publishedVersion, 'Nothing is published.');
      item.publishedVersion = null;
      this.invalidate(item);
    } else if (action === 'archive') {
      item.publishedVersion = null;
      this.invalidate(item);
    } else if (action === 'reopen') {
      need([S.REJECTED, S.ARCHIVED].includes(from), 'Only rejected or archived content can be reopened.');
    } else {
      throw new AppError('Unknown action', 400);
    }
    item.status = {
      submit: S.PENDING_REVIEW, approve: S.APPROVED, reject: S.REJECTED, unpublish: S.APPROVED, archive: S.ARCHIVED, reopen: S.DRAFT,
    }[action];
    if (note) item.reviewNote = note;
    await item.save();
    await this.audit(user, action === 'reject' ? AUDIT_ACTIONS.REJECT : AUDIT_ACTIONS.UPDATE, item, `AI content ${action} (v${item.currentVersion})${note ? `: ${note}` : ''}`, { before: { status: from }, after: { status: item.status } });
    return item.toObject();
  }

  // ── Content refresh ────────────────────────────────────────────────────────
  /**
   * Compares each published item's source data with today's. Changed data, or
   * a page that is no longer public or eligible, marks the item stale; stale
   * content is hidden from the site until it is reviewed again.
   */
  async checkFreshness({ limit = 2000 } = {}) {
    const items = await AiContent.find({ publishedVersion: { $ne: null } }).sort({ lastVerifiedAt: 1 }).limit(limit);
    const counts = { checked: 0, stale: 0, fresh: 0 };
    for (const item of items) {
      let reason = null;
      try {
        const sheet = await buildFactSheet(item.entityType, item.entityId);
        if (!sheet.eligibility.ok) reason = 'The page no longer has enough data';
        else if (hashOf(sheet) !== item.publishedSourceHash) reason = 'The source data changed after publication';
        item.lastSourceUpdate = sheet.sourceUpdatedAt || item.lastSourceUpdate;
      } catch (error) {
        reason = error.statusCode === 404 ? 'The page is no longer public' : null;
        if (!reason) continue; // transient error: leave as is
      }
      if (Boolean(reason) !== item.stale) this.invalidate(item);
      item.stale = Boolean(reason);
      item.staleReason = reason;
      item.lastVerifiedAt = new Date();
      await item.save();
      counts.checked += 1;
      counts[reason ? 'stale' : 'fresh'] += 1;
    }
    return counts;
  }

  // ── Admin reads ────────────────────────────────────────────────────────────
  async getOr404(id) {
    if (!mongoose.isValidObjectId(id)) throw new AppError('Content not found', 404);
    const item = await AiContent.findById(id);
    if (!item) throw new AppError('Content not found', 404);
    return item;
  }

  async adminList({ entityType, contentType, language, status, stale, flagged, model, reviewer, from, to, q, page = 1 } = {}) {
    const filter = {};
    if (entityType) filter.entityType = entityType;
    if (contentType) filter.contentType = contentType;
    if (language) filter.language = language;
    if (status) filter.status = status;
    if (stale === 'true') filter.stale = true;
    if (flagged === 'hallucination') filter.errorCodes = { $in: HALLUCINATION_CODES };
    else if (flagged === 'similar') filter.maxSimilarity = { $gt: aiConfig().similarityThreshold * 0.7 };
    else if (flagged === 'errors') filter.errorCount = { $gt: 0 };
    if (model) filter.lastModel = model;
    if (reviewer && mongoose.isValidObjectId(reviewer)) filter.reviewedBy = reviewer;
    if (from || to) filter.updatedAt = { ...(from && { $gte: new Date(from) }), ...(to && { $lte: new Date(to) }) };
    if (q) filter.entityName = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    const limit = 50;
    const [items, total] = await Promise.all([
      AiContent.find(filter).sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit).populate('reviewedBy', 'fullName').lean(),
      AiContent.countDocuments(filter),
    ]);
    return { items, total, page, pages: Math.ceil(total / limit) };
  }

  async dashboard() {
    const since = new Date(Date.now() - 30 * 86400000);
    const [byStatus, stale, hallucination, similar, failures, usageToday, usage30, published, edited, models] = await Promise.all([
      AiContent.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
      AiContent.countDocuments({ stale: true }),
      AiContent.countDocuments({ errorCodes: { $in: HALLUCINATION_CODES } }),
      AiContent.countDocuments({ maxSimilarity: { $gt: aiConfig().similarityThreshold * 0.7 } }),
      AiUsage.countDocuments({ status: { $in: ['failed', 'rejected'] }, createdAt: { $gte: since } }),
      this.tokensToday(),
      AiUsage.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: '$model', requests: { $sum: 1 }, inputTokens: { $sum: '$inputTokens' }, outputTokens: { $sum: '$outputTokens' }, costUsd: { $sum: { $ifNull: ['$costUsd', 0] } } } }]),
      AiContent.countDocuments({ publishedVersion: { $ne: null } }),
      AiContentVersion.distinct('content', { origin: 'edit' }),
      AiContent.distinct('lastModel'),
    ]);
    return {
      counts: {
        total: byStatus.reduce((s, r) => s + r.n, 0),
        ...Object.fromEntries(byStatus.map((r) => [r._id, r.n])),
        live: published,
        humanEdited: edited.length,
        stale,
        potentialHallucinations: hallucination,
        highSimilarity: similar,
        failedGenerations30d: failures,
      },
      usage: { today: usageToday, last30Days: usage30 },
      models: models.filter(Boolean),
    };
  }

  async adminGet(id) {
    const item = await AiContent.findById(id).populate('reviewedBy', 'fullName').lean();
    if (!item) throw new AppError('Content not found', 404);
    const versions = await AiContentVersion.find({ content: item._id }).sort({ version: -1 }).populate('createdBy', 'fullName').lean();
    let sheet = null;
    let sheetError = null;
    try {
      sheet = await buildFactSheet(item.entityType, item.entityId);
    } catch (error) {
      sheetError = error.message;
    }
    const translations = item.language === 'en'
      ? await AiContent.find({ entityType: item.entityType, entityId: item.entityId, contentType: item.contentType, language: { $ne: 'en' } }).select('language status currentVersion publishedVersion').lean()
      : [];
    return {
      item,
      versions,
      source: sheet ? { entity: sheet.entity, facts: sheet.facts, links: sheet.links, eligibility: sheet.eligibility, changedSincePublish: item.publishedSourceHash ? hashOf(sheet) !== item.publishedSourceHash : null } : null,
      sourceError: sheetError,
      translations,
    };
  }

  /** Entity picker for the admin generate form. */
  async entityOverview(entityType, entityId) {
    const sheet = await buildFactSheet(entityType, entityId);
    const items = await AiContent.find({ entityType, entityId }).select('contentType language status currentVersion publishedVersion stale').lean();
    return { entity: sheet.entity, eligibility: sheet.eligibility, sensitive: sheet.sensitive, facts: sheet.facts, links: sheet.links, contentTypes: AI_CONTENT_MATRIX[entityType], items };
  }

  // ── Public read ────────────────────────────────────────────────────────────
  invalidate(item) {
    this.publicCache.delete(`${item.entityType}:${item.entityId}`);
  }

  /**
   * Published, displayed-language content for one page, from storage (cached).
   * Stale items are left out until re-reviewed: accuracy over coverage.
   */
  async getPublished(entityType, entityId) {
    const key = `${entityType}:${entityId}`;
    const hit = this.publicCache.get(key);
    if (hit && Date.now() - hit.at < PUBLIC_TTL_MS) return hit.value;

    const items = await AiContent.find({ entityType, entityId, language: { $in: AI_DISPLAYED_LANGUAGES }, publishedVersion: { $ne: null }, stale: false, status: { $ne: S.ARCHIVED } })
      .select('contentType publishedVersion publishedAt reviewedAt').lean();
    const versions = items.length
      ? await AiContentVersion.find({ $or: items.map((i) => ({ content: i._id, version: i.publishedVersion })) }).select('content body').lean()
      : [];
    const byContent = new Map(versions.map((v) => [String(v.content), v.body]));
    const value = { content: {}, publishedAt: null };
    for (const i of items) {
      const body = byContent.get(String(i._id));
      if (!body) continue;
      value.content[i.contentType] = body;
      if (!value.publishedAt || i.publishedAt > value.publishedAt) value.publishedAt = i.publishedAt;
    }
    if (this.publicCache.size >= PUBLIC_CACHE_MAX) this.publicCache.delete(this.publicCache.keys().next().value);
    this.publicCache.set(key, { at: Date.now(), value });
    return value;
  }
}

export default new AiContentService();
export { hashOf };
