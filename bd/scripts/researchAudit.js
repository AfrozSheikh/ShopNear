/**
 * Research audit: checks every research report against the publishing rules
 * (src/services/research/researchService.js qualityChecks) and, with --site,
 * checks each published page as a crawler sees it (status, robots, canonical,
 * structured data). Read-only; prints titles, slugs and counts only — never
 * report data or anything about customers.
 *
 *   npm run audit:research
 *   npm run audit:research -- --site http://localhost:3001
 */
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import ResearchReport from '../src/models/ResearchReport.js';
import researchService, { qualityChecks } from '../src/services/research/researchService.js';
import { RESEARCH_THRESHOLDS, RESEARCH_TOPICS } from '../src/config/research.js';

dotenv.config();

const args = process.argv.slice(2);
const SITE = args.includes('--site') ? args[args.indexOf('--site') + 1].replace(/\/+$/, '') : null;
const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shopnear';

const checkPage = async (slug) => {
  const problems = [];
  try {
    const res = await fetch(`${SITE}/research/${slug}`, { signal: AbortSignal.timeout(20000) });
    const html = await res.text();
    if (res.status !== 200) problems.push(`HTTP ${res.status}`);
    if (!/<title>[^<]+<\/title>/.test(html)) problems.push('no title');
    if (!/<meta name="description"/.test(html)) problems.push('no meta description');
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    if (!canonical?.endsWith(`/research/${slug}`)) problems.push(`canonical ${canonical || 'missing'}`);
    if (/<meta name="robots" content="[^"]*noindex/.test(html)) problems.push('noindex');
    const ld = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    if (ld.length !== 1) problems.push(`${ld.length} JSON-LD blocks`);
    else if (!JSON.parse(ld[0])['@graph']?.some((n) => n['@type'] === 'Report')) problems.push('no Report in structured data');
  } catch (error) {
    problems.push(`fetch failed: ${error.message}`);
  }
  return problems;
};

const main = async () => {
  await mongoose.connect(mongoURI);
  const reports = await ResearchReport.find({}).lean();
  const counts = { total: reports.length, draft: 0, review: 0, published: 0, archived: 0 };
  const issues = [];
  const note = (r, text, severity = 'error') => issues.push({ severity, slug: r.slug, status: r.status, text });

  for (const r of reports) {
    counts[r.status] = (counts[r.status] || 0) + 1;
    if (!RESEARCH_TOPICS[r.topic]?.available) note(r, `topic "${r.topic}" cannot be produced from ShopNear data`);
    const isLive = r.status === 'published';
    const version = isLive
      ? r.versions.find((v) => v.version === r.publishedVersion)
      : r.versions[r.versions.length - 1];
    if (!version) {
      note(r, isLive ? 'published without a published version' : 'not calculated yet', isLive ? 'error' : 'info');
      continue;
    }
    const duplicateOf = isLive ? await researchService.duplicateOf(r) : null;
    const quality = qualityChecks(r, version, { duplicateOf });
    for (const c of quality.checks.filter((c) => c.required && !c.pass)) {
      note(r, `${c.label}${c.detail ? ` (${c.detail})` : ''}`, isLive ? 'error' : 'warning');
    }
    const leaks = (version.result.rows || []).filter((row) => row.customers != null && row.customers < RESEARCH_THRESHOLDS.minCustomersPerGroup);
    if (leaks.length) note(r, `${leaks.length} rows below the privacy threshold`);
    if (isLive && SITE) for (const p of await checkPage(r.slug)) note(r, `page: ${p}`);
  }

  console.log('\nRESEARCH AUDIT');
  console.log(`Reports: ${counts.total} (draft ${counts.draft}, review ${counts.review}, published ${counts.published}, archived ${counts.archived})`);
  console.log(`Topics available: ${Object.entries(RESEARCH_TOPICS).filter(([, t]) => t.available).map(([k]) => k).join(', ')}`);
  console.log(`Not producible: ${Object.entries(RESEARCH_TOPICS).filter(([, t]) => !t.available).map(([k, t]) => `${k} (${t.missing})`).join('; ')}`);
  console.log(`Thresholds: ${JSON.stringify(RESEARCH_THRESHOLDS)}`);
  const due = await researchService.dueForReview();
  if (due.reports.length) console.log(`Due for review (not updated in ${due.reviewAfterDays} days): ${due.reports.map((r) => r.slug).join(', ')}`);
  if (!issues.length) console.log('\nNo issues.');
  for (const i of issues) console.log(`  [${i.severity}] ${i.slug} (${i.status}): ${i.text}`);
  if (issues.some((i) => i.severity === 'error')) process.exitCode = 1;
};

main()
  .catch((error) => {
    console.error('Research audit failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
