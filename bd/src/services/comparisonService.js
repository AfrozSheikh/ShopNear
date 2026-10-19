/**
 * Data for side-by-side comparisons of products, services or shops.
 *
 * One query per request returns every compared item (plus at most one extra
 * query for counts or suggestions), using only fields that are already public
 * on the item's own page. Items that are not public — inactive, unapproved,
 * or belonging to an unapproved shop — are reported as unavailable instead of
 * being returned, so a hand-edited URL cannot reveal them.
 */
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Service from '../models/Service.js';
import Shop from '../models/Shop.js';
import productProjectionService from './projections/productProjectionService.js';
import { SHOP_STATUS, SERVICE_STATUS } from '../config/constants.js';

const toObjectIds = (ids) => ids.map((id) => new mongoose.Types.ObjectId(id));

// Public shop fields shown next to a compared product or service.
const SHOP_SUMMARY = { name: 1, 'address.city': 1, 'address.state': 1, isDeliveryAvailable: 1, deliveryRadius: 1, deliveryCharge: 1 };

const SUGGESTION_LIMIT = 4;

/** Keeps the requested order and lists the ids that could not be returned. */
const arrange = (ids, docs) => {
  const byId = new Map(docs.map((d) => [String(d._id), d]));
  return {
    items: ids.map((id) => byId.get(id)).filter(Boolean),
    unavailable: ids.filter((id) => !byId.has(id)),
  };
};

class ComparisonService {
  async products(ids) {
    const approvedShopIds = await Shop.distinct('_id', { status: SHOP_STATUS.APPROVED, isActive: true });
    await productProjectionService.ensureBackfillCoverage();
    const visibility = await productProjectionService.getPublicProductVisibilityMatch();
    const match = { _id: { $in: toObjectIds(ids) }, isActive: true, shop: { $in: approvedShopIds }, ...visibility };

    const docs = await Product.aggregate([
      { $match: match },
      { $lookup: { from: 'inventories', localField: '_id', foreignField: 'product', as: 'inventory' } },
      { $lookup: { from: 'shops', localField: 'shop', foreignField: '_id', as: 'shopDoc' } },
      {
        $project: {
          name: 1, price: 1, mrp: 1, unit: 1, brand: 1, category: 1,
          images: { $slice: ['$images', 1] },
          options: 1, variantCombinations: 1,
          'meta.catalogCategoryId': 1, 'meta.catalogCategoryName': 1,
          'meta.catalogSubcategoryId': 1, 'meta.catalogSubcategoryName': 1,
          'meta.productVariantName': 1, 'meta.specifications': 1, 'meta.catalogAttributes': 1,
          availableQuantity: { $ifNull: [{ $arrayElemAt: ['$inventory.availableQuantity', 0] }, 0] },
          shop: {
            _id: '$shop',
            name: { $arrayElemAt: ['$shopDoc.name', 0] },
            address: {
              city: { $arrayElemAt: ['$shopDoc.address.city', 0] },
              state: { $arrayElemAt: ['$shopDoc.address.state', 0] },
            },
            isDeliveryAvailable: { $arrayElemAt: ['$shopDoc.isDeliveryAvailable', 0] },
            deliveryRadius: { $arrayElemAt: ['$shopDoc.deliveryRadius', 0] },
          },
        },
      },
    ]);
    docs.forEach((d) => { d.isInStock = d.availableQuantity > 0; });
    const result = arrange(ids, docs);

    // Other public products in the same catalog subcategory (else category),
    // for "compare with" links. Never more than a handful.
    const first = result.items[0];
    const subcategoryId = first?.meta?.catalogSubcategoryId;
    const categoryId = first?.meta?.catalogCategoryId;
    if (subcategoryId || categoryId) {
      const field = subcategoryId ? 'meta.catalogSubcategoryId' : 'meta.catalogCategoryId';
      result.suggestions = await Product.find({
        ...match,
        _id: { $nin: toObjectIds(ids) },
        [field]: subcategoryId || categoryId,
      })
        .select('name')
        .sort({ updatedAt: -1 })
        .limit(SUGGESTION_LIMIT)
        .lean();
    } else {
      result.suggestions = [];
    }
    return result;
  }

  async services(ids) {
    const approvedShopIds = await Shop.distinct('_id', { status: SHOP_STATUS.APPROVED, isActive: true });
    const docs = await Service.find({
      _id: { $in: toObjectIds(ids) },
      isActive: true,
      status: SERVICE_STATUS.APPROVED,
      $or: [{ shop: null }, { shop: { $in: approvedShopIds } }],
    })
      .select('name category categoryDetails serviceType durationMinutes basePrice discountPrice items.name items.durationMinutes items.basePrice items.discountPrice availabilityHours address.city address.state images shop')
      .populate('shop', SHOP_SUMMARY)
      .lean();
    docs.forEach((d) => { d.images = (d.images || []).slice(0, 1); });
    return arrange(ids, docs);
  }

  async shops(ids) {
    const docs = await Shop.find({ _id: { $in: toObjectIds(ids) }, status: SHOP_STATUS.APPROVED, isActive: true })
      .select('name businessCategory businessType address.city address.state isDeliveryAvailable deliveryRadius deliveryCharge deliveryBaseDistance deliveryChargePerKm maxDeliveryCharge freeDeliveryAbove minOrderAmount businessHours images')
      .lean();
    const shopIds = docs.map((d) => d._id);

    await productProjectionService.ensureBackfillCoverage();
    const visibility = await productProjectionService.getPublicProductVisibilityMatch();
    const [productCounts, serviceCounts] = await Promise.all([
      Product.aggregate([
        { $match: { shop: { $in: shopIds }, isActive: true, ...visibility } },
        { $group: { _id: '$shop', n: { $sum: 1 } } },
      ]),
      Service.aggregate([
        { $match: { shop: { $in: shopIds }, isActive: true, status: SERVICE_STATUS.APPROVED } },
        { $group: { _id: '$shop', n: { $sum: 1 } } },
      ]),
    ]);
    const products = new Map(productCounts.map((c) => [String(c._id), c.n]));
    const services = new Map(serviceCounts.map((c) => [String(c._id), c.n]));
    docs.forEach((d) => {
      d.images = (d.images || []).slice(0, 1);
      d.productCount = products.get(String(d._id)) || 0;
      d.serviceCount = services.get(String(d._id)) || 0;
    });
    return arrange(ids, docs);
  }

  async compare(type, ids) {
    const result = await this[type](ids);
    return { type, ids, ...result };
  }
}

export default new ComparisonService();
