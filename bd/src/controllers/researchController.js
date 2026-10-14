import catchAsync from '../utils/catchAsync.js';
import researchService from '../services/researchService.js';

const ok = (res, data, code = 200) => res.status(code).json({ status: 'success', data });

// Text fields only; dataset, scope and period are handled separately.
const pick = (body) => ({
  title: body.title,
  slug: body.slug,
  summary: body.summary,
  researchQuestion: body.researchQuestion,
  interpretation: body.interpretation,
  extraLimitations: body.extraLimitations,
  dataset: body.dataset,
  scope: body.scope,
  period: body.period,
});

// ── Public: published, aggregated results only ──────────────────────────────
// GET /research?category=&state=&city=&limit=
export const listResearch = catchAsync(async (req, res) => {
  const { category, state, city, limit } = req.query;
  ok(res, { reports: await researchService.listPublished({ category, state, city, limit }) });
});

// GET /research/:slug
export const getResearch = catchAsync(async (req, res) => {
  ok(res, await researchService.getPublished(req.params.slug));
});

// GET /research/:slug/data.csv
export const downloadResearchCsv = catchAsync(async (req, res) => {
  const { filename, body } = await researchService.csv(req.params.slug);
  res.set({
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Cache-Control': 'public, max-age=600',
    'X-Robots-Tag': 'noindex',
  });
  // BOM so Excel opens the file as UTF-8 (₹, non-English names).
  res.status(200).send(`﻿${body}`);
});

// ── Admin ────────────────────────────────────────────────────────────────────
export const adminListResearch = catchAsync(async (req, res) => ok(res, { reports: await researchService.adminList() }));
export const adminResearchTopics = catchAsync(async (req, res) => ok(res, await researchService.topics()));
export const adminGetResearch = catchAsync(async (req, res) => ok(res, await researchService.adminGet(req.params.id)));
export const adminGetSnapshot = catchAsync(async (req, res) => ok(res, { snapshot: await researchService.adminSnapshot(req.params.id, req.params.version) }));
export const adminCreateResearch = catchAsync(async (req, res) => ok(res, { report: await researchService.create(pick(req.body), req.user) }, 201));
export const adminUpdateResearch = catchAsync(async (req, res) => ok(res, { report: await researchService.update(req.params.id, pick(req.body), req.user) }));
export const adminGenerateResearch = catchAsync(async (req, res) => ok(res, { snapshot: await researchService.generate(req.params.id, req.user) }, 201));
export const adminResearchAction = catchAsync(async (req, res) =>
  ok(res, { report: await researchService.setStatus(req.params.id, req.params.action, req.user, { version: req.body?.version }) }));
export const adminDeleteResearch = catchAsync(async (req, res) => {
  await researchService.remove(req.params.id, req.user);
  ok(res, null);
});
