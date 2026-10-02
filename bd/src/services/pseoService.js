/**
 * Programmatic SEO audit: every page the site generates from data, per
 * template, classified by utils/seoRules.js validateProgrammaticPage() as
 * index / noindex / skip / invalid — plus the templates that were considered
 * but are not built, with how many pages would qualify today, so that decision
 * can be revisited from data rather than guesswork.
 *
 * Read-only. It never creates, publishes or submits pages; the routes, the
 * robots tags and the sitemap each apply the same rules on their own.
 * Used by the admin Content Health page and `npm run seo:audit`.
 */
import Shop from '../models/Shop.js';
import Product from '../models/Product.js';
import Service from '../models/Service.js';
import productProjectionService from './projections/productProjectionService.js';
import locationService, { LOCATION_RULES } from './locationService.js';
import catalogSeoService from './catalogSeoService.js';
import comparisonService from './comparisonService.js';
import sitemapService from './sitemapService.js';
import { SHOP_STATUS, SERVICE_STATUS } from '../config/constants.js';
import { CATEGORY_RULES, validateProgrammaticPage } from '../utils/seoRules.js';
import { canonicalPlace, locationSlug } from '../utils/locationNames.js';

const SAMPLE_LIMIT = 20;
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// Thresholds for the templates that are not built (see considered()).
const CONSIDERED_RULES = {
  minProducts: 3,
  // A brand or category stocked by a single shop is a subset of that shop's
  // page, not a page of its own.
  minShops: 2,
};

const LOCATION_RULE_TEXT = `${LOCATION_RULES.minListingsToIndex}+ businesses, or 1 shop with ${LOCATION_RULES.minProductsToIndex}+ products`;
const CATEGORY_RULE_TEXT = `${CATEGORY_RULES.minProductsToIndex}+ products`;

/** Summarise classified candidates into one matrix row. */
const summarize = (template, pages) => {
  const row = { ...template, potential: template.potential ?? pages.length, valid: 0, index: 0, noindex: 0, skip: 0, invalid: 0, duplicates: 0, orphans: 0, samples: [] };
  for (const page of pages) {
    row[page.status] += 1;
    if (page.status !== 'skip' && page.status !== 'invalid') row.valid += 1;
    if (page.duplicateOf) row.duplicates += 1;
    if (page.reasons.some((r) => r.startsWith('no parent page'))) row.orphans += 1;
    if (page.status !== 'index' && row.samples.length < SAMPLE_LIMIT) {
      row.samples.push({ path: page.path, status: page.status, reasons: page.reasons });
    }
  }
  return row;
};

class PseoService {
  /** Candidate pages from the location index (state → city → shop category). */
  async locationCandidates() {
    const index = await locationService.getIndex();
    const overview = {
      template: 'location-overview',
      path: '/locations',
      counts: { states: index.states.length },
      meetsThreshold: index.states.length > 0,
    };
    const states = [];
    const cities = [];
    const cityCategories = [];
    for (const state of index.states) {
      states.push({
        template: 'location-state',
        path: state.path,
        counts: { shops: state.shopCount, services: state.serviceCount },
        meetsThreshold: state.indexable,
        thresholdRule: '2+ cities, one of them indexable',
        duplicateOf: state.cities.length === 1 ? state.cities[0].path : undefined,
        parentPath: '/locations',
      });
      for (const city of state.cities) {
        cities.push({
          template: 'location-city',
          path: city.path,
          counts: { shops: city.shopCount, services: city.serviceCount },
          meetsThreshold: city.indexable,
          thresholdRule: LOCATION_RULE_TEXT,
          parentPath: state.path,
        });
        for (const cat of city.categories) {
          cityCategories.push({
            template: 'location-category',
            path: cat.path,
            counts: { shops: cat.shopCount },
            meetsThreshold: cat.indexable,
            thresholdRule: `${LOCATION_RULE_TEXT}, in a city with 2+ categories`,
            duplicateOf: city.categories.length === 1 ? city.path : undefined,
            parentPath: city.path,
          });
        }
      }
    }
    const businessCategories = Shop.schema.path('businessCategory')?.enumValues?.length || 0;
    const cityCount = cities.length;
    return {
      index,
      groups: [
        { key: 'location-overview', label: 'Locations index', urlPattern: '/locations', dataSource: 'Approved shops and services (addresses)', intent: 'Where is Buyntra available', pages: [overview] },
        { key: 'location-state', label: 'State', urlPattern: '/locations/<state>', dataSource: 'Shop/service addresses', intent: 'Shops in <state>', pages: states },
        { key: 'location-city', label: 'City', urlPattern: '/locations/<state>/<city>', dataSource: 'Shop/service addresses, products', intent: 'Shops / products in <city>', pages: cities },
        {
          key: 'location-category',
          label: 'City + shop category',
          urlPattern: '/locations/<state>/<city>/<category>',
          dataSource: 'Shops by business category, products',
          intent: '<category> shops in <city>',
          // Every city × every business category, of which only combinations
          // with a listed shop are generated at all.
          potential: cityCount * businessCategories,
          pages: cityCategories,
        },
      ],
    };
  }

  /** Candidate pages from the product catalogue (category → subcategory). */
  async categoryCandidates() {
    const { categories } = await catalogSeoService.getPages();
    const top = [];
    const subs = [];
    for (const c of categories) {
      top.push({
        template: 'category',
        path: c.path || `/products/c/${c._id}`,
        counts: { products: c.productCount },
        meetsThreshold: c.productCount >= CATEGORY_RULES.minProductsToIndex,
        thresholdRule: CATEGORY_RULE_TEXT,
        parentPath: '/products',
        missingSlug: !c.path,
      });
      for (const s of c.subcategories) {
        subs.push({
          template: 'subcategory',
          path: s.path || `/products/c/${c.slug || c._id}/${s._id}`,
          counts: { products: s.productCount },
          meetsThreshold: s.productCount >= CATEGORY_RULES.minProductsToIndex,
          thresholdRule: CATEGORY_RULE_TEXT,
          duplicateOf: s.duplicateOfParent ? c.path : undefined,
          parentPath: c.path,
          missingSlug: !s.path,
        });
      }
    }
    return [
      { key: 'category', label: 'Product category', urlPattern: '/products/c/<category>', dataSource: 'Catalogue categories, listed products', intent: '<category> from local shops', pages: top },
      { key: 'subcategory', label: 'Product subcategory', urlPattern: '/products/c/<category>/<subcategory>', dataSource: 'Catalogue subcategories, listed products', intent: '<subcategory> from local shops', pages: subs },
    ];
  }

  /**
   * Shop, product and service pages: one per listing, indexable when public.
   * Counted rather than listed, since there is one page per database row.
   */
  async listingRows(shopIds, visibilityMatch) {
    const [shopTotal, productTotal, productPublic, serviceTotal, servicePublic, orphanProducts] = await Promise.all([
      Shop.countDocuments({}),
      Product.countDocuments({}),
      Product.countDocuments({ isActive: true, shop: { $in: shopIds }, ...visibilityMatch }),
      Service.countDocuments({}),
      Service.countDocuments({ isActive: true, status: SERVICE_STATUS.APPROVED, $or: [{ shop: null }, { shop: { $in: shopIds } }] }),
      // Active, visible products whose shop is not public: their page exists
      // but nothing public links to it.
      Product.countDocuments({ isActive: true, shop: { $nin: shopIds }, ...visibilityMatch }),
    ]);
    const row = (key, label, urlPattern, dataSource, intent, total, publicCount, orphans = 0) => ({
      key, label, urlPattern, dataSource, intent,
      potential: total, valid: total, index: publicCount, noindex: total - publicCount, skip: 0, invalid: 0,
      duplicates: 0, orphans, samples: [],
      note: 'One page per listing; indexed while the listing is public (approved, active, visible).',
    });
    return [
      row('shop', 'Shop', '/shops/<id>', 'Shops', '<shop name>', shopTotal, shopIds.length),
      row('product', 'Product', '/products/<id>', 'Shop product listings', '<product> at <shop>', productTotal, productPublic, orphanProducts),
      row('service', 'Service', '/services/<id>', 'Services', '<service> at <shop>', serviceTotal, servicePublic),
    ];
  }

  async comparisonRow() {
    const entries = await comparisonService.sitemapEntries();
    return {
      key: 'comparison',
      label: 'Product comparison',
      urlPattern: '/compare/products/<a>-vs-<b>',
      dataSource: 'Listed catalogue products, grouped by subcategory',
      intent: '<a> vs <b>',
      potential: null,
      valid: entries.length,
      index: entries.length,
      noindex: null,
      skip: 0,
      invalid: 0,
      duplicates: 0,
      orphans: 0,
      samples: [],
      note: 'Any comparison a visitor builds renders on demand with noindex; only the curated set (top products per subcategory) is indexed and listed in the sitemap.',
    };
  }

  /**
   * Templates considered and not built: how many pages would clear the
   * threshold today. Product × city and service × city are not listed — every
   * listing already belongs to one shop in one city, so such a page would
   * duplicate the listing's own page.
   */
  async considered(shops, visibilityMatch) {
    const cityOf = new Map(shops.map((s) => {
      const { state, city } = canonicalPlace(s.address?.state, s.address?.city);
      return [String(s._id), state && city ? `${locationSlug(state)}/${locationSlug(city)}` : null];
    }));
    const rows = await Product.aggregate([
      { $match: { isActive: true, shop: { $in: shops.map((s) => s._id) }, ...visibilityMatch } },
      { $project: { shop: 1, category: '$meta.catalogCategoryId', brand: '$meta.brandId' } },
    ]);

    const tally = (keyOf) => {
      const groups = new Map();
      for (const r of rows) {
        const key = keyOf(r);
        if (!key) continue;
        if (!groups.has(key)) groups.set(key, { products: 0, shops: new Set() });
        const g = groups.get(key);
        g.products += 1;
        g.shops.add(String(r.shop));
      }
      const qualifying = [...groups.values()].filter((g) => g.products >= CONSIDERED_RULES.minProducts && g.shops.size >= CONSIDERED_RULES.minShops).length;
      return { candidates: groups.size, qualifying };
    };

    const rule = `${CONSIDERED_RULES.minProducts}+ products from ${CONSIDERED_RULES.minShops}+ shops`;
    const decision = (t) => (t.qualifying >= 10
      ? 'Enough qualifying pages to consider building this template.'
      : 'Not built: too few pages would have content of their own.');
    const cityCategory = tally((r) => (r.category && cityOf.get(String(r.shop)) ? `${cityOf.get(String(r.shop))}|${r.category}` : null));
    const brand = tally((r) => (r.brand ? String(r.brand) : null));
    const brandCategory = tally((r) => (r.brand && r.category ? `${r.brand}|${r.category}` : null));
    return [
      { key: 'city-product-category', label: 'City + product category', urlPattern: '(not built) /locations/<state>/<city>/<product-category>', rule, ...cityCategory, decision: decision(cityCategory) },
      { key: 'brand', label: 'Brand', urlPattern: '(not built) /brands/<brand>', rule, ...brand, decision: decision(brand) },
      { key: 'brand-category', label: 'Brand + category', urlPattern: '(not built) /brands/<brand>/<category>', rule, ...brandCategory, decision: decision(brandCategory) },
    ];
  }

  async getAudit() {
    const shops = await Shop.find({ status: SHOP_STATUS.APPROVED, isActive: true }, { 'address.city': 1, 'address.state': 1 }).lean();
    const shopIds = shops.map((s) => s._id);
    await productProjectionService.ensureBackfillCoverage();
    const visibilityMatch = await productProjectionService.getPublicProductVisibilityMatch();

    const [locations, categoryGroups, listings, comparison, considered, sitemap] = await Promise.all([
      this.locationCandidates(),
      this.categoryCandidates(),
      this.listingRows(shopIds, visibilityMatch),
      this.comparisonRow(),
      this.considered(shops, visibilityMatch),
      sitemapService.getSections(),
    ]);

    const groups = [...locations.groups, ...categoryGroups];
    // Every generated page (anything that renders), so a child can check that
    // its parent exists to link to it.
    const knownPaths = new Set(['/', '/products', '/locations']);
    for (const g of groups) for (const p of g.pages) if (p.counts && Object.values(p.counts).some((v) => v > 0)) knownPaths.add(p.path);

    const classified = groups.map((g) => {
      const pages = g.pages.map((p) => {
        const result = p.missingSlug
          ? { status: 'invalid', reasons: ['no slug, so no URL'] }
          : validateProgrammaticPage(p, knownPaths);
        return { ...p, ...result };
      });
      const { pages: _omit, ...template } = g;
      return { row: summarize(template, pages), pages };
    });

    // The sitemap must list exactly the indexable generated pages.
    const fromSitemap = new Set(
      ['locations', 'categories'].flatMap((s) => sitemap[s].map((e) => new URL(e.loc).pathname))
    );
    const indexPaths = classified.flatMap((c) => c.pages.filter((p) => p.status === 'index').map((p) => p.path));
    const indexSet = new Set(indexPaths);
    const sitemapCheck = {
      urls: Object.values(sitemap).reduce((n, list) => n + list.length, 0),
      indexNotInSitemap: indexPaths.filter((p) => !fromSitemap.has(p)),
      sitemapNotIndexable: [...fromSitemap].filter((p) => !indexSet.has(p)),
    };

    const templates = [...classified.map((c) => c.row), ...listings, comparison];
    const sum = (key) => templates.reduce((n, t) => n + (Number(t[key]) || 0), 0);
    return {
      generatedAt: new Date().toISOString(),
      rules: {
        location: LOCATION_RULE_TEXT,
        category: `${CATEGORY_RULE_TEXT}; a subcategory holding all of its category's products is not indexed`,
        comparison: 'Top products per subcategory only (comparisonService)',
        considered: CONSIDERED_RULES,
      },
      totals: {
        potential: sum('potential'),
        valid: sum('valid'),
        index: sum('index'),
        noindex: sum('noindex'),
        skip: sum('skip'),
        invalid: sum('invalid'),
        duplicates: sum('duplicates'),
        orphans: sum('orphans'),
      },
      templates,
      considered,
      mergedSpellings: locations.index.variants,
      sitemap: sitemapCheck,
      summary: `${plural(sum('index'), 'indexable page')} of ${plural(sum('valid'), 'generated page')}`,
    };
  }
}

export default new PseoService();
