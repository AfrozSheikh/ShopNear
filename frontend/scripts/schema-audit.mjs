/**
 * Structured-data audit: fetches pages the way a crawler does (server HTML, no
 * JavaScript), extracts their JSON-LD and checks it with the same validator the
 * app uses in development (src/seo/schemaValidation.mjs). Read-only.
 *
 *   npm run schema:audit                                  # http://localhost:3001, sampled
 *   npm run schema:audit -- https://www.buyntra.in        # the live site
 *   npm run schema:audit -- <base> --all                  # every sitemap URL
 *   npm run schema:audit -- <base> --sitemap <url>        # read the sitemap from elsewhere
 *   npm run schema:audit -- <base> --verbose              # every issue, per page
 *
 * Pages come from the sitemap (a sample per section) plus fixed examples of
 * every template, including ones that must NOT carry structured data (search,
 * 404, noindexed pages). Exits non-zero when any page has an error.
 */
import { validateSchemaGraph } from '../src/seo/schemaValidation.mjs';

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const BASE = (args.find((a) => /^https?:\/\//.test(a) && a !== option('--sitemap')) || 'http://localhost:3001').replace(/\/+$/, '');
const SITE = option('--site') || 'https://www.buyntra.in';
const SITEMAP = option('--sitemap') || `${BASE}/sitemap.xml`;
const PER_SECTION = flag('--all') ? Infinity : Number(option('--per-section') || 20);

const FIXED = ['/', '/about', '/contact', '/faq', '/sell', '/shops', '/products', '/services', '/locations', '/compare', '/research',
  '/search?q=fan', '/cart', '/this-page-does-not-exist'];

const TEMPLATES = [
  ['home', /^\/$/],
  ['faq', /^\/faq$/],
  ['product', /^\/products\/[a-f0-9]{24}$/],
  ['shop', /^\/shops\/[a-f0-9]{24}$/],
  ['service', /^\/services\/[a-f0-9]{24}$/],
  ['category', /^\/products\/c\//],
  ['location', /^\/locations/],
  ['comparison', /^\/compare\//],
  ['research', /^\/research(\/|$)/],
  ['static', /^\/(about|contact|sell|shipping-returns|privacy|terms|shops|products|services|compare)$/],
];
const templateOf = (path) => (TEMPLATES.find(([, re]) => re.test(path.split('?')[0])) || ['other'])[0];

const get = async (url) => {
  const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'buyntra-schema-audit' } });
  return { status: res.status, url: res.url, body: await res.text() };
};

const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&'));

const sitemapPaths = async () => {
  try {
    const index = await get(SITEMAP);
    if (index.status !== 200) throw new Error(`HTTP ${index.status}`);
    const paths = [];
    for (const file of locs(index.body)) {
      // Section files sit next to the index: <...>/sitemap.xml → <...>/sitemaps/<name>.
      const section = await get(SITEMAP.replace(/sitemap\.xml$/, `sitemaps/${file.split('/').pop()}`));
      const urls = locs(section.body).map((u) => new URL(u).pathname);
      paths.push(...urls.slice(0, PER_SECTION));
    }
    return paths;
  } catch (error) {
    console.warn(`Sitemap not read (${SITEMAP}): ${error.message}. Auditing the fixed examples only.`);
    return [];
  }
};

const attr = (html, re) => html.match(re)?.[1] || null;

const auditPage = async (path, fromSitemap) => {
  const page = { path, template: templateOf(path), fromSitemap, issues: [] };
  let res;
  try {
    res = await get(`${BASE}${path}`);
  } catch (error) {
    page.issues.push({ severity: 'error', type: '-', message: `fetch failed: ${error.message}` });
    return page;
  }
  page.status = res.status;
  const html = res.body;
  const robots = attr(html, /<meta name="robots" content="([^"]+)"/);
  page.indexable = res.status === 200 && !/noindex/.test(robots || '');
  page.canonical = attr(html, /<link rel="canonical" href="([^"]+)"/);
  const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  page.schemaBlocks = blocks.length;

  if (blocks.length > 1) page.issues.push({ severity: 'error', type: '-', message: `${blocks.length} JSON-LD blocks (one graph per page expected)` });
  if (!page.indexable && blocks.length) page.issues.push({ severity: 'error', type: '-', message: 'structured data on a page that is not indexable' });
  if (page.indexable && !blocks.length) page.issues.push({ severity: 'warning', type: '-', message: 'indexable page without structured data' });

  for (const block of blocks) {
    let data;
    try {
      data = JSON.parse(block);
    } catch (error) {
      page.issues.push({ severity: 'error', type: '-', message: `invalid JSON: ${error.message}` });
      continue;
    }
    page.types = (data['@graph'] || [data]).map((n) => n['@type']);
    page.issues.push(...validateSchemaGraph(data, { siteUrl: SITE, canonical: page.canonical || undefined }));
  }
  return page;
};

const main = async () => {
  const fromSitemap = await sitemapPaths();
  const paths = [...new Set([...FIXED, ...fromSitemap])];
  const pages = [];
  for (const path of paths) pages.push(await auditPage(path, fromSitemap.includes(path)));

  const rows = new Map();
  for (const p of pages) {
    if (!rows.has(p.template)) rows.set(p.template, { template: p.template, pages: 0, indexable: 0, withSchema: 0, missing: 0, errors: 0, warnings: 0, duplicates: 0 });
    const r = rows.get(p.template);
    r.pages += 1;
    if (p.indexable) r.indexable += 1;
    if (p.schemaBlocks) r.withSchema += 1;
    if (p.indexable && !p.schemaBlocks) r.missing += 1;
    if (p.issues.some((i) => i.severity === 'error')) r.errors += 1;
    if (p.issues.some((i) => i.severity === 'warning')) r.warnings += 1;
    if (p.issues.some((i) => /duplicate|blocks|nodes on one page/.test(i.message))) r.duplicates += 1;
  }

  console.log(`\nSCHEMA AUDIT — ${BASE} (${pages.length} pages; site ${SITE})\n`);
  const cols = ['template', 'pages', 'indexable', 'withSchema', 'missing', 'errors', 'warnings', 'duplicates'];
  const table = [...rows.values()];
  const width = cols.map((c) => Math.max(c.length, ...table.map((r) => String(r[c]).length)));
  console.log(cols.map((c, i) => c.padEnd(width[i])).join('  '));
  for (const r of table) console.log(cols.map((c, i) => String(r[c]).padEnd(width[i])).join('  '));

  const counts = new Map();
  for (const p of pages) for (const i of p.issues) {
    const key = `[${i.severity}] ${i.type}: ${i.message.replace(/https?:\/\/\S+/g, '<url>').replace(/\d+/g, 'N')}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  if (counts.size) {
    console.log('\nIssues (pages affected):');
    for (const [k, n] of [...counts.entries()].sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(4)}  ${k}`);
  } else {
    console.log('\nNo issues.');
  }

  for (const p of pages) {
    const errs = p.issues.filter((i) => flag('--verbose') || i.severity === 'error');
    if (errs.length) console.log(`\n${p.path} (${p.status}${p.indexable ? '' : ', noindex'}): ${(p.types || []).join(', ')}\n${errs.map((i) => `  [${i.severity}] ${i.type}: ${i.message}`).join('\n')}`);
  }
  if (pages.some((p) => p.issues.some((i) => i.severity === 'error'))) process.exitCode = 1;
};

main().catch((error) => {
  console.error('Schema audit failed:', error);
  process.exitCode = 1;
});
