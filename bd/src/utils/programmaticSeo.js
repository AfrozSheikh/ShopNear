/**
 * Programmatic SEO rules: which data-driven pages exist, and which of them
 * search engines should index.
 *
 * Every candidate page goes through validateProgrammaticPage(), which returns
 *   'index'   — real data, enough of it, unique path: listed in the sitemap
 *   'noindex' — exists for visitors (navigation, sharing) but too thin, or a
 *               near-copy of its parent, to be a search result
 *   'skip'    — no page at all: empty, malformed or a duplicate path
 *
 * Nothing here invents pages: candidates come only from database records
 * (catalog categories, subcategories, brands, locations) that have public
 * listings behind them.
 */

// A page is worth indexing only when it shows a real choice: several products
// from more than one shop. Below that it would repeat a shop or product page.
export const THRESHOLDS = {
  catalogCategory: { minProducts: 5, minShops: 2 },
  catalogSubcategory: { minProducts: 5, minShops: 2 },
  brand: { minProducts: 5, minShops: 2 },
};

// Canonical form: lowercase, no trailing slash, no query, only [a-z0-9-] slugs.
const CANONICAL_PATH = /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*)(?:\/[a-z0-9]+(?:-[a-z0-9]+)*){0,4}$/;

export const isCanonicalPath = (path) => typeof path === 'string' && (path === '/' || CANONICAL_PATH.test(path));

/**
 * @param {object} page
 * @param {string} page.template
 * @param {string} page.path
 * @param {{products?: number, shops?: number, services?: number}} page.counts
 * @param {{minProducts: number, minShops: number}} [page.threshold]
 * @param {{products?: number}} [page.parentCounts] — a page that only repeats its parent is noindex
 * @param {Set<string>} [seen] — paths already claimed, to catch duplicate slugs
 * @returns {{ status: 'index'|'noindex'|'skip', reasons: string[] }}
 */
export const validateProgrammaticPage = ({ path, counts = {}, threshold, parentCounts }, seen = new Set()) => {
  if (!isCanonicalPath(path)) return { status: 'skip', reasons: ['invalid or non-canonical path'] };
  if (seen.has(path)) return { status: 'skip', reasons: ['duplicate path (another record already uses this slug)'] };
  seen.add(path);

  const products = counts.products || 0;
  const shops = counts.shops || 0;
  const services = counts.services || 0;
  if (products + shops + services === 0) return { status: 'skip', reasons: ['no public listings'] };

  const reasons = [];
  if (threshold) {
    if (products < threshold.minProducts) reasons.push(`thin: ${products} product${products === 1 ? '' : 's'} (needs ${threshold.minProducts}+)`);
    if (shops < threshold.minShops) reasons.push(`thin: ${shops} shop${shops === 1 ? '' : 's'} (needs ${threshold.minShops}+)`);
  }
  if (parentCounts && parentCounts.products > 0 && products === parentCounts.products) {
    reasons.push('same listings as its parent page');
  }
  return reasons.length ? { status: 'noindex', reasons } : { status: 'index', reasons: [] };
};

/**
 * Catalog category, subcategory and brand pages from grouped product data.
 *
 * @param {object} input
 * @param {Array<{_id, name, slug, isActive}>} input.categories
 * @param {Array<{_id, name, slug, categoryId, isActive}>} input.subcategories
 * @param {Array<{_id, name, slug}>} input.brands
 * @param {Array<{categoryId, subcategoryId, brandId, products, shopIds: string[], minPrice, maxPrice, lastmod}>} input.groups
 *   public products grouped by (category, subcategory, brand)
 * @returns {Array<object>} pages with template, path, ids, names, counts, status, reasons
 */
export const buildCatalogPages = ({ categories = [], subcategories = [], brands = [], groups = [] }) => {
  const id = (v) => (v ? String(v) : null);
  const roll = () => ({ products: 0, shopIds: new Set(), minPrice: null, maxPrice: null, lastmod: null });
  const add = (acc, g) => {
    acc.products += g.products;
    g.shopIds.forEach((s) => acc.shopIds.add(String(s)));
    if (g.minPrice != null) acc.minPrice = acc.minPrice == null ? g.minPrice : Math.min(acc.minPrice, g.minPrice);
    if (g.maxPrice != null) acc.maxPrice = acc.maxPrice == null ? g.maxPrice : Math.max(acc.maxPrice, g.maxPrice);
    if (g.lastmod && (!acc.lastmod || g.lastmod > acc.lastmod)) acc.lastmod = g.lastmod;
  };

  const byCategory = new Map();
  const bySubcategory = new Map();
  const byBrand = new Map();
  for (const g of groups) {
    const c = id(g.categoryId); const s = id(g.subcategoryId); const b = id(g.brandId);
    if (c) { if (!byCategory.has(c)) byCategory.set(c, roll()); add(byCategory.get(c), g); }
    if (s) { if (!bySubcategory.has(s)) bySubcategory.set(s, roll()); add(bySubcategory.get(s), g); }
    if (b) { if (!byBrand.has(b)) byBrand.set(b, roll()); add(byBrand.get(b), g); }
  }

  const seen = new Set();
  const pages = [];
  const counts = (acc) => ({ products: acc?.products || 0, shops: acc?.shopIds.size || 0 });
  const entry = (template, record, path, acc, extra = {}) => {
    const c = counts(acc);
    const verdict = validateProgrammaticPage({ path, counts: c, threshold: THRESHOLDS[template], parentCounts: extra.parentCounts }, seen);
    pages.push({
      template,
      id: String(record._id),
      name: record.name,
      slug: record.slug,
      path,
      counts: c,
      shopIds: acc ? [...acc.shopIds] : [],
      priceRange: acc && acc.minPrice != null ? { min: acc.minPrice, max: acc.maxPrice } : null,
      lastmod: acc?.lastmod || null,
      ...extra.fields,
      ...verdict,
    });
  };

  const categoryById = new Map();
  for (const cat of categories.filter((c) => c.isActive !== false && c.slug)) {
    categoryById.set(String(cat._id), cat);
    entry('catalogCategory', cat, `/products/c/${cat.slug}`, byCategory.get(String(cat._id)));
  }
  for (const sub of subcategories.filter((s) => s.isActive !== false && s.slug)) {
    const parent = categoryById.get(String(sub.categoryId));
    if (!parent) continue; // orphan subcategory: no valid parent URL
    entry('catalogSubcategory', sub, `/products/c/${parent.slug}/${sub.slug}`, bySubcategory.get(String(sub._id)), {
      parentCounts: counts(byCategory.get(String(parent._id))),
      fields: { categoryId: String(parent._id), categoryName: parent.name, categoryPath: `/products/c/${parent.slug}` },
    });
  }
  for (const brand of brands.filter((b) => b.slug && b.isActive !== false)) {
    entry('brand', brand, `/brands/${brand.slug}`, byBrand.get(String(brand._id)));
  }
  return pages;
};

/** Per-template totals for the audit and the admin dashboard. */
export const summarize = (pages) => {
  const byTemplate = new Map();
  for (const p of pages) {
    const t = byTemplate.get(p.template) || { template: p.template, potential: 0, valid: 0, index: 0, noindex: 0, skip: 0, duplicate: 0 };
    t.potential += 1;
    t[p.status] += 1;
    if (p.status !== 'skip') t.valid += 1;
    if (p.reasons?.some((r) => r.startsWith('duplicate'))) t.duplicate += 1;
    byTemplate.set(p.template, t);
  }
  return [...byTemplate.values()];
};
