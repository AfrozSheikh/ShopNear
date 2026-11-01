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
 * their publicly visible products; approved, active services.
 *
 * Shop, product and service entries carry their main photo as an
 * <image:image>, so Google Images can find listing photos (they are loaded by
 * JavaScript, which image crawling often misses).
 */
import Shop from '../models/Shop.js';
import Product from '../models/Product.js';
import Service from '../models/Service.js';
import productProjectionService from './projections/productProjectionService.js';
import locationService from './locationService.js';
import programmaticSeoService from './programmaticSeoService.js';
import researchService from './researchService.js';
import { SHOP_STATUS, SERVICE_STATUS } from '../config/constants.js';

// Read on use, not at import: app.js loads .env only after its imports run.
const siteUrl = () =>
  (process.env.SEO_SITE_URL || 'https://www.buyntra.in').trim().replace(/\/+$/, '');

// Uploaded photos are served by this API under /media; their URLs in the
// sitemap must be absolute and public.
const mediaOrigin = () =>
  (process.env.SEO_MEDIA_URL || 'https://shopnear-bd.kodeneurons.in').trim().replace(/\/+$/, '');

/** Absolute URL for a stored image path, or null (base64 data URIs cannot be listed). */
const imageUrl = (raw) => {
  if (typeof raw !== 'string' || !raw) return null;
  if (/^https:\/\//.test(raw)) return raw;
  if (raw.startsWith('/')) return `${mediaOrigin()}${raw}`;
  return null;
};

// The first photo's URL, worked out in the database: legacy uploads stored as
// base64 data URIs can be megabytes each and are never sent here.
const FIRST_IMAGE = {
  $let: {
    vars: { u: { $arrayElemAt: ['$images.url', 0] } },
    in: {
      $cond: [
        { $eq: [{ $type: '$$u' }, 'string'] },
        { $cond: [{ $eq: [{ $substrCP: ['$$u', 0, 5] }, 'data:'] }, null, '$$u'] },
        null,
      ],
    },
  },
};

/** _id, updatedAt and first image of every document matching `filter`, by _id. */
const listWithImage = (Model, filter) =>
  Model.aggregate([
    // Cast as find() would (ids, enums), since aggregate() does not.
    { $match: Model.find(filter).cast() },
    { $sort: { _id: 1 } },
    { $project: { updatedAt: 1, image: FIRST_IMAGE } },
  ]);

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

// 'locations' holds only the location pages that meet the indexing thresholds
// in utils/locations.js — never every possible place or category combination.
// 'research' holds published research that meets its sample minimums (and
// /research itself once there is any).
const SECTIONS = ['pages', 'shops', 'products', 'services', 'locations', 'catalog', 'research'];

const escapeXml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const toEntry = (path, updatedAt, image = null) => ({
  loc: `${siteUrl()}${path}`,
  lastmod: updatedAt ? new Date(updatedAt).toISOString() : null,
  image: imageUrl(image),
});

const newest = (entries) =>
  entries.reduce((max, e) => (e.lastmod && (!max || e.lastmod > max) ? e.lastmod : max), null);

class SitemapService {
  constructor() {
    this.cache = null; // { builtAt, sections: { pages: [...], shops: [...], ... } }
    this.buildPromise = null;
  }

  async collect() {
    const shops = await listWithImage(Shop, { status: SHOP_STATUS.APPROVED, isActive: true });
    const shopIds = shops.map((s) => s._id);

    // Same visibility rules as the public product listing and /stats.
    await productProjectionService.ensureBackfillCoverage();
    const visibilityMatch = await productProjectionService.getPublicProductVisibilityMatch();

    const [products, services] = await Promise.all([
      listWithImage(Product, { isActive: true, shop: { $in: shopIds }, ...visibilityMatch }),
      // Standalone services have no shop; shop-linked ones need an approved shop.
      listWithImage(Service, {
        isActive: true,
        status: SERVICE_STATUS.APPROVED,
        $or: [{ shop: null }, { shop: { $in: shopIds } }],
      }),
    ]);

    const locationEntries = await locationService.getSitemapEntries();
    // Catalog category/subcategory/brand pages that pass utils/programmaticSeo.js.
    const catalogEntries = await programmaticSeoService.getSitemapEntries();
    const researchEntries = await researchService.getSitemapEntries();

    return {
      pages: STATIC_PATHS.map((path) => toEntry(path, null)),
      locations: locationEntries.map((e) => toEntry(e.path, e.lastmod)),
      catalog: catalogEntries.map((e) => toEntry(e.path, e.lastmod)),
      research: researchEntries.map((e) => toEntry(e.path, e.lastmod)),
      shops: shops.map((s) => toEntry(`/shops/${s._id}`, s.updatedAt, s.image)),
      products: products.map((p) => toEntry(`/products/${p._id}`, p.updatedAt, p.image)),
      services: services.map((s) => toEntry(`/services/${s._id}`, s.updatedAt, s.image)),
    };
  }

  async getSections() {
    if (this.cache && Date.now() - this.cache.builtAt < CACHE_TTL_MS) {
      return this.cache.sections;
    }
    // One build at a time; concurrent requests share it.
    if (!this.buildPromise) {
      this.buildPromise = this.collect()
        .then((sections) => {
          this.cache = { builtAt: Date.now(), sections };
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
   * One section file, e.g. "pages.xml" or "products-2.xml".
   * @returns {Promise<string|null>} null when the file does not exist.
   */
  async renderFile(fileName) {
    const match = /^(pages|shops|products|services|locations|catalog|research)(?:-(\d+))?\.xml$/.exec(String(fileName));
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
          (e.image ? `\n    <image:image><image:loc>${escapeXml(e.image)}</image:loc></image:image>` : '') +
          '\n  </url>'
      )
      .join('\n');

    return (
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' +
      `${body}\n</urlset>\n`
    );
  }
}

export default new SitemapService();
