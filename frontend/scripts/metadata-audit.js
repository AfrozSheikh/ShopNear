/**
 * npm run audit:metadata
 *
 * Builds the head metadata of every URL in the live sitemap with the same
 * builders the pages and the server-rendered HTML use (src/seo/metadata.js via
 * src/seo/prerender.js, as api/page.js serves it), then checks it. Read-only.
 *
 *   SCHEMA_API_URL=https://api.example/api/v1 npm run audit:metadata
 *   npm run audit:metadata -- --verbose      list every issue per URL
 *
 * Length limits are practical guides (about what search results show), not
 * search-engine rules. The health score is an internal checklist, not a
 * ranking signal.
 */
const API = (process.env.SCHEMA_API_URL || 'http://localhost:3000/api/v1').replace(/\/+$/, '');
process.env.SCHEMA_API_URL = API;
process.env.PREVIEW_API_URL = API;

const { SITE_URL, DEFAULT_DESCRIPTION, DEFAULT_IMAGE, STATIC_PAGES, formatTitle, canonicalUrl, robotsFor, isIndexablePath } = await import('../src/seo/config.js');
const { staticMeta, locationsIndexMeta, researchIndexMeta, TITLE_MAX, DESCRIPTION_MAX } = await import('../src/seo/metadata.js');
const { buildPage } = await import('../src/seo/prerender.js');

const VERBOSE = process.argv.includes('--verbose');
// Uploaded images are served by the API host; against a local http API they
// cannot be https, so the page-image check only means something for a real API.
const LOCAL_API = /^http:\/\/(localhost|127\.)/.test(API);
const getJson = async (path) => {
  const res = await fetch(`${API}${path}`, { headers: { Accept: 'application/json' } });
  return res.ok ? (await res.json()).data : null;
};
// buildPage's fetcher: { status, data }, status 0 when the API is unreachable.
const getPage = async (path) => {
  try {
    const res = await fetch(`${API}${path}`, { headers: { Accept: 'application/json' } });
    return { status: res.status, data: res.ok ? (await res.json()).data : null };
  } catch {
    return { status: 0, data: null };
  }
};
const getText = async (path) => (await fetch(`${API}${path}`)).text();
const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

const templateOf = (path) => {
  if (STATIC_PAGES[path]) return 'static';
  if (/^\/products\/[a-f\d]{24}$/.test(path)) return 'product';
  if (/^\/shops\/[a-f\d]{24}$/.test(path)) return 'shop';
  if (/^\/services\/[a-f\d]{24}$/.test(path)) return 'service';
  if (/^\/products\/c\//.test(path)) return 'category';
  if (/^\/brands\//.test(path)) return 'brand';
  if (path === '/locations') return 'locations';
  if (/^\/locations\/[^/]+$/.test(path)) return 'state';
  if (/^\/locations\/[^/]+\/[^/]+$/.test(path)) return 'city';
  if (/^\/locations\//.test(path)) return 'city+category';
  if (path === '/research') return 'research index';
  if (/^\/research\//.test(path)) return 'research';
  return 'other';
};

/** Head metadata for a path, as the site would render it. */
const metadataFor = async (path) => {
  let m;
  if (STATIC_PAGES[path]) m = staticMeta(path);
  else if (path === '/locations') { const data = await getJson('/locations'); m = data && locationsIndexMeta({ data }); }
  else if (path === '/research') { const data = await getJson('/research'); m = data && researchIndexMeta({ count: data.reports.length }); }
  else {
    const page = await buildPage(path, getPage, { apiUrl: API });
    m = page?.meta && { ...page.meta, noindex: page.status !== 200 || page.meta.noindex };
  }
  if (!m) return null;
  const robots = robotsFor(path, '', m.noindex);
  return {
    title: formatTitle(m.title),
    description: m.description || DEFAULT_DESCRIPTION,
    canonical: robots.index ? canonicalUrl(path) : null,
    robots,
    image: m.image?.url || null,
  };
};

const CHECKS = [
  ['title', (x) => x.title && x.title.length >= 15 && x.title.length <= TITLE_MAX + 12, (x) => (!x.title ? 'missing title' : `title is ${x.title.length} characters`)],
  ['description', (x) => x.description && x.description.length >= 70 && x.description.length <= DESCRIPTION_MAX, (x) => `description is ${x.description?.length || 0} characters`],
  ['clean', (x) => !/\b(undefined|null|NaN)\b|\[object Object\]/.test(`${x.title} ${x.description}`), () => 'contains "undefined", "null" or "[object Object]"'],
  ['specific', (x, path) => path === '/' || x.description !== DEFAULT_DESCRIPTION, () => 'uses the generic site description'],
  ['canonical', (x, path) => x.canonical === `${SITE_URL}${path === '/' ? '/' : path}`, (x) => `canonical is ${x.canonical || 'missing'}`],
  ['indexable', (x) => x.robots.index, (x) => `in the sitemap but robots says "${x.robots.content}" (${x.robots.reason})`],
  ['image', (x) => Boolean(x.image), () => 'no page image (the default logo card is used)', 'warning'],
  ['imageSafe', (x) => !x.image || (/^https:\/\//.test(x.image) && !/\/\/(localhost|127\.)/.test(x.image)), (x) => `image is not a public https URL: ${x.image}`],
];

const index = await getText('/seo/sitemap.xml');
const paths = [];
for (const file of locs(index).map((u) => new URL(u).pathname.split('/').pop())) {
  paths.push(...locs(await getText(`/seo/sitemaps/${file}`)).map((u) => new URL(u).pathname));
}

const rows = [];
const issues = [];
for (const path of paths) {
  const template = templateOf(path);
  const x = await metadataFor(path);
  if (!x) { issues.push({ level: 'error', path, template, message: 'in the sitemap, but the page could not be built (missing or not public)' }); continue; }
  let passed = 0;
  for (const [key, ok, msg, level = 'error'] of CHECKS.filter(([k]) => !(LOCAL_API && k === 'image'))) {
    if (ok(x, path)) passed += 1;
    else issues.push({ level, path, template, check: key, message: msg(x, path) });
  }
  rows.push({ path, template, ...x, score: Math.round((passed / (CHECKS.length - (LOCAL_API ? 1 : 0))) * 100) });
}

// Duplicates across the whole site.
const dupes = (field) => {
  const by = new Map();
  rows.forEach((r) => by.set(r[field], [...(by.get(r[field]) || []), r.path]));
  return [...by.entries()].filter(([, list]) => list.length > 1);
};
for (const [value, list] of dupes('title')) issues.push({ level: 'error', path: list.join(', '), template: 'duplicate', message: `same title on ${list.length} pages: "${value}"` });
for (const [value, list] of dupes('description')) issues.push({ level: 'warning', path: list.join(', '), template: 'duplicate', message: `same description on ${list.length} pages: "${value.slice(0, 70)}…"` });
for (const [value, list] of dupes('canonical').filter(([v]) => v)) issues.push({ level: 'error', path: list.join(', '), template: 'duplicate', message: `same canonical ${value}` });

// Robots policy for URLs that must never be indexed (and must not be in the sitemap).
const MUST_NOT_INDEX = [
  ['/admin', 'nofollow'], ['/admin/ai-content', 'nofollow'], ['/dashboard/products', 'nofollow'], ['/cart', 'nofollow'], ['/checkout', 'nofollow'],
  ['/orders/123', 'nofollow'], ['/delivery/3f9c2a7b', 'nofollow'], ['/profile', 'nofollow'], ['/my-bookings', 'nofollow'], ['/payment/callback', 'nofollow'],
  ['/login', 'follow'], ['/register', 'follow'], ['/forgot-password', 'follow'], ['/search?q=rice', 'follow'], ['/compare/products/a-vs-b', 'follow'],
  ['/products?categoryId=abc', 'follow'], ['/shops?category=grocery', 'follow'], ['/services?sortBy=price', 'follow'], ['/no-such-page', 'follow'],
];
const policy = MUST_NOT_INDEX.map(([url, follow]) => {
  const [p, q = ''] = url.split('?');
  const r = robotsFor(p, q ? `?${q}` : '');
  // A URL with a query string is never a sitemap entry; a bare private path must not be one.
  const ok = !r.index && (follow === 'nofollow' ? !r.follow : r.follow) && (q || !paths.includes(p));
  if (!ok) issues.push({ level: 'error', path: url, template: 'robots', message: `expected noindex, ${follow}; got "${r.content}"` });
  return { url, robots: r.content, ok };
});
const tracking = robotsFor('/shops', '?utm_source=reddit&utm_medium=social');
if (!tracking.index) issues.push({ level: 'error', path: '/shops?utm_source=…', template: 'robots', message: 'tracking parameters should not make a page noindex' });
for (const p of paths) if (!isIndexablePath(p)) issues.push({ level: 'error', path: p, template: templateOf(p), message: 'in the sitemap but not an indexable route' });

// Report
const byTemplate = new Map();
rows.forEach((r) => byTemplate.set(r.template, [...(byTemplate.get(r.template) || []), r]));
const pad = (v, n) => String(v).padEnd(n);
const num = (v, n) => String(v).padStart(n);
console.log(`\nMETADATA AUDIT  (${API})\n`);
console.log(`${pad('Template', 16)}${num('Pages', 6)}${num('Avg title', 11)}${num('Avg desc', 10)}${num('With image', 12)}${num('Health', 8)}`);
console.log('-'.repeat(63));
for (const [t, list] of byTemplate) {
  const avg = (f) => Math.round(list.reduce((s, r) => s + f(r), 0) / list.length);
  console.log(`${pad(t, 16)}${num(list.length, 6)}${num(avg((r) => r.title.length), 11)}${num(avg((r) => r.description.length), 10)}${num(list.filter((r) => r.image).length, 12)}${num(`${avg((r) => r.score)}%`, 8)}`);
}
console.log(`\nSitemap URLs: ${paths.length} · built: ${rows.length} · robots policy checks: ${policy.filter((p) => p.ok).length}/${policy.length} passed`);
console.log('Hreflang: not applicable (the site is English-only; no localized URLs exist).');
if (LOCAL_API) console.log('Page images: not checked against a local http API (uploads would not be https URLs).');
const summary = new Map();
issues.forEach((i) => { const k = `${i.level} · ${i.check || i.template} · ${i.message.replace(/".*"|\d+/g, '…').slice(0, 70)}`; summary.set(k, (summary.get(k) || 0) + 1); });
if (summary.size) {
  console.log('\nIssues');
  [...summary].sort((a, b) => b[1] - a[1]).forEach(([k, n]) => console.log(`  ${num(n, 4)}  ${k}`));
}
if (VERBOSE || issues.some((i) => i.level === 'error')) {
  console.log('\nDetails');
  issues.filter((i) => VERBOSE || i.level === 'error').slice(0, 100).forEach((i) => console.log(`  ${i.level.padEnd(7)} ${i.path}  ${i.message}`));
}
console.log('');
process.exitCode = issues.some((i) => i.level === 'error') ? 1 : 0;
