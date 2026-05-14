import mongoose from 'mongoose';
import { normalizeName, slugify } from '../../utils/catalog.js';

const brandSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Brand name is required'],
      trim: true,
      minlength: [2, 'Brand name must be at least 2 characters'],
      maxlength: [120, 'Brand name cannot exceed 120 characters'],
    },
    normalizedName: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    logo: {
      url: String,
      alt: String,
    },
    description: {
      type: String,
      maxlength: [500, 'Description cannot exceed 500 characters'],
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
    collection: 'catalog_brands',
  }
);

brandSchema.pre('validate', function (next) {
  if (this.name) {
    this.normalizedName = normalizeName(this.name);
  }

  if (!this.slug && this.name) {
    this.slug = slugify(this.name);
  }

  next();
});

brandSchema.index({ isActive: 1, name: 1 });

const Brand = mongoose.model('Brand', brandSchema);

export default Brand;
