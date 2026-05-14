import mongoose from 'mongoose';
import { normalizeName, slugify } from '../../utils/catalog.js';

const productTypeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product type name is required'],
      trim: true,
      minlength: [2, 'Product type name must be at least 2 characters'],
      maxlength: [120, 'Product type name cannot exceed 120 characters'],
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
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CatalogCategory',
      required: true,
      index: true,
    },
    subcategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CatalogSubcategory',
      index: true,
    },
    description: {
      type: String,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    sortOrder: {
      type: Number,
      default: 0,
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
    collection: 'catalog_product_types',
  }
);

productTypeSchema.pre('validate', function (next) {
  if (this.name) {
    this.normalizedName = normalizeName(this.name);
  }

  if (!this.slug && this.name) {
    this.slug = slugify(this.name);
  }

  next();
});

productTypeSchema.index(
  { categoryId: 1, subcategoryId: 1, normalizedName: 1 },
  { unique: true }
);
productTypeSchema.index({ categoryId: 1, isActive: 1, sortOrder: 1, name: 1 });

const ProductType = mongoose.model('ProductType', productTypeSchema);

export default ProductType;
