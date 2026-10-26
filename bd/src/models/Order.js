import crypto from 'crypto';
import mongoose from 'mongoose';
import { ORDER_STATUS, FULFILLMENT_TYPE, ORDER_TYPE, PAYMENT_METHODS } from '../config/constants.js';
import { nanoid } from 'nanoid';

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
  price: {
    type: Number,
    required: true,
    min: 0,
  },
  mrp: Number,
  unit: String,
  // Snapshot of the product at the time of ordering, so later edits to the
  // listing never change what this order says was bought.
  image: String,
  brand: String,
  description: String,
  variants: [
    {
      _id: false,
      key: { type: String, required: true },
      label: { type: String, required: true },
      value: { type: String, required: true },
    },
  ],
  // variantSignature of `variants` when the listing tracks stock per
  // combination, so the lifecycle moves that combination's stock. Absent on
  // lines whose stock is held for the product as a whole (and on old orders).
  variantKey: String,
  totalPrice: {
    type: Number,
    required: true,
    min: 0,
  },
  taxRate: {
    type: Number,
    default: 0,
  },
  taxAmount: {
    type: Number,
    default: 0,
  },
});

const invoiceFileSchema = new mongoose.Schema(
  {
    data: {
      type: Buffer,
      select: false,
    },
    contentType: {
      type: String,
      default: 'application/pdf',
    },
    filename: String,
    size: Number,
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    url: String,
    number: String,
    generatedAt: Date,
    file: invoiceFileSchema,
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      unique: true,
      default: () => `ORD-${nanoid(10).toUpperCase()}`,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
      index: true,
    },
    creditAccount: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CreditAccount',
      index: true,
    },
    items: [orderItemSchema],
    status: {
      type: String,
      enum: Object.values(ORDER_STATUS),
      default: ORDER_STATUS.REQUESTED,
      index: true,
    },
    fulfillmentType: {
      type: String,
      enum: Object.values(FULFILLMENT_TYPE),
      default: FULFILLMENT_TYPE.DELIVERY,
      index: true,
    },
    orderType: {
      type: String,
      enum: Object.values(ORDER_TYPE),
      default: ORDER_TYPE.SINGLE,
      index: true,
    },
    statusHistory: [
      {
        status: String,
        reason: String,
        updatedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        updatedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    taxTotal: {
      type: Number,
      default: 0,
      min: 0,
    },
    deliveryCharge: {
      type: Number,
      default: 0,
      min: 0,
    },
    // Straight-line distance the delivery charge was priced on, when known.
    deliveryDistanceKm: {
      type: Number,
      min: 0,
    },
    // Placed outside the shop's hours: a pre-order the shop handles when it opens.
    placedWhileShopClosed: {
      type: Boolean,
      default: false,
    },
    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: Object.values(PAYMENT_METHODS),
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'partial', 'success', 'failed', 'refunded'],
      default: 'pending',
      index: true,
    },
    amountPaid: {
      type: Number,
      default: 0,
      min: 0,
    },
    amountRefunded: {
      type: Number,
      default: 0,
      min: 0,
    },
    amountDue: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentSummary: {
      totalTransactions: {
        type: Number,
        default: 0,
      },
      successfulTransactions: {
        type: Number,
        default: 0,
      },
      lastPaymentAt: Date,
      lastPaymentMethod: String,
    },
    paymentDetails: {
      razorpayOrderId: String,
      razorpayPaymentId: String,
      razorpaySignature: String,
    },
    checkoutStage: {
      type: String,
      enum: ['awaiting_payment', 'confirmed', 'payment_failed'],
      default: 'confirmed',
      index: true,
    },
    // Where this order's stock stands: held at placement, sold when the shop
    // accepts, handed back on reject/cancel. Moved only by InventoryService, which
    // claims each transition atomically. Unset on orders placed before it existed.
    inventoryState: {
      type: String,
      enum: ['reserved', 'committed', 'released', 'restocked'],
    },
    confirmedAt: Date,
    confirmationNotifiedAt: Date,
    paymentFailedAt: Date,
    paymentFailureReason: String,
    deliveryDetails: {
      address: {
        street: String,
        area: String,
        city: String,
        state: String,
        pincode: String,
        fullAddress: String,
        // The customer's pinned map location when they ordered, if shared.
        location: {
          lat: Number,
          lng: Number,
        },
      },
      contactNumber: String,
      alternateNumber: String,
      instructions: String,
      // Expected delivery as quoted by the shop: the absolute time, plus the
      // duration in minutes it was quoted as. Set after the shop accepts.
      estimatedTime: Date,
      estimatedMinutes: Number,
      estimatedTimeSetAt: Date,
      deliveredAt: Date,
    },
    // Public delivery link + customer OTP. The token is the unguessable key in
    // the link the delivery boy gets on WhatsApp; the OTP is shown only to the
    // customer, so the delivery boy can't complete the order without them.
    // select: false keeps the OTP out of every query that doesn't ask for it.
    deliveryToken: {
      type: String,
    },
    deliveryOtp: {
      type: String,
      select: false,
    },
    deliveryVerification: {
      verified: {
        type: Boolean,
        default: false,
      },
      verifiedAt: Date,
      otpAttempts: {
        type: Number,
        default: 0,
      },
      // Set after too many wrong OTPs; entry is refused until it passes.
      lockedUntil: Date,
    },
    cancellationReason: String,
    rejectionReason: String,
    notes: String,
    acceptedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    acceptedAt: Date,
    rejectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    rejectedAt: Date,
    completedAt: Date,
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    cancelledAt: Date,
    invoice: invoiceSchema,
    isRated: {
      type: Boolean,
      default: false,
    },
    rating: {
      value: Number,
      review: String,
      ratedAt: Date,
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
orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ shop: 1, status: 1, createdAt: -1 });

orderSchema.index({ 'paymentDetails.razorpayOrderId': 1 }, { sparse: true });
orderSchema.index({ status: 1, createdAt: 1 });
orderSchema.index({ deliveryToken: 1 }, { unique: true, sparse: true });

// Pre-save middleware
orderSchema.pre('save', function (next) {
  // Only on creation: deliveryOtp is select: false, so on a later save it reads
  // as empty even when set, and regenerating here would silently replace the
  // code the customer was shown.
  if (this.isNew && this.fulfillmentType === FULFILLMENT_TYPE.DELIVERY) {
    this.deliveryToken = nanoid(24);
    this.deliveryOtp = crypto.randomInt(100000, 1000000).toString();
  }

  // Add to status history when status changes
  if (this.isModified('status')) {
    this.statusHistory.push({
      status: this.status,
      updatedBy: this.acceptedBy || this.rejectedBy || this.cancelledBy || this.customer,
      updatedAt: new Date(),
    });
  }

  if (this.isModified('totalAmount') && !this.isModified('amountDue')) {
    this.amountDue = Math.max(this.totalAmount - (this.amountPaid || 0), 0);
  }
  next();
});

// Method to calculate totals
orderSchema.methods.calculateTotals = function () {
  this.subtotal = this.items.reduce((sum, item) => sum + item.totalPrice, 0);
  this.taxTotal = this.items.reduce((sum, item) => sum + (item.taxAmount || 0), 0);
  this.totalAmount = this.subtotal + this.taxTotal + this.deliveryCharge - this.discountAmount;
  this.amountDue = this.totalAmount - (this.amountPaid || 0);
};

// Method to accept order
orderSchema.methods.accept = async function (userId) {
  if (this.status !== ORDER_STATUS.REQUESTED) {
    throw new Error('Order cannot be accepted in current status');
  }
  
  this.status = ORDER_STATUS.ACCEPTED;
  this.acceptedBy = userId;
  this.acceptedAt = new Date();
  await this.save();
  
  return this;
};

// Method to reject order
orderSchema.methods.reject = async function (userId, reason) {
  if (this.status !== ORDER_STATUS.REQUESTED) {
    throw new Error('Order cannot be rejected in current status');
  }
  
  this.status = ORDER_STATUS.REJECTED;
  this.rejectionReason = reason;
  this.rejectedBy = userId;
  this.rejectedAt = new Date();
  await this.save();
  
  return this;
};

// Method to mark as preparing (shop started working on it)
orderSchema.methods.markPreparing = async function (userId) {
  if (this.status !== ORDER_STATUS.ACCEPTED) {
    throw new Error('Order must be accepted before preparing');
  }
  this.status = ORDER_STATUS.PREPARING;
  this.acceptedBy = this.acceptedBy || userId;
  await this.save();
  return this;
};

// Method to mark as ready for pickup (customer collects from shop)
orderSchema.methods.markReadyForPickup = async function () {
  if (this.status !== ORDER_STATUS.PREPARING) {
    throw new Error('Order must be in preparing status before marking ready for pickup');
  }
  this.status = ORDER_STATUS.READY_FOR_PICKUP;
  await this.save();
  return this;
};

// Method to mark as out for delivery
orderSchema.methods.markOutForDelivery = async function () {
  if (this.status !== ORDER_STATUS.PREPARING) {
    throw new Error('Order must be in preparing status before marking out for delivery');
  }
  this.status = ORDER_STATUS.OUT_FOR_DELIVERY;
  await this.save();
  return this;
};

// Method to complete order
orderSchema.methods.complete = async function () {
  const validStatuses = [
    ORDER_STATUS.ACCEPTED,
    ORDER_STATUS.PREPARING,
    ORDER_STATUS.READY_FOR_PICKUP,
    ORDER_STATUS.OUT_FOR_DELIVERY,
  ];
  if (!validStatuses.includes(this.status)) {
    throw new Error('Order cannot be completed in current status');
  }
  
  this.status = ORDER_STATUS.COMPLETED;
  this.completedAt = new Date();
  await this.save();
  
  return this;
};

// Method to cancel order
orderSchema.methods.cancel = async function (userId, reason) {
  const cancellableStatuses = [
    ORDER_STATUS.REQUESTED,
    ORDER_STATUS.ACCEPTED,
    ORDER_STATUS.PREPARING,
  ];
  if (!cancellableStatuses.includes(this.status)) {
    throw new Error('Order cannot be cancelled in current status');
  }
  
  this.status = ORDER_STATUS.CANCELLED;
  this.cancellationReason = reason;
  this.cancelledBy = userId;
  this.cancelledAt = new Date();
  await this.save();
  
  return this;
};

// Method to update payment status
orderSchema.methods.updatePaymentStatus = async function (status, paymentDetails) {
  this.paymentStatus = status;
  if (paymentDetails) {
    this.paymentDetails = { ...this.paymentDetails, ...paymentDetails };
  }
  await this.save();
  
  return this;
};

const Order = mongoose.model('Order', orderSchema);

export default Order;
