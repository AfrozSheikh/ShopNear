/**
 * Programmatic SEO registry: every data-driven public page template, its
 * candidate pages, and whether each is indexed (rules in utils/programmaticSeo.js).
 *
 * Templates
 *   catalogCategory     /products/c/:category            built here
 *   catalogSubcategory  /products/c/:category/:sub       built here
 *   brand               /brands/:brand                   built here
 *   locationState/City/CityCategory  /locations/...      from locationService
 *   shop / product / service  /shops/:id ...             counted, existing pages
 *   comparison          /compare/:type/:ids              on demand only, never indexed
 *
 * One aggregation groups public products by (category, subcategory, brand);
 * the result is cached and shared by the page endpoints, the sitemap, the
 * admin report and `npm run seo:audit`.
 */
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Shop from '../models/Shop.js';
import Service from '../models/Service.js';
import CatalogCategory from '../models/catalog/CatalogCategory.js';
import CatalogSubcategory from '../models/catalog/CatalogSubcategory.js';
import Brand from '../models/catalog/Brand.js';
import productProjectionService from './projections/productProjectionService.js';
import locationService from './locationService.js';
import AppError from '../utils/AppError.js';
import { SHOP_STATUS, SERVICE_STATUS } from '../config/constants.js';
import { buildCatalogPages, summarize, THRESHOLDS } from '../utils/programmaticSeo.js';

const CACHE_TTL_MS = 10 * 60 * 1000;
const SHOP_LIST_LIMIT = 12;
const pairs = (n) => (n * (n - 1)) / 2;

class ProgrammaticSeoService {
  constructor() {
    this.cache = null;
    this.building = null;
  }

  async publicProductMatch() {
    const shopIds = await Shop.distinct('_id', { status: SHOP_STATUS.APPROVED, isActive: true });
    await productProjectionService.ensureBackfillCoverage();
    const visibility = await productProjectionService.getPublicProductVisibilityMatch();
    return { match: { isActive: true, shop: { $in: shopIds }, ...visibility }, shopIds };
  }

  async build() {
    const { match, shopIds } = await this.publicProductMatch();
    const [categories, subcategories, brands, groups] = await Promise.all([
      CatalogCategory.find({ isActive: true, parentId: null }).select('name slug isActive').sort({ sortOrder: 1, name: 1, _id: 1 }).lean(),
      CatalogSubcategory.find({ isActive: true }).select('name slug categoryId isActive').sort({ sortOrder: 1, name: 1, _id: 1 }).lean(),
      Brand.find({}).select('name slug isActive').sort({ name: 1, _id: 1 }).lean(),
      Product.aggregate([
        { $match: match },
        {
          $group: {
            _id: { categoryId: '$meta.catalogCategoryId', subcategoryId: '$meta.catalogSubcategoryId', brandId: '$meta.brandId' },
            products: { $sum: 1 },
            shopIds: { $addToSet: '$shop' },
            minPrice: { $min: '$price' },
            maxPrice: { $max: '$price' },
            lastmod: { $max: '$updatedAt' },
          },
        },
      ]),
    ]);
    const flatGroups = groups.map((g) => ({ ...g._id, products: g.products, shopIds: g.shopIds.map(String), minPrice: g.minPrice, maxPrice: g.maxPrice, lastmod: g.lastmod }));
    const catalogPages = buildCatalogPages({ categories, subcategories, brands, groups: flatGroups });

    return { builtAt: Date.now(), catalogPages, groups: flatGroups, publicShopCount: shopIds.length };
  }

  async getData() {
    if (this.cache && Date.now() - this.cache.builtAt < CACHE_TTL_MS) return this.cache;
    if (!this.building) {
      this.building = this.build()
        .then((data) => { this.cache = data; return data; })
        .finally(() => { this.building = null; });
    }
    return this.building;
  }

  // ── Location pages, re-expressed as registry rows ──────────────────────────
  locationRows(index) {
    const rows = [];
    for (const state of index.states) {
      rows.push({ template: 'locationState', path: state.path, name: state.name, counts: { shops: state.shopCount, products: state.productCount, services: state.serviceCount }, status: state.indexable ? 'index' : 'noindex', reasons: state.indexable ? [] : ['fewer than 2 indexable cities'] });
      for (const city of state.cities) {
        rows.push({ template: 'locationCity', path: city.path, name: `${city.name}, ${state.name}`, counts: { shops: city.shopCount, products: city.productCount, services: city.serviceCount }, status: city.indexable ? 'index' : 'noindex', reasons: city.indexable ? [] : ['only one listing in this city'] });
        for (const cat of city.categories) {
          rows.push({
            template: 'locationCityCategory',
            path: `${city.path}/${cat.slug}`,
            name: `${cat.value} in ${city.name}`,
            counts: { shops: cat.shopCount },
            status: cat.hasPage ? 'index' : 'skip',
            reasons: cat.hasPage ? [] : [cat.shopCount < 2 ? 'fewer than 2 shops' : 'same shops as the city page'],
          });
        }
      }
    }
    return rows;
  }

  /** Full registry: per-template summary and every candidate page. */
  async getRegistry() {
    const [data, index] = await Promise.all([this.getData(), locationService.getIndex()]);
    const { match } = await this.publicProductMatch();
    const [allShops, publicProducts, allActiveProducts, publicServices, allServices] = await Promise.all([
      Shop.countDocuments({}),
      Product.countDocuments(match),
      Product.countDocuments({ isActive: true }),
      Service.countDocuments({ isActive: true, status: SERVICE_STATUS.APPROVED }),
      Service.countDocuments({}),
    ]);

    const catalogRows = data.catalogPages.map(({ shopIds, ...p }) => p);
    const locationRows = this.locationRows(index);
    const entityRows = [
      { template: 'shop', potential: allShops, index: data.publicShopCount, noindex: allShops - data.publicShopCount, skip: 0 },
      { template: 'product', potential: allActiveProducts, index: publicProducts, noindex: 0, skip: allActiveProducts - publicProducts },
      { template: 'service', potential: allServices, index: publicServices, noindex: allServices - publicServices, skip: 0 },
    ].map((r) => ({ ...r, valid: r.index + r.noindex, duplicate: 0 }));
    // Every pair could be compared; none are pre-built or indexed.
    const comparisonRow = {
      template: 'comparison',
      potential: pairs(publicProducts) + pairs(publicServices) + pairs(data.publicShopCount),
      valid: 0, index: 0, noindex: 0, skip: 0, duplicate: 0,
      note: 'Built only when a visitor opens one; always noindex, never in the sitemap.',
    };

    return {
      generatedAt: new Date(data.builtAt).toISOString(),
      thresholds: THRESHOLDS,
      summary: [...summarize([...catalogRows, ...locationRows]), ...entityRows, comparisonRow],
      pages: [...catalogRows, ...locationRows],
    };
  }

  // ── Public page data ───────────────────────────────────────────────────────
  findPage(data, template, path) {
    const page = data.catalogPages.find((p) => p.template === template && p.path === path && p.status !== 'skip');
    if (!page) throw new AppError('Page not found', 404);
    return page;
  }

  linkOf(data, template, idValue) {
    const p = data.catalogPages.find((x) => x.template === template && x.id === String(idValue) && x.status !== 'skip');
    return p ? { path: p.path, indexable: p.status === 'index' } : null;
  }

  /** Cities (with location-page links) and shops behind a page. */
  async placesAndShops(shopIds) {
    const index = await locationService.getIndex();
    const cityByShop = new Map();
    index.states.forEach((s) => s.cities.forEach((c) => c.shopIds.forEach((id) => cityByShop.set(id, { name: c.name, path: c.path }))));
    const cities = new Map();
    shopIds.forEach((id) => {
      const c = cityByShop.get(id);
      if (c) cities.set(c.path, { ...c, shops: (cities.get(c.path)?.shops || 0) + 1 });
    });
    const shops = await Shop.find({ _id: { $in: shopIds.slice(0, 200).map((id) => new mongoose.Types.ObjectId(id)) }, status: SHOP_STATUS.APPROVED, isActive: true })
      .select('name businessCategory address.city images')
      .sort({ name: 1 })
      .limit(SHOP_LIST_LIMIT)
      .lean();
    return { cities: [...cities.values()].sort((a, b) => b.shops - a.shops), shops };
  }

  pagePayload(page) {
    return {
      template: page.template,
      id: page.id,
      name: page.name,
      path: page.path,
      indexable: page.status === 'index',
      counts: page.counts,
      priceRange: page.priceRange,
      lastmod: page.lastmod,
    };
  }

  /** Related pages from the groups that share `field` = id, linked to `template`. */
  related(data, field, idValue, relField, relTemplate) {
    const totals = new Map();
    data.groups.filter((g) => String(g[field]) === String(idValue) && g[relField]).forEach((g) => {
      const key = String(g[relField]);
      totals.set(key, (totals.get(key) || 0) + g.products);
    });
    return [...totals.entries()]
      .map(([relId, products]) => {
        const page = data.catalogPages.find((p) => p.template === relTemplate && p.id === relId);
        return page ? { name: page.name, products, path: page.status === 'skip' ? null : page.path, indexable: page.status === 'index' } : null;
      })
      .filter(Boolean)
      .sort((a, b) => b.products - a.products);
  }

  async getCategoryPage(categorySlug, subcategorySlug) {
    const data = await this.getData();
    if (subcategorySlug) {
      const page = this.findPage(data, 'catalogSubcategory', `/products/c/${categorySlug}/${subcategorySlug}`);
      const parent = this.findPage(data, 'catalogCategory', page.categoryPath);
      return {
        ...this.pagePayload(page),
        parent: { name: parent.name, path: parent.path },
        filter: { categoryId: page.categoryId, subcategoryId: page.id },
        siblings: data.catalogPages
          .filter((p) => p.template === 'catalogSubcategory' && p.categoryId === page.categoryId && p.id !== page.id && p.status !== 'skip')
          .map((p) => ({ name: p.name, path: p.path, products: p.counts.products, indexable: p.status === 'index' })),
        brands: this.related(data, 'subcategoryId', page.id, 'brandId', 'brand'),
        ...(await this.placesAndShops(page.shopIds)),
      };
    }
    const page = this.findPage(data, 'catalogCategory', `/products/c/${categorySlug}`);
    return {
      ...this.pagePayload(page),
      filter: { categoryId: page.id },
      subcategories: this.related(data, 'categoryId', page.id, 'subcategoryId', 'catalogSubcategory'),
      brands: this.related(data, 'categoryId', page.id, 'brandId', 'brand'),
      ...(await this.placesAndShops(page.shopIds)),
    };
  }

  async getBrandPage(brandSlug) {
    const data = await this.getData();
    const page = this.findPage(data, 'brand', `/brands/${brandSlug}`);
    return {
      ...this.pagePayload(page),
      filter: { brandId: page.id },
      categories: this.related(data, 'brandId', page.id, 'categoryId', 'catalogCategory'),
      ...(await this.placesAndShops(page.shopIds)),
    };
  }

  /** id → page links, so other pages can link a catalog id to its clean URL. */
  async getLinkIndex() {
    const data = await this.getData();
    return data.catalogPages
      .filter((p) => p.status !== 'skip')
      .map((p) => ({ template: p.template, id: p.id, path: p.path, indexable: p.status === 'index' }));
  }

  async getSitemapEntries() {
    const data = await this.getData();
    return data.catalogPages.filter((p) => p.status === 'index').map((p) => ({ path: p.path, lastmod: p.lastmod }));
  }
}

export default new ProgrammaticSeoService();
