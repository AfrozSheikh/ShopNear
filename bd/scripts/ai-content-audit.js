/**
 * npm run audit:ai-content
 *
 * Read-only audit of AI-assisted content. Changes nothing (staleness is
 * reported, not saved; use "Check freshness" in the admin for that).
 *
 *   - published content re-validated against today's data: incorrect numbers,
 *     unsupported claims, unknown brands/cities, invalid links
 *   - pages that are no longer public or no longer have enough data
 *   - stale content (source data changed since publication)
 *   - near-duplicate published content of the same type
 *   - published without a recorded review
 *   - pages with a published overview but no metadata or links
 *   - public pages with no AI content (counts per type; that is fine — content
 *     is only worth adding where it helps)
 *
 *   npm run audit:ai-content -- --limit 500   items to re-validate (default 1000)
 */
import 'dotenv/config';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import AiContent from '../src/models/AiContent.js';
import AiContentVersion from '../src/models/AiContentVersion.js';
import { buildFactSheet, knownNames } from '../src/services/ai/sources.js';
import aiJobRunner from '../src/services/ai/aiJobRunner.js';
import { validateAiContent, contentText, shingles, jaccard, stableStringify } from '../src/utils/aiValidation.js';
import { aiConfig, AI_CONTENT_MATRIX } from '../src/config/ai.js';

const args = process.argv.slice(2);
const LIMIT = Number(args[args.indexOf('--limit') + 1]) || 1000;
await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);

const hashOf = (sheet) => crypto.createHash('sha256').update(stableStringify({ facts: sheet.facts, links: sheet.links })).digest('hex');
const issues = [];
const add = (level, item, message) => issues.push({ level, where: item ? `${item.entityType}:${item.contentType}:${item.language} ${item.entityPath}` : '', message });

const items = await AiContent.find({}).lean();
const byStatus = items.reduce((m, i) => ({ ...m, [i.status]: (m[i.status] || 0) + 1 }), {});
const live = items.filter((i) => i.publishedVersion).slice(0, LIMIT);
const versions = live.length ? await AiContentVersion.find({ $or: live.map((i) => ({ content: i._id, version: i.publishedVersion })) }).lean() : [];
const versionOf = new Map(versions.map((v) => [String(v.content), v]));
const known = await knownNames();
const threshold = aiConfig().similarityThreshold;

for (const item of live) {
  const v = versionOf.get(String(item._id));
  if (!v) { add('error', item, 'published version is missing'); continue; }
  if (!item.reviewedBy && !/automatically/.test(item.reviewNote || '')) add('warning', item, 'published without a recorded review');
  let sheet;
  try {
    sheet = await buildFactSheet(item.entityType, item.entityId);
  } catch (error) {
    add('error', item, error.statusCode === 404 ? 'the page is no longer public (content still published)' : `could not load source data: ${error.message}`);
    continue;
  }
  if (!sheet.eligibility.ok) add('error', item, `page no longer has enough data: ${sheet.eligibility.reasons.join(' ')}`);
  if (hashOf(sheet) !== item.publishedSourceHash) add(item.stale ? 'info' : 'warning', item, `stale: source data changed since publication${item.stale ? ' (already flagged, hidden from the site)' : ''}`);
  const original = item.language !== 'en' ? (await AiContentVersion.findOne({ content: (await AiContent.findOne({ entityType: item.entityType, entityId: item.entityId, contentType: item.contentType, language: 'en' }).lean())?._id }).sort({ version: -1 }).lean())?.body : null;
  const r = validateAiContent({ contentType: item.contentType, body: v.body, sheet, language: item.language, known, originalBody: original });
  r.errors.filter((e) => e.code !== 'similarity').forEach((e) => add('error', item, `${e.code}: ${e.message}`));
}

// Near-duplicates among published content of the same type.
const groups = new Map();
for (const item of live) {
  const v = versionOf.get(String(item._id));
  if (!v || item.contentType === 'links') continue;
  const key = `${item.entityType}:${item.contentType}:${item.language}`;
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push({ item, sh: shingles(contentText(v.body)) });
}
for (const list of groups.values()) {
  for (let a = 0; a < list.length; a += 1) {
    for (let b = a + 1; b < list.length; b += 1) {
      const score = jaccard(list[a].sh, list[b].sh);
      if (score > threshold) add('warning', list[a].item, `${Math.round(score * 100)}% overlap with ${list[b].item.entityPath}`);
    }
  }
}

// Coverage: published overview without metadata / links.
const liveKeys = new Set(live.map((i) => `${i.entityType}:${i.entityId}:${i.contentType}`));
for (const item of live.filter((i) => i.contentType === 'overview' && i.language === 'en')) {
  for (const t of ['metadata', 'links']) {
    if (AI_CONTENT_MATRIX[item.entityType].includes(t) && !liveKeys.has(`${item.entityType}:${item.entityId}:${t}`)) add('info', item, `no published ${t}`);
  }
}

const missing = {};
for (const type of Object.keys(AI_CONTENT_MATRIX).filter((t) => t !== 'comparison')) {
  try {
    missing[type] = (await aiJobRunner.select({ entityType: type, contentType: AI_CONTENT_MATRIX[type][0], selection: 'missing' })).length;
  } catch {
    missing[type] = '?';
  }
}

console.log('\nAI CONTENT AUDIT\n');
console.log(`Items: ${items.length} (${Object.entries(byStatus).map(([s, n]) => `${n} ${s}`).join(', ') || 'none'})`);
console.log(`Published: ${items.filter((i) => i.publishedVersion).length}, re-validated: ${live.length}, flagged stale: ${items.filter((i) => i.stale).length}`);
console.log(`Public pages with no AI content yet (counted up to ${aiConfig().bulkMaxItems}): ${Object.entries(missing).map(([t, n]) => `${t} ${n}`).join(', ')}`);
for (const level of ['error', 'warning', 'info']) {
  const list = issues.filter((i) => i.level === level);
  if (!list.length) continue;
  console.log(`\n${level.toUpperCase()}S (${list.length})`);
  list.slice(0, 200).forEach((i) => console.log(`  ${i.where}  ${i.message}`));
}
if (!issues.length) console.log('\nNo issues.');
console.log('');
await mongoose.disconnect();
process.exitCode = issues.some((i) => i.level === 'error') ? 1 : 0;
