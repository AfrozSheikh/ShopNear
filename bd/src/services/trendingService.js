/**
 * TrendingService
 *
 * Scalable trending score engine — no Redis dependency.
 *
 * Architecture:
 *   1. Background job runs every 15 min (configurable via TRENDING_INTERVAL_MIN env).
 *   2. Full MongoDB aggregation pipeline produces time-decayed, multi-signal
 *      scores and bulk-upserts into the ProductTrendScore collection.
 *   3. API reads hit pre-computed, indexed scores — O(log n) with no live joins.
 *   4. Node.js in-memory TTL cache absorbs burst traffic between compute cycles.
 *
 * Scoring Algorithm — Hacker News gravity model adapted for e-commerce:
 *
 *   rawSignal = (ordersLast1h  × 50)
 *             + (ordersLast24h × 20)
 *             + (ordersLast7d  ×  5)
 *             + (ordersLast30d ×  1)
 *             + (revenue7d     × 0.001)
 *             + (shopRating    × 10)
 *
 *   timeDecay = hoursSinceLastOrder + 2     ← "+2" prevents div-by-zero for brand-new orders
 *
 *   globalScore = rawSignal / (timeDecay ^ GRAVITY)
 *
 * Where GRAVITY = 1.8  (steeper than HN's 1.5 — e-commerce recency matters more)
 */

import Order from '../models/Order.js';
import ProductTrendScore from '../models/ProductTrendScore.js';
import Shop from '../models/Shop.js';
import logger from '../utils/logger.js';
import productProjectionService from './projections/productProjectionService.js';

// ── Constants ─────────────────────────────────────────────────────────────────
const GRAVITY          = 1.8;
const COMPUTE_INTERVAL = (parseInt(process.env.TRENDING_INTERVAL_MIN) || 15) * 60 * 1000;
const AREA_CACHE_TTL   = 5  * 60;   // seconds
const GLOBAL_CACHE_TTL = 10 * 60;  // seconds

// Signal weights
const W = {
  ordersLast1h:  50,
  ordersLast24h: 20,
  ordersLast7d:   5,
  ordersLast30d:  1,
  revenue7d:   0.001,
  shopRating:    10,
};

// ── In-Memory TTL Cache ───────────────────────────────────────────────────────
class MemoryCache {
  constructor() { this._store = new Map(); }

  get(key) {
    const e = this._store.get(key);
    if (!e) return null;
    if (Date.now() > e.exp) { this._store.delete(key); return null; }
    return e.val;
  }

  set(key, val, ttlSec = 300) {
    this._store.set(key, { val, exp: Date.now() + ttlSec * 1000 });
  }

  flush() { this._store.clear(); }
}

const cache = new MemoryCache();

// ── Service ───────────────────────────────────────────────────────────────────
class TrendingService {
  constructor() {
    this._jobTimer = null;
  }

  async _filterVisibleTrendDocs(docs = [], limit = 4) {
    if (!Array.isArray(docs) || docs.length === 0) {
      return [];
    }

    const [visibleProductIds, activeShops] = await Promise.all([
      productProjectionService.getVisiblePublicProductIds(
        docs.map((doc) => doc.product || doc.productId)
      ),
      Shop.find({
        _id: {
          $in: docs.map((doc) => doc.shop || doc.shopId).filter(Boolean),
        },
        status: 'approved',
        isActive: true,
      })
        .select('_id')
        .lean(),
    ]);

    const activeShopIds = new Set(activeShops.map((shop) => String(shop._id)));

    return docs
      .filter((doc) => {
        const productId = String(doc.product || doc.productId || '');
        const shopId = String(doc.shop || doc.shopId || '');
        return (
          visibleProductIds.has(productId) &&
          activeShopIds.has(shopId)
        );
      })
      .slice(0, limit);
  }

  _mergeTrendDocs(primaryDocs = [], fallbackDocs = [], limit = 4) {
    const merged = [];
    const seen = new Set();

    for (const doc of [...primaryDocs, ...fallbackDocs]) {
      const key = `${String(doc.product || doc.productId || '')}:${String(doc.shop || doc.shopId || '')}`;
      if (!key || seen.has(key)) {
        continue;
      }

      seen.add(key);
      merged.push(doc);

      if (merged.length >= limit) {
        break;
      }
    }

    return merged;
  }

  // ── COMPUTE cycle ───────────────────────────────────────────────────────────
  async computeAndStoreTrendScores() {
    const t0  = Date.now();
    const now = new Date();

    const oneHourAgo    = new Date(now - 1  * 3600 * 1000);
    const oneDayAgo     = new Date(now - 24 * 3600 * 1000);
    const sevenDaysAgo  = new Date(now - 7  * 24 * 3600 * 1000);
    const thirtyDaysAgo = new Date(now - 30 * 24 * 3600 * 1000);

    try {
      logger.info('[TrendingService] Computing trend scores…');

      const pipeline = [
        // ── Stage 1: filter recent, non-terminal orders ──────────────────────
        {
          $match: {
            createdAt: { $gte: thirtyDaysAgo },
            status: {
              $in: [
                'requested', 'accepted', 'preparing',
                'ready_for_pickup', 'out_for_delivery', 'completed',
              ],
            },
          },
        },

        // ── Stage 2: flatten items ────────────────────────────────────────────
        { $unwind: '$items' },

        // ── Stage 3: aggregate signals per product ────────────────────────────
        {
          $group: {
            _id:          '$items.product',
            shopId:       { $first: '$shop' },
            lastOrderAt:  { $max:  '$createdAt' },
            ordersLast30d: { $sum: 1 },
            ordersLast7d: {
              $sum: { $cond: [{ $gte: ['$createdAt', sevenDaysAgo] }, 1, 0] },
            },
            ordersLast24h: {
              $sum: { $cond: [{ $gte: ['$createdAt', oneDayAgo] }, 1, 0] },
            },
            ordersLast1h: {
              $sum: { $cond: [{ $gte: ['$createdAt', oneHourAgo] }, 1, 0] },
            },
            revenue7d: {
              $sum: {
                $cond: [
                  { $gte: ['$createdAt', sevenDaysAgo] },
                  { $ifNull: ['$items.totalPrice', 0] },
                  0,
                ],
              },
            },
          },
        },

        // ── Stage 4: join Product ─────────────────────────────────────────────
        {
          $lookup: {
            from: 'products', localField: '_id', foreignField: '_id', as: 'product',
          },
        },
        { $unwind: { path: '$product', preserveNullAndEmptyArrays: false } },
        { $match: { 'product.isActive': true } },

        // ── Stage 5: join Shop ────────────────────────────────────────────────
        {
          $lookup: {
            from: 'shops', localField: 'shopId', foreignField: '_id', as: 'shop',
          },
        },
        { $unwind: { path: '$shop', preserveNullAndEmptyArrays: false } },
        { $match: { 'shop.status': 'approved', 'shop.isActive': true } },

        // ── Stage 6: join Inventory ───────────────────────────────────────────
        {
          $lookup: {
            from: 'inventories',
            let:  { pid: '$_id', sid: '$shopId' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$product', '$$pid'] },
                      { $eq: ['$shop',    '$$sid'] },
                    ],
                  },
                },
              },
              { $limit: 1 },
            ],
            as: 'inv',
          },
        },

        // ── Stage 7: compute rawSignal and gravity-decayed globalScore ────────
        {
          $addFields: {
            isInStock:    { $gt: [{ $ifNull: [{ $arrayElemAt: ['$inv.availableQuantity', 0] }, 0] }, 0] },
            availableQty: { $ifNull: [{ $arrayElemAt: ['$inv.availableQuantity', 0] }, 0] },
            rawSignal: {
              $add: [
                { $multiply: ['$ordersLast1h',  W.ordersLast1h]  },
                { $multiply: ['$ordersLast24h', W.ordersLast24h] },
                { $multiply: ['$ordersLast7d',  W.ordersLast7d]  },
                { $multiply: ['$ordersLast30d', W.ordersLast30d] },
                { $multiply: ['$revenue7d',     W.revenue7d]     },
                { $multiply: [{ $ifNull: ['$shop.rating', 0] }, W.shopRating] },
              ],
            },
            hoursSinceLastOrder: {
              $divide: [{ $subtract: [now, '$lastOrderAt'] }, 3_600_000],
            },
          },
        },
        {
          $addFields: {
            globalScore: {
              $divide: [
                '$rawSignal',
                { $pow: [{ $add: ['$hoursSinceLastOrder', 2] }, GRAVITY] },
              ],
            },
            orderVelocity: { $divide: ['$ordersLast24h', 24] },
          },
        },

        // ── Stage 8: shape upsert payload ─────────────────────────────────────
        {
          $project: {
            _id: 0,
            productId:       '$_id',
            shopId:          1,
            productName:     '$product.name',
            productImages:   '$product.images',
            productPrice:    '$product.price',
            productMrp:      '$product.mrp',
            productCategory: '$product.category',
            shopName:        '$shop.name',
            shopRating:      '$shop.rating',
            shopCity:        '$shop.address.city',
            shopPincode:     '$shop.address.pincode',
            shopLocation:    '$shop.location',
            isInStock:       1,
            availableQty:    1,
            signals: {
              ordersLast1h:  '$ordersLast1h',
              ordersLast24h: '$ordersLast24h',
              ordersLast7d:  '$ordersLast7d',
              ordersLast30d: '$ordersLast30d',
              revenue7d:     '$revenue7d',
              orderVelocity: '$orderVelocity',
              lastOrderAt:   '$lastOrderAt',
            },
            globalScore:  1,
            computedAt: { $literal: now },
          },
        },
      ];

      const results = await Order.aggregate(pipeline);

      if (results.length === 0) {
        logger.warn('[TrendingService] No order data — skipping upsert (fresh DB).');
        return;
      }

      // Bulk-upsert: one write round-trip for all documents
      const ops = results.map((doc) => ({
        updateOne: {
          filter: { product: doc.productId, shop: doc.shopId },
          update: { $set: { ...doc, product: doc.productId } },
          upsert: true,
        },
      }));

      const bulkResult = await ProductTrendScore.bulkWrite(ops, { ordered: false });
      cache.flush(); // evict stale cache so next reads are fresh

      const elapsed = ((Date.now() - t0) / 1000).toFixed(2);
      logger.info(
        `[TrendingService] Done. Upserted ${bulkResult.upsertedCount} new, ` +
        `modified ${bulkResult.modifiedCount} existing in ${elapsed}s`
      );
    } catch (err) {
      // winston treats a second string argument as metadata and drops it,
      // which is why these failures logged with no cause for over a day.
      logger.error(`[TrendingService] Computation error: ${err.message}`);
    }
  }

  // ── QUERY: Area Trending ────────────────────────────────────────────────────
  async getAreaTrending(lat, lng, radius = 25, limit = 4) {
    const key    = `area:${lat.toFixed(2)},${lng.toFixed(2)},r${radius},l${limit}`;
    const cached = cache.get(key);
    if (cached) return cached;

    await productProjectionService.ensureBackfillCoverage();

    let docs = await ProductTrendScore.find({
      shopLocation: {
        $near: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: radius * 1000,
        },
      },
    })
      .sort({ globalScore: -1 })
      .limit(Math.max(limit * 6, 20))
      .lean();
    docs = await this._filterVisibleTrendDocs(docs, limit);

    if (docs.length < limit) {
      const fallbackDocs = await this._fallbackArea(lat, lng, radius, limit);
      docs = this._mergeTrendDocs(docs, fallbackDocs, limit);
    }

    const result = docs.map((d, i) => this._shape(d, i + 1, lat, lng));
    cache.set(key, result, AREA_CACHE_TTL);
    return result;
  }

  // ── QUERY: Platform Trending ─────────────────────────────────────────────────
  async getPlatformTrending(limit = 4) {
    const key    = `platform:l${limit}`;
    const cached = cache.get(key);
    if (cached) return cached;

    await productProjectionService.ensureBackfillCoverage();

    let docs = await ProductTrendScore.find({})
      .sort({ globalScore: -1 })
      .limit(Math.max(limit * 6, 20))
      .lean();
    docs = await this._filterVisibleTrendDocs(docs, limit);

    if (docs.length < limit) {
      const fallbackDocs = await this._fallbackPlatform(limit);
      docs = this._mergeTrendDocs(docs, fallbackDocs, limit);
    }

    const result = docs.map((d, i) => this._shape(d, i + 1));
    cache.set(key, result, GLOBAL_CACHE_TTL);
    return result;
  }

  // ── Fallback: area (geo-based newest products when trend data is sparse) ─────
  async _fallbackArea(lat, lng, radius, limit) {
    const { default: Shop }    = await import('../models/Shop.js');
    const { default: Product } = await import('../models/Product.js');
    const visibilityMatch =
      await productProjectionService.getPublicProductVisibilityMatch();

    // Find nearby approved shops
    const shops = await Shop.find({
      status: 'approved',
      isActive: true,
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: radius * 1000,
        },
      },
    })
      .select('_id name rating address location')
      .limit(20)
      .lean();

    if (!shops.length) return [];
    const shopIds = shops.map((s) => s._id);
    const shopMap = Object.fromEntries(shops.map((s) => [s._id.toString(), s]));

    const products = await Product.find({
      shop: { $in: shopIds },
      isActive: true,
      ...visibilityMatch,
    })
      .sort({ isFeatured: -1, createdAt: -1 })
      .limit(limit)
      .lean();

    return products.map((p) => {
      const s = shopMap[p.shop.toString()] || {};
      return {
        productId:    p._id,
        shopId:       p.shop,
        productName:  p.name,
        productImages: p.images,
        productPrice: p.price,
        productMrp:   p.mrp,
        productCategory: p.category,
        shopName:     s.name || '',
        shopRating:   s.rating || 0,
        shopCity:     s.address?.city,
        shopLocation: s.location,
        isInStock:    true,
        globalScore:  0,
        signals:      {},
      };
    });
  }

  // ── Fallback: platform (newest / featured products) ──────────────────────────
  async _fallbackPlatform(limit) {
    const { default: Product } = await import('../models/Product.js');
    const { default: Shop }    = await import('../models/Shop.js');
    const visibilityMatch =
      await productProjectionService.getPublicProductVisibilityMatch();

    const approvedShops = await Shop.find({
      status: 'approved',
      isActive: true,
    })
      .select('_id name rating address')
      .lean();

    if (approvedShops.length === 0) {
      return [];
    }

    const shopIds = approvedShops.map((shop) => shop._id);
    const shopMap = Object.fromEntries(
      approvedShops.map((shop) => [shop._id.toString(), shop])
    );

    const products = await Product.find({
      isActive: true,
      shop: { $in: shopIds },
      ...visibilityMatch,
    })
      .sort({ isFeatured: -1, createdAt: -1 })
      .limit(limit)
      .lean();

    return products.map((p) => {
      const s = shopMap[p.shop.toString()] || {};
      return {
        productId:    p._id,
        shopId:       p.shop,
        productName:  p.name,
        productImages: p.images,
        productPrice: p.price,
        productMrp:   p.mrp,
        productCategory: p.category,
        shopName:     s.name || 'Local Shop',
        shopRating:   s.rating || 0,
        shopCity:     s.address?.city,
        isInStock:    true,
        globalScore:  0,
        signals:      {},
      };
    });
  }

  // ── Shape output (consistent shape for frontend) ──────────────────────────────
  _shape(doc, rank = 1, userLat = null, userLng = null) {
    let distance = null;
    if (userLat && userLng && doc.shopLocation?.coordinates?.length === 2) {
      const [sLng, sLat] = doc.shopLocation.coordinates;
      distance = this._haversine(userLat, userLng, sLat, sLng);
    }
    return {
      _id:         doc.product  || doc.productId,
      shop:        doc.shop     || doc.shopId,
      name:        doc.productName,
      images:      doc.productImages || [],
      price:       doc.productPrice,
      mrp:         doc.productMrp,
      category:    doc.productCategory,
      shopName:    doc.shopName,
      shopRating:  doc.shopRating,
      shopCity:    doc.shopCity,
      trendRank:   rank,
      trendScore:  Math.round((doc.globalScore || 0) * 100) / 100,
      ordersLast7d: doc.signals?.ordersLast7d || 0,
      orderVelocity: doc.signals?.orderVelocity || 0,
      isInStock:   doc.isInStock,
      distance,
    };
  }

  _haversine(lat1, lng1, lat2, lng2) {
    const R    = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) ** 2;
    return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
  }

  // ── Background job management ─────────────────────────────────────────────────
  startBackgroundJob() {
    if (this._jobTimer) return;

    // First run: 5 s after startup (DB connection settles)
    setTimeout(() => this.computeAndStoreTrendScores(), 5_000);

    this._jobTimer = setInterval(
      () => this.computeAndStoreTrendScores(),
      COMPUTE_INTERVAL
    );

    logger.info(
      `[TrendingService] Background job started — computes every ${COMPUTE_INTERVAL / 60_000} min.`
    );
  }

  stopBackgroundJob() {
    if (this._jobTimer) { clearInterval(this._jobTimer); this._jobTimer = null; }
  }
}

export default new TrendingService();
