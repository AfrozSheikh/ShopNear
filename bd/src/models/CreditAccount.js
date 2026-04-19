import mongoose from 'mongoose';
import { CREDIT_ACCOUNT_STATUS } from '../config/constants.js';

const creditAccountSchema = new mongoose.Schema(
  {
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
    status: {
      type: String,
      enum: Object.values(CREDIT_ACCOUNT_STATUS),
      default: CREDIT_ACCOUNT_STATUS.REQUESTED,
      index: true,
    },
    requestedLimit: {
      type: Number,
      default: 0,
      min: 0,
    },
    creditLimit: {
      type: Number,
      default: 0,
      min: 0,
    },
    availableCredit: {
      type: Number,
      default: 0,
      min: 0,
    },
    outstandingAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalBilled: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalCollected: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalOrders: {
      type: Number,
      default: 0,
      min: 0,
    },
    openOrdersCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    requestedAt: {
      type: Date,
      default: Date.now,
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    approvedAt: Date,
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    rejectedAt: Date,
    rejectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    suspendedAt: Date,
    suspendedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    customerNotes: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    ownerNotes: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    statusReason: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    lastOrderAt: Date,
    lastPaymentAt: Date,
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

creditAccountSchema.index({ shop: 1, customer: 1 }, { unique: true });
creditAccountSchema.index({ customer: 1, status: 1, createdAt: -1 });
creditAccountSchema.index({ shop: 1, status: 1, outstandingAmount: -1 });

const CreditAccount = mongoose.model('CreditAccount', creditAccountSchema);

export default CreditAccount;
