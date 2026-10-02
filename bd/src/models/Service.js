import mongoose from 'mongoose';
import { SERVICE_TYPE, SERVICE_STATUS } from '../config/constants.js';
import { nanoid } from 'nanoid';
import { canonicalPlace } from '../utils/locationNames.js';
import { emitListingChanges } from '../utils/listingEvents.js';

const serviceSchema = new mongoose.Schema(
  {
    serviceCode: {
      type: String,
      unique: true,
      default: () => `SVC-${nanoid(8).toUpperCase()}`,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      default: null,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      minlength: [3, 'Service name must be at least 3 characters'],
      maxlength: [100, 'Service name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    category: {
      type: String,
      required: [true, 'Service category is required'],
      trim: true,
    },
    serviceType: {
      type: String,
      required: [true, 'Service type is required'],
      enum: Object.values(SERVICE_TYPE),
      default: SERVICE_TYPE.VISIT_SHOP,
    },
    durationMinutes: {
      type: Number,
      required: [true, 'Duration is required'],
      min: [5, 'Duration must be at least 5 minutes'],
      max: [480, 'Duration cannot exceed 8 hours'],
    },
    basePrice: {
      type: Number,
      required: [true, 'Base price is required'],
      min: [0, 'Price cannot be negative'],
    },
    discountPrice: {
      type: Number,
      min: [0, 'Discount price cannot be negative'],
    },
    images: [
      {
        url: String,
        contentType: String,
        uploadedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
    totalRatings: {
      type: Number,
      default: 0,
    },
    totalBookings: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(SERVICE_STATUS),
      default: SERVICE_STATUS.UNVERIFIED,
      index: true,
    },
    statusReason: String,
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    verifiedAt: Date,
    tags: [String],

    // Standalone-service contact & location (optional for shop-linked services)
    contactNumber: {
      type: String,
      match: [/^\+?[0-9]{10,15}$/, 'Please provide a valid phone number'],
    },
    email: {
      type: String,
      lowercase: true,
    },
    address: {
      street: String,
      city: String,
      state: String,
      pincode: String,
    },
    location: {
      type: { type: String, enum: ['Point'] },
      coordinates: [Number], // [longitude, latitude]
    },
    availabilityHours: {
      monday: { open: String, close: String, closed: Boolean },
      tuesday: { open: String, close: String, closed: Boolean },
      wednesday: { open: String, close: String, closed: Boolean },
      thursday: { open: String, close: String, closed: Boolean },
      friday: { open: String, close: String, closed: Boolean },
      saturday: { open: String, close: String, closed: Boolean },
      sunday: { open: String, close: String, closed: Boolean },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

serviceSchema.index({ shop: 1, isActive: 1 });
serviceSchema.index({ category: 1, isActive: 1 });
serviceSchema.index({ name: 'text', description: 'text' });

// Virtual: effective price (discount if available)
serviceSchema.virtual('effectivePrice').get(function () {
  return this.discountPrice && this.discountPrice < this.basePrice
    ? this.discountPrice
    : this.basePrice;
});

// Virtual: populate category details dynamically
serviceSchema.virtual('categoryDetails', {
  ref: 'ServiceCategory',
  localField: 'category',
  foreignField: 'slug',
  justOne: true,
});

serviceSchema.methods.updateRating = async function (newRating) {
  const total = this.totalRatings * this.rating + newRating;
  this.totalRatings += 1;
  this.rating = total / this.totalRatings;
  await this.save();
};

// Store city/state in one canonical form (tidied, official names applied —
// see utils/locationNames.js), so location pages and search treat
// "bangalore ", "Bangalore" and "Bengaluru" as the same place.
serviceSchema.pre('validate', function normalizeAddressPlace(next) {
  const address = this.address;
  if (address && (this.isNew || this.isModified('address.city') || this.isModified('address.state'))) {
    const { state, city } = canonicalPlace(address.state, address.city);
    if (address.state != null) address.state = state;
    if (address.city != null) address.city = city;
  }
  next();
});

serviceSchema.plugin(emitListingChanges, { source: 'service' });

const Service = mongoose.model('Service', serviceSchema);

export default Service;
