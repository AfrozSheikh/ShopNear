import mongoose from 'mongoose';
import { SHOP_STATUS, BUSINESS_TYPE, ROUTE_ACTIVATION_STATUS } from '../config/constants.js';
import { canonicalPlace } from '../utils/locationNames.js';
import { emitListingChanges } from '../utils/listingEvents.js';

const shopSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Shop name is required'],
      trim: true,
      minlength: [3, 'Shop name must be at least 3 characters'],
      maxlength: [100, 'Shop name cannot exceed 100 characters'],
      index: true,
    },
    description: {
      type: String,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    address: {
      street: {
        type: String,
        required: [true, 'Street address is required'],
      },
      city: {
        type: String,
        required: [true, 'City is required'],
        index: true,
      },
      state: {
        type: String,
        required: [true, 'State is required'],
      },
      pincode: {
        type: String,
        required: [true, 'Pincode is required'],
        match: [/^[1-9][0-9]{5}$/, 'Please provide a valid 6-digit pincode'],
      },
      country: {
        type: String,
        default: 'India',
      },
      fullAddress: String,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
        index: false, // Use the schema-level index instead
      },
    },
    contactNumber: {
      type: String,
      required: [true, 'Contact number is required'],
      match: [/^\+?[0-9]{10,15}$/, 'Please provide a valid phone number'],
    },
    alternateNumber: {
      type: String,
      match: [/^\+?[0-9]{10,15}$/, 'Please provide a valid phone number'],
    },
    email: {
      type: String,
      lowercase: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email',
      ],
    },
    gstNumber: {
      type: String,
      required: false,
      trim: true,
      set: (v) => {
        if (v === null || v === undefined) return undefined;
        if (typeof v !== 'string') return undefined;
        const trimmed = v.trim();
        if (!trimmed) return undefined;
        const upper = trimmed.toUpperCase();
        if (upper === 'NULL' || upper === 'UNDEFINED') return undefined;
        return upper;
      },
      match: [
        /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/,
        'Please provide a valid GST number',
      ],
    },
    businessCategory: {
      type: String,
      required: [true, 'Business category is required'],
      enum: [
        'grocery',
        'dairy',
        'electronics',
        'mobile_accessories',
        'fashion',
        'textile',
        'footwear',
        'pharmacy',
        'ayurveda',
        'health_fitness',
        'baby_products',
        'personal_care',
        'restaurant',
        'bakery',
        'paan_tobacco',
        'stationery',
        'hardware',
        'furniture',
        'jewellery',
        'vegetables_fruits',
        'meat_seafood',
        'salon',
        'other',
      ],
    },
    businessType: {
      type: String,
      enum: Object.values(BUSINESS_TYPE),
      default: BUSINESS_TYPE.RETAIL_STORE,
      index: true,
    },
    isHomeServiceAvailable: {
      type: Boolean,
      default: false,
    },
    bookingSettings: {
      slotDurationMinutes: { type: Number, default: 30 },
      advanceBookingDays: { type: Number, default: 7 },
      dailyCapacity: { type: Number, default: 20 },
      breakTime: {
        start: String,
        end: String,
      },
    },
    status: {
      type: String,
      enum: Object.values(SHOP_STATUS),
      default: SHOP_STATUS.PENDING,
      index: true,
    },
    statusReason: String,
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    verifiedAt: Date,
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
    governmentId: {
      url: {
        type: String,
        required: [true, 'Government ID document is required'],
      },
      contentType: String,
      fileName: String,
      uploadedAt: {
        type: Date,
        default: Date.now,
      },
    },
    businessHours: {
      monday: { open: String, close: String, closed: { type: Boolean, default: false } },
      tuesday: { open: String, close: String, closed: { type: Boolean, default: false } },
      wednesday: { open: String, close: String, closed: { type: Boolean, default: false } },
      thursday: { open: String, close: String, closed: { type: Boolean, default: false } },
      friday: { open: String, close: String, closed: { type: Boolean, default: false } },
      saturday: { open: String, close: String, closed: { type: Boolean, default: false } },
      sunday: { open: String, close: String, closed: { type: Boolean, default: true } },
    },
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
    isDeliveryAvailable: {
      type: Boolean,
      default: false,
    },
    deliveryRadius: {
      type: Number, // in kilometers
      min: 0,
      max: 50,
      default: 5,
    },
    deliveryCharge: {
      type: Number,
      min: 0,
      default: 0,
    },
    minOrderAmount: {
      type: Number,
      min: 0,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    // Razorpay Route linked account — lets a customer's payment settle straight to
    // this shop's own bank account instead of the single platform account. A shop
    // that never onboards simply keeps this at its defaults and is paid the old way.
    razorpayRoute: {
      accountId: { type: String, index: true }, // acc_xxx
      stakeholderId: String, // sth_xxx
      productId: String, // acc_prod_xxx (the "route" product configuration)
      activationStatus: {
        type: String,
        enum: Object.values(ROUTE_ACTIVATION_STATUS),
        default: ROUTE_ACTIVATION_STATUS.NOT_ONBOARDED,
        index: true,
      },
      // What Razorpay still needs before activation (their requirements[] passthrough).
      // Drives the "action needed" list the shopkeeper sees on the Account page.
      requirements: { type: mongoose.Schema.Types.Mixed, default: [] },
      // Only the last 4 digits are ever stored — never the full account number.
      bankAccount: {
        last4: String,
        ifsc: String,
        beneficiaryName: String,
      },
      // KYC / business documents the owner has uploaded to Razorpay.
      documents: [
        {
          type: { type: String }, // ROUTE_DOCUMENT_TYPES value
          documentId: String, // doc_xxx returned by Razorpay
          fileName: String,
          uploadedAt: { type: Date, default: Date.now },
        },
      ],
      // Why the last onboarding step failed (e.g. stakeholder creation), shown on the
      // Account page so the shopkeeper can fix it and resume. Cleared on success.
      setupError: String,
      onboardedAt: Date,
      activatedAt: Date,
      lastSyncedAt: Date,
    },
    meta: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
shopSchema.index({ location: '2dsphere' });
shopSchema.index({ name: 'text', description: 'text' });
shopSchema.index({ status: 1, isActive: 1 });
shopSchema.index({ 'address.city': 1, 'address.pincode': 1 });
shopSchema.index({ businessCategory: 1, status: 1 });

// Partial unique index for GST: sparse:true alone still indexes "" (empty string) as a
// real value, so a second shop saved with gstNumber:"" hit a duplicate-key error.
// partialFilterExpression excludes null/undefined AND empty strings.
shopSchema.index(
  { gstNumber: 1 },
  {
    unique: true,
    partialFilterExpression: {
      gstNumber: { $type: 'string', $gt: '' },
    },
  }
);

// Virtual for products
shopSchema.virtual('products', {
  ref: 'Product',
  localField: '_id',
  foreignField: 'shop',
});

// Virtual for inventory
shopSchema.virtual('inventory', {
  ref: 'Inventory',
  localField: '_id',
  foreignField: 'shop',
});

// Virtual for services
shopSchema.virtual('services', {
  ref: 'Service',
  localField: '_id',
  foreignField: 'shop',
});

// Defense in depth: if anything slipped past the setter (legacy data, Object.assign with
// a raw "" string), unset gstNumber before validate so the regex doesn't fire and the
// partial unique index doesn't see an empty string.
shopSchema.pre('validate', function (next) {
  if (typeof this.gstNumber === 'string') {
    const trimmed = this.gstNumber.trim().toUpperCase();
    if (!trimmed || trimmed === 'NULL' || trimmed === 'UNDEFINED') {
      this.gstNumber = undefined;
    } else {
      this.gstNumber = trimmed;
    }
  } else if (this.gstNumber === null) {
    this.gstNumber = undefined;
  }
  next();
});

// Pre-save middleware to generate full address
//
// Built by joining only the parts that are set. Interpolating them directly
// wrote the literal string "undefined" into the address whenever one was
// missing — which then showed up verbatim in order emails and invoices.
shopSchema.pre('save', function (next) {
  const { street, city, state, pincode, country } = this.address || {};
  const locality = [city, state].filter(Boolean).join(', ');

  this.address.fullAddress = [
    street,
    pincode ? `${locality} - ${pincode}` : locality,
    country,
  ]
    .filter(Boolean)
    .join(', ');

  next();
});

// Method to check if shop is open
shopSchema.methods.isOpen = function () {
  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const today = days[new Date().getDay()];
  const hours = this.businessHours[today];
  
  if (!hours || hours.closed) return false;
  
  const now = new Date();
  const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
  
  return currentTime >= hours.open && currentTime <= hours.close;
};

// Whether a customer payment can be split directly to this shop's bank account.
shopSchema.methods.canReceiveDirectPayments = function () {
  return Boolean(
    this.razorpayRoute?.accountId &&
      this.razorpayRoute?.activationStatus === ROUTE_ACTIVATION_STATUS.ACTIVATED
  );
};

// Method to update rating
shopSchema.methods.updateRating = async function (newRating) {
  const total = this.totalRatings * this.rating + newRating;
  this.totalRatings += 1;
  this.rating = total / this.totalRatings;
  await this.save();
};

// Store city/state in one canonical form (tidied, official names applied —
// see utils/locationNames.js), so location pages and search treat
// "bangalore ", "Bangalore" and "Bengaluru" as the same place.
shopSchema.pre('validate', function normalizeAddressPlace(next) {
  const address = this.address;
  if (address && (this.isNew || this.isModified('address.city') || this.isModified('address.state'))) {
    const { state, city } = canonicalPlace(address.state, address.city);
    if (address.state != null) address.state = state;
    if (address.city != null) address.city = city;
  }
  next();
});

shopSchema.plugin(emitListingChanges, { source: 'shop' });

const Shop = mongoose.model('Shop', shopSchema);

export default Shop;