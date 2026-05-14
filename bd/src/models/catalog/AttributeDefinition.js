import mongoose from 'mongoose';
import { normalizeName, slugify } from '../../utils/catalog.js';

export const ATTRIBUTE_DATA_TYPES = [
  'text',
  'number',
  'boolean',
  'select',
  'multiselect',
  'date',
];

const attributeDefinitionSchema = new mongoose.Schema(
  {
    productTypeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProductType',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Attribute name is required'],
      trim: true,
      minlength: [2, 'Attribute name must be at least 2 characters'],
      maxlength: [120, 'Attribute name cannot exceed 120 characters'],
    },
    key: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: [120, 'Attribute key cannot exceed 120 characters'],
    },
    normalizedName: {
      type: String,
      required: true,
      index: true,
    },
    dataType: {
      type: String,
      enum: ATTRIBUTE_DATA_TYPES,
      default: 'text',
    },
    unit: String,
    options: [String],
    isRequired: {
      type: Boolean,
      default: false,
    },
    isFilterable: {
      type: Boolean,
      default: true,
      index: true,
    },
    isVariantAttribute: {
      type: Boolean,
      default: false,
      index: true,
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
    collection: 'catalog_attribute_definitions',
  }
);

attributeDefinitionSchema.pre('validate', function (next) {
  if (this.name) {
    this.normalizedName = normalizeName(this.name);
  }

  if (!this.key && this.name) {
    this.key = slugify(this.name);
  }

  next();
});

attributeDefinitionSchema.index(
  { productTypeId: 1, key: 1 },
  { unique: true }
);
attributeDefinitionSchema.index({ productTypeId: 1, isActive: 1, sortOrder: 1 });

const AttributeDefinition = mongoose.model(
  'AttributeDefinition',
  attributeDefinitionSchema
);

export default AttributeDefinition;
