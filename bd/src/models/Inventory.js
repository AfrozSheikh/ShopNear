import mongoose from 'mongoose';

const inventorySchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
      index: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0, 'Quantity cannot be negative'],
      default: 0,
    },
    reservedQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },
    availableQuantity: {
      type: Number,
      default: 0,
    },
    lowStockThreshold: {
      type: Number,
      default: 5,
      min: 0,
    },
    reorderPoint: {
      type: Number,
      default: 10,
      min: 0,
    },
    maxStockLevel: {
      type: Number,
      min: 0,
    },
    locationInShop: String,
    batchNumber: String,
    expiryDate: Date,
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    lastUpdatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    lastUpdatedAt: {
      type: Date,
      default: Date.now,
    },
    meta: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound indexes
inventorySchema.index({ shop: 1, product: 1 }, { unique: true });
inventorySchema.index({ quantity: 1, lowStockThreshold: 1 });
inventorySchema.index({ expiryDate: 1 }, { sparse: true });

// Pre-save middleware to calculate available quantity
inventorySchema.pre('save', function (next) {
  this.availableQuantity = Math.max(0, this.quantity - this.reservedQuantity);
  next();
});

// Pre-update middleware
inventorySchema.pre('findOneAndUpdate', function (next) {
  this.set({ lastUpdatedAt: new Date() });
  next();
});

// Method to check if stock is available
inventorySchema.methods.isAvailable = function (requestedQuantity = 1) {
  return this.availableQuantity >= requestedQuantity;
};

// Method to reserve stock
inventorySchema.methods.reserve = async function (quantity = 1, session = null) {
  if (!this.isAvailable(quantity)) {
    throw new Error('Insufficient stock');
  }
  
  this.reservedQuantity += quantity;
  this.availableQuantity = this.quantity - this.reservedQuantity;
  
  const options = session ? { session } : {};
  await this.save(options);
  
  return true;
};

// Method to release reserved stock
inventorySchema.methods.release = async function (quantity = 1, session = null) {
  if (this.reservedQuantity < quantity) {
    throw new Error('Cannot release more than reserved quantity');
  }
  
  this.reservedQuantity -= quantity;
  this.availableQuantity = this.quantity - this.reservedQuantity;
  
  const options = session ? { session } : {};
  await this.save(options);
  
  return true;
};

// Method to confirm reserved stock (reduce actual quantity)
inventorySchema.methods.confirmReservation = async function (quantity = 1, session = null) {
  if (this.reservedQuantity < quantity) {
    throw new Error('Insufficient reserved quantity');
  }
  
  this.quantity -= quantity;
  this.reservedQuantity -= quantity;
  this.availableQuantity = this.quantity - this.reservedQuantity;
  
  const options = session ? { session } : {};
  await this.save(options);
  
  return true;
};

// Method to update stock
inventorySchema.methods.updateStock = async function (
  newQuantity,
  userId,
  session = null
) {
  const oldQuantity = this.quantity;
  const quantityChange = newQuantity - oldQuantity;
  
  this.quantity = newQuantity;
  this.availableQuantity = this.quantity - this.reservedQuantity;
  this.lastUpdatedBy = userId;
  this.lastUpdatedAt = new Date();
  
  const options = session ? { session } : {};
  await this.save(options);
  
  return {
    oldQuantity,
    newQuantity,
    quantityChange,
  };
};

// Static method to check low stock
inventorySchema.statics.getLowStockItems = function (shopId) {
  return this.find({
    shop: shopId,
    $expr: { $lte: ['$quantity', '$lowStockThreshold'] },
    isActive: true,
  }).populate('product');
};

const Inventory = mongoose.model('Inventory', inventorySchema);

export default Inventory;