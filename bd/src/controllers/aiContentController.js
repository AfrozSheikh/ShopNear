import catchAsync from '../utils/catchAsync.js';
import aiContentService from '../services/ai/content/aiContentService.js';
import { candidates, previewJob, createJob, listJobs, getJob, cancelJob } from '../services/ai/content/bulkService.js';

// ── Public: published, reviewed content only ─────────────────────────────

/** GET /api/v1/content/:entityType?id=<entity id> */
export const getPublishedContent = catchAsync(async (req, res) => {
  const data = await aiContentService.getPublished(req.params.entityType, req.query.id);
  res.set('Cache-Control', 'public, max-age=300');
  res.status(200).json({ status: 'success', data });
});

// ── Admin ────────────────────────────────────────────────────────────────

const ok = (res, data, code = 200) => res.status(code).json({ status: 'success', data });

export const aiDashboard = catchAsync(async (req, res) => ok(res, await aiContentService.dashboard()));
export const aiList = catchAsync(async (req, res) => ok(res, await aiContentService.list(req.query)));
export const aiCandidates = catchAsync(async (req, res) => ok(res, { candidates: await candidates(req.query.contentType) }));
export const aiDetail = catchAsync(async (req, res) => ok(res, { content: await aiContentService.detail(req.params.id) }));

export const aiGenerate = catchAsync(async (req, res) => {
  const { entityType, entityId, contentType, instructions, force } = req.body;
  const { doc, reused } = await aiContentService.generate({ entityType, entityId, contentType, instructions, force: force === true }, req.user);
  ok(res, { id: doc._id, reused }, reused ? 200 : 201);
});

export const aiEdit = catchAsync(async (req, res) => ok(res, { content: await aiContentService.edit(req.params.id, req.body.output || {}, req.user) }));
export const aiRestore = catchAsync(async (req, res) => ok(res, { content: await aiContentService.restore(req.params.id, req.body.version, req.user) }));
export const aiTransition = catchAsync(async (req, res) =>
  ok(res, { content: await aiContentService.transition(req.params.id, req.params.action, req.user, { reason: req.body?.reason }) }));

export const aiJobPreview = catchAsync(async (req, res) => ok(res, await previewJob(req.body)));
export const aiJobCreate = catchAsync(async (req, res) => ok(res, { job: await createJob(req.body, req.user) }, 201));
export const aiJobList = catchAsync(async (req, res) => ok(res, { jobs: await listJobs() }));
export const aiJobGet = catchAsync(async (req, res) => ok(res, { job: await getJob(req.params.id) }));
export const aiJobCancel = catchAsync(async (req, res) => ok(res, { job: await cancelJob(req.params.id) }));
