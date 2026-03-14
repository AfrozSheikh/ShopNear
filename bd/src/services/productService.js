import Product from '../models/Product.js';
import Inventory from '../models/Inventory.js';
import Shop from '../models/Shop.js';
import AppError from '../utils/AppError.js';
import AuditLog from '../models/AuditLog.js';
import mongoose from 'mongoose';
import { imageToBase64 } from '../middleware/upload.js';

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

      // Create product
      const createOpts = session ? { session } : {};
      const product = await Product.create([{
        ...productData,
        shop: shopId,
        createdBy: userId,
      }], createOpts);

      // Create initial inventory record
      const initialStock = parseInt(productData.stock) || 0;
      await Inventory.create([{
        shop: shopId,
        product: product[0]._id,
        quantity: initialStock,
        reservedQuantity: 0,
        availableQuantity: initialStock,
        lastUpdatedBy: userId,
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
      search,
      inStock,
      sortBy = 'createdAt',
      sortOrder = -1,
    } = query;

    const skip = (page - 1) * limit;

    // Build filter
    const filter = { shop: new mongoose.Types.ObjectId(shopId), isActive: true };
    
    if (category) {
      filter.category = category;
    }

    if (search) {
      filter.$text = { $search: search };
    }

    // Get products with inventory
    const products = await Product.aggregate([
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
      { $match: inStock === 'true' ? { isInStock: true } : {} },
      { $sort: { [sortBy]: parseInt(sortOrder) } },
      { $skip: skip },
      { $limit: parseInt(limit) },
    ]);

    // Get total count
    const total = await Product.countDocuments(filter);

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
    const product = await Product.findById(productId).lean();
    
    if (!product) {
      throw new AppError('Product not found', 404);
    }

    if (includeInventory) {
      const inventory = await Inventory.findOne({ product: productId }).lean();
      product.inventory = inventory || { quantity: 0, availableQuantity: 0 };
      product.availableQuantity = product.inventory.availableQuantity || 0;
      product.isInStock = product.availableQuantity > 0;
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
      minPrice,
      maxPrice,
      sortBy = 'relevance',
    } = filters;

    const skip = (page - 1) * limit;

    // Build pipeline
    const pipeline = [];

    if (query && typeof query === 'string' && query.trim() !== '') {
      pipeline.push({
        $match: {
          $text: { $search: query },
          isActive: true,
        },
      });
    } else {
      pipeline.push({
        $match: { isActive: true },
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
          distance: { $lte: parseFloat(radius) },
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