/**
 * Metadata audit: fetches pages as a crawler does (server HTML) and checks
 * their head tags against the site's rules (src/seo/metadata.ts,
 * src/seo/config.js). Read-only.
 *
 *   npm run audit:metadata                              # http://localhost:3001, sampled
 *   npm run audit:metadata -- https://www.buyntra.in --all
 *   npm run audit:metadata -- <base> --sitemap <url>    # read the sitemap from elsewhere
 *
 * Pages: every sitemap URL (or a sample per section) must be indexable,
 * self-canonical and complete; fixed examples of every other route class
 * must get the robots rule for that class (private → noindex,nofollow;
 * filtered/search → noindex; tracking tags → same canonical; 404 → noindex).
 * The length limits are practical checks, not search-engine rules.
 * Exits non-zero on any error.
 */

const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const BASE = (args.find((a) => /^https?:\/\//.test(a) && a !== option('--sitemap')) || 'http://localhost:3001').replace(/\/+$/, '');
const SITE = option('--site') || 'https://www.buyntra.in';
const SITEMAP = option('--sitemap') || `${BASE}/sitemap.xml`;
const PER_SECTION = args.includes('--all') ? Infinity : Number(option('--per-section') || 20);

// [path, expectation]
const FIXED = [
  ['/', 'index'], ['/about', 'index'], ['/faq', 'index'], ['/shops', 'index'], ['/products', 'index'],
  ['/about?utm_source=reddit&utm_campaign=x', 'index'],
  ['/products?sort=price:1', 'noindex'], ['/shops?category=grocery', 'noindex'], ['/search?q=fan', 'noindex'],
  ['/login', 'private'], ['/register', 'private'], ['/cart', 'private'], ['/checkout', 'private'],
  ['/orders', 'private'], ['/profile', 'private'], ['/admin/dashboard', 'private'], ['/dashboard/my-shops', 'private'],
  ['/this-page-does-not-exist', '404'], ['/shops/aaaaaaaaaaaaaaaaaaaaaaaa', '404'],
];

const decode = (s) => String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const get = async (url) => {
  const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'buyntra-metadata-audit' } });
  return { status: res.status, location: res.headers.get('location'), body: res.status >= 300 && res.status < 400 ? '' : await res.text() };
};
const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decode(m[1]));

const sitemapPaths = async () => {
  try {
    const index = await get(SITEMAP);
    if (index.status !== 200) throw new Error(`HTTP ${index.status}`);
    const out = [];
    for (const file of locs(index.body)) {
      const section = await get(SITEMAP.replace(/sitemap\.xml$/, `sitemaps/${file.split('/').pop()}`));
      out.push(...locs(section.body).map((u) => new URL(u).pathname + new URL(u).search).slice(0, PER_SECTION));
    }
    return out;
  } catch (error) {
    console.warn(`Sitemap not read (${SITEMAP}): ${error.message}. Auditing the fixed examples only.`);
    return [];
  }
};

const head = (html) => {
  const meta = (attr, key) => decode(html.match(new RegExp(`<meta ${attr}="${key}" content="([^"]*)"`))?.[1] ?? '') || null;
  const robots = [...html.matchAll(/<meta name="robots" content="([^"]*)"/g)].map((m) => m[1]).join(', ');
  const ld = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => { try { return JSON.parse(m[1]); } catch { return null; } });
  const headHtml = html.split('</head>')[0] || '';
  return {
    title: decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '') || null,
    description: meta('name', 'description'),
    robots,
    canonical: html.match(/<link rel="canonical" href="([^"]+)"/)?.[1] || null,
    hreflang: [...html.matchAll(/<link rel="alternate" hrefLang="([^"]+)" href="([^"]+)"/gi)].map((m) => ({ lang: m[1], href: m[2] })),
    og: { title: meta('property', 'og:title'), description: meta('property', 'og:description'), url: meta('property', 'og:url'), image: meta('property', 'og:image'), type: meta('property', 'og:type') },
    twitter: { card: meta('name', 'twitter:card'), title: meta('name', 'twitter:title') },
    ld,
    headHtml,
  };
};

const audit = async (path, expectation) => {
  const issues = [];
  const add = (severity, message) => issues.push({ severity, message });
  let res;
  try {
    res = await get(`${BASE}${path}`);
  } catch (error) {
    return { path, expectation, issues: [{ severity: 'error', message: `fetch failed: ${error.message}` }] };
  }
  if (expectation === 'sitemap' && res.status !== 200) add('error', `in the sitemap but answers HTTP ${res.status}${res.location ? ` → ${res.location}` : ''}`);
  if (expectation === '404') {
    if (res.status !== 404) add('error', `expected 404, got ${res.status}`);
  }
  const h = head(res.body);
  const noindex = /noindex/.test(h.robots);
  const nofollow = /nofollow/.test(h.robots);
  const indexable = res.status === 200 && !noindex;

  // Robots by route class
  if (['index', 'sitemap'].includes(expectation) && !indexable) add('error', `expected indexable, robots "${h.robots}"`);
  if (expectation === 'noindex' && !noindex) add('error', 'filtered/search URL is indexable');
  if (expectation === 'private' && !(noindex && nofollow)) add('error', `private page robots "${h.robots}" (expected noindex, nofollow)`);
  if (expectation === '404' && !noindex) add('error', 'not-found page is indexable');

  // Never leak a local or broken value
  if (/localhost|127\.0\.0\.1|0\.0\.0\.0/.test(h.headHtml.replace(/<script[\s\S]*?<\/script>/g, ''))) add('error', 'a localhost URL in the head');
  for (const [k, v] of Object.entries({ title: h.title, description: h.description, ogTitle: h.og.title, ogDescription: h.og.description })) {
    if (v && /\b(undefined|null)\b|\[object Object\]/.test(v)) add('error', `${k} contains "${v.match(/undefined|null|\[object Object\]/)[0]}"`);
  }

  if (indexable) {
    if (!h.title) add('error', 'no title');
    else if (h.title.length < 15 || h.title.length > 70) add('warning', `title is ${h.title.length} characters`);
    if (!h.description) add('error', 'no meta description');
    else if (h.description.length < 70 || h.description.length > 165) add('warning', `description is ${h.description.length} characters`);
    if (!h.canonical) add('error', 'no canonical');
    else {
      try {
        const c = new URL(h.canonical);
        if (c.protocol !== 'https:' || c.origin !== new URL(SITE).origin) add('error', `canonical not on ${SITE}: ${h.canonical}`);
        if (c.search || (c.pathname !== '/' && c.pathname.endsWith('/'))) add('error', `canonical not clean: ${h.canonical}`);
        if (expectation === 'sitemap' && c.pathname !== path.split('?')[0]) add('error', `sitemap URL is not self-canonical (→ ${c.pathname})`);
      } catch {
        add('error', `invalid canonical ${h.canonical}`);
      }
    }
    if (!h.og.title || !h.og.description || !h.og.url || !h.og.image) add('error', 'incomplete Open Graph (title, description, url, image)');
    if (h.og.url && h.canonical && h.og.url !== h.canonical) add('error', 'og:url differs from the canonical');
    if (!h.twitter.card) add('warning', 'no twitter:card');
    // Structured data names the same page
    const graph = h.ld.flatMap((d) => d?.['@graph'] || (d ? [d] : []));
    const pageNode = graph.find((n) => /Page$/.test(n['@type'] || ''));
    if (pageNode && h.canonical && pageNode.url.replace(/\/$/, '') !== h.canonical.replace(/\/$/, '')) add('error', 'structured data URL differs from the canonical');
  } else if (h.canonical) {
    add('error', 'noindex page declares a canonical');
  }
  for (const alt of h.hreflang) add('error', `hreflang ${alt.lang} present but the site has no language versions (${alt.href})`);

  return { path, expectation, status: res.status, indexable, title: h.title, description: h.description, issues };
};

const main = async () => {
  const fromSitemap = await sitemapPaths();
  const pages = [];
  for (const [path, expectation] of FIXED) pages.push(await audit(path, expectation));
  for (const path of fromSitemap) if (!FIXED.some(([p]) => p === path)) pages.push(await audit(path, 'sitemap'));

  // Duplicates among indexable pages
  const dup = (key) => {
    const seen = new Map();
    for (const p of pages.filter((x) => x.indexable && x[key])) seen.set(p[key], [...(seen.get(p[key]) || []), p.path]);
    return [...seen.entries()].filter(([, ps]) => new Set(ps.map((x) => x.split('?')[0])).size > 1);
  };
  const dupTitles = dup('title');
  const dupDescriptions = dup('description');

  const score = (p) => {
    const checks = 12;
    const errors = p.issues.filter((i) => i.severity === 'error').length;
    const warnings = p.issues.filter((i) => i.severity === 'warning').length;
    return Math.max(0, Math.round(((checks - errors - warnings * 0.5) / checks) * 100));
  };
  const indexable = pages.filter((p) => p.indexable);
  console.log(`\nMETADATA AUDIT — ${BASE} (site ${SITE})`);
  console.log(`Pages checked: ${pages.length} · indexable: ${indexable.length} · from sitemap: ${fromSitemap.length}`);
  console.log(`Average internal health score: ${Math.round(pages.reduce((s, p) => s + score(p), 0) / Math.max(pages.length, 1))}/100 (internal check, not a ranking score)`);
  console.log(`Duplicate titles: ${dupTitles.length} · duplicate descriptions: ${dupDescriptions.length}`);
  for (const [t, ps] of dupTitles) console.log(`  title "${t}": ${ps.join(', ')}`);
  for (const [d, ps] of dupDescriptions) console.log(`  description "${d.slice(0, 60)}…": ${ps.join(', ')}`);
  const counts = new Map();
  for (const p of pages) for (const i of p.issues) {
    const key = `[${i.severity}] ${i.message.replace(/\d+/g, 'N').replace(/https?:\/\/\S+/g, '<url>')}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  console.log(counts.size ? '\nIssues (pages affected):' : '\nNo issues.');
  for (const [k, n] of [...counts.entries()].sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(4)}  ${k}`);
  for (const p of pages.filter((x) => x.issues.some((i) => i.severity === 'error'))) {
    console.log(`\n${p.path} [${p.expectation}, ${p.status}]\n${p.issues.map((i) => `  [${i.severity}] ${i.message}`).join('\n')}`);
  }
  if (dupTitles.length || dupDescriptions.length || pages.some((p) => p.issues.some((i) => i.severity === 'error'))) process.exitCode = 1;
};

main().catch((error) => {
  console.error('Metadata audit failed:', error);
  process.exitCode = 1;
});
