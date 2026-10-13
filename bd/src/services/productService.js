import Product from '../models/Product.js';
import Inventory from '../models/Inventory.js';
import Shop from '../models/Shop.js';
import AppError from '../utils/AppError.js';
import AuditLog from '../models/AuditLog.js';
import mongoose from 'mongoose';
import { imageToBase64 } from '../middleware/upload.js';
import productProjectionService from './projections/productProjectionService.js';
import { buildCatalogProductMatch } from '../utils/publicProductFilters.js';
import { normalizeProductOptions } from '../utils/productOptions.js';
import { MAX_DISTANCE_KM } from '../config/constants.js';

class ProductService {
  // Create product
  async createProduct(shopId, userId, productData, images = []) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      // Check if shop exists and user owns it
      const shopQuery = Shop.findOne({
        _id: shopId,
        owner: userId,
        isActive: true,
      });
      if (session) shopQuery.session(session);
      const shop = await shopQuery;

      if (!shop) {
        throw new AppError('Shop not found or you do not own it', 404);
      }

      // Process images if provided
      if (images && images.length > 0) {
        productData.images = images.map((img, index) => ({
          url: imageToBase64(img.buffer, img.mimetype),
          contentType: img.mimetype,
          isPrimary: index === 0,
        }));
      }

      if (Object.prototype.hasOwnProperty.call(productData, 'options')) {
        productData.options = normalizeProductOptions(productData.options);
      }

      // Create product
      const createOpts = session ? { session } : {};
      const product = await Product.create([{
        ...productData,
        shop: shopId,
        createdBy: userId,
      }], createOpts);

      // Audit log
      await AuditLog.log({
        user: { _id: userId },
        action: 'create',
        entityType: 'Product',
        entityId: product[0]._id,
        changes: { after: productData },
        metadata: { method: 'createProduct' },
        shop: shopId,
      }, session || undefined);

      if (session) await session.commitTransaction();
      return product[0];
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  // Get products by shop
  async getProductsByShop(shopId, query = {}) {
    const {
      page = 1,
      limit = 20,
      category,
      categoryId,
      subcategoryId,
      masterProductId,
      productVariantId,
      productTypeId,
      attributes,
      search,
      inStock,
      sortBy = 'createdAt',
      sortOrder = -1,
    } = query;

    const skip = (page - 1) * limit;

    await productProjectionService.ensureBackfillCoverage();
    const visibilityMatch = await productProjectionService.getPublicProductVisibilityMatch({
      shopId,
    });

    // Build filter
    const filter = {
      shop: new mongoose.Types.ObjectId(shopId),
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
    
    if (category) {
      filter.category = category;
    }

    if (search) {
      filter.$text = { $search: search };
    }

    const pipeline = [
      { $match: filter },
      {
        $lookup: {
          from: 'inventories',
          localField: '_id',
          foreignField: 'product',
          as: 'inventory',
        },
      },
      { $unwind: { path: '$inventory', preserveNullAndEmptyArrays: true } },
      {
        $addFields: {
          availableQuantity: { $ifNull: ['$inventory.availableQuantity', 0] },
          isInStock: { $gt: [{ $ifNull: ['$inventory.availableQuantity', 0] }, 0] },
        },
      },
      // Do not expose the internal inventory doc (reorder point, batch, shelf,
      // costs) or product audit fields on this public shop-products endpoint.
      {
        $project: {
          inventory: 0,
          createdBy: 0,
          updatedBy: 0,
          'meta.inventoryId': 0,
        },
      },
    ];

    if (inStock === 'true') {
      pipeline.push({ $match: { isInStock: true } });
    }

    if (search) {
      pipeline.push({
        $addFields: {
          score: { $meta: 'textScore' },
        },
      });
    }

    const [products, countResult] = await Promise.all([
      Product.aggregate([
        ...pipeline,
        { $sort: { [sortBy]: parseInt(sortOrder) } },
        { $skip: skip },
        { $limit: parseInt(limit) },
      ]),
      Product.aggregate([...pipeline, { $count: 'total' }]),
    ]);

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

  // Get product by ID
  async getProductById(productId, includeInventory = true) {
    let product = await Product.findById(productId).lean();

    if (!product) {
      await productProjectionService.ensureProjectedProductById(productId);
      product = await Product.findById(productId).lean();
    }

    if (!product || !product.isActive) {
      throw new AppError('Product not found', 404);
    }

    const shop = await Shop.findById(product.shop)
      .select('name status isActive address rating images businessCategory businessHours phone email isDeliveryAvailable')
      .lean();

    if (!shop || !shop.isActive || shop.status !== 'approved') {
      throw new AppError('Product not found', 404);
    }

    product.shopDetails = shop;

    // Never expose internal product audit fields publicly.
    delete product.createdBy;
    delete product.updatedBy;
    if (product.meta) delete product.meta.inventoryId;

    if (includeInventory) {
      const inventory = await Inventory.findOne({
        shop: product.shop,
        product: productId,
      }).lean();
      const availableQuantity = inventory?.availableQuantity || 0;
      // Expose only public stock status, not reorder point / batch / shelf / cost.
      product.availableQuantity = availableQuantity;
      product.isInStock = availableQuantity > 0;
      product.inventory = { availableQuantity, isInStock: availableQuantity > 0 };
    }

    return product;
  }

  // Update product
  async updateProduct(productId, userId, updateData, images = []) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      const prodQuery = Product.findById(productId)
        .populate('shop');
      if (session) prodQuery.session(session);
      const product = await prodQuery;

      if (!product) {
        throw new AppError('Product not found', 404);
      }

      // Check ownership
      if (product.shop.owner.toString() !== userId) {
        throw new AppError('You do not own this product', 403);
      }

      const before = product.toObject();

      // Process new images if provided
      if (images && images.length > 0) {
        const newImages = images.map((img, index) => ({
          url: imageToBase64(img.buffer, img.mimetype),
          contentType: img.mimetype,
          isPrimary: product.images.length === 0 && index === 0,
        }));
        updateData.images = [...product.images, ...newImages];
      }

      if (Object.prototype.hasOwnProperty.call(updateData, 'options')) {
        updateData.options = normalizeProductOptions(updateData.options);
      }

      // Update product
      Object.assign(product, updateData);
      product.updatedBy = userId;
      await product.save(session ? { session } : {});

      // Audit log
      await AuditLog.log({
        user: { _id: userId },
        action: 'update',
        entityType: 'Product',
        entityId: product._id,
        changes: { before, after: product.toObject() },
        metadata: { method: 'updateProduct' },
        shop: product.shop._id,
      }, session || undefined);

      if (session) await session.commitTransaction();
      return product;
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  // Delete product (soft delete)
  async deleteProduct(productId, userId) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      const delQuery = Product.findById(productId)
        .populate('shop');
      if (session) delQuery.session(session);
      const product = await delQuery;

      if (!product) {
        throw new AppError('Product not found', 404);
      }

      // Check ownership
      if (product.shop.owner.toString() !== userId) {
        throw new AppError('You do not own this product', 403);
      }

      // Check if product has pending orders
      const Order = (await import('../models/Order.js')).default;
      const pendingQuery = Order.findOne({
        'items.product': productId,
        status: { $in: ['requested', 'accepted'] },
      });
      if (session) pendingQuery.session(session);
      const pendingOrders = await pendingQuery;

      if (pendingOrders) {
        throw new AppError('Cannot delete product with pending orders', 400);
      }

      // Soft delete
      product.isActive = false;
      await product.save(session ? { session } : {});

      // Also deactivate inventory
      await Inventory.findOneAndUpdate(
        { product: productId },
        { isActive: false },
        session ? { session } : {}
      );

      // Audit log
      await AuditLog.log({
        user: { _id: userId },
        action: 'delete',
        entityType: 'Product',
        entityId: product._id,
        changes: { before: { isActive: true }, after: { isActive: false } },
        metadata: { method: 'deleteProduct' },
        shop: product.shop._id,
      }, session || undefined);

      if (session) await session.commitTransaction();
      return true;
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  // Bulk create/update products
  async bulkUpsertProducts(shopId, userId, products) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      const results = {
        created: [],
        updated: [],
        failed: [],
      };

      for (const productData of products) {
        try {
          let product;
          
          if (productData._id) {
            // Update existing
            product = await Product.findOne({
              _id: productData._id,
              shop: shopId,
            }).session(session);

            if (product) {
              const before = product.toObject();
              Object.assign(product, productData);
              product.updatedBy = userId;
              await product.save({ session });
              results.updated.push(product._id);
            }
          } else {
            // Create new
            product = await Product.create([{
              ...productData,
              shop: shopId,
              createdBy: userId,
            }], { session });
            results.created.push(product[0]._id);
          }
        } catch (error) {
          results.failed.push({
            data: productData,
            error: error.message,
          });
        }
      }

      if (session) await session.commitTransaction();
      return results;
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  // Search products across shops
  async searchProducts(query, lat, lng, radius = 10, filters = {}) {
    const {
      page = 1,
      limit = 20,
      category,
      categoryId,
      subcategoryId,
      masterProductId,
      productVariantId,
      productTypeId,
      attributes,
      minPrice,
      maxPrice,
      sortBy = 'relevance',
    } = filters;

    const skip = (page - 1) * limit;

    await productProjectionService.ensureBackfillCoverage();
    const visibilityMatch = await productProjectionService.getPublicProductVisibilityMatch();

    // Build pipeline
    const pipeline = [];

    if (query && typeof query === 'string' && query.trim() !== '') {
      pipeline.push({
        $match: {
          $text: { $search: query },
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
        },
      });
    } else {
      pipeline.push({
        $match: {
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
        },
      });
    }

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
          'shopDetails.status': 'approved',
          'shopDetails.isActive': true,
        },
      },
      {
        $lookup: {
          from: 'inventories',
          localField: '_id',
          foreignField: 'product',
          as: 'inventory',
        },
      },
      { $unwind: { path: '$inventory', preserveNullAndEmptyArrays: true } },
    );

    // Haversine distance using native MongoDB math operators
    const toRad = (deg) => ({ $multiply: [deg, Math.PI / 180] });
    const lat1Rad = toRad(lat);
    const lat2Rad = toRad({ $arrayElemAt: ['$shopDetails.location.coordinates', 1] });
    const lng2Rad = toRad({ $arrayElemAt: ['$shopDetails.location.coordinates', 0] });
    const dLat = { $subtract: [lat2Rad, lat1Rad] };
    const dLng = { $subtract: [lng2Rad, toRad(lng)] };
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
    const distanceExpr = {
      $multiply: [
        6371,
        { $multiply: [2, { $atan2: [{ $sqrt: a }, { $sqrt: { $subtract: [1, a] } }] }] },
      ],
    };

    pipeline.push(
      {
        $addFields: {
          availableQuantity: { $ifNull: ['$inventory.availableQuantity', 0] },
          isInStock: { $gt: [{ $ifNull: ['$inventory.availableQuantity', 0] }, 0] },
          distance: distanceExpr,
        },
      },
      {
        $match: {
          distance: { $lte: Math.min(parseFloat(radius) || 10, MAX_DISTANCE_KM) },
        },
      },
    );

    // Add filters
    if (category) {
      pipeline.push({ $match: { category } });
    }

    if (minPrice || maxPrice) {
      const priceMatch = {};
      if (minPrice) priceMatch.$gte = parseFloat(minPrice);
      if (maxPrice) priceMatch.$lte = parseFloat(maxPrice);
      pipeline.push({ $match: { price: priceMatch } });
    }

    // Strip inventory internals and private shop fields from the public result
    // (keeps distance/score/availableQuantity used by later stages).
    pipeline.push({
      $project: {
        inventory: 0,
        createdBy: 0,
        updatedBy: 0,
        'meta.inventoryId': 0,
        'shopDetails.governmentId': 0,
        'shopDetails.gstNumber': 0,
        'shopDetails.owner': 0,
        'shopDetails.verifiedBy': 0,
        'shopDetails.statusReason': 0,
        'shopDetails.meta': 0,
        'shopDetails.bookingSettings': 0,
        'shopDetails.email': 0,
        'shopDetails.__v': 0,
      },
    });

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
        sortStage.distance = 1;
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
    pipeline.push({ $sort: sortStage });

    // Add pagination
    pipeline.push(
      { $skip: skip },
      { $limit: parseInt(limit) }
    );

    const products = await Product.aggregate(pipeline);

    // Get total count (separate query for performance)
    const countPipeline = [...pipeline];
    countPipeline.splice(-2, 2); // Remove skip and limit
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
}

export default new ProductService();
