import mongoose from 'mongoose';
import { CATALOG_UNIT_TYPES } from '../../config/catalogConstants.js';
import { normalizeName, slugify } from '../../utils/catalog.js';

const masterProductSchema = new mongoose.Schema(
  {
    productName: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      minlength: [2, 'Product name must be at least 2 characters'],
      maxlength: [200, 'Product name cannot exceed 200 characters'],
    },
    normalizedName: {
      type: String,
      required: true,
      index: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CatalogCategory',
      required: true,
      index: true,
    },
    subcategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CatalogSubcategory',
      required: true,
      index: true,
    },
    productTypeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProductType',
      index: true,
    },
    brandId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Brand',
      index: true,
    },
    categoryPath: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'CatalogCategory',
      },
    ],
    attributes: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },
    productImage: {
      primaryUrl: String,
      gallery: [
        {
          url: String,
          alt: String,
          sortOrder: {
            type: Number,
            default: 0,
          },
        },
      ],
    },
    description: {
      type: String,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    unit: {
      type: {
        type: String,
        required: true,
        enum: CATALOG_UNIT_TYPES,
      },
      value: {
        type: Number,
        required: true,
        min: [0.01, 'Unit value must be greater than 0'],
      },
      label: {
        type: String,
        required: true,
      },
    },
    pricing: {
      defaultPrice: {
        type: Number,
        required: true,
        min: [0, 'Default price cannot be negative'],
      },
      currency: {
        type: String,
        default: 'INR',
      },
      taxInclusive: {
        type: Boolean,
        default: true,
      },
      mrp: {
        type: Number,
        min: [0, 'MRP cannot be negative'],
      },
    },
    identifiers: {
      barcode: {
        type: String,
        trim: true,
      },
      sku: {
        type: String,
        trim: true,
      },
    },
    tags: [String],
    aliases: [String],
    searchKeywords: [String],
    duplicateKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    catalogQuality: {
      status: {
        type: String,
        enum: ['draft', 'pending_review', 'approved', 'rejected', 'needs_fix'],
        default: 'approved',
        index: true,
      },
      notes: String,
      reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      reviewedAt: Date,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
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
    collection: 'master_products',
  }
);

masterProductSchema.pre('validate', function (next) {
  if (this.productName) {
    this.normalizedName = normalizeName(this.productName);
  }

  if (!this.slug && this.productName) {
    this.slug = slugify(this.productName);
  }

  if (this.unit?.type && this.unit?.value && !this.unit?.label) {
    this.unit.label = `${this.unit.value} ${this.unit.type}`;
  }

  if (!this.pricing?.mrp && this.pricing?.defaultPrice !== undefined) {
    this.pricing.mrp = this.pricing.defaultPrice;
  }

  next();
});

masterProductSchema.index(
  { 'identifiers.sku': 1 },
  { unique: true, sparse: true }
);
masterProductSchema.index(
  { 'identifiers.barcode': 1 },
  { unique: true, sparse: true }
);
masterProductSchema.index({ categoryId: 1, subcategoryId: 1, brandId: 1, isActive: 1 });
masterProductSchema.index({ productTypeId: 1, isActive: 1 });
masterProductSchema.index({ categoryPath: 1, isActive: 1 });
masterProductSchema.index({ 'catalogQuality.status': 1, isActive: 1 });
masterProductSchema.index({
  productName: 'text',
  aliases: 'text',
  tags: 'text',
  searchKeywords: 'text',
});

const MasterProduct = mongoose.model('MasterProduct', masterProductSchema);

export default MasterProduct;
