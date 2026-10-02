/**
 * XML sitemaps for the public site (www.buyntra.in).
 *
 * The frontend proxies /sitemap.xml and /sitemaps/*.xml here (see
 * frontend/vercel.json), so every URL written below must be on the site's own
 * host, not this API's. That host is www — the apex 308-redirects to it, and a
 * sitemap full of redirecting URLs is treated as low quality. This is
 * deliberately separate from APP_PUBLIC_URL, which defaults to the apex.
 *
 * Only pages a visitor can actually open are listed: approved, active shops;
 * their publicly visible products; approved, active services; the product
 * category pages (/products/c/<category>[/<subcategory>]) that clear the
 * indexing rule in utils/seoRules.js (see catalogSeoService), the location pages
 * (/locations/<state>[/<city>[/<category>]]) that meet the indexing rules, and
 * the bounded set of indexable product comparisons (see comparisonService).
 */
import Shop from '../models/Shop.js';
import Product from '../models/Product.js';
import Service from '../models/Service.js';
import productProjectionService from './projections/productProjectionService.js';
import locationService from './locationService.js';
import comparisonService from './comparisonService.js';
import catalogSeoService from './catalogSeoService.js';
import researchService from './research/researchService.js';
import { onListingsChanged } from '../utils/listingEvents.js';
import { SHOP_STATUS, SERVICE_STATUS } from '../config/constants.js';

// Read on use, not at import: app.js loads .env only after its imports run.
const siteUrl = () =>
  (process.env.SEO_SITE_URL || 'https://www.buyntra.in').trim().replace(/\/+$/, '');

// The protocol caps a file at 50,000 URLs; smaller files stay quick to build
// and fetch.
const URLS_PER_FILE = 10000;
const CACHE_TTL_MS = 60 * 60 * 1000;

// Mirrors STATIC_PAGES in frontend/src/seo/config.js.
const STATIC_PATHS = [
  '/',
  '/shops',
  '/products',
  '/services',
  '/about',
  '/contact',
  '/faq',
  '/sell',
  '/shipping-returns',
  '/privacy',
  '/terms',
];

const SECTIONS = ['pages', 'categories', 'locations', 'shops', 'products', 'services', 'comparisons', 'research'];

const escapeXml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const toEntry = (path, updatedAt) => ({
  loc: `${siteUrl()}${path}`,
  lastmod: updatedAt ? new Date(updatedAt).toISOString() : null,
});

const newest = (entries) =>
  entries.reduce((max, e) => (e.lastmod && (!max || e.lastmod > max) ? e.lastmod : max), null);

class SitemapService {
  constructor() {
    this.cache = null; // { builtAt, sections: { pages: [...], shops: [...], ... } }
    this.buildPromise = null;
    // A listing was added, changed or removed: rebuild on the next request
    // rather than serving removed pages for up to an hour.
    this.generation = 0;
    onListingsChanged(() => {
      this.cache = null;
      this.generation += 1;
    });
  }

  async collect() {
    const shops = await Shop.find({ status: SHOP_STATUS.APPROVED, isActive: true })
      .select('_id updatedAt')
      .sort({ _id: 1 })
      .lean();
    const shopIds = shops.map((s) => s._id);

    // Same visibility rules as the public product listing and /stats.
    await productProjectionService.ensureBackfillCoverage();
    const visibilityMatch = await productProjectionService.getPublicProductVisibilityMatch();

    const [products, services] = await Promise.all([
      Product.find({ isActive: true, shop: { $in: shopIds }, ...visibilityMatch })
        .select('_id updatedAt')
        .sort({ _id: 1 })
        .lean(),
      // Standalone services have no shop; shop-linked ones need an approved shop.
      Service.find({
        isActive: true,
        status: SERVICE_STATUS.APPROVED,
        $or: [{ shop: null }, { shop: { $in: shopIds } }],
      })
        .select('_id updatedAt')
        .sort({ _id: 1 })
        .lean(),
    ]);

    // Category pages that clear the indexing rule (see catalogSeoService).
    const categories = (await catalogSeoService.sitemapEntries()).map((e) => toEntry(e.path, e.updatedAt));

    // Location pages that meet the indexing rules in locationService.
    const locations = (await locationService.sitemapEntries()).map((e) => toEntry(e.path, e.updatedAt));

    // Only the indexable comparisons, never every possible pair.
    const comparisons = (await comparisonService.sitemapEntries()).map((e) => toEntry(e.path, e.updatedAt));

    // Published research reports (and /research once there is one).
    const research = (await researchService.sitemapEntries()).map((e) => toEntry(e.path, e.updatedAt));

    return {
      pages: STATIC_PATHS.map((path) => toEntry(path, null)),
      categories,
      locations,
      shops: shops.map((s) => toEntry(`/shops/${s._id}`, s.updatedAt)),
      products: products.map((p) => toEntry(`/products/${p._id}`, p.updatedAt)),
      services: services.map((s) => toEntry(`/services/${s._id}`, s.updatedAt)),
      comparisons,
      research,
    };
  }

  async getSections() {
    if (this.cache && Date.now() - this.cache.builtAt < CACHE_TTL_MS) {
      return this.cache.sections;
    }
    // One build at a time; concurrent requests share it.
    if (!this.buildPromise) {
      const generation = this.generation;
      this.buildPromise = this.collect()
        .then((sections) => {
          // Not cached if listings changed while it was being built.
          if (generation === this.generation) this.cache = { builtAt: Date.now(), sections };
          return sections;
        })
        .finally(() => {
          this.buildPromise = null;
        });
    }
    return this.buildPromise;
  }

  /** The sitemap index listing every section file that has URLs. */
  async renderIndex() {
    const sections = await this.getSections();
    const files = SECTIONS.flatMap((name) => {
      const entries = sections[name];
      if (!entries.length) return [];
      if (name === 'pages') return [{ name: 'pages.xml', lastmod: newest(entries) }];
      const count = Math.ceil(entries.length / URLS_PER_FILE);
      return Array.from({ length: count }, (_, i) => ({
        name: `${name}-${i + 1}.xml`,
        lastmod: newest(entries.slice(i * URLS_PER_FILE, (i + 1) * URLS_PER_FILE)),
      }));
    });

    const body = files
      .map(
        (f) =>
          `  <sitemap>\n    <loc>${escapeXml(`${siteUrl()}/sitemaps/${f.name}`)}</loc>` +
          (f.lastmod ? `\n    <lastmod>${f.lastmod}</lastmod>` : '') +
          '\n  </sitemap>'
      )
      .join('\n');

    return (
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      `${body}\n</sitemapindex>\n`
    );
  }

  /**
   * One section file, e.g. "pages.xml", "categories-1.xml" or "products-2.xml".
   * @returns {Promise<string|null>} null when the file does not exist.
   */
  async renderFile(fileName) {
    const match = /^(pages|categories|locations|shops|products|services|comparisons|research)(?:-(\d+))?\.xml$/.exec(String(fileName));
    if (!match) return null;
    const [, name, pageStr] = match;
    if ((name === 'pages') !== (pageStr === undefined)) return null;

    const sections = await this.getSections();
    const page = pageStr ? parseInt(pageStr, 10) : 1;
    const entries = name === 'pages'
      ? sections.pages
      : sections[name].slice((page - 1) * URLS_PER_FILE, page * URLS_PER_FILE);
    if (!entries.length) return null;

    const body = entries
      .map(
        (e) =>
          `  <url>\n    <loc>${escapeXml(e.loc)}</loc>` +
          (e.lastmod ? `\n    <lastmod>${e.lastmod}</lastmod>` : '') +
          '\n  </url>'
      )
      .join('\n');

    return (
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      `${body}\n</urlset>\n`
    );
  }
}

export default new SitemapService();
