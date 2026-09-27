import mongoose from 'mongoose';
import {
  INVENTORY_AVAILABILITY_STATUSES,
  PRICE_MODES,
} from '../../config/catalogConstants.js';

const shopInventorySchema = new mongoose.Schema(
  {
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
    productVariantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProductVariant',
      index: true,
    },
    pricing: {
      mode: {
        type: String,
        enum: Object.values(PRICE_MODES),
        default: PRICE_MODES.DEFAULT,
      },
      useDefaultPrice: {
        type: Boolean,
        default: true,
      },
      customPrice: {
        type: Number,
        min: [0, 'Custom price cannot be negative'],
      },
      discountPrice: {
        type: Number,
        min: [0, 'Discount price cannot be negative'],
      },
      effectivePrice: {
        type: Number,
        min: [0, 'Effective price cannot be negative'],
      },
      lastPriceSyncAt: Date,
    },
    stock: {
      stockQuantity: {
        type: Number,
        default: 0,
        min: [0, 'Stock quantity cannot be negative'],
      },
      reservedQuantity: {
        type: Number,
        default: 0,
        min: [0, 'Reserved quantity cannot be negative'],
      },
      availableQuantity: {
        type: Number,
        default: 0,
        min: [0, 'Available quantity cannot be negative'],
      },
      minimumStockAlert: {
        type: Number,
        default: 5,
        min: [0, 'Minimum stock alert cannot be negative'],
      },
      reorderPoint: {
        type: Number,
        default: 10,
        min: [0, 'Reorder point cannot be negative'],
      },
      maxStockLevel: {
        type: Number,
        min: [0, 'Max stock level cannot be negative'],
      },
    },
    availabilityStatus: {
      type: String,
      enum: Object.values(INVENTORY_AVAILABILITY_STATUSES),
      default: INVENTORY_AVAILABILITY_STATUSES.AVAILABLE,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    // Shop-authored specification overrides. Each entry wins over the master
    // product / variant attribute carrying the same normalized label, so an
    // owner can correct or extend what the admin catalog says about the item
    // they actually stock.
    specifications: [
      {
        _id: false,
        key: {
          type: String,
          required: true,
          trim: true,
        },
        label: {
          type: String,
          required: true,
          trim: true,
          maxlength: [60, 'Specification label cannot exceed 60 characters'],
        },
        value: {
          type: String,
          required: true,
          trim: true,
          maxlength: [200, 'Specification value cannot exceed 200 characters'],
        },
      },
    ],
    // Choices the customer picks when ordering this listing ("Size: S / M / L").
    // Normalized by utils/productOptions.js and projected onto Product.options.
    options: [
      {
        _id: false,
        key: { type: String, required: true, trim: true },
        label: { type: String, required: true, trim: true, maxlength: 40 },
        values: [{ type: String, trim: true, maxlength: 60 }],
      },
    ],
    merchandising: {
      featuredRank: Number,
      shelfLabel: String,
    },
    operational: {
      locationInShop: String,
      batchNumber: String,
      expiryDate: Date,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    collection: 'shop_inventories',
  }
);

shopInventorySchema.index(
  { shopId: 1, masterProductId: 1 },
  {
    unique: true,
    // MongoDB rejects $exists:false in a partial index ("Expression not supported
    // in partial index: $not"), so this index never built. Equality against null
    // is supported and matches both a missing field and an explicit null — the
    // two ways a variant-less stock row is written.
    partialFilterExpression: { productVariantId: null },
  }
);
shopInventorySchema.index(
  { shopId: 1, masterProductId: 1, productVariantId: 1 },
  {
    unique: true,
    // $type keeps explicit nulls out of this index; they belong to the one above.
    partialFilterExpression: { productVariantId: { $type: 'objectId' } },
  }
);
shopInventorySchema.index({ shopId: 1, isActive: 1, availabilityStatus: 1 });
shopInventorySchema.index({
  shopId: 1,
  'stock.availableQuantity': 1,
  'stock.minimumStockAlert': 1,
});

shopInventorySchema.pre('validate', function (next) {
  const stock = this.stock || {};
  stock.stockQuantity = stock.stockQuantity || 0;
  stock.reservedQuantity = stock.reservedQuantity || 0;
  stock.availableQuantity = Math.max(
    0,
    stock.stockQuantity - stock.reservedQuantity
  );
  this.stock = stock;

  const pricing = this.pricing || {};
  pricing.mode = pricing.useDefaultPrice === false
    ? PRICE_MODES.CUSTOM
    : (pricing.mode || PRICE_MODES.DEFAULT);
  pricing.useDefaultPrice = pricing.mode === PRICE_MODES.DEFAULT;
  this.pricing = pricing;

  next();
});

const ShopInventory = mongoose.model('ShopInventory', shopInventorySchema);

export default ShopInventory;
