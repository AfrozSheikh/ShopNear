import catchAsync from '../utils/catchAsync.js';
import AppError from '../utils/AppError.js';
import researchService from '../services/research/researchService.js';

// ── Public: published, aggregated results only ───────────────────────────

/** GET /api/v1/research?city=<slug>&state=<slug>&category=<catalogue id> */
export const listResearch = catchAsync(async (req, res) => {
  const reports = await researchService.listPublic({
    citySlug: req.query.city,
    stateSlug: req.query.state,
    catalogCategoryId: req.query.category,
    limit: req.query.limit,
  });
  // What cannot be researched yet, and why (shown on /research for transparency).
  const notProducible = researchService.topics().filter((t) => !t.available).map(({ label, missing }) => ({ label, missing }));
  res.status(200).json({ status: 'success', data: { reports, notProducible } });
});

/** GET /api/v1/research/:slug */
export const getResearch = catchAsync(async (req, res, next) => {
  const report = await researchService.getPublic(req.params.slug);
  if (!report) return next(new AppError('Research report not found', 404));
  res.set('Cache-Control', 'public, max-age=300');
  res.status(200).json({ status: 'success', data: { report } });
});

/** GET /api/v1/research/:slug/data.csv */
export const getResearchCsv = catchAsync(async (req, res, next) => {
  const csv = await researchService.csv(req.params.slug);
  if (!csv) return next(new AppError('Research report not found', 404));
  res.set({
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="buyntra-research-${req.params.slug}.csv"`,
    'Cache-Control': 'public, max-age=300',
  });
  // BOM so Excel opens UTF-8 (₹, names) correctly.
  res.status(200).send(`﻿${csv}`);
});

// ── Admin ────────────────────────────────────────────────────────────────

export const adminResearchTopics = (req, res) => {
  res.status(200).json({ status: 'success', data: { topics: researchService.topics() } });
};

export const adminListResearch = catchAsync(async (req, res) => {
  res.status(200).json({ status: 'success', data: { reports: await researchService.list() } });
});

export const adminGetResearch = catchAsync(async (req, res) => {
  res.status(200).json({ status: 'success', data: { report: await researchService.get(req.params.id) } });
});

export const adminCreateResearch = catchAsync(async (req, res) => {
  const report = await researchService.create(req.body, req.user);
  res.status(201).json({ status: 'success', data: { report } });
});

export const adminUpdateResearch = catchAsync(async (req, res) => {
  const report = await researchService.update(req.params.id, req.body, req.user);
  res.status(200).json({ status: 'success', data: { report } });
});

const action = (name) => catchAsync(async (req, res) => {
  const report = await researchService[name](req.params.id, req.user);
  res.status(200).json({ status: 'success', data: { report } });
});

export const adminRunResearch = action('run');
export const adminSubmitResearch = action('submit');
export const adminPublishResearch = action('publish');
export const adminArchiveResearch = action('archive');
export const adminRestoreResearch = action('restore');

export const adminDeleteResearch = catchAsync(async (req, res) => {
  await researchService.remove(req.params.id);
  res.status(204).end();
});
