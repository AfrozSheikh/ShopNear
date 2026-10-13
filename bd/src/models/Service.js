import mongoose from 'mongoose';
import { SERVICE_TYPE, SERVICE_STATUS } from '../config/constants.js';
import { nanoid } from 'nanoid';

// One entry on a service's menu (e.g. "Haircut", "Head Massage" under a salon
// listing). A customer can pick several in one booking; their durations and
// prices are added up.
const serviceItemSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Each service option needs a name'],
    trim: true,
    minlength: [2, 'Service option name must be at least 2 characters'],
    maxlength: [100, 'Service option name cannot exceed 100 characters'],
  },
  description: {
    type: String,
    trim: true,
    maxlength: [200, 'Service option description cannot exceed 200 characters'],
  },
  durationMinutes: {
    type: Number,
    required: [true, 'Each service option needs a duration'],
    min: [5, 'Duration must be at least 5 minutes'],
    max: [480, 'Duration cannot exceed 8 hours'],
  },
  basePrice: {
    type: Number,
    required: [true, 'Each service option needs a price'],
    min: [0, 'Price cannot be negative'],
  },
  discountPrice: {
    type: Number,
    min: [0, 'Discount price cannot be negative'],
  },
});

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
    // Optional menu of related services bookable together. When present,
    // durationMinutes/basePrice mirror the shortest/cheapest option so listing
    // cards can show a "from" price.
    items: {
      type: [serviceItemSchema],
      default: [],
      validate: [(v) => v.length <= 20, 'A service can have at most 20 options'],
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
    // Days the provider stops taking bookings although they're normally open
    // (holiday, fully committed, staff away…). Dates are YYYY-MM-DD.
    bookingClosedDates: [
      {
        date: { type: String, required: true },
        reason: { type: String, trim: true, maxlength: 120 },
        _id: false,
      },
    ],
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

const Service = mongoose.model('Service', serviceSchema);

export default Service;
