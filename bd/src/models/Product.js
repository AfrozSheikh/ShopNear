import mongoose from 'mongoose';
import { emitListingChanges } from '../utils/listingEvents.js';

const productSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      minlength: [2, 'Product name must be at least 2 characters'],
      maxlength: [200, 'Product name cannot exceed 200 characters'],
      index: true,
    },
    description: {
      type: String,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Product category is required'],
      index: true,
    },
    subCategory: String,
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    mrp: {
      type: Number,
      min: [0, 'MRP cannot be negative'],
    },
    unit: {
      type: String,
      required: [true, 'Unit is required'],
      enum: [
        'piece', 'kg', 'g', 'liter', 'ml', 'dozen', 'box', 'packet', 'bottle', 'plate',
        'bundle', 'roll', 'meter', 'yard', 'quintal', 'nos', 'set', 'pair',
      ],
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0.01, 'Quantity must be greater than 0'],
    },
    images: [
      {
        url: String,
        contentType: String,
        isPrimary: {
          type: Boolean,
          default: false,
        },
        uploadedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    sku: {
      type: String,
      sparse: true,
      index: true,
    },
    barcode: String,
    brand: String,
    tags: [String],
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    taxRate: {
      type: Number,
      default: 0,
      enum: {
        values: [0, 5, 12, 18, 28],
        message: 'GST rate must be a valid slab: 0, 5, 12, 18, or 28',
      },
    },
    hsnCode: String,
    // Choices the customer must make when ordering (see utils/productOptions.js).
    // Projected from ShopInventory.options for catalog-managed listings.
    options: [
      {
        _id: false,
        key: { type: String, required: true, trim: true },
        label: { type: String, required: true, trim: true, maxlength: 40 },
        values: [{ type: String, trim: true, maxlength: 60 }],
        required: { type: Boolean, default: true },
      },
    ],
    // Per-combination availability and price, projected from
    // ShopInventory.variantStock when the owner tracks stock per combination.
    // Empty for listings whose stock is held for the product as a whole.
    variantCombinations: [
      {
        _id: false,
        signature: { type: String, required: true },
        selection: [
          {
            _id: false,
            key: { type: String, required: true },
            label: { type: String, required: true },
            value: { type: String, required: true },
          },
        ],
        availableQuantity: { type: Number, default: 0 },
        price: Number,
        isActive: { type: Boolean, default: true },
      },
    ],
    meta: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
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
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
productSchema.index({ name: 'text', description: 'text', tags: 'text' });
productSchema.index({ shop: 1, category: 1 });
productSchema.index({ shop: 1, isActive: 1 });
// Category pages, their counts and the sitemap filter on the catalogue ids.
productSchema.index({ 'meta.catalogCategoryId': 1, 'meta.catalogSubcategoryId': 1, isActive: 1 });
productSchema.index({ price: 1 });
productSchema.index({ createdAt: -1 });

// Virtual for inventory
productSchema.virtual('inventory', {
  ref: 'Inventory',
  localField: '_id',
  foreignField: 'product',
  justOne: true,
});

// Pre-save middleware
productSchema.pre('save', function (next) {
  if (!this.mrp) {
    this.mrp = this.price;
  }
  next();
});

// Method to get price with tax
productSchema.methods.getPriceWithTax = function () {
  return this.price * (1 + this.taxRate / 100);
};

// Static method to get products by category
productSchema.statics.getProductsByCategory = async function (shopId, category) {
  return this.find({ shop: shopId, category, isActive: true })
    .sort({ name: 1 })
    .populate('inventory');
};

// Location pages and the content report count products; tell their caches.
productSchema.plugin(emitListingChanges, { source: 'product' });

const Product = mongoose.model('Product', productSchema);

export default Product;