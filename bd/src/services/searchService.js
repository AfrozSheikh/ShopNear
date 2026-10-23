import mongoose from 'mongoose';
import Shop from '../models/Shop.js';
import Product from '../models/Product.js';
import { SHOP_STATUS, MAX_DISTANCE_KM } from '../config/constants.js';
import productProjectionService from './projections/productProjectionService.js';
import { buildCatalogProductMatch } from '../utils/publicProductFilters.js';
import { escapeRegex } from '../utils/catalog.js';

const SEARCH_CATEGORY_GROUPS = {
  essentials: ['grocery', 'dairy', 'vegetables_fruits', 'meat_seafood'],
  electronics_mobile: ['electronics', 'mobile_accessories'],
  fashion_lifestyle: ['fashion', 'textile', 'footwear', 'jewellery'],
  health_wellness: ['pharmacy', 'ayurveda', 'health_fitness', 'personal_care'],
  baby_kids: ['baby_products'],
  food_drink: ['restaurant', 'bakery'],
  beauty_salon: ['salon'],
  books_stationery: ['stationery'],
  home_hardware: ['hardware', 'furniture'],
  speciality: ['paan_tobacco', 'other'],
};

// Native MongoDB Haversine distance calculation (no $function needed)
const haversineDistance = (lat, lng) => {
  const toRad = (deg) => ({ $multiply: [deg, Math.PI / 180] });
  const lat1Rad = toRad(lat);
  const lng1Rad = toRad(lng);
  const lat2Rad = toRad({ $arrayElemAt: ['$shopDetails.location.coordinates', 1] });
  const lng2Rad = toRad({ $arrayElemAt: ['$shopDetails.location.coordinates', 0] });
  const dLat = { $subtract: [lat2Rad, lat1Rad] };
  const dLng = { $subtract: [lng2Rad, lng1Rad] };
  const a = {
    $add: [
      { $pow: [{ $sin: { $divide: [dLat, 2] } }, 2] },
      {
        $multiply: [
          { $cos: lat1Rad },
          { $cos: lat2Rad },
          { $pow: [{ $sin: { $divide: [dLng, 2] } }, 2] },
        ],
      },
    ],
  };
  return {
    $multiply: [
      6371, // Earth radius in km
      { $multiply: [2, { $atan2: [{ $sqrt: a }, { $sqrt: { $subtract: [1, a] } }] }] },
    ],
  };
};

class SearchService {
  // Search shops
  async searchShops(query, lat, lng, filters = {}) {
    const {
      page = 1,
      limit = 20,
      category,
      categoryGroup,
      categoryId,
      subcategoryId,
      radius = MAX_DISTANCE_KM,
      sortBy = 'distance',
      inStock,
      minRating,
    } = filters;

    const skip = (page - 1) * limit;
    const effectiveRadius = Math.min(parseFloat(radius) || MAX_DISTANCE_KM, MAX_DISTANCE_KM);

    // Build pipeline
    const pipeline = [
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [lng, lat] },
          distanceField: 'distance',
          distanceMultiplier: 0.001, // meters -> km, like product search
          maxDistance: effectiveRadius * 1000,
          spherical: true,
          query: {
            status: SHOP_STATUS.APPROVED,
            isActive: true,
          },
        },
      },
    ];

    // Text search: a shop matches on its own name / description / city, or
    // because it sells a product matching the query (searching "milk" lists
    // the shops that stock milk). The product match is the same one product
    // search uses, so the Shops tab agrees with the Products tab.
    const trimmedQuery = typeof query === 'string' ? query.trim() : '';
    let productMatch = null;
    if (trimmedQuery) {
      const pattern = escapeRegex(trimmedQuery);
      await productProjectionService.ensureBackfillCoverage();
      const visibilityMatch = await productProjectionService.getPublicProductVisibilityMatch();
      productMatch = { isActive: true, ...visibilityMatch, $text: { $search: trimmedQuery } };
      const sellingShopIds = await Product.distinct('shop', productMatch);
      pipeline.push({
        $match: {
          $or: [
            { name: { $regex: pattern, $options: 'i' } },
            { description: { $regex: pattern, $options: 'i' } },
            { 'address.city': { $regex: pattern, $options: 'i' } },
            { _id: { $in: sellingShopIds } },
          ],
        },
      });
    }

    // Category filter
    if (category) {
      pipeline.push({
        $match: { businessCategory: category },
      });
    } else if (categoryGroup && SEARCH_CATEGORY_GROUPS[categoryGroup]) {
      pipeline.push({
        $match: { businessCategory: { $in: SEARCH_CATEGORY_GROUPS[categoryGroup] } },
      });
    }

    // A catalog category narrows shops to those that stock something in it.
    const catalogMatch = buildCatalogProductMatch({ categoryId, subcategoryId });
    if (Object.keys(catalogMatch).length > 0) {
      const shopIds = await Product.distinct('shop', { isActive: true, ...catalogMatch });
      pipeline.push({ $match: { _id: { $in: shopIds } } });
    }

    // Rating filter
    if (minRating) {
      pipeline.push({
        $match: { rating: { $gte: parseFloat(minRating) } },
      });
    }

    // Get products for in-stock filter
    if (inStock === 'true') {
      pipeline.push({
        $lookup: {
          from: 'inventories',
          let: { shopId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$shop', '$$shopId'] },
                availableQuantity: { $gt: 0 },
              },
            },
            { $limit: 1 },
          ],
          as: 'inStockItems',
        },
      });
      pipeline.push({
        $match: { 'inStockItems.0': { $exists: true } },
      });
    }

    // Add sorting
    const sortStage = {};
    switch (sortBy) {
      case 'rating':
        sortStage.rating = -1;
        break;
      case 'name':
        sortStage.name = 1;
        break;
      case 'distance':
      default:
        sortStage.distance = 1;
        break;
    }
    pipeline.push({ $sort: sortStage });

    // Add pagination
    pipeline.push(
      { $skip: skip },
      { $limit: parseInt(limit) },
      {
        $project: {
          name: 1,
          address: 1,
          location: 1,
          businessCategory: 1,
          rating: 1,
          images: 1,
          isDeliveryAvailable: 1,
          deliveryRadius: 1,
          distance: 1,
          businessHours: 1,
        },
      }
    );

    const shops = await Shop.aggregate(pipeline);

    // For a text search, say which matching products each shop sells, so the
    // results explain why a shop is listed.
    if (productMatch && shops.length > 0) {
      const matches = await Product.aggregate([
        { $match: { ...productMatch, shop: { $in: shops.map((shop) => shop._id) } } },
        { $addFields: { score: { $meta: 'textScore' } } },
        { $sort: { score: -1 } },
        {
          $group: {
            _id: '$shop',
            count: { $sum: 1 },
            names: { $push: '$name' },
            minPrice: { $min: '$price' },
          },
        },
      ]);
      const byShop = new Map(matches.map((m) => [String(m._id), m]));
      shops.forEach((shop) => {
        const match = byShop.get(String(shop._id));
        if (match) {
          shop.matchingProducts = {
            count: match.count,
            names: [...new Set(match.names)].slice(0, 3),
            minPrice: match.minPrice,
          };
        }
      });
    }

    // Get total count
    const countPipeline = [...pipeline];
    countPipeline.splice(-4, 4); // Remove sort, skip, limit, project
    countPipeline.push({ $count: 'total' });
    const countResult = await Shop.aggregate(countPipeline);
    const total = countResult[0]?.total || 0;

    return {
      shops,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  // Search products
  async searchProducts(query, lat, lng, filters = {}) {
    const {
      page = 1,
      limit = 20,
      category,
      categoryGroup,
      categoryId,
      subcategoryId,
      masterProductId,
      productVariantId,
      productTypeId,
      attributes,
      minPrice,
      maxPrice,
      radius = MAX_DISTANCE_KM,
      sortBy = 'relevance',
      shopId,
    } = filters;

    await productProjectionService.ensureBackfillCoverage();
    const visibilityMatch = await productProjectionService.getPublicProductVisibilityMatch(
      shopId ? { shopId } : {}
    );

    const skip = (page - 1) * limit;

    // Build pipeline
    const pipeline = [];

    // Match products
    const matchStage = {
      isActive: true,
      ...visibilityMatch,
      ...buildCatalogProductMatch({
        categoryId,
        subcategoryId,
        masterProductId,
        productVariantId,
        productTypeId,
        attributes,
      }),
    };
    
    if (query && typeof query === 'string' && query.trim() !== '') {
      matchStage.$text = { $search: query };
    }

    if (minPrice || maxPrice) {
      matchStage.price = {};
      if (minPrice) matchStage.price.$gte = parseFloat(minPrice);
      if (maxPrice) matchStage.price.$lte = parseFloat(maxPrice);
    }

    if (shopId) {
      matchStage.shop = new mongoose.Types.ObjectId(shopId);
    }

    pipeline.push({ $match: matchStage });

    // Add text score if text search
    if (query && typeof query === 'string' && query.trim() !== '') {
      pipeline.push({
        $addFields: {
          score: { $meta: 'textScore' },
        },
      });
    }

    // Lookup shop details
    pipeline.push(
      {
        $lookup: {
          from: 'shops',
          localField: 'shop',
          foreignField: '_id',
          as: 'shopDetails',
        },
      },
      { $unwind: '$shopDetails' },
      {
        $match: {
          'shopDetails.status': SHOP_STATUS.APPROVED,
          'shopDetails.isActive': true,
          ...(categoryGroup && SEARCH_CATEGORY_GROUPS[categoryGroup]
            ? { 'shopDetails.businessCategory': { $in: SEARCH_CATEGORY_GROUPS[categoryGroup] } }
            : {}),
          // `category` is a shop business category (the same value filters
          // shops), so match it on the shop as well as the product's own label.
          ...(category
            ? { $or: [{ category }, { 'shopDetails.businessCategory': category }] }
            : {}),
        },
      }
    );

    // Add distance calculation if coordinates provided
    if (lat && lng) {
      pipeline.push({
        $addFields: {
          distance: haversineDistance(lat, lng),
        },
      });

      // Filter by radius (strictly capped at MAX_DISTANCE_KM)
      const effectiveRadius = Math.min(parseFloat(radius) || MAX_DISTANCE_KM, MAX_DISTANCE_KM);
      pipeline.push({
        $match: {
          distance: { $lte: effectiveRadius },
        },
      });
    }

    // Lookup inventory
    pipeline.push(
      {
        $lookup: {
          from: 'inventories',
          localField: '_id',
          foreignField: 'product',
          as: 'inventory',
        },
      },
      {
        $addFields: {
          inventory: { $arrayElemAt: ['$inventory', 0] },
        },
      },
      {
        $addFields: {
          availableQuantity: { $ifNull: ['$inventory.availableQuantity', 0] },
          isInStock: { $gt: [{ $ifNull: ['$inventory.availableQuantity', 0] }, 0] },
        },
      }
    );

    // Add sorting
    const sortStage = {};
    switch (sortBy) {
      case 'price_low':
        sortStage.price = 1;
        break;
      case 'price_high':
        sortStage.price = -1;
        break;
      case 'distance':
        if (lat && lng) {
          sortStage.distance = 1;
        }
        break;
      case 'relevance':
      default:
        if (query && typeof query === 'string' && query.trim() !== '') {
          sortStage.score = { $meta: 'textScore' };
        } else {
          sortStage.createdAt = -1;
        }
        break;
    }
    if (Object.keys(sortStage).length === 0) sortStage.createdAt = -1;
    pipeline.push({ $sort: sortStage });

    // Add pagination
    pipeline.push(
      { $skip: skip },
      { $limit: parseInt(limit) },
      {
        $project: {
          name: 1,
          description: 1,
          price: 1,
          mrp: 1,
          unit: 1,
          category: 1,
          images: 1,
          availableQuantity: 1,
          isInStock: 1,
          shopDetails: {
            _id: 1,
            name: 1,
            address: 1,
            rating: 1,
          },
          distance: 1,
          score: 1,
        },
      }
    );

    const products = await Product.aggregate(pipeline);

    // Get total count
    const countPipeline = [...pipeline];
    countPipeline.splice(-4, 4); // Remove sort, skip, limit, project
    countPipeline.push({ $count: 'total' });
    const countResult = await Product.aggregate(countPipeline);
    const total = countResult[0]?.total || 0;

    return {
      products,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  // Combined search (shops + products)
  async combinedSearch(query, lat, lng, filters = {}) {
    const [shops, products] = await Promise.all([
      this.searchShops(query, lat, lng, { ...filters, limit: 5 }),
      this.searchProducts(query, lat, lng, { ...filters, limit: 10 }),
    ]);

    return {
      shops: shops.shops,
      products: products.products,
      totalShops: shops.pagination.total,
      totalProducts: products.pagination.total,
    };
  }

  // Get autocomplete suggestions
  async getSuggestions(query, lat, lng, limit = 5, radius = 10) {
    const effectiveRadius = Math.min(parseFloat(radius) || 10, MAX_DISTANCE_KM);
    await productProjectionService.ensureBackfillCoverage();
    const visibilityMatch =
      await productProjectionService.getPublicProductVisibilityMatch();

    const suggestions = await Product.aggregate([
      {
        $match: {
          name: { $regex: query || '', $options: 'i' },
          isActive: true,
          ...visibilityMatch,
        },
      },
      {
        $group: {
          _id: '$name',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: limit },
      {
        $project: {
          text: '$_id',
          type: 'product',
          _id: 0,
        },
      },
    ]);

    if (suggestions.length < limit) {
      const shopSuggestions = await Shop.aggregate([
        {
          $geoNear: {
            near: { type: 'Point', coordinates: [lng, lat] },
            distanceField: 'distance',
            maxDistance: effectiveRadius * 1000,
            spherical: true,
            query: {
              status: SHOP_STATUS.APPROVED,
              isActive: true,
            },
          },
        },
        {
          $match: {
            name: { $regex: query || '', $options: 'i' },
          },
        },
        { $sort: { distance: 1 } },
        { $limit: limit - suggestions.length },
        {
          $project: {
            text: '$name',
            type: 'shop',
            _id: 0,
          },
        },
      ]);

      suggestions.push(...shopSuggestions);
    }

    return suggestions;
  }

  // Get popular searches
  async getPopularSearches(limit = 10) {
    // This would typically come from a search analytics collection
    // For now, return some default categories
    const popularCategories = [
      'grocery',
      'vegetables',
      'fruits',
      'dairy',
      'bakery',
      'electronics',
      'mobile',
      'fashion',
      'medicine',
      'stationery',
    ];

    return popularCategories.slice(0, limit).map(cat => ({
      text: cat,
      type: 'category',
    }));
  }
}

export default new SearchService();
