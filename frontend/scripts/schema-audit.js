/**
 * npm run schema:audit
 *
 * Builds the structured data for every page in the live sitemap (indexable
 * pages only), with the same builders the pages use (src/seo/schema.js), and
 * validates it (src/seo/schemaValidate.js). Read-only; prints a report.
 *
 *   SCHEMA_API_URL=https://api.example/api/v1 npm run schema:audit
 *   npm run schema:audit -- --limit 50     at most 50 pages per template (default 200)
 *   npm run schema:audit -- --verbose      list every issue, not just counts
 *
 * Page-level details that only exist in the browser (the exact breadcrumb
 * trail, first-page list items) are approximated; entity nodes (Product,
 * Offer, LocalBusiness, Service) are built exactly as on the page.
 */
const API = (process.env.SCHEMA_API_URL || 'http://localhost:3000/api/v1').replace(/\/+$/, '');
// schema.js resolves uploaded images (/media/...) against this when it loads.
process.env.SCHEMA_API_URL = API;

const {
  buildPageGraph,
  breadcrumbSchema,
  itemListSchema,
  localBusinessSchema,
  productSchema,
  serviceSchema,
  faqQuestions,
  researchSchemas,
} = await import('../src/seo/schema.js');
const { validateSchemaGraph } = await import('../src/seo/schemaValidate.js');
const { ALL_FAQS } = await import('../src/content/faqs.js');
const { STATIC_PAGES } = await import('../src/seo/config.js');
const args = process.argv.slice(2);
const LIMIT = Number(args[args.indexOf('--limit') + 1]) || 200;
const VERBOSE = args.includes('--verbose');

const getJson = async (path) => {
  const res = await fetch(`${API}${path}`, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  return (await res.json()).data;
};
const getText = async (path) => {
  const res = await fetch(`${API}${path}`);
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  return res.text();
};
const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

const STATIC_TYPES = { '/about': 'AboutPage', '/contact': 'ContactPage', '/faq': 'FAQPage', '/shops': 'CollectionPage', '/products': 'CollectionPage', '/services': 'CollectionPage' };
const crumbs = (...steps) => steps.map(([name, to]) => ({ name, to }));

/** Template name and the graph for one public path. */
const graphFor = async (path) => {
  const meta = STATIC_PAGES[path] || {};
  let m;
  if (STATIC_PAGES[path]) {
    return ['static', buildPageGraph({
      path, pageType: STATIC_TYPES[path], title: meta.title, description: meta.description,
      extra: path === '/faq' ? { mainEntity: faqQuestions(Object.values(ALL_FAQS).flat()) } : undefined,
    })];
  }
  if ((m = path.match(/^\/shops\/([a-f\d]{24})$/))) {
    const { shop } = await getJson(`/shops/${m[1]}`);
    return ['shop', buildPageGraph({ path, title: shop.name, description: shop.description, nodes: [
      localBusinessSchema(shop), breadcrumbSchema(crumbs(['Home', '/'], ['Shops', '/shops'], [shop.name]), path),
    ] })];
  }
  if ((m = path.match(/^\/products\/([a-f\d]{24})$/))) {
    const { product } = await getJson(`/products/${m[1]}`);
    return ['product', buildPageGraph({ path, title: product.name, description: product.description, nodes: [
      productSchema(product, product.shopDetails), breadcrumbSchema(crumbs(['Home', '/'], ['Products', '/products'], [product.name]), path),
    ] })];
  }
  if ((m = path.match(/^\/services\/([a-f\d]{24})$/))) {
    const { service } = await getJson(`/services/${m[1]}`);
    return ['service', buildPageGraph({ path, title: service.name, description: service.description, nodes: [
      serviceSchema(service, { price: service.discountPrice && service.discountPrice < service.basePrice ? service.discountPrice : service.basePrice, shop: service.shop, providerName: !service.shop ? service.owner?.fullName : null, city: service.address?.city || service.shop?.address?.city }),
      breadcrumbSchema(crumbs(['Home', '/'], ['Services', '/services'], [service.name]), path),
    ] })];
  }
  if (path.startsWith('/locations')) {
    const data = await getJson(path); // the location API mirrors the page path
    const name = data.category?.value || data.city?.name || data.state?.name || 'Locations';
    const list = data.cities ? itemListSchema(`Cities`, data.cities.map((c) => ({ name: c.name, path: c.path })), path, 'cities') : null;
    return ['location', buildPageGraph({ path, title: name, nodes: [breadcrumbSchema(crumbs(['Home', '/'], ['Locations', '/locations'], [name]), path), list] })];
  }
  if ((m = path.match(/^\/products\/c\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?$/)) || (m = path.match(/^\/brands\/([a-z0-9-]+)$/))) {
    const page = await getJson(path.startsWith('/brands/') ? `/seo/pages/brand/${m[1]}` : `/seo/pages/category/${m[1]}${m[2] ? `/${m[2]}` : ''}`);
    return ['catalog', buildPageGraph({ path, title: page.name, nodes: [
      breadcrumbSchema(crumbs(['Home', '/'], ['Products', '/products'], ...(page.parent ? [[page.parent.name, page.parent.path]] : []), [page.name]), path),
    ] })];
  }
  if (path === '/research') {
    const { reports } = await getJson('/research');
    return ['research', buildPageGraph({ path, pageType: 'CollectionPage', title: 'Research', nodes: [
      breadcrumbSchema(crumbs(['Home', '/'], ['Research', '/research']), path),
      itemListSchema('Buyntra research', reports.map((r) => ({ name: r.title, path: r.path })), path),
    ] })];
  }
  if ((m = path.match(/^\/research\/([a-z0-9-]+)$/))) {
    const { report, snapshot } = await getJson(path);
    return ['research', buildPageGraph({ path, pageType: 'WebPage', title: report.title, description: report.summary, nodes: [
      ...researchSchemas({ report, snapshot, csvUrl: `${API}${path}/data.csv` }),
      breadcrumbSchema(crumbs(['Home', '/'], ['Research', '/research'], [report.title]), path),
    ] })];
  }
  return ['other', null];
};

const report = new Map();
const issueCounts = new Map();
const failures = [];

const sitemapIndex = await getText('/seo/sitemap.xml');
const files = locs(sitemapIndex).map((u) => new URL(u).pathname.replace(/^\/sitemaps\//, ''));
const paths = [];
for (const file of files) paths.push(...locs(await getText(`/seo/sitemaps/${file}`)).map((u) => new URL(u).pathname));

const perTemplate = new Map();
for (const path of paths) {
  try {
    const [template, graph] = await graphFor(path);
    const seen = perTemplate.get(template) || 0;
    if (seen >= LIMIT) continue;
    perTemplate.set(template, seen + 1);
    const row = report.get(template) || { template, pages: 0, withSchema: 0, errors: 0, warnings: 0, clean: 0 };
    row.pages += 1;
    if (graph) {
      row.withSchema += 1;
      const issues = validateSchemaGraph(graph);
      const errors = issues.filter((i) => i.level === 'error');
      row.errors += errors.length;
      row.warnings += issues.length - errors.length;
      if (!errors.length) row.clean += 1;
      issues.forEach((i) => {
        const key = `${template} · ${i.level} · ${i.message.replace(/: .*$/, '')}`;
        issueCounts.set(key, (issueCounts.get(key) || 0) + 1);
        if (VERBOSE) console.log(`  ${i.level.padEnd(7)} ${path}  ${i.node} — ${i.message}`);
      });
    }
    report.set(template, row);
  } catch (error) {
    failures.push(`${path}: ${error.message}`);
  }
}

const pad = (v, n) => String(v).padEnd(n);
const num = (v, n) => String(v).padStart(n);
console.log(`\nSCHEMA AUDIT  (${API})\n`);
console.log(`${pad('Template', 12)}${num('Pages', 7)}${num('Schema', 8)}${num('No errors', 11)}${num('Errors', 8)}${num('Warnings', 10)}`);
console.log('-'.repeat(56));
for (const r of report.values()) console.log(`${pad(r.template, 12)}${num(r.pages, 7)}${num(r.withSchema, 8)}${num(r.clean, 11)}${num(r.errors, 8)}${num(r.warnings, 10)}`);
if (issueCounts.size) {
  console.log('\nIssues');
  for (const [k, n] of [...issueCounts].sort((a, b) => b[1] - a[1])) console.log(`  ${num(n, 4)}  ${k}`);
}
if (failures.length) {
  console.log('\nCould not load');
  failures.slice(0, 20).forEach((f) => console.log(`  ${f}`));
}
console.log('');
