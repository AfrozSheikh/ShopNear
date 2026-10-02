import mongoose from 'mongoose';
import { PAYMENT_METHODS, PAYMENT_STATUS } from '../config/constants.js';
import { nanoid } from 'nanoid';

const paymentSchema = new mongoose.Schema(
  {
    paymentNumber: {
      type: String,
      unique: true,
      default: () => `PAY-${nanoid(10).toUpperCase()}`,
      index: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
    },
    status: {
      type: String,
      enum: Object.values(PAYMENT_STATUS),
      default: PAYMENT_STATUS.PENDING,
      index: true,
    },
    method: {
      type: String,
      enum: Object.values(PAYMENT_METHODS),
      required: true,
    },
    source: {
      type: String,
      enum: ['online_checkout', 'manual_collection', 'refund'],
      default: 'online_checkout',
      index: true,
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    gatewayDetails: {
      razorpayOrderId: String,
      razorpayPaymentId: String,
      razorpaySignature: String,
      razorpayWebhookData: mongoose.Schema.Types.Mixed,
      // Razorpay Route: the linked account this payment was split to, the resulting
      // transfer, and its lifecycle (held until the order completes, then released;
      // reversed if the order is rejected/cancelled and refunded).
      routeAccountId: String, // acc_xxx the funds are routed to
      routeTransferId: String, // trf_xxx created when the payment was captured
      routeTransferAmount: Number, // amount routed to the shop, in paise
      routeTransferStatus: {
        type: String,
        enum: ['pending', 'held', 'released', 'reversed', 'failed'],
      },
    },
    referenceNumber: String,
    metadata: {
      ipAddress: String,
      userAgent: String,
      customerEmail: String,
      customerPhone: String,
    },
    refundDetails: {
      amount: Number,
      reason: String,
      initiatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      initiatedAt: Date,
      completedAt: Date,
      razorpayRefundId: String,
      status: {
        type: String,
        enum: ['pending', 'processed', 'failed'],
      },
    },
    transactionId: String,
    bankReference: String,
    paymentDate: Date,
    failureReason: String,
    webhookReceivedAt: Date,
    webhookVerifiedAt: Date,
    attempts: {
      type: Number,
      default: 1,
    },
    lastAttemptAt: Date,
    notes: String,
    isTest: {
      type: Boolean,
      default: false,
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
paymentSchema.index({ order: 1, status: 1 });
paymentSchema.index({ shop: 1, createdAt: -1 });
paymentSchema.index({ 'gatewayDetails.razorpayOrderId': 1 }, { unique: true, sparse: true });
paymentSchema.index({ 'gatewayDetails.razorpayPaymentId': 1 }, { sparse: true });
paymentSchema.index({ user: 1, createdAt: -1 });
paymentSchema.index({ status: 1, createdAt: 1 });

// Pre-save middleware
paymentSchema.pre('save', function (next) {
  if (this.isNew) {
    this.paymentDate = new Date();
  }
  next();
});

// Method to mark as success
paymentSchema.methods.markAsSuccess = async function (paymentDetails, session = null) {
  this.status = PAYMENT_STATUS.SUCCESS;
  if (paymentDetails) {
    this.gatewayDetails = { ...this.gatewayDetails, ...paymentDetails };
  }
  this.paymentDate = new Date();
  
  const options = session ? { session } : {};
  await this.save(options);
  
  return this;
};

// Method to mark as failed
paymentSchema.methods.markAsFailed = async function (reason, session = null) {
  this.status = PAYMENT_STATUS.FAILED;
  this.failureReason = reason;
  this.lastAttemptAt = new Date();
  this.attempts += 1;
  
  const options = session ? { session } : {};
  await this.save(options);
  
  return this;
};

// Method to initiate refund
paymentSchema.methods.initiateRefund = async function (amount, reason, userId, session = null) {
  if (this.status !== PAYMENT_STATUS.SUCCESS) {
    throw new Error('Only successful payments can be refunded');
  }
  
  if (amount > this.amount) {
    throw new Error('Refund amount cannot exceed payment amount');
  }
  
  this.refundDetails = {
    amount,
    reason,
    initiatedBy: userId,
    initiatedAt: new Date(),
    status: 'pending',
  };
  
  const options = session ? { session } : {};
  await this.save(options);
  
  return this;
};

// Method to complete refund
paymentSchema.methods.completeRefund = async function (refundId, session = null) {
  if (!this.refundDetails || this.refundDetails.status !== 'pending') {
    throw new Error('No pending refund found');
  }
  
  this.status = PAYMENT_STATUS.REFUNDED;
  this.refundDetails.status = 'processed';
  this.refundDetails.completedAt = new Date();
  this.refundDetails.razorpayRefundId = refundId;
  
  const options = session ? { session } : {};
  await this.save(options);
  
  return this;
};

const Payment = mongoose.model('Payment', paymentSchema);

export default Payment;
