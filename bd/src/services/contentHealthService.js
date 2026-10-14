/**
 * Content-quality report for the database-driven public pages: shop, product
 * and service detail pages.
 *
 * It flags problems that can be checked from the data itself — no description,
 * a description too short to be useful, no photo, or the same description
 * pasted across many listings. It never flags a listing for being old: an
 * unchanged description is not a wrong one.
 *
 * Only listings a visitor can actually open are counted, using the same rules
 * as the sitemap.
 */
import Shop from '../models/Shop.js';
import Product from '../models/Product.js';
import Service from '../models/Service.js';
import productProjectionService from './projections/productProjectionService.js';
import { SHOP_STATUS, SERVICE_STATUS } from '../config/constants.js';

// Below this many characters a description rarely tells a customer anything.
export const SHORT_DESCRIPTION_CHARS = 40;
// The same description on this many listings is boilerplate, not a description.
export const DUPLICATE_MIN_COUNT = 3;
const SAMPLE_LIMIT = 10;

const descriptionLength = {
  $strLenCP: { $trim: { input: { $ifNull: ['$description', ''] } } },
};
const imageCount = { $size: { $ifNull: ['$images', []] } };
const sample = [
  { $sort: { updatedAt: 1 } },
  { $limit: SAMPLE_LIMIT },
  { $project: { _id: 1, name: 1, updatedAt: 1 } },
];

const report = async (Model, match) => {
  const [result] = await Model.aggregate([
    { $match: match },
    { $addFields: { _descLen: descriptionLength, _imageCount: imageCount } },
    {
      $facet: {
        total: [{ $count: 'n' }],
        missingDescription: [{ $match: { _descLen: 0 } }, { $count: 'n' }],
        shortDescription: [
          { $match: { _descLen: { $gt: 0, $lt: SHORT_DESCRIPTION_CHARS } } },
          { $count: 'n' },
        ],
        noImages: [{ $match: { _imageCount: 0 } }, { $count: 'n' }],
        missingDescriptionSample: [{ $match: { _descLen: 0 } }, ...sample],
        shortDescriptionSample: [
          { $match: { _descLen: { $gt: 0, $lt: SHORT_DESCRIPTION_CHARS } } },
          ...sample,
        ],
        noImagesSample: [{ $match: { _imageCount: 0 } }, ...sample],
        duplicateDescriptions: [
          { $match: { _descLen: { $gt: 0 } } },
          { $group: { _id: { $toLower: { $trim: { input: '$description' } } }, count: { $sum: 1 } } },
          { $match: { count: { $gte: DUPLICATE_MIN_COUNT } } },
          { $sort: { count: -1 } },
          { $limit: SAMPLE_LIMIT },
          { $project: { _id: 0, description: { $substrCP: ['$_id', 0, 140] }, count: 1 } },
        ],
      },
    },
  ]);

  const count = (key) => result[key][0]?.n || 0;
  return {
    total: count('total'),
    issues: {
      missingDescription: { count: count('missingDescription'), sample: result.missingDescriptionSample },
      shortDescription: { count: count('shortDescription'), sample: result.shortDescriptionSample },
      noImages: { count: count('noImages'), sample: result.noImagesSample },
    },
    duplicateDescriptions: result.duplicateDescriptions,
  };
};

class ContentHealthService {
  async getReport() {
    const shopMatch = { status: SHOP_STATUS.APPROVED, isActive: true };
    const shopIds = await Shop.distinct('_id', shopMatch);

    await productProjectionService.ensureBackfillCoverage();
    const visibilityMatch = await productProjectionService.getPublicProductVisibilityMatch();

    const [shops, products, services] = await Promise.all([
      report(Shop, shopMatch),
      report(Product, { isActive: true, shop: { $in: shopIds }, ...visibilityMatch }),
      report(Service, {
        isActive: true,
        status: SERVICE_STATUS.APPROVED,
        $or: [{ shop: null }, { shop: { $in: shopIds } }],
      }),
    ]);

    return {
      generatedAt: new Date().toISOString(),
      thresholds: { shortDescriptionChars: SHORT_DESCRIPTION_CHARS, duplicateMinCount: DUPLICATE_MIN_COUNT },
      shops,
      products,
      services,
    };
  }
}

export default new ContentHealthService();
