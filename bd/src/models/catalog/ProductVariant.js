import mongoose from 'mongoose';
import { CATALOG_UNIT_TYPES } from '../../config/catalogConstants.js';
import { normalizeName, slugify } from '../../utils/catalog.js';

const productVariantSchema = new mongoose.Schema(
  {
    masterProductId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MasterProduct',
      required: true,
      index: true,
    },
    variantName: {
      type: String,
      required: [true, 'Variant name is required'],
      trim: true,
      minlength: [1, 'Variant name is required'],
      maxlength: [160, 'Variant name cannot exceed 160 characters'],
    },
    normalizedName: {
      type: String,
      required: true,
      index: true,
    },
    slug: {
      type: String,
      required: true,
      index: true,
    },
    attributes: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },
    unit: {
      type: {
        type: String,
        enum: CATALOG_UNIT_TYPES,
      },
      value: {
        type: Number,
        min: [0.01, 'Unit value must be greater than 0'],
      },
      label: String,
    },
    pricing: {
      defaultPrice: {
        type: Number,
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
    image: {
      url: String,
      alt: String,
    },
    duplicateKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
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
    collection: 'product_variants',
  }
);

productVariantSchema.pre('validate', function (next) {
  if (this.variantName) {
    this.normalizedName = normalizeName(this.variantName);
  }

  if (!this.slug && this.variantName) {
    this.slug = slugify(this.variantName);
  }

  if (this.unit?.type && this.unit?.value && !this.unit?.label) {
    this.unit.label = `${this.unit.value} ${this.unit.type}`;
  }

  if (!this.pricing?.mrp && this.pricing?.defaultPrice !== undefined) {
    this.pricing.mrp = this.pricing.defaultPrice;
  }

  next();
});

productVariantSchema.index(
  { 'identifiers.sku': 1 },
  { unique: true, sparse: true }
);
productVariantSchema.index(
  { 'identifiers.barcode': 1 },
  { unique: true, sparse: true }
);
productVariantSchema.index({ masterProductId: 1, isActive: 1, variantName: 1 });

const ProductVariant = mongoose.model('ProductVariant', productVariantSchema);

export default ProductVariant;
