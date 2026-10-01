import Appointment from '../models/Appointment.js';
import EmailService from './emailService.js';
import NotificationService from './notificationService.js';
import logger from '../utils/logger.js';
import { NOTIFICATION_TYPES, NOTIFICATION_CATEGORY } from '../config/constants.js';

// Where the provider manages bookings. The owner-wide page lists standalone
// and shop-linked bookings together, so every link points there.
const OWNER_BOOKINGS_LINK = '/dashboard/my-appointments';

const OWNER_NOTIFICATION = {
  booked: {
    type: NOTIFICATION_TYPES.APPOINTMENT_BOOKED,
    title: (a) => `New booking: ${a.serviceSnapshot?.name || 'service'}`,
    message: (a, customerName) =>
      `${customerName} requested ${a.scheduledDate} at ${a.scheduledTime}. Accept or decline it. Booking ${a.appointmentNumber}.`,
  },
  cancelled: {
    type: NOTIFICATION_TYPES.APPOINTMENT_CANCELLED,
    title: (a) => `Booking cancelled: ${a.serviceSnapshot?.name || 'service'}`,
    message: (a, customerName) =>
      `${customerName} cancelled ${a.scheduledDate} at ${a.scheduledTime}. Booking ${a.appointmentNumber}.`,
  },
};

class AppointmentNotificationService {
  async getAppointmentForNotifications(appointmentId) {
    return Appointment.findById(appointmentId)
      .populate('customer', 'fullName email phone')
      .populate({
        path: 'shop',
        select: 'name email owner',
        populate: { path: 'owner', select: 'fullName email' },
      })
      .populate({
        path: 'service',
        select: 'name email owner',
        populate: { path: 'owner', select: 'fullName email' },
      })
      .lean();
  }

  // The provider is the shop's owner for shop-linked bookings, otherwise the
  // service's owner. Same rule the appointment permission checks use.
  getOwner(appointment) {
    return appointment.shop?.owner || appointment.service?.owner || null;
  }

  getOwnerEmail(appointment) {
    return (
      appointment.shop?.email ||
      appointment.service?.email ||
      this.getOwner(appointment)?.email ||
      null
    );
  }

  emailJob(email, appointment, options, label) {
    const ref = appointment.appointmentNumber || appointment._id;
    if (!email) {
      logger.warn(`[AppointmentNotificationService] Booking ${ref} has no ${label} email — ${options.event} email skipped`);
      return null;
    }
    return EmailService.sendAppointmentEmail(email, appointment, options).catch((error) => {
      logger.error(
        `[AppointmentNotificationService] Failed to send ${label} ${options.event} email for booking ${ref}: ${error.message}`
      );
    });
  }

  ownerNotificationJob(appointment, event) {
    const ref = appointment.appointmentNumber || appointment._id;
    const owner = this.getOwner(appointment);
    const ownerId = owner?._id || owner;
    const spec = OWNER_NOTIFICATION[event];
    if (!spec) return null;
    if (!ownerId) {
      logger.warn(`[AppointmentNotificationService] Booking ${ref} has no resolvable provider — notification skipped`);
      return null;
    }

    const customerName = appointment.customer?.fullName || 'A customer';
    return NotificationService.create(ownerId, {
      type: spec.type,
      category: NOTIFICATION_CATEGORY.APPOINTMENT,
      title: spec.title(appointment),
      message: spec.message(appointment, customerName),
      link: OWNER_BOOKINGS_LINK,
      data: {
        appointmentId: appointment._id,
        appointmentNumber: appointment.appointmentNumber,
        shopId: appointment.shop?._id || undefined,
        shopName: appointment.shop?.name || undefined,
        serviceName: appointment.serviceSnapshot?.name,
        scheduledDate: appointment.scheduledDate,
        scheduledTime: appointment.scheduledTime,
        amount: appointment.totalAmount,
        customerName,
        newStatus: appointment.status,
      },
    }).catch((error) => {
      logger.error(
        `[AppointmentNotificationService] Failed to create provider ${event} notification for booking ${ref}: ${error.message}`
      );
    });
  }

  // event: 'booked' | 'confirmed' | 'cancelled' | 'completed'
  // actor: 'customer' | 'owner' — who made the change (matters for cancel).
  async notify(appointmentId, event, { actor } = {}) {
    const appointment = await this.getAppointmentForNotifications(appointmentId);
    if (!appointment) {
      logger.warn(`[AppointmentNotificationService] Booking ${appointmentId} not found — no notifications sent`);
      return;
    }

    const customerEmail = appointment.customer?.email;
    const ownerEmail = this.getOwnerEmail(appointment);
    const jobs = [];

    switch (event) {
      case 'booked':
        // Provider must act on it; customer gets a receipt of the request.
        jobs.push(this.ownerNotificationJob(appointment, 'booked'));
        jobs.push(this.emailJob(ownerEmail, appointment, { audience: 'owner', event }, 'provider'));
        jobs.push(this.emailJob(customerEmail, appointment, { audience: 'customer', event }, 'customer'));
        break;
      case 'confirmed':
      case 'completed':
        jobs.push(this.emailJob(customerEmail, appointment, { audience: 'customer', event }, 'customer'));
        break;
      case 'cancelled':
        if (actor === 'customer') {
          jobs.push(this.ownerNotificationJob(appointment, 'cancelled'));
          jobs.push(this.emailJob(ownerEmail, appointment, { audience: 'owner', event }, 'provider'));
          jobs.push(
            this.emailJob(customerEmail, appointment, { audience: 'customer', event, cancelledBy: 'customer' }, 'customer')
          );
        } else {
          jobs.push(
            this.emailJob(customerEmail, appointment, { audience: 'customer', event, cancelledBy: 'owner' }, 'customer')
          );
        }
        break;
      default:
        logger.warn(`[AppointmentNotificationService] Unknown event "${event}" for booking ${appointmentId}`);
    }

    await Promise.all(jobs.filter(Boolean));
  }

  // Fire-and-forget: a mail server problem must never fail or slow the
  // booking request itself (same pattern as order notifications).
  dispatch(appointmentId, event, options) {
    setImmediate(() => {
      this.notify(appointmentId, event, options).catch((error) => {
        logger.error(
          `[AppointmentNotificationService] ${event} notifications failed for booking ${appointmentId}: ${error.message}`
        );
      });
    });
  }
}

export default new AppointmentNotificationService();
