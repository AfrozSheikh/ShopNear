/**
 * Bulk generation: an admin previews a selection (count + token estimate),
 * confirms, and a job is queued. This runner works through queued jobs one
 * item at a time in the background, saving progress after every item, so a
 * server restart resumes where it stopped.
 *
 * - Results are drafts; a job never publishes.
 * - Items without enough data are skipped with the reason.
 * - Temporary provider errors are retried twice; other failures are recorded
 *   and the job moves on.
 * - When the daily token budget is reached the job pauses and resumes the
 *   next day.
 *
 * No Redis/Bull dependency: the project's Bull helper is unused and Redis is
 * not required elsewhere, so jobs live in MongoDB (ai_generation_jobs).
 */
import AiJob from '../../models/AiJob.js';
import AiContent from '../../models/AiContent.js';
import AiUsage from '../../models/AiUsage.js';
import Product from '../../models/Product.js';
import Shop from '../../models/Shop.js';
import Service from '../../models/Service.js';
import AppError from '../../utils/AppError.js';
import logger from '../../utils/logger.js';
import programmaticSeoService from '../programmaticSeoService.js';
import locationService from '../locationService.js';
import researchService from '../researchService.js';
import aiContentService from './aiContentService.js';
import { aiConfig, AI_CONTENT_MATRIX } from '../../config/ai.js';
import { SHOP_STATUS, SERVICE_STATUS } from '../../config/constants.js';

const TICK_MS = 30 * 1000;
const ITEM_DELAY_MS = 1500; // stay well under provider rate limits
const FRESHNESS_MS = 6 * 60 * 60 * 1000;
const MAX_ATTEMPTS = 3;
const DEFAULT_TOKENS = { overview: 3000, faq: 3000, metadata: 1500, links: 1500, research_summary: 4000 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Every public entity of a type that could have content: [{ entityId, name }]. */
const publicEntities = async (entityType, limit) => {
  if (entityType === 'product') {
    const { match } = await programmaticSeoService.publicProductMatch();
    return (await Product.find(match).select('name').sort({ updatedAt: -1 }).limit(limit * 3).lean()).map((p) => ({ entityId: String(p._id), name: p.name }));
  }
  if (entityType === 'shop') {
    return (await Shop.find({ status: SHOP_STATUS.APPROVED, isActive: true }).select('name').limit(limit * 3).lean()).map((s) => ({ entityId: String(s._id), name: s.name }));
  }
  if (entityType === 'service') {
    const shops = await Shop.distinct('_id', { status: SHOP_STATUS.APPROVED, isActive: true });
    return (await Service.find({ isActive: true, status: SERVICE_STATUS.APPROVED, $or: [{ shop: null }, { shop: { $in: shops } }] }).select('name').limit(limit * 3).lean()).map((s) => ({ entityId: String(s._id), name: s.name }));
  }
  if (entityType === 'category') {
    const data = await programmaticSeoService.getData();
    return data.catalogPages.filter((p) => p.status === 'index' && p.template !== 'brand').map((p) => ({ entityId: p.path.replace('/products/c/', ''), name: p.name }));
  }
  if (entityType === 'location') {
    const index = await locationService.getIndex();
    return index.states.flatMap((s) => s.cities.filter((c) => c.indexable).flatMap((c) => [
      { entityId: `${s.slug}/${c.slug}`, name: `${c.name}, ${s.name}` },
      ...c.categories.filter((cat) => cat.hasPage).map((cat) => ({ entityId: `${s.slug}/${c.slug}/${cat.slug}`, name: `${cat.value} in ${c.name}` })),
    ]));
  }
  if (entityType === 'research') {
    return (await researchService.listPublished()).map((r) => ({ entityId: r.slug, name: r.title }));
  }
  return [];
};

class AiJobRunner {
  // ── Selection and preview ──────────────────────────────────────────────────
  async select({ entityType, contentType, selection, entityIds = [] }) {
    if (!AI_CONTENT_MATRIX[entityType]?.includes(contentType)) throw new AppError(`${contentType} is not available for ${entityType}.`, 400);
    if (entityType === 'comparison') throw new AppError('Comparisons are generated one at a time, from the comparison itself.', 400);
    const max = aiConfig().bulkMaxItems;
    if (selection === 'selected') {
      if (!entityIds.length) throw new AppError('Select at least one item.', 400);
      return entityIds.slice(0, max).map((id) => ({ entityId: String(id), name: String(id) }));
    }
    const existing = await AiContent.find({ entityType, contentType, language: 'en' }).select('entityId entityName stale').lean();
    if (selection === 'stale') {
      return existing.filter((e) => e.stale).slice(0, max).map((e) => ({ entityId: e.entityId, name: e.entityName }));
    }
    const have = new Set(existing.map((e) => e.entityId));
    return (await publicEntities(entityType, max)).filter((e) => !have.has(e.entityId)).slice(0, max);
  }

  async estimate(contentType, count) {
    const [row] = await AiUsage.aggregate([
      { $match: { contentType, status: 'success', createdAt: { $gte: new Date(Date.now() - 30 * 86400000) } } },
      { $group: { _id: null, avg: { $avg: { $add: ['$inputTokens', '$outputTokens'] } }, cost: { $avg: '$costUsd' } } },
    ]);
    const perItem = Math.round(row?.avg || DEFAULT_TOKENS[contentType] || 3000);
    return { perItemTokens: perItem, totalTokens: perItem * count, estimatedCostUsd: row?.cost ? Math.round(row.cost * count * 100) / 100 : null, basedOn: row ? 'last 30 days of usage' : 'default assumption' };
  }

  async preview(input) {
    const c = aiConfig();
    const items = await this.select(input);
    const today = await aiContentService.tokensToday();
    return {
      count: items.length,
      sample: items.slice(0, 10),
      limit: c.bulkMaxItems,
      ...(await this.estimate(input.contentType, items.length)),
      budget: { dailyTokens: c.dailyTokenBudget, usedToday: today.tokens },
      enabled: c.enabled && c.bulkEnabled,
    };
  }

  async create(input, user) {
    const c = aiConfig();
    if (!c.enabled || !c.bulkEnabled) throw new AppError('Bulk generation is turned off (AI_BULK_GENERATION_ENABLED).', 403);
    if (input.confirm !== true) throw new AppError('Confirm the job after reviewing the preview.', 400);
    const running = await AiJob.countDocuments({ status: { $in: ['queued', 'running'] } });
    if (running >= 3) throw new AppError('Three jobs are already queued or running; wait for one to finish.', 429);
    const items = await this.select(input);
    if (!items.length) throw new AppError('Nothing matches this selection.', 400);
    const job = await AiJob.create({
      entityType: input.entityType,
      contentType: input.contentType,
      mode: input.selection === 'stale' ? 'refresh' : 'new',
      selection: input.selection,
      items: items.map((i) => ({ entityId: i.entityId, name: i.name })),
      counts: { pending: items.length },
      createdBy: user._id,
    });
    setTimeout(() => this.tick(), 100);
    return job.toObject();
  }

  async cancel(id) {
    const job = await AiJob.findById(id);
    if (!job) throw new AppError('Job not found', 404);
    if (['queued', 'running'].includes(job.status)) {
      job.status = 'cancelled';
      job.finishedAt = new Date();
      await job.save();
    }
    return job.toObject();
  }

  // ── Processing ─────────────────────────────────────────────────────────────
  start() {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), TICK_MS);
    this.timer.unref?.();
    setTimeout(() => this.tick(), 5000).unref?.();
    // Content refresh: re-check published content against current data.
    this.freshTimer = setInterval(() => {
      if (aiConfig().enabled) aiContentService.checkFreshness().catch((e) => logger.warn(`AI freshness check failed: ${e.message}`));
    }, FRESHNESS_MS);
    this.freshTimer.unref?.();
  }

  async tick() {
    if (this.busy || !aiConfig().enabled) return;
    this.busy = true;
    try {
      const job = await AiJob.findOne({ status: { $in: ['running', 'queued'] } }).sort({ createdAt: 1 });
      if (job) await this.run(job);
    } catch (error) {
      logger.error(`AI job runner: ${error.message}`);
    } finally {
      this.busy = false;
    }
  }

  async run(job) {
    if (job.pausedReason && new Date(job.updatedAt).toDateString() === new Date().toDateString()) return;
    job.status = 'running';
    job.pausedReason = null;
    job.startedAt = job.startedAt || new Date();
    await job.save();
    const user = { _id: job.createdBy };

    for (let i = 0; i < job.items.length; i += 1) {
      const item = job.items[i];
      if (item.status !== 'pending') continue;
      const fresh = await AiJob.findById(job._id).select('status').lean();
      if (fresh?.status === 'cancelled') return;
      item.attempts += 1;
      try {
        const result = await aiContentService.generate({ entityType: job.entityType, entityId: item.entityId, contentType: job.contentType, mode: job.mode, user, jobId: job._id });
        item.status = 'done';
        item.name = result.item.entityName || item.name;
        item.message = result.reused ? 'Unchanged data: kept the existing draft' : result.version.validation?.ok ? 'Draft ready for review' : `Draft has ${result.version.validation.errors.length} validation errors`;
      } catch (error) {
        const code = error.statusCode || 500;
        if (code === 429 && /budget/i.test(error.message)) {
          item.attempts -= 1;
          job.status = 'queued';
          job.pausedReason = error.message;
          await this.saveCounts(job);
          return;
        }
        if (code === 404 || code === 422 || code === 400) {
          item.status = 'skipped';
          item.message = error.message.slice(0, 500);
        } else if ((code === 503 || code === 504) && item.attempts < MAX_ATTEMPTS) {
          item.message = `Retrying: ${error.message}`.slice(0, 500);
          i -= 1; // retry this item after a pause
          await sleep(ITEM_DELAY_MS * 4);
        } else {
          item.status = 'failed';
          item.message = error.message.slice(0, 500);
        }
      }
      await this.saveCounts(job);
      await sleep(ITEM_DELAY_MS);
    }
    job.status = 'completed';
    job.finishedAt = new Date();
    await this.saveCounts(job);
  }

  async saveCounts(job) {
    const counts = { done: 0, skipped: 0, failed: 0, pending: 0 };
    job.items.forEach((i) => { counts[i.status] += 1; });
    job.counts = counts;
    job.markModified('items');
    await job.save();
  }

  async list() {
    return AiJob.find({}).sort({ createdAt: -1 }).limit(20).select('-items').lean();
  }

  async get(id) {
    const job = await AiJob.findById(id).lean();
    if (!job) throw new AppError('Job not found', 404);
    return job;
  }
}

export default new AiJobRunner();
