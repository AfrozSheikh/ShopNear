import mongoose from 'mongoose';
import { normalizeName, slugify } from '../../utils/catalog.js';

const catalogSubcategorySchema = new mongoose.Schema(
  {
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CatalogCategory',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Subcategory name is required'],
      trim: true,
      minlength: [2, 'Subcategory name must be at least 2 characters'],
      maxlength: [100, 'Subcategory name cannot exceed 100 characters'],
    },
    normalizedName: {
      type: String,
      required: true,
    },
    slug: {
      type: String,
      required: true,
    },
    image: {
      url: String,
      alt: String,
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
    collection: 'catalog_subcategories',
  }
);

catalogSubcategorySchema.pre('validate', function (next) {
  if (this.name) {
    this.normalizedName = normalizeName(this.name);
  }

  if (!this.slug && this.name) {
    this.slug = slugify(this.name);
  }

  next();
});

catalogSubcategorySchema.index(
  { categoryId: 1, normalizedName: 1 },
  { unique: true }
);
catalogSubcategorySchema.index({ categoryId: 1, slug: 1 }, { unique: true });
catalogSubcategorySchema.index({ categoryId: 1, isActive: 1, sortOrder: 1, name: 1 });

const CatalogSubcategory = mongoose.model(
  'CatalogSubcategory',
  catalogSubcategorySchema
);

export default CatalogSubcategory;
