import Inventory from '../models/Inventory.js';
import Product from '../models/Product.js';
import Shop from '../models/Shop.js';
import AppError from '../utils/AppError.js';
import AuditLog from '../models/AuditLog.js';
import mongoose from 'mongoose';

class InventoryService {
  // Get inventory by shop and product
  async getInventory(shopId, productId) {
    const inventory = await Inventory.findOne({ shop: shopId, product: productId })
      .populate('product', 'name price unit category')
      .lean();

    if (!inventory) {
      throw new AppError('Inventory not found', 404);
    }

    return inventory;
  }

  // Get all inventory for a shop
  async getShopInventory(shopId, query = {}) {
    const {
      page = 1,
      limit = 20,
      lowStock,
      outOfStock,
      category,
      search,
    } = query;

    const skip = (page - 1) * limit;

    // Build filter
    const filter = { shop: new mongoose.Types.ObjectId(shopId), isActive: true };

    if (lowStock === 'true') {
      filter.$expr = { $lte: ['$quantity', '$lowStockThreshold'] };
    }

    if (outOfStock === 'true') {
      filter.quantity = 0;
    }

    // Get inventory with product details
    const pipeline = [
      { $match: filter },
      {
        $lookup: {
          from: 'products',
          localField: 'product',
          foreignField: '_id',
          as: 'productDetails',
        },
      },
      { $unwind: '$productDetails' },
      {
        $match: {
          'productDetails.isActive': true,
        },
      },
    ];

    // Add search filter
    if (search) {
      pipeline.push({
        $match: {
          'productDetails.name': { $regex: search, $options: 'i' },
        },
      });
    }

    // Add category filter
    if (category) {
      pipeline.push({
        $match: {
          'productDetails.category': category,
        },
      });
    }

    // Add pagination
    pipeline.push(
      { $sort: { 'productDetails.name': 1 } },
      { $skip: skip },
      { $limit: parseInt(limit) },
      {
        $project: {
          _id: 1,
          shop: 1,
          product: 1,
          quantity: 1,
          reservedQuantity: 1,
          availableQuantity: 1,
          lowStockThreshold: 1,
          reorderPoint: 1,
          lastUpdatedAt: 1,
          productDetails: 1,
        },
      }
    );

    const inventory = await Inventory.aggregate(pipeline);

    // Get total count
    const countPipeline = [...pipeline];
    countPipeline.splice(-4, 4); // Remove sort, skip, limit, project
    countPipeline.push({ $count: 'total' });
    const countResult = await Inventory.aggregate(countPipeline);
    const total = countResult[0]?.total || 0;

    return {
      inventory,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  // Update inventory quantity
  async updateInventory(shopId, productId, userId, quantity, adjustmentType = 'set', reason = null) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      const query = Inventory.findOne({ shop: shopId, product: productId });
      if (session) query.session(session);
      let inventory = await query;

      if (!inventory) {
        // Create inventory record if it doesn't exist yet
        const createOpts = session ? { session } : {};
        inventory = await Inventory.create([{
          shop: shopId,
          product: productId,
          quantity: 0,
          reservedQuantity: 0,
          lastUpdatedBy: userId,
        }], createOpts);
        inventory = inventory[0];
      }

      // Calculate final quantity based on adjustment type
      let newQuantity;
      if (adjustmentType === 'add') {
        newQuantity = inventory.quantity + quantity;
      } else if (adjustmentType === 'remove') {
        newQuantity = inventory.quantity - quantity;
        if (newQuantity < 0) {
          throw new AppError('Cannot remove more than current stock', 400);
        }
      } else {
        // 'set' — explicit absolute value
        newQuantity = quantity;
      }

      const updateResult = await inventory.updateStock(newQuantity, userId, session);

      // Audit log
      await AuditLog.log({
        user: { _id: userId },
        action: 'inventory_update',
        entityType: 'Inventory',
        entityId: inventory._id,
        changes: {
          before: { quantity: updateResult.oldQuantity },
          after: { quantity: updateResult.newQuantity },
        },
        metadata: {
          method: 'updateInventory',
          adjustmentType,
          quantityChange: updateResult.quantityChange,
          ...(reason && { reason }),
        },
        shop: shopId,
      }, session || undefined);

      if (session) await session.commitTransaction();
      return inventory;
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  // Bulk update inventory
  async bulkUpdateInventory(shopId, userId, updates) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      const results = {
        successful: [],
        failed: [],
      };

      for (const update of updates) {
        try {
          const { productId, quantity } = update;
          
          const bulkQuery = Inventory.findOne({ shop: shopId, product: productId });
            if (session) bulkQuery.session(session);
            let inventory = await bulkQuery;

          if (!inventory) {
            const bulkCreateOpts = session ? { session } : {};
            inventory = await Inventory.create([{
              shop: shopId,
              product: productId,
              quantity: 0,
              reservedQuantity: 0,
              lastUpdatedBy: userId,
            }], bulkCreateOpts);
            inventory = inventory[0];
          }

          await inventory.updateStock(quantity, userId, session);
          results.successful.push(productId);
        } catch (error) {
          results.failed.push({
            productId: update.productId,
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

  // Reserve inventory for order
  async reserveInventory(shopId, items, session) {
    const reservedItems = [];

    for (const item of items) {
      const inventory = await Inventory.findOne({
        shop: shopId,
        product: item.productId,
      }).session(session);

      if (!inventory) {
        throw new AppError(`Product ${item.productId} not found in inventory`, 400);
      }

      if (!inventory.isAvailable(item.quantity)) {
        throw new AppError(`Insufficient stock for product ${item.productId}`, 400);
      }

      await inventory.reserve(item.quantity, session);
      reservedItems.push({
        inventory,
        quantity: item.quantity,
      });
    }

    return reservedItems;
  }

  // Confirm reserved inventory (after order acceptance)
  async confirmReservation(shopId, items, session) {
    for (const item of items) {
      const inventory = await Inventory.findOne({
        shop: shopId,
        product: item.productId,
      }).session(session);

      if (!inventory) {
        throw new AppError(`Inventory not found for product ${item.productId}`, 400);
      }

      await inventory.confirmReservation(item.quantity, session);
    }
  }

  // Release reserved inventory (on order rejection/cancellation)
  async releaseReservation(shopId, items, session) {
    for (const item of items) {
      const inventory = await Inventory.findOne({
        shop: shopId,
        product: item.productId,
      }).session(session);

      if (inventory) {
        await inventory.release(item.quantity, session);
      }
    }
  }

  // Get low stock alerts
  async getLowStockAlerts(shopId) {
    const lowStockItems = await Inventory.find({
      shop: shopId,
      $expr: { $lte: ['$quantity', '$lowStockThreshold'] },
      isActive: true,
    }).populate('product', 'name sku category price');

    return lowStockItems.map(item => ({
      product: item.product,
      currentStock: item.quantity,
      threshold: item.lowStockThreshold,
      reorderPoint: item.reorderPoint,
      status: item.quantity === 0 ? 'out_of_stock' : 'low_stock',
    }));
  }

  // Get inventory value
  async getInventoryValue(shopId) {
    const result = await Inventory.aggregate([
      { $match: { shop: new mongoose.Types.ObjectId(shopId), isActive: true } },
      {
        $lookup: {
          from: 'products',
          localField: 'product',
          foreignField: '_id',
          as: 'productDetails',
        },
      },
      { $unwind: '$productDetails' },
      {
        $group: {
          _id: null,
          totalValue: {
            $sum: { $multiply: ['$quantity', '$productDetails.price'] },
          },
          totalProducts: { $sum: 1 },
          totalStock: { $sum: '$quantity' },
        },
      },
    ]);

    return result[0] || { totalValue: 0, totalProducts: 0, totalStock: 0 };
  }

  // Set low stock threshold
  async setLowStockThreshold(shopId, productId, userId, threshold) {
    const inventory = await Inventory.findOne({ shop: shopId, product: productId });
    
    if (!inventory) {
      throw new AppError('Inventory not found', 404);
    }

    inventory.lowStockThreshold = threshold;
    inventory.lastUpdatedBy = userId;
    await inventory.save();

    return inventory;
  }

  // Transfer inventory between products (if needed)
  async transferInventory(fromProductId, toProductId, shopId, userId, quantity) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      const fromQuery = Inventory.findOne({
        shop: shopId,
        product: fromProductId,
      });
      if (session) fromQuery.session(session);
      const fromInventory = await fromQuery;

      if (!fromInventory || fromInventory.quantity < quantity) {
        throw new AppError('Insufficient source inventory', 400);
      }

      const toQuery = Inventory.findOne({
        shop: shopId,
        product: toProductId,
      });
      if (session) toQuery.session(session);
      let toInventory = await toQuery;

      if (!toInventory) {
        const transferCreateOpts = session ? { session } : {};
        toInventory = await Inventory.create([{
          shop: shopId,
          product: toProductId,
          quantity: 0,
          reservedQuantity: 0,
          lastUpdatedBy: userId,
        }], transferCreateOpts);
        toInventory = toInventory[0];
      }

      // Reduce from source
      await fromInventory.updateStock(fromInventory.quantity - quantity, userId, session);

      // Add to destination
      await toInventory.updateStock(toInventory.quantity + quantity, userId, session);

      if (session) await session.commitTransaction();
      return { fromInventory, toInventory };
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }
}

export default new InventoryService();