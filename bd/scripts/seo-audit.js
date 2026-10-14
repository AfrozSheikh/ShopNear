/**
 * npm run seo:audit
 *
 * Read-only report of every programmatic page template: how many candidate
 * pages the data could produce, how many are valid, indexed, noindex or
 * skipped, and why. It never creates, publishes or submits anything.
 *
 *   npm run seo:audit              summary + non-indexed pages with reasons
 *   npm run seo:audit -- --all     also list every indexed page
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import programmaticSeoService from '../src/services/programmaticSeoService.js';

const showAll = process.argv.includes('--all');
await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
const { summary, pages, thresholds } = await programmaticSeoService.getRegistry();

const pad = (v, n) => String(v).padEnd(n);
const num = (v, n) => String(v).padStart(n);
const totals = summary.reduce((t, r) => ({
  potential: t.potential + r.potential, valid: t.valid + r.valid, index: t.index + r.index,
  noindex: t.noindex + r.noindex, skip: t.skip + r.skip, duplicate: t.duplicate + r.duplicate,
}), { potential: 0, valid: 0, index: 0, noindex: 0, skip: 0, duplicate: 0 });

console.log('\nPROGRAMMATIC SEO AUDIT\n');
console.log(`${pad('Template', 22)}${num('Potential', 10)}${num('Valid', 8)}${num('Index', 8)}${num('Noindex', 9)}${num('Skipped', 9)}${num('Dupes', 7)}`);
console.log('-'.repeat(73));
for (const r of summary) {
  console.log(`${pad(r.template, 22)}${num(r.potential, 10)}${num(r.valid, 8)}${num(r.index, 8)}${num(r.noindex, 9)}${num(r.skip, 9)}${num(r.duplicate, 7)}`);
}
console.log('-'.repeat(73));
console.log(`${pad('Total', 22)}${num(totals.potential, 10)}${num(totals.valid, 8)}${num(totals.index, 8)}${num(totals.noindex, 9)}${num(totals.skip, 9)}${num(totals.duplicate, 7)}`);
console.log('\nComparison pairs are counted as potential only: built on request, always noindex.');
console.log(`Thresholds: ${Object.entries(thresholds).map(([k, v]) => `${k} ${v.minProducts}+ products from ${v.minShops}+ shops`).join('; ')}`);

const noindex = pages.filter((p) => p.status === 'noindex');
if (noindex.length) {
  console.log('\nNoindex (page exists for visitors, kept out of search)');
  for (const p of noindex) console.log(`  ${pad(p.path, 50)} ${p.reasons.join('; ')}`);
}

const skipped = pages.filter((p) => p.status === 'skip');
if (skipped.length) {
  const byReason = new Map();
  skipped.forEach((p) => {
    const key = `${p.template}: ${p.reasons.join('; ')}`;
    byReason.set(key, (byReason.get(key) || 0) + 1);
  });
  console.log('\nNot generated (by reason)');
  for (const [reason, n] of byReason) console.log(`  ${num(n, 5)}  ${reason}`);
}
if (showAll) {
  console.log('\nIndexed');
  for (const p of pages.filter((x) => x.status === 'index')) console.log(`  ${p.path}`);
  console.log('\nNot generated');
  for (const p of skipped) console.log(`  ${pad(p.path, 50)} ${p.reasons.join('; ')}`);
}
console.log('');
await mongoose.disconnect();
