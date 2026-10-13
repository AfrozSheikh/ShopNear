import Appointment from '../models/Appointment.js';
import Service from '../models/Service.js';
import Shop from '../models/Shop.js';
import AppError from '../utils/AppError.js';
import { APPOINTMENT_STATUS, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, SERVICE_STATUS } from '../config/constants.js';
import ServiceService, { findClosedDate } from './serviceService.js';
import AppointmentNotificationService from './appointmentNotificationService.js';
import { isValidDateString, isValidTimeString, timeToMinutes, todayInAppTz } from '../utils/appTime.js';

const ACTIVE_STATUSES = [APPOINTMENT_STATUS.PENDING, APPOINTMENT_STATUS.CONFIRMED];

const toId = (value) => (value?._id || value)?.toString?.() || null;

// The provider of a booking is the shop's owner for shop-linked bookings and
// the service's owner otherwise. Null-safe: a deleted shop/service must give a
// 403, not a TypeError 500.
const isProvider = (appointment, userId) => {
  const uid = userId?.toString();
  if (!uid) return false;
  return toId(appointment.shop?.owner) === uid || toId(appointment.service?.owner) === uid;
};

// `status` may be a single value or a comma list ("pending,confirmed") — the
// booking tabs send the list form.
const buildStatusFilter = (status) => {
  if (!status) return undefined;
  const values = String(status)
    .split(',')
    .map((s) => s.trim())
    .filter((s) => Object.values(APPOINTMENT_STATUS).includes(s));
  if (!values.length) return undefined;
  return values.length === 1 ? values[0] : { $in: values };
};

const parsePaging = (query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || DEFAULT_PAGE_SIZE, 1), MAX_PAGE_SIZE);
  return { page, limit, skip: (page - 1) * limit };
};

const pagination = (page, limit, total) => ({ page, limit, total, pages: Math.ceil(total / limit) || 0 });

// Default owner/shop listing order: newest requests first, so a fresh booking
// is always at the top. `sort=schedule` gives the day's running order instead.
const listSort = (query) =>
  query.sort === 'schedule'
    ? { scheduledDate: 1, scheduledTime: 1 }
    : { createdAt: -1 };

class AppointmentService {
  async createAppointment(customerId, data) {
    const { serviceId, scheduledDate, scheduledTime, notes, serviceAddress, customerPhone, itemIds } = data;

    if (!serviceId) throw new AppError('Please choose a service', 400);
    if (!isValidDateString(scheduledDate)) throw new AppError('Please choose a valid date', 400);
    if (!isValidTimeString(scheduledTime)) throw new AppError('Please choose a valid time slot', 400);
    if (scheduledDate < todayInAppTz()) throw new AppError('Cannot book appointments in the past', 400);

    const service = await Service.findById(serviceId);
    if (!service) throw new AppError('Service not found', 404);
    if (!service.isActive || service.status !== SERVICE_STATUS.APPROVED) {
      throw new AppError('Service is not currently available or approved', 400);
    }
    const closedDay = findClosedDate(service, scheduledDate);
    if (closedDay) {
      throw new AppError(
        `The provider is not taking bookings on this day${closedDay.reason ? ` (${closedDay.reason})` : ''}. Please choose another date.`,
        409
      );
    }

    // A shop-linked service always books against its shop, even when the
    // client didn't send shopId — otherwise the booking is stored shop-less and
    // disappears from the shop's booking list and capacity checks.
    const serviceShopId = service.shop ? service.shop.toString() : null;
    if (data.shopId && data.shopId.toString() !== serviceShopId) {
      throw new AppError('Service does not belong to this shop', 400);
    }
    const shopId = serviceShopId;

    let shop = null;
    if (shopId) {
      shop = await Shop.findById(shopId);
      if (!shop) throw new AppError('Shop not found', 404);
      if (!shop.isActive || shop.status !== 'approved') {
        throw new AppError('This shop is not accepting bookings right now', 400);
      }
      const { dailyCapacity = 20 } = shop.bookingSettings || {};
      const existingCount = await Appointment.countDocuments({
        shop: shopId,
        scheduledDate,
        status: { $in: ACTIVE_STATUSES },
      });
      if (existingCount >= dailyCapacity) {
        throw new AppError('No available slots for this date. Please choose another day.', 409);
      }
    }

    if (service.owner && service.owner.toString() === customerId.toString()) {
      throw new AppError('You cannot book your own service', 400);
    }

    // The requested time must be one of the slots the booking screen offered:
    // inside opening hours, not already taken, not in the past.
    // Several options from the service's menu are booked as one continuous
    // appointment: durations and prices add up.
    const selection = ServiceService.resolveSelection(service, itemIds);
    const selectedIds = selection.items.map((it) => it.itemId.toString());
    const { slots } = await ServiceService.getAvailableSlots(shopId, serviceId, scheduledDate, selectedIds);
    const slot = (slots || []).find((s) => s.start === scheduledTime && s.available !== false);
    if (!slot) {
      throw new AppError('This time slot is no longer available. Please choose another slot.', 409);
    }
    const endTime = slot.end;

    const hasAddress = serviceAddress && Object.values(serviceAddress).some((v) => String(v || '').trim());
    if (service.serviceType === 'home_service' && !hasAddress) {
      throw new AppError('Please enter the address where the service is needed', 400);
    }

    const appointment = await Appointment.create({
      customer: customerId,
      shop: shopId || null,
      service: serviceId,
      serviceSnapshot: {
        // Including the picked options in the name keeps every booking list,
        // notification and email informative without special handling.
        name: selection.items.length
          ? `${service.name} (${selection.items.map((it) => it.name).join(', ')})`
          : service.name,
        durationMinutes: selection.durationMinutes,
        price: selection.price,
        serviceType: service.serviceType,
        category: service.category,
        items: selection.items,
      },
      scheduledDate,
      scheduledTime,
      endTime,
      notes,
      serviceAddress: hasAddress ? serviceAddress : undefined,
      customerPhone,
      totalAmount: selection.price,
    });

    // The slot check above and the insert are not atomic, so two customers can
    // both get this far for the same time. Whoever was saved first keeps it.
    const rivals = await Appointment.find({
      _id: { $ne: appointment._id },
      service: serviceId,
      shop: shopId || null,
      scheduledDate,
      status: { $in: ACTIVE_STATUSES },
    }).select('_id scheduledTime endTime');
    const start = timeToMinutes(scheduledTime);
    const end = timeToMinutes(endTime);
    const lostRace = rivals.some((rival) => {
      if (rival._id.toString() >= appointment._id.toString()) return false;
      const rivalStart = timeToMinutes(rival.scheduledTime);
      const rivalEnd = rival.endTime ? timeToMinutes(rival.endTime) : rivalStart + service.durationMinutes;
      return rivalStart < end && rivalEnd > start;
    });
    if (lostRace) {
      await Appointment.deleteOne({ _id: appointment._id });
      throw new AppError('This time slot was just booked by someone else. Please choose another slot.', 409);
    }

    await Service.findByIdAndUpdate(serviceId, { $inc: { totalBookings: 1 } });

    AppointmentNotificationService.dispatch(appointment._id, 'booked');

    return appointment.populate([
      { path: 'customer', select: 'fullName email phone' },
      { path: 'shop', select: 'name contactNumber address' },
      { path: 'service', select: 'name durationMinutes category serviceType owner' },
    ]);
  }

  async getCustomerAppointments(customerId, query = {}) {
    const { page, limit, skip } = parsePaging(query);

    const filter = { customer: customerId };
    const status = buildStatusFilter(query.status);
    if (status) filter.status = status;

    const [appointments, total] = await Promise.all([
      Appointment.find(filter)
        .populate('shop', 'name address contactNumber images')
        .populate('service', 'name durationMinutes category serviceType images')
        .sort({ scheduledDate: -1, scheduledTime: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Appointment.countDocuments(filter),
    ]);

    return { appointments, pagination: pagination(page, limit, total) };
  }

  async getShopAppointments(shopId, ownerId, query = {}) {
    const shop = await Shop.findById(shopId);
    if (!shop) throw new AppError('Shop not found', 404);
    if (shop.owner.toString() !== ownerId.toString()) throw new AppError('Not authorized', 403);

    const { page, limit, skip } = parsePaging(query);

    const filter = { shop: shopId };
    const status = buildStatusFilter(query.status);
    if (status) filter.status = status;
    if (query.date) filter.scheduledDate = query.date;

    const [appointments, total] = await Promise.all([
      Appointment.find(filter)
        .populate('customer', 'fullName email phone')
        .populate('service', 'name durationMinutes category serviceType')
        .populate('shop', 'name')
        .sort(listSort(query))
        .skip(skip)
        .limit(limit)
        .lean(),
      Appointment.countDocuments(filter),
    ]);

    return { appointments, pagination: pagination(page, limit, total) };
  }

  async getAppointmentById(appointmentId, userId, userRole) {
    const appointment = await Appointment.findById(appointmentId)
      .populate('customer', 'fullName email phone')
      .populate('shop', 'name contactNumber address businessHours owner')
      .populate('service', 'name durationMinutes basePrice discountPrice category serviceType images owner');

    if (!appointment) throw new AppError('Appointment not found', 404);

    const isCustomer = toId(appointment.customer) === userId.toString();
    if (!isCustomer && !isProvider(appointment, userId) && userRole !== 'admin') {
      throw new AppError('Not authorized to view this appointment', 403);
    }

    return appointment;
  }

  async loadForProvider(appointmentId, ownerId) {
    const appointment = await Appointment.findById(appointmentId)
      .populate('shop', 'owner')
      .populate('service', 'owner');
    if (!appointment) throw new AppError('Appointment not found', 404);
    if (!isProvider(appointment, ownerId)) throw new AppError('Not authorized', 403);
    return appointment;
  }

  async confirmAppointment(appointmentId, ownerId) {
    const appointment = await this.loadForProvider(appointmentId, ownerId);

    if (appointment.status !== APPOINTMENT_STATUS.PENDING) {
      throw new AppError('Only pending appointments can be confirmed', 400);
    }

    appointment.status = APPOINTMENT_STATUS.CONFIRMED;
    appointment.confirmedBy = ownerId;
    appointment.confirmedAt = new Date();
    appointment.$locals.statusChange = { updatedBy: ownerId };
    await appointment.save();

    AppointmentNotificationService.dispatch(appointment._id, 'confirmed');
    return appointment;
  }

  async completeAppointment(appointmentId, ownerId) {
    const appointment = await this.loadForProvider(appointmentId, ownerId);

    if (appointment.status !== APPOINTMENT_STATUS.CONFIRMED) {
      throw new AppError('Only confirmed appointments can be marked as completed', 400);
    }

    appointment.status = APPOINTMENT_STATUS.COMPLETED;
    appointment.completedAt = new Date();
    appointment.$locals.statusChange = { updatedBy: ownerId };
    await appointment.save();

    AppointmentNotificationService.dispatch(appointment._id, 'completed');
    return appointment;
  }

  async cancelAppointment(appointmentId, userId, reason) {
    const appointment = await Appointment.findById(appointmentId)
      .populate('shop', 'owner')
      .populate('service', 'owner');
    if (!appointment) throw new AppError('Appointment not found', 404);

    const isCustomer = toId(appointment.customer) === userId.toString();
    const isOwner = isProvider(appointment, userId);
    if (!isCustomer && !isOwner) throw new AppError('Not authorized to cancel this appointment', 403);

    if (!ACTIVE_STATUSES.includes(appointment.status)) {
      throw new AppError('This appointment cannot be cancelled', 400);
    }

    const cleanReason = typeof reason === 'string' ? reason.trim().slice(0, 300) : undefined;
    appointment.status = APPOINTMENT_STATUS.CANCELLED;
    appointment.cancellationReason = cleanReason || undefined;
    appointment.cancelledAt = new Date();
    appointment.$locals.statusChange = { updatedBy: userId, reason: cleanReason };
    await appointment.save();

    AppointmentNotificationService.dispatch(appointment._id, 'cancelled', {
      actor: isCustomer ? 'customer' : 'owner',
    });
    return appointment;
  }

  // Every booking a provider must see: bookings at any shop they own, plus
  // bookings of any service they own. Matching on the service (not just
  // `shop: null`) keeps a booking visible even if the service was linked to or
  // unlinked from a shop after it was made.
  async getOwnerAppointments(ownerId, query = {}) {
    const { page, limit, skip } = parsePaging(query);

    const [shopIds, serviceIds] = await Promise.all([
      Shop.find({ owner: ownerId }).distinct('_id'),
      Service.find({ owner: ownerId }).distinct('_id'),
    ]);

    const orClauses = [];
    if (shopIds.length > 0) orClauses.push({ shop: { $in: shopIds } });
    if (serviceIds.length > 0) orClauses.push({ service: { $in: serviceIds } });
    if (orClauses.length === 0) return { appointments: [], pagination: pagination(page, limit, 0) };

    const filter = { $or: orClauses };
    const status = buildStatusFilter(query.status);
    if (status) filter.status = status;
    if (query.date) filter.scheduledDate = query.date;

    const [appointments, total] = await Promise.all([
      Appointment.find(filter)
        .populate('customer', 'fullName email phone')
        .populate('service', 'name durationMinutes category serviceType')
        .populate('shop', 'name')
        .sort(listSort(query))
        .skip(skip)
        .limit(limit)
        .lean(),
      Appointment.countDocuments(filter),
    ]);

    return { appointments, pagination: pagination(page, limit, total) };
  }

  // Pending bookings awaiting the provider, across all their shops/services.
  // Drives the sidebar badge.
  async getOwnerPendingCount(ownerId) {
    const [shopIds, serviceIds] = await Promise.all([
      Shop.find({ owner: ownerId }).distinct('_id'),
      Service.find({ owner: ownerId }).distinct('_id'),
    ]);
    if (!shopIds.length && !serviceIds.length) return 0;
    return Appointment.countDocuments({
      status: APPOINTMENT_STATUS.PENDING,
      $or: [{ shop: { $in: shopIds } }, { service: { $in: serviceIds } }],
    });
  }

  async rateAppointment(appointmentId, customerId, rating, review) {
    const value = Number(rating);
    if (!Number.isInteger(value) || value < 1 || value > 5) {
      throw new AppError('Rating must be a whole number from 1 to 5', 400);
    }

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) throw new AppError('Appointment not found', 404);
    if (appointment.customer.toString() !== customerId.toString()) throw new AppError('Not authorized', 403);
    if (appointment.status !== APPOINTMENT_STATUS.COMPLETED) throw new AppError('Only completed appointments can be rated', 400);
    if (appointment.isRated) throw new AppError('You have already rated this appointment', 400);

    appointment.isRated = true;
    appointment.rating = { value, review, ratedAt: new Date() };
    await appointment.save();

    const service = await Service.findById(appointment.service);
    if (service) await service.updateRating(value);

    return appointment;
  }
}

export default new AppointmentService();
