import mongoose from 'mongoose';
import { APPOINTMENT_STATUS } from '../config/constants.js';
import { nanoid } from 'nanoid';

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNumber: {
      type: String,
      unique: true,
      default: () => `APT-${nanoid(10).toUpperCase()}`,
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
      default: null,
      index: true,
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    // Snapshot of service at booking time
    serviceSnapshot: {
      name: String,
      durationMinutes: Number,
      price: Number,
      serviceType: String,
      category: String,
      // Options picked from the service's menu, when it has one
      items: [
        {
          itemId: mongoose.Schema.Types.ObjectId,
          name: String,
          durationMinutes: Number,
          price: Number,
          _id: false,
        },
      ],
    },
    status: {
      type: String,
      enum: Object.values(APPOINTMENT_STATUS),
      default: APPOINTMENT_STATUS.PENDING,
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
    scheduledDate: {
      type: String, // YYYY-MM-DD
      required: [true, 'Scheduled date is required'],
      index: true,
    },
    scheduledTime: {
      type: String, // HH:MM
      required: [true, 'Scheduled time is required'],
    },
    endTime: {
      type: String, // HH:MM computed from start + duration
    },
    // For home service
    serviceAddress: {
      street: String,
      city: String,
      state: String,
      pincode: String,
      fullAddress: String,
    },
    customerPhone: {
      type: String,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'refunded'],
      default: 'pending',
    },
    notes: {
      type: String,
      maxlength: 500,
    },
    cancellationReason: String,
    rescheduleReason: String,
    confirmedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    confirmedAt: Date,
    completedAt: Date,
    cancelledAt: Date,
    isRated: {
      type: Boolean,
      default: false,
    },
    rating: {
      value: Number,
      review: String,
      ratedAt: Date,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

appointmentSchema.index({ customer: 1, scheduledDate: -1 });
appointmentSchema.index({ shop: 1, scheduledDate: 1, status: 1 });
appointmentSchema.index({ shop: 1, status: 1, scheduledDate: -1 });

// Track status changes. Callers can set `appointment.$locals.statusChange =
// { updatedBy, reason }` before save to record who made the change and why.
appointmentSchema.pre('save', function (next) {
  if (this.isModified('status')) {
    const { updatedBy, reason } = this.$locals?.statusChange || {};
    this.statusHistory.push({
      status: this.status,
      reason,
      updatedBy,
      updatedAt: new Date(),
    });
  }
  next();
});

const Appointment = mongoose.model('Appointment', appointmentSchema);

export default Appointment;
