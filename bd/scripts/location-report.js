/**
 * npm run locations:report
 *
 * Prints how approved shop/service addresses map onto location pages: which
 * pages exist, which are indexed, which spellings were merged, and which
 * addresses could not be placed (unknown state or empty city). Read-only.
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import locationService from '../src/services/locationService.js';
import { MIN_LISTINGS_TO_INDEX_CITY, MIN_SHOPS_FOR_CATEGORY_PAGE } from '../src/utils/locations.js';

await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
const { states, unresolved, merged } = await locationService.getReport();
const cities = states.flatMap((s) => s.cities.map((c) => ({ ...c, state: s.name })));
const categoryPages = cities.flatMap((c) => c.categories.filter((cat) => cat.hasPage).map((cat) => `${c.path}/${cat.slug}`));
const skippedCategories = cities.reduce((n, c) => n + c.categories.filter((cat) => !cat.hasPage).length, 0);

console.log('\nLOCATION PAGE AUDIT\n');
console.log(`States with listings:          ${states.length} (${states.filter((s) => s.indexable).length} indexed)`);
console.log(`Cities with listings:          ${cities.length} (${cities.filter((c) => c.indexable).length} indexed; needs ${MIN_LISTINGS_TO_INDEX_CITY}+ listings)`);
console.log(`Category + city pages:         ${categoryPages.length} (needs ${MIN_SHOPS_FOR_CATEGORY_PAGE}+ shops and not every shop in the city)`);
console.log(`City categories without a page: ${skippedCategories}`);
console.log(`Spelling variants merged:      ${merged.length}`);
console.log(`Addresses not placed:          ${unresolved.length}`);

console.log('\nPages');
for (const s of states) {
  console.log(`  ${s.indexable ? 'index  ' : 'noindex'} ${s.path}  (${s.shopCount} shops, ${s.productCount} products, ${s.serviceCount} services)`);
  for (const c of s.cities) {
    console.log(`    ${c.indexable ? 'index  ' : 'noindex'} ${c.path}  (${c.shopCount} shops, ${c.productCount} products, ${c.serviceCount} services)`);
    for (const cat of c.categories.filter((x) => x.hasPage)) console.log(`      index   ${c.path}/${cat.slug}  (${cat.shopCount} shops)`);
  }
}
if (merged.length) {
  console.log('\nMerged spellings');
  for (const m of merged) console.log(`  /locations/${m.state}/${m.city}: ${m.spellings.join(', ')}`);
}
if (unresolved.length) {
  console.log('\nNot placed (fix the address on the listing)');
  for (const u of unresolved) console.log(`  ${u.kind} ${u.id}: city "${u.city}", state "${u.state}"`);
}
console.log('');
await mongoose.disconnect();
