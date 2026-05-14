import mongoose from 'mongoose';
import { INVENTORY_MOVEMENT_TYPES } from '../../config/catalogConstants.js';

const inventoryMovementSchema = new mongoose.Schema(
  {
    shopInventoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ShopInventory',
      required: true,
      index: true,
    },
    shopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
      index: true,
    },
    masterProductId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MasterProduct',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: Object.values(INVENTORY_MOVEMENT_TYPES),
      required: true,
      index: true,
    },
    quantityDelta: {
      type: Number,
      required: true,
    },
    beforeQuantity: {
      type: Number,
      required: true,
      min: 0,
    },
    afterQuantity: {
      type: Number,
      required: true,
      min: 0,
    },
    reason: String,
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
    },
    source: {
      type: String,
      default: 'dashboard',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    collection: 'inventory_movements',
  }
);

inventoryMovementSchema.index({ shopInventoryId: 1, createdAt: -1 });
inventoryMovementSchema.index({ shopId: 1, masterProductId: 1, createdAt: -1 });

const InventoryMovement = mongoose.model(
  'InventoryMovement',
  inventoryMovementSchema
);

export default InventoryMovement;
