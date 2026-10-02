/**
 * AI content audit: re-checks published AI-assisted content against the live
 * data and reports what needs attention. Read-only; prints paths, ids and
 * counts only (no content, nothing about customers).
 *
 *   npm run audit:ai-content
 */
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import AiContent from '../src/models/AiContent.js';
import AiUsage from '../src/models/AiUsage.js';
import { collectSource } from '../src/services/ai/content/sources.js';
import { TEMPLATES } from '../src/services/ai/content/templates.js';
import { validateOutput, similarity, SIMILARITY_LIMIT } from '../src/services/ai/content/validate.js';
import { candidates } from '../src/services/ai/content/bulkService.js';
import { aiConfig } from '../src/config/ai.js';

dotenv.config();
const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shopnear';
const MAIN = ['overview', 'intro', 'executiveSummary'];
const mainText = (o) => MAIN.map((f) => o?.[f]).find(Boolean) || '';

const main = async () => {
  await mongoose.connect(mongoURI);
  const docs = await AiContent.find({}).lean();
  const issues = [];
  const note = (severity, doc, text) => issues.push({ severity, where: `${doc.contentType} ${doc.path || doc.entityId}`, text });
  const counts = {};

  const published = [];
  for (const doc of docs) {
    counts[doc.status] = (counts[doc.status] || 0) + 1;
    const template = TEMPLATES[doc.contentType];
    if (!template) { note('error', doc, 'unknown content type'); continue; }
    if (doc.publishedVersion == null) continue;
    const version = doc.versions.find((v) => v.version === doc.publishedVersion);
    if (!version) { note('error', doc, 'published version missing'); continue; }
    published.push({ doc, version, text: mainText(version.output) });
    if (!doc.reviewedBy) note('error', doc, 'published without a reviewer');
    if (doc.hidden) note('warning', doc, 'published but hidden: no longer matches the live data');
    const source = await collectSource(doc.entityType, doc.entityId);
    if (!source.sufficient) { note('error', doc, `page no longer has enough data (${source.reason})`); continue; }
    if (source.hash !== version.sourceDataHash) note('warning', doc, 'source data changed since publication (review / refresh)');
    const check = validateOutput(template, version.output, source);
    for (const i of check.issues.filter((x) => x.severity === 'error')) note('error', doc, `${i.code}: ${i.message}`);
    if (template.schema.properties.metaDescription && !version.output.metaDescription) note('warning', doc, 'no meta description');
  }

  // Near-duplicates among published content of the same type.
  for (let i = 0; i < published.length; i += 1) {
    for (let j = i + 1; j < published.length; j += 1) {
      const a = published[i];
      const b = published[j];
      if (a.doc.contentType !== b.doc.contentType) continue;
      const score = similarity(a.text, b.text);
      if (score >= SIMILARITY_LIMIT) note('error', a.doc, `near-duplicate of ${b.doc.path || b.doc.entityId} (${Math.round(score * 100)}%)`);
    }
  }

  const missing = {};
  for (const key of Object.keys(TEMPLATES)) missing[key] = (await candidates(key)).length;
  const since = new Date(Date.now() - 30 * 86400000);
  const [usage] = await AiUsage.aggregate([{ $match: { at: { $gte: since } } }, { $group: { _id: null, calls: { $sum: 1 }, failed: { $sum: { $cond: [{ $eq: ['$outcome', 'ok'] }, 0, 1] } }, cost: { $sum: '$costUsd' } } }]);

  const config = aiConfig();
  console.log('\nAI CONTENT AUDIT');
  console.log(`Generation: ${config.enabled ? 'enabled' : 'disabled'} · provider ${config.provider} · model ${config.model} · bulk ${config.bulkEnabled ? 'enabled' : 'disabled'}`);
  console.log(`Content items: ${docs.length} ${JSON.stringify(counts)} · published: ${published.length}`);
  console.log(`Pages without AI content (may have too little data; checked at generation): ${JSON.stringify(missing)}`);
  console.log(`Last 30 days: ${usage?.calls || 0} generations, ${usage?.failed || 0} not ok, ~$${(usage?.cost || 0).toFixed(2)}`);
  if (!issues.length) console.log('\nNo issues.');
  for (const i of issues) console.log(`  [${i.severity}] ${i.where}: ${i.text}`);
  if (issues.some((i) => i.severity === 'error')) process.exitCode = 1;
};

main()
  .catch((error) => {
    console.error('AI content audit failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
