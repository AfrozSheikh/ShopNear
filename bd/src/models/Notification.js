import mongoose from 'mongoose';
import {
  NOTIFICATION_TYPES,
  NOTIFICATION_CATEGORY,
  NOTIFICATION_RETENTION_DAYS,
} from '../config/constants.js';

const notificationSchema = new mongoose.Schema(
  {
    // The recipient. For a new order this is always order.shop.owner — never
    // any other shop owner.
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: Object.values(NOTIFICATION_TYPES),
      required: true,
    },
    category: {
      type: String,
      enum: Object.values(NOTIFICATION_CATEGORY),
      required: true,
      default: NOTIFICATION_CATEGORY.ORDER,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    // Deep link into the dashboard, e.g. /dashboard/shop/:shopId/orders/:orderId
    link: String,
    data: {
      orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
      orderNumber: String,
      shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop' },
      shopName: String,
      amount: Number,
      customerName: String,
      itemCount: Number,
      // Set when the change came from the delivery console rather than the
      // shop's own dashboard, so the owner can tell who moved their order.
      previousStatus: String,
      newStatus: String,
      source: String,
      // Service bookings (appointments)
      appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment' },
      appointmentNumber: String,
      serviceName: String,
      scheduledDate: String,
      scheduledTime: String,
    },
    read: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: Date,
    // Auto-delete: reaped by the TTL index below once this moment passes.
    expiresAt: {
      type: Date,
      default: () =>
        new Date(Date.now() + NOTIFICATION_RETENTION_DAYS * 24 * 60 * 60 * 1000),
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, read: 1 });
notificationSchema.index({ user: 1, category: 1, createdAt: -1 });

// TTL index — MongoDB's background monitor deletes documents once expiresAt
// passes, so old notifications clean themselves up with no cron or queue.
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;
