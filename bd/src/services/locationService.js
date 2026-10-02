/**
 * Location pages (/locations, /locations/<state>, /locations/<state>/<city>,
 * /locations/<state>/<city>/<business-category>), built from the addresses
 * shops and services already store. There is no separate location table: the
 * source of truth is the approved, active shops (and approved services), so a
 * location exists exactly when something real is listed there.
 *
 * The hierarchy is India → state → city because those are the address fields
 * the data has (pincode is stored but has no locality names to build pages on).
 *
 * The index is rebuilt at most every CACHE_TTL_MS; page requests then query
 * only the shops/products/services they show.
 */
import mongoose from 'mongoose';
import Shop from '../models/Shop.js';
import Product from '../models/Product.js';
import Service from '../models/Service.js';
import productProjectionService from './projections/productProjectionService.js';
import { SHOP_STATUS, SERVICE_STATUS } from '../config/constants.js';
import {
  canonicalPlace,
  locationSlug,
  preferredName,
  categorySlug,
  locationPath,
  ALIAS_SLUGS,
} from '../utils/locationNames.js';
import { onListingsChanged } from '../utils/listingEvents.js';

export const LOCATION_RULES = {
  // A city page is indexed only when it lists enough real, distinct things not
  // to be a near-copy of other city pages: at least two businesses (shops and
  // services), or one shop with at least this many products.
  minListingsToIndex: 2,
  minProductsToIndex: 5,
  pageSize: 12,
  maxPage: 100,
  productsShown: 12,
  servicesShown: 8,
  relatedShown: 6,
};

const CACHE_TTL_MS = 10 * 60 * 1000;

// Public card fields only — no street address, pincode, contact details or
// owner data on location pages.
const SHOP_CARD_PROJECTION = {
  name: 1,
  'address.city': 1,
  'address.state': 1,
  businessCategory: 1,
  rating: 1,
  totalRatings: 1,
  isDeliveryAvailable: 1,
  images: { $slice: 1 },
};
const SERVICE_CARD_PROJECTION = {
  name: 1,
  basePrice: 1,
  discountPrice: 1,
  durationMinutes: 1,
  rating: 1,
  category: 1,
  shop: 1,
  images: { $slice: 1 },
};

const bump = (map, key) => map.set(key, (map.get(key) || 0) + 1);
const later = (a, b) => (!a || (b && b > a) ? b : a);

const roundCoord = (n) => Math.round(n * 100) / 100; // ~1 km; enough for "nearby"

const distanceKm = (a, b) => {
  if (!a || !b) return null;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

class LocationService {
  constructor() {
    this.cache = null;
    this.buildPromise = null;
    // A shop, product or service changed: drop the index so the next request
    // sees it (rather than waiting for CACHE_TTL_MS).
    onListingsChanged(() => this.invalidate());
  }

  invalidate() {
    this.cache = null;
    this.generation = (this.generation || 0) + 1;
  }

  async collect() {
    const shops = await Shop.find(
      { status: SHOP_STATUS.APPROVED, isActive: true },
      { name: 1, 'address.city': 1, 'address.state': 1, businessCategory: 1, 'location.coordinates': 1, updatedAt: 1 }
    ).lean();
    const shopIds = shops.map((s) => s._id);

    await productProjectionService.ensureBackfillCoverage();
    const visibilityMatch = await productProjectionService.getPublicProductVisibilityMatch();

    const [productRows, services] = await Promise.all([
      Product.aggregate([
        { $match: { isActive: true, shop: { $in: shopIds }, ...visibilityMatch } },
        { $group: { _id: '$shop', count: { $sum: 1 }, updatedAt: { $max: '$updatedAt' } } },
      ]),
      Service.find(
        {
          isActive: true,
          status: SERVICE_STATUS.APPROVED,
          $or: [{ shop: null }, { shop: { $in: shopIds } }],
        },
        { shop: 1, 'address.city': 1, 'address.state': 1, updatedAt: 1 }
      ).lean(),
    ]);
    const productsByShop = new Map(productRows.map((r) => [String(r._id), r]));

    const states = new Map();
    const cityOfShop = new Map();
    const skipped = { shopsWithoutCityOrState: 0, servicesWithoutLocation: 0 };

    // Canonical names: tidied and with official names applied, so stored
    // values like "bangalore " still land on Bengaluru (until
    // `npm run normalize-locations` rewrites them).
    const placeFor = (rawState, rawCity) => {
      const { state: stateName, city: cityName } = canonicalPlace(rawState, rawCity);
      const stateSlug = locationSlug(stateName);
      const citySlug = locationSlug(cityName);
      if (!stateSlug || !citySlug) return null;
      if (!states.has(stateSlug)) states.set(stateSlug, { slug: stateSlug, spellings: new Map(), cities: new Map() });
      const state = states.get(stateSlug);
      bump(state.spellings, stateName);
      if (!state.cities.has(citySlug)) {
        state.cities.set(citySlug, {
          slug: citySlug,
          stateSlug,
          spellings: new Map(),
          shopIds: [],
          serviceIds: [],
          productCount: 0,
          categories: new Map(),
          coords: { lat: 0, lng: 0, n: 0 },
          updatedAt: null,
        });
      }
      const city = state.cities.get(citySlug);
      bump(city.spellings, cityName);
      return city;
    };

    for (const shop of shops) {
      const city = placeFor(shop.address?.state, shop.address?.city);
      if (!city) { skipped.shopsWithoutCityOrState += 1; continue; }
      const id = String(shop._id);
      const products = productsByShop.get(id);
      cityOfShop.set(id, city);
      city.shopIds.push(id);
      city.productCount += products?.count || 0;
      city.updatedAt = later(later(city.updatedAt, shop.updatedAt), products?.updatedAt);
      if (shop.businessCategory) {
        if (!city.categories.has(shop.businessCategory)) {
          city.categories.set(shop.businessCategory, { value: shop.businessCategory, shopIds: [], productCount: 0, updatedAt: null });
        }
        const cat = city.categories.get(shop.businessCategory);
        cat.shopIds.push(id);
        cat.productCount += products?.count || 0;
        cat.updatedAt = later(later(cat.updatedAt, shop.updatedAt), products?.updatedAt);
      }
      const [lng, lat] = shop.location?.coordinates || [];
      if (Number.isFinite(lat) && Number.isFinite(lng) && (lat || lng)) {
        city.coords.lat += lat;
        city.coords.lng += lng;
        city.coords.n += 1;
      }
    }

    for (const service of services) {
      const city = service.shop
        ? cityOfShop.get(String(service.shop))
        : placeFor(service.address?.state, service.address?.city);
      if (!city) { skipped.servicesWithoutLocation += 1; continue; }
      city.serviceIds.push(String(service._id));
      city.updatedAt = later(city.updatedAt, service.updatedAt);
    }

    return this.finalize(states, skipped);
  }

  finalize(statesMap, skipped) {
    const rules = LOCATION_RULES;
    const variants = [];
    const states = [...statesMap.values()].map((state) => {
      const stateName = preferredName(state.spellings);
      if (state.spellings.size > 1) variants.push({ level: 'state', slug: state.slug, spellings: [...state.spellings.keys()] });

      const cities = [...state.cities.values()].map((city) => {
        const name = preferredName(city.spellings);
        if (city.spellings.size > 1) variants.push({ level: 'city', slug: `${state.slug}/${city.slug}`, spellings: [...city.spellings.keys()] });
        const listings = city.shopIds.length + city.serviceIds.length;
        const indexable = listings >= rules.minListingsToIndex
          || (city.shopIds.length >= 1 && city.productCount >= rules.minProductsToIndex);
        const categories = [...city.categories.values()]
          .map((cat) => ({
            value: cat.value,
            slug: categorySlug(cat.value),
            shopIds: cat.shopIds,
            shopCount: cat.shopIds.length,
            productCount: cat.productCount,
            updatedAt: cat.updatedAt,
            path: locationPath(state.slug, city.slug, cat.value),
          }))
          .sort((a, b) => b.shopCount - a.shopCount || b.productCount - a.productCount || a.value.localeCompare(b.value));
        // A category page that would just repeat the city page (only one
        // category there) or show too little is kept out of the index.
        categories.forEach((cat) => {
          cat.indexable = categories.length >= 2
            && (cat.shopCount >= rules.minListingsToIndex || cat.productCount >= rules.minProductsToIndex);
        });
        return {
          slug: city.slug,
          name,
          stateSlug: state.slug,
          stateName,
          path: locationPath(state.slug, city.slug),
          shopIds: city.shopIds,
          serviceIds: city.serviceIds,
          shopCount: city.shopIds.length,
          serviceCount: city.serviceIds.length,
          productCount: city.productCount,
          categories,
          centroid: city.coords.n
            ? { lat: roundCoord(city.coords.lat / city.coords.n), lng: roundCoord(city.coords.lng / city.coords.n) }
            : null,
          updatedAt: city.updatedAt,
          indexable,
        };
      }).sort((a, b) => (b.shopCount + b.serviceCount) - (a.shopCount + a.serviceCount) || a.name.localeCompare(b.name));

      const sum = (key) => cities.reduce((n, c) => n + c[key], 0);
      return {
        slug: state.slug,
        name: stateName,
        path: locationPath(state.slug),
        cities,
        shopCount: sum('shopCount'),
        serviceCount: sum('serviceCount'),
        productCount: sum('productCount'),
        updatedAt: cities.reduce((max, c) => later(max, c.updatedAt), null),
        // With a single city the state page would only repeat that city's page.
        indexable: cities.length >= 2 && cities.some((c) => c.indexable),
      };
    }).sort((a, b) => (b.shopCount + b.serviceCount) - (a.shopCount + a.serviceCount) || a.name.localeCompare(b.name));

    return { builtAt: Date.now(), states, variants, skipped };
  }

  async getIndex() {
    if (this.cache && Date.now() - this.cache.builtAt < CACHE_TTL_MS) return this.cache;
    if (!this.buildPromise) {
      const generation = this.generation || 0;
      this.buildPromise = this.collect()
        .then((index) => {
          if (generation === (this.generation || 0)) this.cache = index;
          return index;
        })
        .finally(() => { this.buildPromise = null; });
    }
    return this.buildPromise;
  }

  // ── Lookups ────────────────────────────────────────────────────────────
  // URL segments may use a former official name (/locations/karnataka/bangalore);
  // they resolve to the canonical place, whose `path` the page then redirects to.

  stateIn(index, stateSlug) {
    const slug = index.states.some((s) => s.slug === stateSlug) ? stateSlug : ALIAS_SLUGS.states.get(stateSlug);
    return index.states.find((s) => s.slug === slug) || null;
  }

  cityIn(state, citySlug) {
    if (!state) return null;
    return state.cities.find((c) => c.slug === citySlug)
      || state.cities.find((c) => c.slug === ALIAS_SLUGS.cities.get(`${state.slug}/${citySlug}`))
      || null;
  }

  async findState(stateSlug) {
    return this.stateIn(await this.getIndex(), stateSlug);
  }

  async findCity(stateSlug, citySlug) {
    const state = await this.findState(stateSlug);
    return this.cityIn(state, citySlug);
  }

  // ── Listing queries (only what a page shows) ───────────────────────────

  async shopsPage(shopIds, page) {
    const { pageSize } = LOCATION_RULES;
    const shops = await Shop.find({ _id: { $in: shopIds } }, SHOP_CARD_PROJECTION)
      .sort({ rating: -1, totalRatings: -1, name: 1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean();
    for (const shop of shops) {
      if (shop.address) Object.assign(shop.address, canonicalPlace(shop.address.state, shop.address.city));
    }
    return {
      shops,
      pagination: { page, limit: pageSize, total: shopIds.length, pages: Math.max(1, Math.ceil(shopIds.length / pageSize)) },
    };
  }

  async productsFor(shopIds, shopNames) {
    if (!shopIds.length) return [];
    const visibilityMatch = await productProjectionService.getPublicProductVisibilityMatch();
    const products = await Product.aggregate([
      { $match: { isActive: true, shop: { $in: shopIds.map((id) => new mongoose.Types.ObjectId(id)) }, ...visibilityMatch } },
      { $sort: { updatedAt: -1 } },
      { $limit: LOCATION_RULES.productsShown },
      { $lookup: { from: 'inventories', localField: '_id', foreignField: 'product', as: 'inventory' } },
      {
        $project: {
          name: 1,
          price: 1,
          mrp: 1,
          unit: 1,
          shop: 1,
          images: { $slice: ['$images', 1] },
          isInStock: { $gt: [{ $ifNull: [{ $first: '$inventory.availableQuantity' }, 0] }, 0] },
        },
      },
    ]);
    return products.map((p) => ({ ...p, shopDetails: { _id: p.shop, name: shopNames.get(String(p.shop)) || null } }));
  }

  async servicesFor(serviceIds) {
    if (!serviceIds.length) return [];
    return Service.find({ _id: { $in: serviceIds } }, SERVICE_CARD_PROJECTION)
      .sort({ rating: -1, name: 1 })
      .limit(LOCATION_RULES.servicesShown)
      .lean();
  }

  async shopNames(shopIds) {
    const rows = await Shop.find({ _id: { $in: shopIds } }, { name: 1 }).lean();
    return new Map(rows.map((s) => [String(s._id), s.name]));
  }

  nearbyCities(index, city, { withCategory } = {}) {
    const all = index.states.flatMap((s) => s.cities);
    return all
      .filter((c) => c !== city && (!withCategory || c.categories.some((cat) => cat.value === withCategory)))
      .map((c) => ({ c, d: distanceKm(city.centroid, c.centroid) }))
      .sort((a, b) => (a.d ?? Infinity) - (b.d ?? Infinity) || (b.c.shopCount - a.c.shopCount))
      .slice(0, LOCATION_RULES.relatedShown)
      .map(({ c, d }) => ({
        name: c.name,
        stateName: c.stateName,
        path: withCategory ? locationPath(c.stateSlug, c.slug, withCategory) : c.path,
        distanceKm: d == null ? null : Math.round(d),
        shopCount: c.shopCount,
      }));
  }

  // ── Page payloads ──────────────────────────────────────────────────────

  summarizeCity(city) {
    return {
      slug: city.slug,
      name: city.name,
      path: city.path,
      shopCount: city.shopCount,
      serviceCount: city.serviceCount,
      productCount: city.productCount,
      categoryCount: city.categories.length,
      centroid: city.centroid,
      indexable: city.indexable,
    };
  }

  summarizeCategories(categories) {
    return categories.map(({ value, slug, shopCount, productCount, path, indexable }) => ({
      value, slug, shopCount, productCount, path, indexable,
    }));
  }

  async getOverview() {
    const index = await this.getIndex();
    return {
      indexable: index.states.length > 0,
      states: index.states.map((s) => ({
        slug: s.slug,
        name: s.name,
        path: s.path,
        shopCount: s.shopCount,
        serviceCount: s.serviceCount,
        productCount: s.productCount,
        indexable: s.indexable,
        cities: s.cities.map((c) => this.summarizeCity(c)),
      })),
    };
  }

  async getStatePage(stateSlug, page) {
    const index = await this.getIndex();
    const state = this.stateIn(index, stateSlug);
    if (!state) return null;
    const shopIds = state.cities.flatMap((c) => c.shopIds);
    const serviceIds = state.cities.flatMap((c) => c.serviceIds);
    const categoryTotals = new Map();
    for (const city of state.cities) {
      for (const cat of city.categories) {
        const t = categoryTotals.get(cat.value) || { value: cat.value, slug: cat.slug, shopCount: 0, productCount: 0, cities: [] };
        t.shopCount += cat.shopCount;
        t.productCount += cat.productCount;
        t.cities.push({ name: city.name, path: cat.path });
        categoryTotals.set(cat.value, t);
      }
    }
    const [shopsResult, names, services] = await Promise.all([
      this.shopsPage(shopIds, page),
      this.shopNames(shopIds),
      this.servicesFor(serviceIds),
    ]);
    return {
      level: 'state',
      state: { slug: state.slug, name: state.name, path: state.path },
      indexable: state.indexable && page === 1,
      counts: { shops: state.shopCount, services: state.serviceCount, products: state.productCount, cities: state.cities.length },
      cities: state.cities.map((c) => this.summarizeCity(c)),
      categories: [...categoryTotals.values()].sort((a, b) => b.shopCount - a.shopCount || a.value.localeCompare(b.value)),
      ...shopsResult,
      products: await this.productsFor(shopIds, names),
      services,
      otherStates: index.states.filter((s) => s !== state).slice(0, LOCATION_RULES.relatedShown)
        .map((s) => ({ name: s.name, path: s.path, shopCount: s.shopCount })),
      updatedAt: state.updatedAt,
    };
  }

  async getCityPage(stateSlug, citySlug, page) {
    const index = await this.getIndex();
    const state = this.stateIn(index, stateSlug);
    const city = this.cityIn(state, citySlug);
    if (!city) return null;
    const [shopsResult, names, services] = await Promise.all([
      this.shopsPage(city.shopIds, page),
      this.shopNames(city.shopIds),
      this.servicesFor(city.serviceIds),
    ]);
    return {
      level: 'city',
      state: { slug: state.slug, name: state.name, path: state.path },
      city: this.summarizeCity(city),
      indexable: city.indexable && page === 1,
      counts: { shops: city.shopCount, services: city.serviceCount, products: city.productCount, categories: city.categories.length },
      categories: this.summarizeCategories(city.categories),
      ...shopsResult,
      products: await this.productsFor(city.shopIds, names),
      services,
      nearbyCities: this.nearbyCities(index, city),
      updatedAt: city.updatedAt,
    };
  }

  async getCategoryPage(stateSlug, citySlug, catSlug, page) {
    const index = await this.getIndex();
    const state = this.stateIn(index, stateSlug);
    const city = this.cityIn(state, citySlug);
    const category = city?.categories.find((c) => c.slug === catSlug);
    if (!category) return null;
    const [shopsResult, names] = await Promise.all([
      this.shopsPage(category.shopIds, page),
      this.shopNames(category.shopIds),
    ]);
    return {
      level: 'category',
      state: { slug: state.slug, name: state.name, path: state.path },
      city: this.summarizeCity(city),
      category: { value: category.value, slug: category.slug, path: category.path },
      indexable: category.indexable && page === 1,
      counts: { shops: category.shopCount, products: category.productCount },
      ...shopsResult,
      products: await this.productsFor(category.shopIds, names),
      relatedCategories: this.summarizeCategories(city.categories.filter((c) => c !== category)),
      otherCities: this.nearbyCities(index, city, { withCategory: category.value }),
      updatedAt: category.updatedAt,
    };
  }

  /** Sitemap entries for every indexable location page. */
  async sitemapEntries() {
    const index = await this.getIndex();
    if (!index.states.length) return [];
    const entries = [{ path: '/locations', updatedAt: index.states.reduce((m, s) => later(m, s.updatedAt), null) }];
    for (const state of index.states) {
      if (state.indexable) entries.push({ path: state.path, updatedAt: state.updatedAt });
      for (const city of state.cities) {
        if (city.indexable) entries.push({ path: city.path, updatedAt: city.updatedAt });
        for (const cat of city.categories) {
          if (cat.indexable) entries.push({ path: cat.path, updatedAt: cat.updatedAt });
        }
      }
    }
    return entries;
  }

  /** For the admin Content Health report and the location audit. */
  async getAudit() {
    const index = await this.getIndex();
    const cities = index.states.flatMap((s) => s.cities);
    const categoryPages = cities.flatMap((c) => c.categories);
    return {
      states: index.states.length,
      cities: cities.length,
      categoryPages: categoryPages.length,
      indexable: {
        states: index.states.filter((s) => s.indexable).length,
        cities: cities.filter((c) => c.indexable).length,
        categoryPages: categoryPages.filter((c) => c.indexable).length,
      },
      variants: index.variants,
      skipped: index.skipped,
      rules: LOCATION_RULES,
    };
  }
}

export default new LocationService();
