/**
 * Data for the public location pages (/locations/...).
 *
 * The source of truth is the address on approved shops and standalone
 * services — there is no separate location table to keep in sync. The index
 * is rebuilt at most every few minutes and shared by all requests; listing
 * queries then filter by the shop ids it groups, which the existing
 * { shop: 1, ... } indexes serve.
 */
import mongoose from 'mongoose';
import Shop from '../models/Shop.js';
import Product from '../models/Product.js';
import Service from '../models/Service.js';
import productProjectionService from './projections/productProjectionService.js';
import { SHOP_STATUS, SERVICE_STATUS } from '../config/constants.js';
import AppError from '../utils/AppError.js';
import { buildLocationIndex } from '../utils/locations.js';

const CACHE_TTL_MS = 10 * 60 * 1000;
export const LISTING_PAGE_SIZE = 12;
export const MAX_LISTING_PAGE = 50;

const toObjectIds = (ids) => ids.map((id) => new mongoose.Types.ObjectId(id));
const notFound = () => new AppError('Location not found', 404);

// Public fields only: no street address, contact details or owner.
const SHOP_FIELDS = 'name description businessCategory images address.city address.state isDeliveryAvailable deliveryRadius';

class LocationService {
  constructor() {
    this.cache = null;
    this.building = null;
  }

  async build() {
    const shops = await Shop.find({ status: SHOP_STATUS.APPROVED, isActive: true })
      .select('address.city address.state businessCategory location updatedAt')
      .lean();
    const shopIds = shops.map((s) => s._id);

    await productProjectionService.ensureBackfillCoverage();
    const visibilityMatch = await productProjectionService.getPublicProductVisibilityMatch();

    const [productCounts, services] = await Promise.all([
      Product.aggregate([
        { $match: { isActive: true, shop: { $in: shopIds }, ...visibilityMatch } },
        { $group: { _id: '$shop', n: { $sum: 1 } } },
      ]),
      // Standalone services carry their own address; shop services follow their shop.
      Service.find({ isActive: true, status: SERVICE_STATUS.APPROVED, shop: null })
        .select('address.city address.state location updatedAt')
        .lean(),
    ]);

    const productCountByShop = new Map(productCounts.map((p) => [String(p._id), p.n]));
    const index = buildLocationIndex(shops, services, productCountByShop);

    // Shop-linked service counts per city, for the summaries.
    const shopServiceCounts = await Service.aggregate([
      { $match: { isActive: true, status: SERVICE_STATUS.APPROVED, shop: { $in: shopIds } } },
      { $group: { _id: '$shop', n: { $sum: 1 } } },
    ]);
    const servicesByShop = new Map(shopServiceCounts.map((s) => [String(s._id), s.n]));
    for (const state of index.states) {
      for (const city of state.cities) {
        city.serviceCount += city.shopIds.reduce((sum, id) => sum + (servicesByShop.get(id) || 0), 0);
      }
      state.serviceCount = state.cities.reduce((s, c) => s + c.serviceCount, 0);
    }

    return { ...index, builtAt: Date.now() };
  }

  async getIndex() {
    if (this.cache && Date.now() - this.cache.builtAt < CACHE_TTL_MS) return this.cache;
    if (!this.building) {
      this.building = this.build()
        .then((index) => { this.cache = index; return index; })
        .finally(() => { this.building = null; });
    }
    return this.building;
  }

  // ── Lookups ────────────────────────────────────────────────────────────────
  async resolve(stateSlug, citySlug, categorySlug) {
    const index = await this.getIndex();
    const state = index.states.find((s) => s.slug === stateSlug);
    if (!state) throw notFound();
    if (!citySlug) return { index, state };
    const city = state.cities.find((c) => c.slug === citySlug);
    if (!city) throw notFound();
    if (!categorySlug) return { index, state, city };
    const category = city.categories.find((c) => c.slug === categorySlug && c.hasPage);
    if (!category) throw notFound();
    return { index, state, city, category };
  }

  // ── Public summaries (no ids beyond what the pages link to) ────────────────
  citySummary(city) {
    return {
      slug: city.slug,
      name: city.name,
      path: city.path,
      keys: city.keys,
      shopCount: city.shopCount,
      productCount: city.productCount,
      serviceCount: city.serviceCount,
      indexable: city.indexable,
      centroid: city.centroid,
    };
  }

  categoryLinks(city) {
    return city.categories.map((c) => ({
      value: c.value,
      slug: c.slug,
      shopCount: c.shopCount,
      path: c.hasPage ? `${city.path}/${c.slug}` : null,
    }));
  }

  async getIndexPage() {
    const index = await this.getIndex();
    return {
      indexable: index.states.some((s) => s.cities.some((c) => c.indexable)),
      states: index.states.map((s) => ({
        slug: s.slug,
        name: s.name,
        path: s.path,
        shopCount: s.shopCount,
        productCount: s.productCount,
        serviceCount: s.serviceCount,
        indexable: s.indexable,
        cities: s.cities.map((c) => this.citySummary(c)),
      })),
    };
  }

  async getStatePage(stateSlug) {
    const { index, state } = await this.resolve(stateSlug);
    // Categories across the state, with the cities that have a page for each.
    const categories = new Map();
    for (const city of state.cities) {
      for (const cat of city.categories) {
        const entry = categories.get(cat.value) || { value: cat.value, slug: cat.slug, shopCount: 0, cityPages: [] };
        entry.shopCount += cat.shopCount;
        if (cat.hasPage) entry.cityPages.push({ name: city.name, path: `${city.path}/${cat.slug}` });
        categories.set(cat.value, entry);
      }
    }
    return {
      state: { slug: state.slug, name: state.name, path: state.path, indexable: state.indexable },
      counts: { shops: state.shopCount, products: state.productCount, services: state.serviceCount, cities: state.cities.length },
      cities: state.cities.map((c) => this.citySummary(c)),
      categories: [...categories.values()].sort((a, b) => b.shopCount - a.shopCount),
      otherStates: index.states
        .filter((s) => s.slug !== state.slug)
        .slice(0, 12)
        .map((s) => ({ name: s.name, path: s.path, cityCount: s.cities.length })),
    };
  }

  async getCityPage(stateSlug, citySlug) {
    const { state, city } = await this.resolve(stateSlug, citySlug);
    return {
      state: { slug: state.slug, name: state.name, path: state.path },
      city: this.citySummary(city),
      counts: { shops: city.shopCount, products: city.productCount, services: city.serviceCount },
      categories: this.categoryLinks(city),
      nearby: city.nearby,
      otherCities: state.cities.filter((c) => c.slug !== city.slug).map((c) => ({ name: c.name, path: c.path })),
    };
  }

  async getCategoryPage(stateSlug, citySlug, categorySlug) {
    const { index, state, city, category } = await this.resolve(stateSlug, citySlug, categorySlug);
    const elsewhere = index.states.flatMap((s) =>
      s.cities
        .filter((c) => c.path !== city.path)
        .flatMap((c) => c.categories.filter((cat) => cat.value === category.value && cat.hasPage)
          .map((cat) => ({ name: c.name, stateName: s.name, path: `${c.path}/${cat.slug}`, shopCount: cat.shopCount }))));
    return {
      state: { slug: state.slug, name: state.name, path: state.path },
      city: this.citySummary(city),
      category: { value: category.value, slug: category.slug, shopCount: category.shopCount },
      // A category page is only created when it has enough shops, so it is indexable.
      indexable: true,
      otherCategories: this.categoryLinks(city).filter((c) => c.value !== category.value),
      sameCategoryElsewhere: elsewhere.slice(0, 8),
    };
  }

  // ── Paginated listings for a state, city or city + category ────────────────
  async getListings({ state: stateSlug, city: citySlug, category: categorySlug, type, page = 1, q = '' }) {
    const { state, city, category } = await this.resolve(stateSlug, citySlug, categorySlug);
    const cities = city ? [city] : state.cities;
    const shopIds = category ? category.shopIds : cities.flatMap((c) => c.shopIds);
    const serviceIds = category ? [] : cities.flatMap((c) => c.serviceIds);
    const skip = (page - 1) * LISTING_PAGE_SIZE;

    // Canonical city name per listing ("Pune", not the "PUNE" an owner typed).
    const cityNameOf = new Map(cities.flatMap((c) => [...c.shopIds, ...c.serviceIds].map((id) => [id, c.name])));

    if (type === 'shops') {
      const filter = { _id: { $in: toObjectIds(shopIds) }, status: SHOP_STATUS.APPROVED, isActive: true };
      const [items, total] = await Promise.all([
        Shop.find(filter).select(SHOP_FIELDS).sort({ name: 1, _id: 1 }).skip(skip).limit(LISTING_PAGE_SIZE).lean(),
        Shop.countDocuments(filter),
      ]);
      items.forEach((s) => { s.cityName = cityNameOf.get(String(s._id)) || s.address?.city; });
      return { type, items, total, page, pages: Math.ceil(total / LISTING_PAGE_SIZE) };
    }

    if (type === 'products') {
      const visibilityMatch = await productProjectionService.getPublicProductVisibilityMatch();
      const match = { isActive: true, shop: { $in: toObjectIds(shopIds) }, ...visibilityMatch };
      if (q) match.$text = { $search: q };
      const pipeline = [
        { $match: match },
        { $lookup: { from: 'inventories', localField: '_id', foreignField: 'product', as: 'inventory' } },
        { $unwind: { path: '$inventory', preserveNullAndEmptyArrays: true } },
        { $addFields: { availableQuantity: { $ifNull: ['$inventory.availableQuantity', 0] } } },
        { $addFields: { isInStock: { $gt: ['$availableQuantity', 0] } } },
        { $lookup: { from: 'shops', localField: 'shop', foreignField: '_id', as: 'shopDoc' } },
        {
          $project: {
            name: 1, price: 1, mrp: 1, images: { $slice: ['$images', 1] }, isInStock: 1, availableQuantity: 1,
            unit: 1, meta: { catalogCategoryName: 1 }, options: 1, createdAt: 1,
            shop: { _id: '$shop', name: { $arrayElemAt: ['$shopDoc.name', 0] } },
          },
        },
      ];
      const [items, countResult] = await Promise.all([
        Product.aggregate([...pipeline, { $sort: q ? { score: { $meta: 'textScore' } } : { createdAt: -1, _id: 1 } }, { $skip: skip }, { $limit: LISTING_PAGE_SIZE }]),
        Product.aggregate([{ $match: match }, { $count: 'total' }]),
      ]);
      const total = countResult[0]?.total || 0;
      return { type, items, total, page, pages: Math.ceil(total / LISTING_PAGE_SIZE) };
    }

    if (type === 'services') {
      const filter = {
        isActive: true,
        status: SERVICE_STATUS.APPROVED,
        $or: [{ shop: { $in: toObjectIds(shopIds) } }, { _id: { $in: toObjectIds(serviceIds) } }],
      };
      const [items, total] = await Promise.all([
        Service.find(filter)
          .select('name category categoryDetails serviceType basePrice discountPrice durationMinutes images shop address.city')
          .populate('shop', 'name')
          .sort({ name: 1, _id: 1 })
          .skip(skip)
          .limit(LISTING_PAGE_SIZE)
          .lean(),
        Service.countDocuments(filter),
      ]);
      return { type, items, total, page, pages: Math.ceil(total / LISTING_PAGE_SIZE) };
    }

    throw new AppError('Unknown listing type', 400);
  }

  /** Sitemap entries for every indexable location page. */
  async getSitemapEntries() {
    const index = await this.getIndex();
    const entries = [];
    const any = index.states.some((s) => s.cities.some((c) => c.indexable));
    if (any) entries.push({ path: '/locations', lastmod: null });
    for (const state of index.states) {
      if (state.indexable) entries.push({ path: state.path, lastmod: state.lastmod });
      for (const city of state.cities) {
        if (!city.indexable) continue;
        entries.push({ path: city.path, lastmod: city.lastmod });
        for (const cat of city.categories) {
          if (cat.hasPage) entries.push({ path: `${city.path}/${cat.slug}`, lastmod: city.lastmod });
        }
      }
    }
    return entries;
  }

  /** Audit numbers for scripts/location-report.js. */
  async getReport() {
    const index = await this.build();
    return index;
  }
}

export default new LocationService();
