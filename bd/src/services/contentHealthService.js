/**
 * Content health for the database-driven public pages (shops, products,
 * services, product categories). Read-only: it reports listings whose content
 * a visitor would find missing, thin, duplicated or long untouched, so admins
 * can follow up through the existing edit screens. Nothing here rewrites
 * content, and an old `updatedAt` is reported as "review", never as wrong —
 * a description written a year ago can still be accurate.
 *
 * Uses the same visibility rules as the sitemap, so only pages a visitor can
 * actually open are counted.
 */
import Shop from '../models/Shop.js';
import Product from '../models/Product.js';
import Service from '../models/Service.js';
import CatalogCategory from '../models/catalog/CatalogCategory.js';
import productProjectionService from './projections/productProjectionService.js';
import locationService from './locationService.js';
import { onListingsChanged } from '../utils/listingEvents.js';
import { SHOP_STATUS, SERVICE_STATUS } from '../config/constants.js';

// Below this many characters a description rarely says more than the name.
export const THIN_DESCRIPTION_CHARS = 40;
// Listings not edited for this long are worth a look (not necessarily wrong).
export const REVIEW_AFTER_DAYS = 365;
// Items listed per issue; totals are always complete.
const SAMPLE_LIMIT = 25;
const CACHE_TTL_MS = 5 * 60 * 1000;

const descriptionLength = { $strLenCP: { $trim: { input: { $ifNull: ['$description', ''] } } } };
const imageCount = { $size: { $ifNull: ['$images', []] } };

/**
 * One aggregation per collection: totals for every issue plus a capped sample
 * of each, newest-edited first.
 */
const checkCollection = async (Model, match, reviewBefore) => {
  const sample = (issueMatch) => [
    { $match: issueMatch },
    { $sort: { updatedAt: -1 } },
    { $limit: SAMPLE_LIMIT },
    { $project: { name: 1, updatedAt: 1, shop: 1, descriptionLength: 1 } },
  ];
  const issues = {
    missingDescription: { descriptionLength: 0 },
    thinDescription: { descriptionLength: { $gt: 0, $lt: THIN_DESCRIPTION_CHARS } },
    missingImages: { imageCount: 0 },
    notEditedRecently: { updatedAt: { $lt: reviewBefore } },
  };

  const [result] = await Model.aggregate([
    { $match: match },
    { $addFields: { descriptionLength, imageCount } },
    {
      $facet: {
        total: [{ $count: 'n' }],
        ...Object.fromEntries(Object.entries(issues).flatMap(([key, issueMatch]) => [
          [`${key}Count`, [{ $match: issueMatch }, { $count: 'n' }]],
          [key, sample(issueMatch)],
        ])),
        duplicateDescriptions: [
          { $match: { descriptionLength: { $gte: THIN_DESCRIPTION_CHARS } } },
          {
            $group: {
              _id: { $toLower: { $trim: { input: '$description' } } },
              count: { $sum: 1 },
              distinctNames: { $addToSet: { $toLower: '$name' } },
              items: { $push: { _id: '$_id', name: '$name', shop: '$shop' } },
            },
          },
          // The same text on differently named listings is boilerplate; the
          // same product listed by several shops is not.
          { $match: { count: { $gt: 1 }, 'distinctNames.1': { $exists: true } } },
          { $sort: { count: -1 } },
          { $limit: SAMPLE_LIMIT },
          {
            $project: {
              _id: 0,
              description: { $substrCP: ['$_id', 0, 160] },
              count: 1,
              items: { $slice: ['$items', 10] },
            },
          },
        ],
      },
    },
  ]);

  const count = (key) => result[key]?.[0]?.n || 0;
  return {
    total: count('total'),
    issues: Object.fromEntries(
      Object.keys(issues).map((key) => [key, { count: count(`${key}Count`), items: result[key] }])
    ),
    duplicateDescriptions: result.duplicateDescriptions,
  };
};

class ContentHealthService {
  constructor() {
    this.cache = null;
    // Listings changed: the next report is rebuilt instead of served from cache.
    onListingsChanged(() => { this.cache = null; });
  }

  async build() {
    const reviewBefore = new Date(Date.now() - REVIEW_AFTER_DAYS * 24 * 60 * 60 * 1000);

    const shopIds = await Shop.distinct('_id', { status: SHOP_STATUS.APPROVED, isActive: true });
    await productProjectionService.ensureBackfillCoverage();
    const visibilityMatch = await productProjectionService.getPublicProductVisibilityMatch();

    const [shops, products, services, categoriesWithoutDescription, locations] = await Promise.all([
      checkCollection(Shop, { _id: { $in: shopIds } }, reviewBefore),
      checkCollection(Product, { isActive: true, shop: { $in: shopIds }, ...visibilityMatch }, reviewBefore),
      checkCollection(Service, {
        isActive: true,
        status: SERVICE_STATUS.APPROVED,
        $or: [{ shop: null }, { shop: { $in: shopIds } }],
      }, reviewBefore),
      this.categoriesWithoutDescription({ isActive: true, shop: { $in: shopIds }, ...visibilityMatch }),
      // Location pages come from shop/service addresses: spelling variants that
      // were merged, and how many pages are indexable.
      locationService.getAudit(),
    ]);

    return {
      generatedAt: new Date().toISOString(),
      thresholds: { thinDescriptionChars: THIN_DESCRIPTION_CHARS, reviewAfterDays: REVIEW_AFTER_DAYS },
      shops,
      products,
      services,
      categories: { withoutDescription: categoriesWithoutDescription },
      locations,
    };
  }

  /**
   * Product categories that have their own public page (they hold visible
   * products) but no description, so the page falls back to generic text.
   */
  async categoriesWithoutDescription(productMatch) {
    const counts = await Product.aggregate([
      { $match: { ...productMatch, 'meta.catalogCategoryId': { $ne: null } } },
      { $group: { _id: '$meta.catalogCategoryId', productCount: { $sum: 1 } } },
    ]);
    if (!counts.length) return [];
    const byId = new Map(counts.map((c) => [String(c._id), c.productCount]));
    const categories = await CatalogCategory.find({
      _id: { $in: counts.map((c) => c._id) },
      isActive: true,
      parentId: null,
      $or: [{ description: { $exists: false } }, { description: null }, { description: /^\s*$/ }],
    }).select('name slug updatedAt').sort({ name: 1 }).lean();
    return categories.map((c) => ({ ...c, productCount: byId.get(String(c._id)) || 0 }));
  }

  async getReport({ refresh = false } = {}) {
    if (!refresh && this.cache && Date.now() - this.cache.builtAt < CACHE_TTL_MS) {
      return this.cache.report;
    }
    const report = await this.build();
    this.cache = { builtAt: Date.now(), report };
    return report;
  }
}

export default new ContentHealthService();
