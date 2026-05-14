import mongoose from 'mongoose';
import { normalizeName, slugify } from '../../utils/catalog.js';

const catalogCategorySchema = new mongoose.Schema(
  {
    parentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CatalogCategory',
      default: null,
      index: true,
    },
    ancestors: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'CatalogCategory',
      },
    ],
    level: {
      type: Number,
      default: 0,
      min: 0,
      index: true,
    },
    path: [
      {
        _id: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'CatalogCategory',
        },
        name: String,
        slug: String,
      },
    ],
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      minlength: [2, 'Category name must be at least 2 characters'],
      maxlength: [100, 'Category name cannot exceed 100 characters'],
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
    image: {
      url: String,
      alt: String,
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
    isLeaf: {
      type: Boolean,
      default: true,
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
    collection: 'catalog_categories',
  }
);

catalogCategorySchema.pre('validate', function (next) {
  if (this.name) {
    this.normalizedName = normalizeName(this.name);
  }

  if (!this.slug && this.name) {
    this.slug = slugify(this.name);
  }

  next();
});

catalogCategorySchema.index({ isActive: 1, sortOrder: 1, name: 1 });
catalogCategorySchema.index({ parentId: 1, normalizedName: 1 });
catalogCategorySchema.index({ parentId: 1, slug: 1 });
catalogCategorySchema.index({ ancestors: 1, isActive: 1 });

const CatalogCategory = mongoose.model(
  'CatalogCategory',
  catalogCategorySchema
);

export default CatalogCategory;
