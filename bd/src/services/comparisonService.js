/**
 * Side-by-side comparisons of real, publicly visible products, services and
 * shops (GET /api/v1/compare/...).
 *
 * Products are compared as catalog products (MasterProduct), not as one shop's
 * listing: the same product is sold by many shops, and the comparison is about
 * the product. Its price is the range across the shops that list it. A
 * catalog product counts as visible only while at least one approved, active
 * shop lists it publicly; nothing else about it is shown anywhere on the site.
 *
 * Every value returned comes from stored data. A missing value is left out
 * (the page shows "Not specified"); nothing is inferred, scored or ranked.
 */
import mongoose from 'mongoose';
import MasterProduct from '../models/catalog/MasterProduct.js';
import ProductVariant from '../models/catalog/ProductVariant.js';
import Brand from '../models/catalog/Brand.js';
import CatalogCategory from '../models/catalog/CatalogCategory.js';
import CatalogSubcategory from '../models/catalog/CatalogSubcategory.js';
import ProductType from '../models/catalog/ProductType.js';
import ShopInventory from '../models/inventory/ShopInventory.js';
import Product from '../models/Product.js';
import Service from '../models/Service.js';
import ServiceCategory from '../models/ServiceCategory.js';
import Shop from '../models/Shop.js';
import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';
import { onListingsChanged } from '../utils/listingEvents.js';
import productProjectionService from './projections/productProjectionService.js';
import { SERVICE_STATUS, SHOP_STATUS } from '../config/constants.js';
import {
  COMPARISON_MAX_ITEMS,
  COMPARISON_MIN_ITEMS,
  COMPARISON_SEGMENT_MAX_LENGTH,
  COMPARISON_SEPARATOR,
  COMPARISON_TYPES,
  INDEXABLE_PRODUCTS_PER_SUBCATEGORY,
  RELATED_COMPARISONS_LIMIT,
} from '../config/comparison.js';
import {
  attributeRows,
  canonicalComparisonSegment,
  comparisonCandidateKeys,
  comparisonSegmentReadings,
  isObjectIdString,
  isValidComparisonSegment,
  mergeListingOptions,
  priceRange,
  topPairsPerGroup,
} from '../utils/comparison.js';

const ELIGIBLE_TTL_MS = 60 * 60 * 1000;

const toObjectIds = (ids) => ids.filter(isObjectIdString).map((id) => new mongoose.Types.ObjectId(id));

const comparisonPath = (type, segment) => `/compare/${type}/${segment}`;

const notAvailable = () =>
  new AppError('These items are not available for comparison.', 404);

const tooFew = () =>
  new AppError(`Select at least ${COMPARISON_MIN_ITEMS} different items to compare.`, 400);

// Public shop fields only. Contact details, KYC and payout data never leave here.
const PUBLIC_SHOP_FIELDS =
  'name businessCategory businessType address.city address.state images rating totalRatings ' +
  'isDeliveryAvailable deliveryRadius deliveryCharge minOrderAmount isHomeServiceAvailable ' +
  'businessHours verifiedAt';

class ComparisonService {
  constructor() {
    this.eligible = null; // { builtAt, pairs, bySegment, byProduct, byGroup }
    this.eligiblePromise = null;
    // Drop the indexable set when listings change; it rebuilds on next use.
    onListingsChanged(() => {
      this.eligible = null;
    });
  }

  /** IDs of shops a visitor can open. */
  async visibleShopIds(shopIds) {
    const shops = await Shop.find({
      _id: { $in: shopIds },
      status: SHOP_STATUS.APPROVED,
      isActive: true,
    })
      .select('_id')
      .lean();
    return new Set(shops.map((s) => String(s._id)));
  }

  /**
   * Validates the URL parts and returns the comparison.
   * @param {string} type     products | services | shops
   * @param {string} segment  "<a>-vs-<b>[-vs-<c>...]"
   */
  async compare(type, segment) {
    if (!COMPARISON_TYPES.includes(type)) throw new AppError('Unknown comparison type.', 404);
    if (!isValidComparisonSegment(segment, COMPARISON_SEGMENT_MAX_LENGTH)) {
      throw new AppError('Invalid comparison URL.', 400);
    }
    if (type === 'products') return this.compareProducts(segment);
    if (type === 'services') return this.compareServices(segment);
    return this.compareShops(segment);
  }

  /* ── Products ────────────────────────────────────────────────────────── */

  /**
   * Reads the segment as catalog product slugs, catalog product ids or
   * storefront listing ids (what the "Compare" button on a product card
   * sends), and returns the catalog products it names, in segment order.
   */
  async resolveProductKeys(segment) {
    const readings = comparisonSegmentReadings(segment);
    if (!readings.length) throw tooFew();
    const candidates = comparisonCandidateKeys(readings);
    const ids = toObjectIds(candidates);

    const [bySlug, byId, listings] = await Promise.all([
      MasterProduct.find({ slug: { $in: candidates }, isActive: true }).select('_id slug').lean(),
      ids.length
        ? MasterProduct.find({ _id: { $in: ids }, isActive: true }).select('_id slug').lean()
        : [],
      ids.length
        ? Product.find({ _id: { $in: ids } }).select('_id meta.masterProductId').lean()
        : [],
    ]);

    const masterByKey = new Map();
    bySlug.forEach((m) => masterByKey.set(m.slug, String(m._id)));
    byId.forEach((m) => masterByKey.set(String(m._id), String(m._id)));
    listings.forEach((l) => {
      const masterId = l.meta?.masterProductId;
      if (masterId && !masterByKey.has(String(l._id))) masterByKey.set(String(l._id), String(masterId));
    });

    // The first reading whose every key names a catalog product.
    const reading = readings.find((keys) => keys.every((key) => masterByKey.has(key)));
    if (!reading) throw notAvailable();
    return [...new Set(reading.map((key) => masterByKey.get(key)))];
  }

  async compareProducts(segment) {
    const masterIds = await this.resolveProductKeys(segment);
    if (masterIds.length < COMPARISON_MIN_ITEMS) throw tooFew();
    if (masterIds.length > COMPARISON_MAX_ITEMS) throw new AppError('Too many items to compare.', 400);
    const objectIds = toObjectIds(masterIds);

    const masters = await MasterProduct.find({ _id: { $in: objectIds }, isActive: true })
      .select('productName slug categoryId subcategoryId productTypeId brandId attributes productImage unit pricing updatedAt')
      .lean();

    // Publicly visible listings of these products, in approved, active shops.
    await productProjectionService.ensureBackfillCoverage();
    const [visibilityMatch, inventoryRows] = await Promise.all([
      productProjectionService.getPublicProductVisibilityMatch(),
      ShopInventory.find({ masterProductId: { $in: objectIds }, isActive: true, availabilityStatus: 'available' })
        .select('_id shopId')
        .lean(),
    ]);
    const shopIdSet = await this.visibleShopIds([...new Set(inventoryRows.map((r) => String(r.shopId)))]);
    const listings = inventoryRows.length
      ? await Product.find({
        _id: { $in: inventoryRows.filter((r) => shopIdSet.has(String(r.shopId))).map((r) => r._id) },
        isActive: true,
        ...visibilityMatch,
      })
        .select('_id shop price images options meta.masterProductId')
        .lean()
      : [];

    const listingsByMaster = new Map();
    for (const listing of listings) {
      const key = String(listing.meta?.masterProductId);
      if (!listingsByMaster.has(key)) listingsByMaster.set(key, []);
      listingsByMaster.get(key).push(listing);
    }

    // Keep segment order; drop products no shop lists any more.
    const visibleMasters = masterIds
      .map((id) => masters.find((m) => String(m._id) === id))
      .filter((m) => m && listingsByMaster.has(String(m._id)));
    const unavailableCount = masterIds.length - visibleMasters.length;
    if (visibleMasters.length < COMPARISON_MIN_ITEMS) throw notAvailable();

    const pick = (field) => [...new Set(visibleMasters.map((m) => m[field]).filter(Boolean).map(String))];
    const [brands, categories, subcategories, productTypes, variants] = await Promise.all([
      Brand.find({ _id: { $in: toObjectIds(pick('brandId')) } }).select('name').lean(),
      CatalogCategory.find({ _id: { $in: toObjectIds(pick('categoryId')) } }).select('name slug').lean(),
      CatalogSubcategory.find({ _id: { $in: toObjectIds(pick('subcategoryId')) } }).select('name slug categoryId').lean(),
      ProductType.find({ _id: { $in: toObjectIds(pick('productTypeId')) } }).select('name').lean(),
      ProductVariant.find({ masterProductId: { $in: visibleMasters.map((m) => m._id) }, isActive: true })
        .select('masterProductId variantName')
        .sort({ variantName: 1 })
        .lean(),
    ]);
    const nameOf = (list, id) => list.find((d) => String(d._id) === String(id)) || null;

    const items = visibleMasters.map((master) => {
      const own = listingsByMaster.get(String(master._id));
      const category = nameOf(categories, master.categoryId);
      const subcategory = nameOf(subcategories, master.subcategoryId);
      const firstListingImage = own.find((l) => l.images?.length)?.images?.[0]?.url || null;
      return {
        key: master.slug,
        id: String(master._id),
        name: master.productName,
        image: master.productImage?.primaryUrl || firstListingImage,
        // A listing page for this product: the cheapest one.
        href: `/products/${own.slice().sort((a, b) => a.price - b.price)[0]._id}`,
        brand: nameOf(brands, master.brandId)?.name || null,
        category: category ? { name: category.name, slug: category.slug } : null,
        subcategory: subcategory ? { id: String(subcategory._id), name: subcategory.name, slug: subcategory.slug } : null,
        productType: nameOf(productTypes, master.productTypeId)?.name || null,
        unit: master.unit?.label || null,
        mrp: Number.isFinite(master.pricing?.mrp) ? master.pricing.mrp : null,
        price: priceRange(own),
        shopCount: new Set(own.map((l) => String(l.shop))).size,
        variants: variants.filter((v) => String(v.masterProductId) === String(master._id)).map((v) => v.variantName),
        options: mergeListingOptions(own),
        attributes: attributeRows(master.attributes),
        updatedAt: master.updatedAt,
      };
    });

    const segmentOut = canonicalComparisonSegment(items.map((i) => i.key));
    const eligible = await this.getEligible();
    const subcategoryIds = new Set(items.map((i) => i.subcategory?.id || null));

    return {
      type: 'products',
      canonicalPath: comparisonPath('products', segmentOut),
      indexable: unavailableCount === 0 && eligible.bySegment.has(segmentOut),
      unavailableCount,
      context: {
        sameSubcategory: subcategoryIds.size === 1 && !subcategoryIds.has(null),
        subcategory: subcategoryIds.size === 1 ? items[0].subcategory : null,
        category: new Set(items.map((i) => i.category?.slug)).size === 1 ? items[0].category : null,
      },
      items,
      related: this.relatedFrom(
        eligible,
        items.map((i) => i.id),
        items.map((i) => i.subcategory?.id).filter(Boolean),
        segmentOut
      ),
    };
  }

  /* ── Services ────────────────────────────────────────────────────────── */

  async compareServices(segment) {
    const ids = this.idKeys(segment);
    const services = await Service.find({
      _id: { $in: toObjectIds(ids) },
      isActive: true,
      status: SERVICE_STATUS.APPROVED,
    })
      .select('name category serviceType durationMinutes basePrice discountPrice images rating totalRatings totalBookings shop address.city updatedAt')
      .lean();

    const shopIdSet = await this.visibleShopIds(services.filter((s) => s.shop).map((s) => s.shop));
    const visible = ids
      .map((id) => services.find((s) => String(s._id) === id))
      .filter((s) => s && (!s.shop || shopIdSet.has(String(s.shop))));
    if (visible.length < COMPARISON_MIN_ITEMS) throw notAvailable();

    const [shops, categories] = await Promise.all([
      Shop.find({ _id: { $in: visible.filter((s) => s.shop).map((s) => s.shop) } }).select('name address.city').lean(),
      ServiceCategory.find({ slug: { $in: [...new Set(visible.map((s) => s.category).filter(Boolean))] } })
        .select('name slug')
        .lean(),
    ]);

    const items = visible.map((service) => {
      const shop = shops.find((s) => String(s._id) === String(service.shop)) || null;
      const discounted = Number.isFinite(service.discountPrice) && service.discountPrice > 0
        && service.discountPrice < service.basePrice;
      return {
        key: String(service._id),
        id: String(service._id),
        name: service.name,
        image: service.images?.[0]?.url || null,
        href: `/services/${service._id}`,
        category: categories.find((c) => c.slug === service.category)?.name || null,
        provider: shop ? { name: shop.name, href: `/shops/${shop._id}` } : null,
        serviceType: service.serviceType || null,
        durationMinutes: service.durationMinutes ?? null,
        price: discounted ? service.discountPrice : service.basePrice ?? null,
        regularPrice: discounted ? service.basePrice : null,
        rating: service.totalRatings > 0 ? { value: service.rating, count: service.totalRatings } : null,
        totalBookings: service.totalBookings > 0 ? service.totalBookings : null,
        city: shop?.address?.city || service.address?.city || null,
        updatedAt: service.updatedAt,
      };
    });

    return this.idComparison('services', items, ids.length - visible.length);
  }

  /* ── Shops ───────────────────────────────────────────────────────────── */

  async compareShops(segment) {
    const ids = this.idKeys(segment);
    const shops = await Shop.find({
      _id: { $in: toObjectIds(ids) },
      status: SHOP_STATUS.APPROVED,
      isActive: true,
    })
      .select(`${PUBLIC_SHOP_FIELDS} updatedAt`)
      .lean();
    const visible = ids.map((id) => shops.find((s) => String(s._id) === id)).filter(Boolean);
    if (visible.length < COMPARISON_MIN_ITEMS) throw notAvailable();

    // What each shop lists publicly, counted the same way its own page lists it.
    await productProjectionService.ensureBackfillCoverage();
    const visibilityMatch = await productProjectionService.getPublicProductVisibilityMatch();
    const shopObjectIds = visible.map((s) => s._id);
    const [productCounts, serviceCounts] = await Promise.all([
      Product.aggregate([
        { $match: { shop: { $in: shopObjectIds }, isActive: true, ...visibilityMatch } },
        { $group: { _id: '$shop', count: { $sum: 1 } } },
      ]),
      Service.aggregate([
        { $match: { shop: { $in: shopObjectIds }, isActive: true, status: SERVICE_STATUS.APPROVED } },
        { $group: { _id: '$shop', count: { $sum: 1 } } },
      ]),
    ]);
    const countFor = (rows, id) => rows.find((r) => String(r._id) === String(id))?.count || 0;

    const items = visible.map((shop) => ({
      key: String(shop._id),
      id: String(shop._id),
      name: shop.name,
      image: shop.images?.[0]?.url || null,
      href: `/shops/${shop._id}`,
      businessCategory: shop.businessCategory || null,
      businessType: shop.businessType || null,
      city: shop.address?.city || null,
      state: shop.address?.state || null,
      rating: shop.totalRatings > 0 ? { value: shop.rating, count: shop.totalRatings } : null,
      isDeliveryAvailable: Boolean(shop.isDeliveryAvailable),
      deliveryRadius: shop.isDeliveryAvailable && Number.isFinite(shop.deliveryRadius) ? shop.deliveryRadius : null,
      deliveryCharge: shop.isDeliveryAvailable && Number.isFinite(shop.deliveryCharge) ? shop.deliveryCharge : null,
      minOrderAmount: Number.isFinite(shop.minOrderAmount) && shop.minOrderAmount > 0 ? shop.minOrderAmount : null,
      isHomeServiceAvailable: Boolean(shop.isHomeServiceAvailable),
      businessHours: shop.businessHours || null,
      productCount: countFor(productCounts, shop._id),
      serviceCount: countFor(serviceCounts, shop._id),
      verifiedAt: shop.verifiedAt || null,
      updatedAt: shop.updatedAt,
    }));

    return this.idComparison('shops', items, ids.length - visible.length);
  }

  /* ── Shared ──────────────────────────────────────────────────────────── */

  /** Services and shops have no slugs: their keys are ids, as on their own pages. */
  idKeys(segment) {
    const keys = segment.split(COMPARISON_SEPARATOR);
    if (!keys.every(isObjectIdString)) throw new AppError('Invalid comparison URL.', 400);
    const unique = [...new Set(keys)];
    if (unique.length < COMPARISON_MIN_ITEMS) throw tooFew();
    if (unique.length > COMPARISON_MAX_ITEMS) throw new AppError('Too many items to compare.', 400);
    return unique;
  }

  /**
   * Service and shop comparisons are made by visitors from ids, so they are
   * never indexed and get no related links (which would multiply them).
   */
  idComparison(type, items, unavailableCount) {
    const cities = new Set(items.map((i) => i.city).filter(Boolean));
    return {
      type,
      canonicalPath: comparisonPath(type, canonicalComparisonSegment(items.map((i) => i.key))),
      indexable: false,
      unavailableCount,
      context: { city: cities.size === 1 && items.every((i) => i.city) ? [...cities][0] : null },
      items,
      related: [],
    };
  }

  /* ── Indexable product comparisons ───────────────────────────────────── */

  /**
   * The bounded set of product comparisons search engines may index (see
   * INDEXABLE_PRODUCTS_PER_SUBCATEGORY), built from the same visibility rules
   * as the sitemap. Cached for an hour and dropped whenever listings change.
   */
  async getEligible() {
    if (this.eligible && Date.now() - this.eligible.builtAt < ELIGIBLE_TTL_MS) return this.eligible;
    if (!this.eligiblePromise) {
      this.eligiblePromise = this.buildEligible()
        .then((eligible) => {
          this.eligible = eligible;
          return eligible;
        })
        .catch((error) => {
          logger.error(`Could not build indexable comparisons: ${error.message}`);
          return { builtAt: 0, pairs: [], bySegment: new Map(), byProduct: new Map(), byGroup: new Map() };
        })
        .finally(() => {
          this.eligiblePromise = null;
        });
    }
    return this.eligiblePromise;
  }

  async buildEligible() {
    const shops = await Shop.find({ status: SHOP_STATUS.APPROVED, isActive: true }).select('_id').lean();
    await productProjectionService.ensureBackfillCoverage();
    const visibilityMatch = await productProjectionService.getPublicProductVisibilityMatch();

    // How many shops list each catalog product, per subcategory.
    const rows = await Product.aggregate([
      {
        $match: {
          isActive: true,
          shop: { $in: shops.map((s) => s._id) },
          ...visibilityMatch,
          'meta.masterProductId': { $ne: null },
          'meta.catalogSubcategoryId': { $ne: null },
        },
      },
      {
        $group: {
          _id: { master: '$meta.masterProductId', subcategory: '$meta.catalogSubcategoryId' },
          shops: { $addToSet: '$shop' },
          updatedAt: { $max: '$updatedAt' },
        },
      },
      { $project: { shopCount: { $size: '$shops' }, updatedAt: 1 } },
    ]);

    const masters = await MasterProduct.find({
      _id: { $in: [...new Set(rows.map((r) => String(r._id.master)))].map((id) => new mongoose.Types.ObjectId(id)) },
      isActive: true,
    })
      .select('_id slug productName')
      .lean();
    const masterById = new Map(masters.map((m) => [String(m._id), m]));

    const updatedById = new Map();
    const candidates = rows
      .filter((r) => masterById.has(String(r._id.master)))
      .map((r) => {
        const id = String(r._id.master);
        const prev = updatedById.get(id);
        if (!prev || r.updatedAt > prev) updatedById.set(id, r.updatedAt);
        return { group: String(r._id.subcategory), id, weight: r.shopCount, name: masterById.get(id).productName };
      });

    const pairs = topPairsPerGroup(candidates, INDEXABLE_PRODUCTS_PER_SUBCATEGORY).map(({ group, ids }) => {
      const [a, b] = ids.map((id) => masterById.get(id));
      const segment = canonicalComparisonSegment([a.slug, b.slug]);
      const updated = [updatedById.get(ids[0]), updatedById.get(ids[1])].filter(Boolean).sort().pop() || null;
      return {
        segment,
        path: comparisonPath('products', segment),
        ids,
        names: [a.productName, b.productName],
        group,
        updatedAt: updated,
      };
    });

    const index = (keyOf) => {
      const map = new Map();
      for (const pair of pairs) {
        for (const key of [].concat(keyOf(pair))) {
          if (!map.has(key)) map.set(key, []);
          map.get(key).push(pair);
        }
      }
      return map;
    };

    return {
      builtAt: Date.now(),
      pairs,
      bySegment: new Map(pairs.map((p) => [p.segment, p])),
      byProduct: index((p) => p.ids),
      byGroup: index((p) => p.group),
    };
  }

  /** Other indexable comparisons sharing a product or subcategory with this one. */
  relatedFrom(eligible, productIds, subcategoryIds, excludeSegment) {
    const seen = new Set([excludeSegment]);
    const out = [];
    const add = (pair) => {
      if (out.length >= RELATED_COMPARISONS_LIMIT || seen.has(pair.segment)) return;
      seen.add(pair.segment);
      out.push({ path: pair.path, names: pair.names });
    };
    productIds.forEach((id) => (eligible.byProduct.get(id) || []).forEach(add));
    new Set(subcategoryIds).forEach((group) => (eligible.byGroup.get(group) || []).forEach(add));
    return out;
  }

  /**
   * Indexable comparisons for internal links: those including a catalog
   * product (product pages) or within a subcategory (category pages).
   */
  async popular({ productId, subcategoryId, limit = RELATED_COMPARISONS_LIMIT }) {
    const eligible = await this.getEligible();
    const cap = Math.min(Math.max(Number(limit) || RELATED_COMPARISONS_LIMIT, 1), RELATED_COMPARISONS_LIMIT);

    let masterId = null;
    if (productId) {
      // A storefront listing id or a catalog product id.
      const listing = await Product.findById(productId).select('meta.masterProductId').lean();
      masterId = String(listing?.meta?.masterProductId || productId);
    }
    const source = masterId
      ? eligible.byProduct.get(masterId) || []
      : eligible.byGroup.get(String(subcategoryId)) || [];
    return source.slice(0, cap).map((p) => ({ path: p.path, names: p.names }));
  }

  /** Sitemap entries: only the indexable set. */
  async sitemapEntries() {
    const eligible = await this.getEligible();
    return eligible.pairs.map((p) => ({ path: p.path, updatedAt: p.updatedAt }));
  }
}

export default new ComparisonService();
