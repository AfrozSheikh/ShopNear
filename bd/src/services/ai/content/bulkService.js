/**
 * Bulk generation: pick pages that have no AI content of a type yet, preview
 * the count and estimated cost, confirm, then let the worker generate one
 * draft at a time. Every item ends as a draft for review; nothing is
 * published by a bulk job. Failures are recorded per item and do not stop the
 * job; an item is tried at most twice; the daily limit pauses the job until
 * the next day rather than failing it.
 */
import mongoose from 'mongoose';
import AiJob from '../../../models/AiJob.js';
import AiContent from '../../../models/AiContent.js';
import AiUsage from '../../../models/AiUsage.js';
import Shop from '../../../models/Shop.js';
import Product from '../../../models/Product.js';
import Service from '../../../models/Service.js';
import ResearchReport from '../../../models/ResearchReport.js';
import AppError from '../../../utils/AppError.js';
import logger from '../../../utils/logger.js';
import productProjectionService from '../../projections/productProjectionService.js';
import catalogSeoService from '../../catalogSeoService.js';
import locationService from '../../locationService.js';
import { SHOP_STATUS, SERVICE_STATUS } from '../../../config/constants.js';
import { aiConfig } from '../../../config/ai.js';
import { TEMPLATES } from './templates.js';
import aiContentService from './aiContentService.js';

const TICK_MS = 5000;
const MAX_ATTEMPTS = 2;
const CANDIDATE_LIMIT = 200;

/** Pages of a content type's entity type that have no AI content of that type yet. */
export const candidates = async (contentType) => {
  const template = TEMPLATES[contentType];
  if (!template) throw new AppError('Unknown content type.', 400);
  const existing = new Set((await AiContent.find({ contentType }, { entityId: 1 }).lean()).map((d) => d.entityId));
  let rows = [];
  if (template.entityType === 'product') {
    await productProjectionService.ensureBackfillCoverage();
    const visibility = await productProjectionService.getPublicProductVisibilityMatch();
    const shopIds = await Shop.find({ status: SHOP_STATUS.APPROVED, isActive: true }).distinct('_id');
    rows = (await Product.find({ isActive: true, shop: { $in: shopIds }, ...visibility }, { name: 1 }).sort({ updatedAt: -1 }).limit(1000).lean())
      .map((p) => ({ entityId: String(p._id), label: p.name, path: `/products/${p._id}` }));
  } else if (template.entityType === 'shop') {
    rows = (await Shop.find({ status: SHOP_STATUS.APPROVED, isActive: true }, { name: 1 }).lean()).map((s) => ({ entityId: String(s._id), label: s.name, path: `/shops/${s._id}` }));
  } else if (template.entityType === 'service') {
    rows = (await Service.find({ isActive: true, status: SERVICE_STATUS.APPROVED }, { name: 1 }).lean()).map((s) => ({ entityId: String(s._id), label: s.name, path: `/services/${s._id}` }));
  } else if (template.entityType === 'category') {
    const { categories } = await catalogSeoService.getPages();
    rows = categories.flatMap((c) => [c, ...c.subcategories]).filter((c) => c.indexable).map((c) => ({ entityId: c._id, label: c.name, path: c.path }));
  } else if (template.entityType === 'location') {
    const index = await locationService.getIndex();
    rows = index.states.flatMap((s) => s.cities.flatMap((c) => [
      ...(c.indexable ? [{ entityId: `${s.slug}/${c.slug}`, label: `${c.name}, ${s.name}`, path: c.path }] : []),
      ...c.categories.filter((k) => k.indexable).map((k) => ({ entityId: `${s.slug}/${c.slug}/${k.slug}`, label: `${k.value} in ${c.name}`, path: k.path })),
    ]));
  } else if (template.entityType === 'research') {
    rows = (await ResearchReport.find({ status: 'published' }, { slug: 1, title: 1 }).lean()).map((r) => ({ entityId: r.slug, label: r.title, path: `/research/${r.slug}` }));
  }
  return rows.filter((r) => !existing.has(r.entityId)).slice(0, CANDIDATE_LIMIT);
};

/** Estimated cost of n generations, from recent real usage of the same type. */
const estimate = async (contentType, n) => {
  const recent = await AiUsage.find({ contentType, outcome: 'ok' }, { costUsd: 1 }).sort({ at: -1 }).limit(20).lean();
  const avg = recent.length ? recent.reduce((s, r) => s + r.costUsd, 0) / recent.length : null;
  return { perItemUsd: avg == null ? null : Math.round(avg * 10000) / 10000, totalUsd: avg == null ? null : Math.round(avg * n * 100) / 100, basis: recent.length ? `average of the last ${recent.length} generations` : 'no generations of this type yet' };
};

const checkBulk = (count) => {
  const config = aiConfig();
  if (!config.enabled) throw new AppError('AI content generation is turned off (AI_CONTENT_ENABLED).', 503);
  if (!config.bulkEnabled) throw new AppError('Bulk generation is turned off (AI_BULK_GENERATION_ENABLED).', 503);
  if (!count) throw new AppError('Choose at least one page.', 400);
  if (count > config.bulkMaxItems) throw new AppError(`At most ${config.bulkMaxItems} pages per bulk job (AI_BULK_MAX_ITEMS).`, 400);
};

export const previewJob = async ({ contentType, entityIds }) => {
  checkBulk(entityIds?.length);
  return { contentType, count: entityIds.length, estimate: await estimate(contentType, entityIds.length) };
};

/** Creates the job only when `confirm` equals the number of pages (explicit confirmation). */
export const createJob = async ({ contentType, entityIds, confirm, instructions }, user) => {
  checkBulk(entityIds?.length);
  if (Number(confirm) !== entityIds.length) throw new AppError(`Confirm the number of pages (${entityIds.length}) to start.`, 400);
  const template = TEMPLATES[contentType];
  if (!template) throw new AppError('Unknown content type.', 400);
  return AiJob.create({
    contentType,
    instructions: instructions || undefined,
    createdBy: user?._id,
    items: [...new Set(entityIds.map(String))].map((entityId) => ({ entityType: template.entityType, entityId })),
  });
};

export const jobSummary = (job) => {
  const counts = { pending: 0, done: 0, failed: 0, skipped: 0 };
  for (const item of job.items) counts[item.status] += 1;
  return { _id: job._id, contentType: job.contentType, status: job.status, counts, total: job.items.length, createdAt: job.createdAt, finishedAt: job.finishedAt };
};

export const listJobs = async () => (await AiJob.find({}).sort({ createdAt: -1 }).limit(20).lean()).map(jobSummary);

export const getJob = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError('Invalid job id', 400);
  const job = await AiJob.findById(id).lean();
  if (!job) throw new AppError('Job not found', 404);
  return { ...jobSummary(job), items: job.items };
};

export const cancelJob = async (id) => {
  const job = await AiJob.findById(id);
  if (!job) throw new AppError('Job not found', 404);
  if (['done', 'cancelled'].includes(job.status)) return job;
  job.status = 'cancelled';
  job.finishedAt = new Date();
  await job.save();
  return job;
};

// ── Worker ───────────────────────────────────────────────────────────────

let timer = null;
let busy = false;
let pausedUntil = 0;

const tick = async () => {
  if (busy || Date.now() < pausedUntil) return;
  const config = aiConfig();
  if (!config.enabled || !config.bulkEnabled) return;
  busy = true;
  try {
    const job = await AiJob.findOne({ status: { $in: ['queued', 'running'] } }).sort({ createdAt: 1 });
    if (!job) return;
    const item = job.items.find((i) => i.status === 'pending');
    if (!item) {
      job.status = 'done';
      job.finishedAt = new Date();
      await job.save();
      return;
    }
    if (job.status === 'queued') { job.status = 'running'; job.startedAt = new Date(); }
    item.attempts += 1;
    try {
      const { doc } = await aiContentService.generate(
        { entityType: item.entityType, entityId: item.entityId, contentType: job.contentType, instructions: job.instructions },
        { _id: job.createdBy },
        { bulkJob: job._id }
      );
      item.status = 'done';
      item.contentId = doc._id;
      item.error = undefined;
    } catch (error) {
      if (error.statusCode === 422) {
        item.status = 'skipped'; // not enough data, or declined: retrying will not help
        item.error = error.message;
      } else if (error.statusCode === 429 || error.statusCode === 503) {
        item.attempts -= 1; // limit or switched off: not the item's fault
        pausedUntil = Date.now() + 10 * 60 * 1000;
        logger.info(`[AI] Bulk job ${job._id} paused: ${error.message}`);
      } else {
        item.error = error.message;
        if (item.attempts >= MAX_ATTEMPTS) item.status = 'failed';
      }
    }
    job.markModified('items');
    await job.save();
  } catch (error) {
    logger.error(`[AI] Bulk worker error: ${error.message}`);
  } finally {
    busy = false;
  }
};

/** Started with the API; does nothing unless bulk generation is enabled. */
export const startAiBulkWorker = () => {
  if (timer) return;
  timer = setInterval(tick, TICK_MS);
};
