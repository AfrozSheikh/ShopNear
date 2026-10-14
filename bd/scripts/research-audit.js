/**
 * npm run audit:research
 *
 * Read-only check of every research report. Re-runs the publishing checklist
 * (utils/research.js qualityChecks) against each report's latest and
 * published versions, and lists anything that needs attention:
 *   - published without a valid snapshot, or below the sample minimums
 *   - missing methodology, sources or limitations
 *   - personal or record-level data in a snapshot
 *   - duplicate published research (same dataset, scope and period)
 *   - missing or out-of-range title/summary (page metadata)
 *   - data that is out of date for a rolling period
 *
 * Output names reports by URL slug and check; it never prints snapshot
 * figures, and snapshots never contain customer data in the first place.
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import ResearchReport from '../src/models/ResearchReport.js';
import ResearchSnapshot from '../src/models/ResearchSnapshot.js';
import { RESEARCH_STATUS, RESEARCH_DATASETS } from '../src/config/research.js';
import { qualityChecks, resolvePeriod } from '../src/utils/research.js';

await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);

const reports = await ResearchReport.find({}).lean();
const snapshots = await ResearchSnapshot.find({ report: { $in: reports.map((r) => r._id) } }).lean();
const byReport = new Map();
for (const s of snapshots) {
  const list = byReport.get(String(s.report)) || [];
  list.push(s);
  byReport.set(String(s.report), list);
}

const published = reports.filter((r) => r.status === RESEARCH_STATUS.PUBLISHED);
const key = (r) => JSON.stringify([r.dataset, r.scope?.categorySlug, r.scope?.citySlug, RESEARCH_DATASETS[r.dataset]?.period ? r.period : null]);
const dupes = new Map();
for (const r of published) dupes.set(key(r), [...(dupes.get(key(r)) || []), r.slug]);

const issues = [];
const add = (slug, level, message) => issues.push({ slug, level, message });

for (const r of reports) {
  const versions = (byReport.get(String(r._id)) || []).sort((a, b) => b.version - a.version);
  const latest = versions[0];
  const live = r.publishedVersion ? versions.find((v) => v.version === r.publishedVersion) : null;
  const isPublished = r.status === RESEARCH_STATUS.PUBLISHED;
  // Duplicates of published research, whatever this report's own status.
  const duplicates = (dupes.get(key(r)) || []).filter((s) => s !== r.slug).map((slug) => ({ slug }));

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.slug)) add(r.slug, 'error', 'URL slug is not canonical');
  if (isPublished && !live) {
    add(r.slug, 'error', 'published, but its published version is missing');
    continue;
  }
  const target = isPublished ? live : latest;
  if (!target) {
    add(r.slug, 'info', `${r.status}: not calculated yet`);
    continue;
  }
  for (const c of qualityChecks({ report: r, snapshot: target, duplicates })) {
    if (!c.passed && c.required) add(r.slug, isPublished ? 'error' : 'warning', `${c.label}${c.detail ? ` — ${c.detail}` : ''}`);
  }
  if (isPublished && r.latestVersion > r.publishedVersion) add(r.slug, 'info', `version ${r.latestVersion} is calculated but not published (published: ${r.publishedVersion})`);
  if (isPublished && RESEARCH_DATASETS[r.dataset]?.period && r.period.preset !== 'custom') {
    const now = resolvePeriod(r.period);
    if (live.period?.end && now.end > live.period.end) add(r.slug, 'info', `newer data available (${now.label}); recalculate and review`);
  }
  if (isPublished && !r.datePublished) add(r.slug, 'error', 'published without a publication date');
}

const counts = Object.fromEntries(Object.values(RESEARCH_STATUS).map((s) => [s, reports.filter((r) => r.status === s).length]));
console.log('\nRESEARCH AUDIT\n');
console.log(`Reports: ${reports.length} (${Object.entries(counts).map(([s, n]) => `${n} ${s}`).join(', ')})`);
console.log(`Snapshots: ${snapshots.length}`);
console.log(`Indexable (published and meeting minimums): ${published.filter((r) => byReport.get(String(r._id))?.find((v) => v.version === r.publishedVersion)?.result?.meetsMinimums).length}`);
const levels = ['error', 'warning', 'info'];
for (const level of levels) {
  const list = issues.filter((i) => i.level === level);
  if (!list.length) continue;
  console.log(`\n${level.toUpperCase()}S (${list.length})`);
  for (const i of list) console.log(`  /research/${i.slug}  ${i.message}`);
}
if (!issues.length) console.log('\nNo issues.');
console.log('');

await mongoose.disconnect();
process.exitCode = issues.some((i) => i.level === 'error') ? 1 : 0;
