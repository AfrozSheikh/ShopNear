import catchAsync from '../utils/catchAsync.js';
import aiContentService from '../services/ai/aiContentService.js';
import aiJobRunner from '../services/ai/aiJobRunner.js';
import { aiConfigSummary, AI_CONTENT_MATRIX, AI_LANGUAGES, AI_DISPLAYED_LANGUAGES } from '../config/ai.js';
import { PROMPT_VERSIONS } from '../services/ai/prompts.js';

const ok = (res, data, code = 200) => res.status(code).json({ status: 'success', data });

// ── Public: stored, published content only ──────────────────────────────────
// GET /ai-content?type=product&id=<id>
export const getPublishedAiContent = catchAsync(async (req, res) => {
  const data = await aiContentService.getPublished(req.query.type, req.query.id);
  res.set('Cache-Control', 'public, max-age=300');
  ok(res, data);
});

// ── Admin ────────────────────────────────────────────────────────────────────
export const aiConfigInfo = catchAsync(async (req, res) => ok(res, {
  config: aiConfigSummary(),
  matrix: AI_CONTENT_MATRIX,
  languages: AI_LANGUAGES,
  displayedLanguages: AI_DISPLAYED_LANGUAGES,
  promptVersions: PROMPT_VERSIONS,
}));
export const aiDashboard = catchAsync(async (req, res) => ok(res, await aiContentService.dashboard()));
export const aiList = catchAsync(async (req, res) => ok(res, await aiContentService.adminList(req.query)));
export const aiGet = catchAsync(async (req, res) => ok(res, await aiContentService.adminGet(req.params.id)));
export const aiEntity = catchAsync(async (req, res) => ok(res, await aiContentService.entityOverview(req.query.type, req.query.id)));

export const aiGenerate = catchAsync(async (req, res) => {
  const { entityType, entityId, contentType, mode, instructions, force } = req.body;
  ok(res, await aiContentService.generate({ entityType, entityId, contentType, mode, instructions: instructions || '', force: force === true, user: req.user }), 201);
});
export const aiEdit = catchAsync(async (req, res) => ok(res, { version: await aiContentService.edit(req.params.id, req.body.body, req.user) }, 201));
export const aiRestore = catchAsync(async (req, res) => ok(res, { version: await aiContentService.restoreVersion(req.params.id, req.body.version, req.user) }, 201));
export const aiRevalidate = catchAsync(async (req, res) => ok(res, { version: await aiContentService.revalidate(req.params.id) }));
export const aiTranslate = catchAsync(async (req, res) => ok(res, await aiContentService.translate(req.params.id, req.body.language, req.user), 201));
export const aiTransition = catchAsync(async (req, res) =>
  ok(res, { item: await aiContentService.transition(req.params.id, req.params.action, { note: req.body?.note || '' }, req.user) }));
export const aiFreshness = catchAsync(async (req, res) => ok(res, await aiContentService.checkFreshness()));

export const aiBulkPreview = catchAsync(async (req, res) => ok(res, await aiJobRunner.preview(req.body)));
export const aiBulkCreate = catchAsync(async (req, res) => ok(res, { job: await aiJobRunner.create(req.body, req.user) }, 201));
export const aiBulkList = catchAsync(async (req, res) => ok(res, { jobs: await aiJobRunner.list() }));
export const aiBulkGet = catchAsync(async (req, res) => ok(res, { job: await aiJobRunner.get(req.params.id) }));
export const aiBulkCancel = catchAsync(async (req, res) => ok(res, { job: await aiJobRunner.cancel(req.params.id) }));
