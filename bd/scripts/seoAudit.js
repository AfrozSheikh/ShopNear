/**
 * Programmatic SEO audit: every page the site generates from data, per
 * template, with how many are indexable, noindexed, skipped or invalid, and
 * why (src/services/pseoService.js). Read-only — it never creates, publishes
 * or submits pages.
 *
 *   npm run seo:audit            # the matrix, plus samples of non-indexed pages
 *   npm run seo:audit -- --json  # the full report as JSON
 */
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import pseoService from '../src/services/pseoService.js';

dotenv.config();

const JSON_OUT = process.argv.includes('--json');
const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shopnear';

const cell = (v) => (v == null ? '—' : String(v));
const table = (rows, columns) => {
  const widths = columns.map(([label, key]) => Math.max(label.length, ...rows.map((r) => cell(r[key]).length)));
  const line = (values) => values.map((v, i) => (i === 0 ? v.padEnd(widths[i]) : v.padStart(widths[i]))).join('  ');
  return [line(columns.map(([label]) => label)), line(widths.map((w) => '-'.repeat(w))), ...rows.map((r) => line(columns.map(([, key]) => cell(r[key]))))].join('\n');
};

const main = async () => {
  await mongoose.connect(mongoURI);
  const report = await pseoService.getAudit();
  if (JSON_OUT) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  const t = report.totals;
  console.log('\nPROGRAMMATIC SEO AUDIT', report.generatedAt);
  console.log(`\nPotential pages:  ${t.potential}\nValid pages:      ${t.valid}\nIndexable pages:  ${t.index}\nNoindex pages:    ${t.noindex}\nSkipped (empty):  ${t.skip}\nInvalid pages:    ${t.invalid}\nDuplicate pages:  ${t.duplicates}\nOrphan pages:     ${t.orphans}\n`);

  console.log(table(report.templates, [
    ['Template', 'label'], ['URL pattern', 'urlPattern'], ['Potential', 'potential'], ['Valid', 'valid'],
    ['Index', 'index'], ['Noindex', 'noindex'], ['Skip', 'skip'], ['Invalid', 'invalid'], ['Dupes', 'duplicates'], ['Orphans', 'orphans'],
  ]));

  console.log('\nRules:');
  for (const [k, v] of Object.entries(report.rules)) console.log(`  ${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);

  const samples = report.templates.flatMap((tpl) => tpl.samples.map((s) => ({ ...s, template: tpl.label })));
  if (samples.length) {
    console.log('\nNot indexed (samples):');
    for (const s of samples) console.log(`  [${s.status}] ${s.path} — ${s.reasons.join('; ')}`);
  }

  console.log('\nConsidered, not built:');
  console.log(table(report.considered, [['Template', 'label'], ['Candidates', 'candidates'], ['Would qualify', 'qualifying'], ['Rule', 'rule']]));
  for (const c of report.considered) console.log(`  ${c.label}: ${c.decision}`);

  if (report.mergedSpellings.length) {
    console.log('\nSpellings merged into one location page:');
    for (const v of report.mergedSpellings) console.log(`  /${v.slug}: ${v.spellings.join(', ')}`);
  }

  const s = report.sitemap;
  console.log(`\nSitemap: ${s.urls} URLs · indexable but missing: ${s.indexNotInSitemap.length} · listed but not indexable: ${s.sitemapNotIndexable.length}`);
  for (const p of s.indexNotInSitemap) console.log(`  missing: ${p}`);
  for (const p of s.sitemapNotIndexable) console.log(`  should not be listed: ${p}`);
  if (s.indexNotInSitemap.length || s.sitemapNotIndexable.length || t.invalid) process.exitCode = 1;
};

main()
  .catch((error) => {
    console.error('SEO audit failed:', error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
