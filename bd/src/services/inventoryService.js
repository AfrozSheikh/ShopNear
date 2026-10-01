import Inventory from '../models/Inventory.js';
import Product from '../models/Product.js';
import Shop from '../models/Shop.js';
import Order from '../models/Order.js';
import ShopInventory from '../models/inventory/ShopInventory.js';
import InventoryMovement from '../models/inventory/InventoryMovement.js';
import productProjectionService from './projections/productProjectionService.js';
import AppError from '../utils/AppError.js';
import AuditLog from '../models/AuditLog.js';
import { INVENTORY_MOVEMENT_TYPES } from '../config/catalogConstants.js';
import mongoose from 'mongoose';

export const ORDER_INVENTORY_STATE = {
  RESERVED: 'reserved',
  COMMITTED: 'committed',
  RELEASED: 'released',
  RESTOCKED: 'restocked',
};

// An order line's stock lives in one of two places. Listings built from the admin
// catalog are owned by ShopInventory — the collection the owner's dashboard reads
// and edits — and their legacy Inventory row is only a projection that
// productProjectionService rewrites from it on every sync, so writing stock there
// alone is invisible to the owner and gets overwritten. Older hand-made listings
// have no ShopInventory row and are owned by Inventory directly.
const STOCK_PATHS = {
  shopInventory: {
    stock: 'stock.stockQuantity',
    reserved: 'stock.reservedQuantity',
    available: 'stock.availableQuantity',
  },
  legacy: {
    stock: 'quantity',
    reserved: 'reservedQuantity',
    available: 'availableQuantity',
  },
};

// Pipeline update so the arithmetic happens atomically on the server and each
// counter floors at zero. Floors matter for release/sale on reservations that
// drifted (e.g. orders placed before stock moved to ShopInventory): the order must
// still close even if the held count is lower than expected.
const buildStockPipeline = (paths, { stockDelta = 0, reservedDelta = 0 }) => [
  {
    $set: {
      [paths.stock]: { $max: [0, { $add: [{ $ifNull: [`$${paths.stock}`, 0] }, stockDelta] }] },
      [paths.reserved]: { $max: [0, { $add: [{ $ifNull: [`$${paths.reserved}`, 0] }, reservedDelta] }] },
    },
  },
  {
    $set: {
      [paths.available]: { $max: [0, { $subtract: [`$${paths.stock}`, `$${paths.reserved}`] }] },
    },
  },
];

const hasAvailable = (paths, quantity) => ({
  $expr: {
    $gte: [
      { $subtract: [{ $ifNull: [`$${paths.stock}`, 0] }, { $ifNull: [`$${paths.reserved}`, 0] }] },
      quantity,
    ],
  },
});

// Same arithmetic for one row of ShopInventory.variantStock, followed by the
// parent totals re-derived from every row (switched-off combinations hold stock
// but are not available), all in one atomic update.
const buildCombinationStockPipeline = (signature, { stockDelta = 0, reservedDelta = 0 }) => {
  const floorAdd = (field, delta) => ({
    $max: [0, { $add: [{ $ifNull: [`$$row.${field}`, 0] }, delta] }],
  });
  const rowAvailable = {
    $cond: [
      { $eq: ['$$row.isActive', false] },
      0,
      { $max: [0, { $subtract: [{ $ifNull: ['$$row.stockQuantity', 0] }, { $ifNull: ['$$row.reservedQuantity', 0] }] }] },
    ],
  };

  return [
    {
      $set: {
        variantStock: {
          $map: {
            input: '$variantStock',
            as: 'row',
            in: {
              $cond: [
                { $eq: ['$$row.signature', signature] },
                {
                  $mergeObjects: [
                    '$$row',
                    {
                      stockQuantity: floorAdd('stockQuantity', stockDelta),
                      reservedQuantity: floorAdd('reservedQuantity', reservedDelta),
                    },
                  ],
                },
                '$$row',
              ],
            },
          },
        },
      },
    },
    {
      $set: {
        variantStock: {
          $map: {
            input: '$variantStock',
            as: 'row',
            in: {
              $mergeObjects: [
                '$$row',
                {
                  availableQuantity: {
                    $max: [0, { $subtract: ['$$row.stockQuantity', '$$row.reservedQuantity'] }],
                  },
                },
              ],
            },
          },
        },
      },
    },
    {
      $set: {
        'stock.stockQuantity': { $sum: '$variantStock.stockQuantity' },
        'stock.reservedQuantity': { $sum: '$variantStock.reservedQuantity' },
        'stock.availableQuantity': {
          $sum: { $map: { input: '$variantStock', as: 'row', in: rowAvailable } },
        },
      },
    },
  ];
};

const describeCombination = (row) =>
  (row?.selection || []).map((pick) => pick.value).join(' / ');

const toOrderLines = (items = []) =>
  items.map((item) => {
    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new AppError(`Invalid quantity for product ${item.productId}`, 400);
    }
    return { productId: item.productId, quantity, variantKey: item.variantKey || undefined };
  });

const orderItemsToLines = (items = []) =>
  items.map((item) => ({
    productId: item.product,
    quantity: item.quantity,
    variantKey: item.variantKey || undefined,
  }));

// How each lifecycle step moves the on-hand and held counters for `q` units.
const STOCK_CHANGES = {
  reserve: { movementType: INVENTORY_MOVEMENT_TYPES.RESERVE, deltas: (q) => ({ reservedDelta: q }) },
  release: { movementType: INVENTORY_MOVEMENT_TYPES.RELEASE, deltas: (q) => ({ reservedDelta: -q }) },
  sale: { movementType: INVENTORY_MOVEMENT_TYPES.SALE, deltas: (q) => ({ stockDelta: -q, reservedDelta: -q }) },
  restock: { movementType: INVENTORY_MOVEMENT_TYPES.RETURN, deltas: (q) => ({ stockDelta: q }) },
};

const MOVEMENT_REASONS = {
  [INVENTORY_MOVEMENT_TYPES.RESERVE]: 'Reserved for order',
  [INVENTORY_MOVEMENT_TYPES.RELEASE]: 'Reservation released',
  [INVENTORY_MOVEMENT_TYPES.SALE]: 'Sold',
  [INVENTORY_MOVEMENT_TYPES.RETURN]: 'Returned to stock after cancellation',
};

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

  // ── Order stock lifecycle ──────────────────────────────────────────────────
  // Placing an order reserves its stock (available drops, on-hand stays), the
  // shop accepting it commits the sale (on-hand drops), and rejection,
  // cancellation or a failed payment hands it back. Each order records where it
  // stands in `inventoryState`, and every transition is claimed on the Order with
  // a conditional update first, so a double-clicked accept, a retried webhook or
  // a cancel racing an accept can never move the same stock twice.

  // Apply one stock change to a single order line. Returns false when the line has
  // no stock row (the owner removed the listing since the order was placed).
  async applyLineChange(shopId, line, change, { orderId, actorId, session, requireAvailable = false }) {
    const options = { new: true, ...(session ? { session } : {}) };
    const shopInventoryFilter = { _id: line.productId, shopId };
    const managedByShopInventory = await ShopInventory.findOne(shopInventoryFilter)
      .select('shopId trackVariantStock variantStock.signature variantStock.selection')
      .session(session)
      .lean();

    if (managedByShopInventory?.trackVariantStock) {
      return this.applyCombinationChange(managedByShopInventory, line, change, {
        orderId,
        actorId,
        session,
        requireAvailable,
      });
    }

    if (managedByShopInventory) {
      const paths = STOCK_PATHS.shopInventory;
      const updated = await ShopInventory.findOneAndUpdate(
        { ...shopInventoryFilter, ...(requireAvailable ? hasAvailable(paths, line.quantity) : {}) },
        buildStockPipeline(paths, change.deltas(line.quantity)),
        options
      ).lean();

      if (!updated) {
        throw new AppError(`Insufficient stock for product ${line.productId}`, 400);
      }

      await productProjectionService.syncProjectionForInventory(updated._id, {
        inventoryDoc: updated,
        session,
      });
      await this.recordOrderMovement(updated, change, line.quantity, { orderId, actorId, session });
      return true;
    }

    const paths = STOCK_PATHS.legacy;
    const legacyFilter = { shop: shopId, product: line.productId };
    const updated = await Inventory.findOneAndUpdate(
      { ...legacyFilter, ...(requireAvailable ? hasAvailable(paths, line.quantity) : {}) },
      buildStockPipeline(paths, change.deltas(line.quantity)),
      options
    ).lean();

    if (updated) {
      return true;
    }

    if (requireAvailable) {
      const exists = await Inventory.exists(legacyFilter).session(session);
      throw new AppError(
        exists
          ? `Insufficient stock for product ${line.productId}`
          : `Product ${line.productId} not found in inventory`,
        400
      );
    }

    return false;
  }

  // Stock change for a listing tracked per combination. The line's variantKey
  // picks the row; the parent totals follow in the same update. A line with no
  // matching row (an order placed before per-combination tracking was turned
  // on, or a combination the owner has since removed) cannot be placed on any
  // shelf, so it is skipped rather than written to totals that are derived.
  async applyCombinationChange(inventory, line, change, { orderId, actorId, session, requireAvailable }) {
    const row = line.variantKey
      ? (inventory.variantStock || []).find((entry) => entry.signature === line.variantKey)
      : null;

    if (!row) {
      if (requireAvailable) {
        throw new AppError('The selected combination is no longer available', 400);
      }
      return false;
    }

    const updated = await ShopInventory.findOneAndUpdate(
      {
        _id: inventory._id,
        shopId: inventory.shopId,
        variantStock: {
          $elemMatch: {
            signature: line.variantKey,
            ...(requireAvailable ? { isActive: { $ne: false }, availableQuantity: { $gte: line.quantity } } : {}),
          },
        },
      },
      buildCombinationStockPipeline(line.variantKey, change.deltas(line.quantity)),
      { new: true, ...(session ? { session } : {}) }
    ).lean();

    if (!updated) {
      throw new AppError(`${describeCombination(row) || 'This combination'} is out of stock`, 400);
    }

    await productProjectionService.syncProjectionForInventory(updated._id, {
      inventoryDoc: updated,
      session,
    });
    await this.recordOrderMovement(updated, change, line.quantity, { orderId, actorId, session });
    return true;
  }

  // Movement rows are the owner's stock history; a failed write must not undo a
  // stock change that already happened.
  async recordOrderMovement(shopInventory, change, quantity, { orderId, actorId, session }) {
    if (!actorId) {
      return;
    }

    const afterQuantity = shopInventory.stock?.stockQuantity || 0;
    const { stockDelta = 0, reservedDelta = 0 } = change.deltas(quantity);

    try {
      await InventoryMovement.create([{
        shopInventoryId: shopInventory._id,
        shopId: shopInventory.shopId,
        masterProductId: shopInventory.masterProductId,
        type: change.movementType,
        // Sales and returns move on-hand stock; reserve/release move what is
        // available to sell, so their delta is the change in availability.
        quantityDelta: stockDelta || -reservedDelta,
        beforeQuantity: Math.max(0, afterQuantity - stockDelta),
        afterQuantity,
        reason: MOVEMENT_REASONS[change.movementType],
        orderId,
        source: 'order',
        createdBy: actorId,
      }], session ? { session } : {});
    } catch (error) {
      console.error('[InventoryService] Failed to record inventory movement:', error.message);
    }
  }

  // Apply a change to every line. With requireAvailable (reservations) this is
  // all-or-nothing: lines already reserved are handed back if a later one fails,
  // because without a transaction nothing else would roll them back.
  async applyOrderChange(shopId, items, change, context) {
    const lines = toOrderLines(items);
    const applied = [];

    try {
      for (const line of lines) {
        const touched = await this.applyLineChange(shopId, line, change, context);
        if (touched) {
          applied.push(line);
        } else {
          console.warn(
            `[InventoryService] No stock row for product ${line.productId} in shop ${shopId}; skipped ${change.movementType}`
          );
        }
      }
    } catch (error) {
      if (context.requireAvailable && applied.length && !context.session) {
        for (const line of applied) {
          await this.applyLineChange(shopId, line, STOCK_CHANGES.release, {
            ...context,
            requireAvailable: false,
          }).catch((rollbackError) =>
            console.error('[InventoryService] Failed to roll back partial reservation:', rollbackError.message)
          );
        }
      }
      throw error;
    }
  }

  // Claim `from → to` on the order, run the stock change, and give the claim back
  // if the change fails. Returns false when a duplicate request already made this
  // exact transition; throws 409 when the order moved somewhere else meanwhile.
  async transitionOrder(order, fromStates, toState, change, { actorId, session, requireAvailable = false }) {
    const sessionOptions = session ? { session } : {};
    const previousState = order.inventoryState ?? null;
    const claim = await Order.updateOne(
      { _id: order._id, inventoryState: { $in: fromStates } },
      { $set: { inventoryState: toState } },
      sessionOptions
    );

    if (claim.modifiedCount !== 1) {
      const current = await Order.findById(order._id).select('inventoryState').session(session).lean();
      if (current?.inventoryState === toState) {
        order.inventoryState = toState;
        return false;
      }
      throw new AppError('This order was updated by another request — refresh and try again', 409);
    }

    try {
      await this.applyOrderChange(order.shop, orderItemsToLines(order.items), change, {
        orderId: order._id,
        actorId,
        session,
        requireAvailable,
      });
    } catch (error) {
      if (!session) {
        await Order.updateOne(
          { _id: order._id, inventoryState: toState },
          previousState ? { $set: { inventoryState: previousState } } : { $unset: { inventoryState: 1 } }
        ).catch((revertError) =>
          console.error('[InventoryService] Failed to revert inventory claim:', revertError.message)
        );
      }
      throw error;
    }

    // Keep the caller's document in step without marking the path dirty, so its
    // next save does not write a stale value over a concurrent transition.
    order.inventoryState = toState;
    order.unmarkModified?.('inventoryState');
    return true;
  }

  // Hold stock for a new order. The Order does not exist yet, so the caller
  // creates it with inventoryState 'reserved' once this succeeds.
  async reserveForNewOrder(orderId, shopId, items, actorId, session = null) {
    await this.applyOrderChange(shopId, items, STOCK_CHANGES.reserve, {
      orderId,
      actorId,
      session,
      requireAvailable: true,
    });
  }

  // Hand back stock held for an order that was never created or was discarded.
  async releaseForNewOrder(orderId, shopId, items, actorId, session = null) {
    await this.applyOrderChange(shopId, items, STOCK_CHANGES.release, { orderId, actorId, session });
  }

  // Shop accepted: the held units leave the shelf. Orders placed before
  // inventoryState existed (null) were reserved at placement too.
  async commitOrderStock(order, actorId, session = null) {
    return this.transitionOrder(
      order,
      [ORDER_INVENTORY_STATE.RESERVED, null],
      ORDER_INVENTORY_STATE.COMMITTED,
      STOCK_CHANGES.sale,
      { actorId, session }
    );
  }

  // Order closed before the shop accepted (rejected, cancelled, payment failed).
  async releaseOrderStock(order, actorId, session = null) {
    return this.transitionOrder(
      order,
      [ORDER_INVENTORY_STATE.RESERVED, null],
      ORDER_INVENTORY_STATE.RELEASED,
      STOCK_CHANGES.release,
      { actorId, session }
    );
  }

  // Order cancelled after the shop accepted: the sold units go back on the shelf.
  async restockOrderStock(order, actorId, session = null) {
    return this.transitionOrder(
      order,
      [ORDER_INVENTORY_STATE.COMMITTED],
      ORDER_INVENTORY_STATE.RESTOCKED,
      STOCK_CHANGES.restock,
      { actorId, session }
    );
  }

  // A captured payment revived an order that had been closed as unpaid. Stock must
  // be genuinely available again, or the order cannot be restored.
  async reReserveOrderStock(order, actorId, session = null) {
    return this.transitionOrder(
      order,
      [ORDER_INVENTORY_STATE.RELEASED, null],
      ORDER_INVENTORY_STATE.RESERVED,
      STOCK_CHANGES.reserve,
      { actorId, session, requireAvailable: true }
    );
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