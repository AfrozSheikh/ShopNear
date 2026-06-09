import Appointment from '../models/Appointment.js';
import Service from '../models/Service.js';
import Shop from '../models/Shop.js';
import AppError from '../utils/AppError.js';
import { APPOINTMENT_STATUS, DEFAULT_PAGE_SIZE, SERVICE_STATUS } from '../config/constants.js';

class AppointmentService {
  async createAppointment(customerId, data) {
    const { shopId, serviceId, scheduledDate, scheduledTime, notes, serviceAddress, customerPhone } = data;

    const service = await Service.findById(serviceId);
    if (!service) throw new AppError('Service not found', 404);
    if (!service.isActive || service.status !== SERVICE_STATUS.APPROVED) throw new AppError('Service is not currently available or approved', 400);

    let shop = null;
    if (shopId) {
      shop = await Shop.findById(shopId);
      if (!shop) throw new AppError('Shop not found', 404);
      if (!service.shop || service.shop.toString() !== shopId.toString()) {
        throw new AppError('Service does not belong to this shop', 400);
      }
      // Check shop daily capacity
      const { dailyCapacity = 20 } = shop.bookingSettings || {};
      const existingCount = await Appointment.countDocuments({
        shop: shopId,
        scheduledDate,
        status: { $in: [APPOINTMENT_STATUS.PENDING, APPOINTMENT_STATUS.CONFIRMED] },
      });
      if (existingCount >= dailyCapacity) {
        throw new AppError('No available slots for this date. Please choose another day.', 400);
      }
    }

    // Validate date is not in the past
    const today = new Date().toISOString().split('T')[0];
    if (scheduledDate < today) throw new AppError('Cannot book appointments in the past', 400);

    // Compute end time
    const [h, m] = scheduledTime.split(':').map(Number);
    const endMinutes = h * 60 + m + service.durationMinutes;
    const endTime = `${Math.floor(endMinutes / 60).toString().padStart(2, '0')}:${(endMinutes % 60).toString().padStart(2, '0')}`;

    // Check for time conflict (scoped to service for standalone, to shop for shop-linked)
    const conflictFilter = {
      service: serviceId,
      scheduledDate,
      status: { $in: [APPOINTMENT_STATUS.PENDING, APPOINTMENT_STATUS.CONFIRMED] },
      $or: [{ scheduledTime: { $lt: endTime }, endTime: { $gt: scheduledTime } }],
    };
    if (shopId) conflictFilter.shop = shopId;

    const conflict = await Appointment.findOne(conflictFilter);
    if (conflict) throw new AppError('This time slot is already booked. Please choose another slot.', 409);

    const effectivePrice = service.discountPrice && service.discountPrice < service.basePrice
      ? service.discountPrice
      : service.basePrice;

    const appointment = await Appointment.create({
      customer: customerId,
      shop: shopId || null,
      service: serviceId,
      serviceSnapshot: {
        name: service.name,
        durationMinutes: service.durationMinutes,
        price: effectivePrice,
        serviceType: service.serviceType,
        category: service.category,
      },
      scheduledDate,
      scheduledTime,
      endTime,
      notes,
      serviceAddress,
      customerPhone,
      totalAmount: effectivePrice,
    });

    await Service.findByIdAndUpdate(serviceId, { $inc: { totalBookings: 1 } });

    return appointment.populate([
      { path: 'customer', select: 'fullName email phone' },
      { path: 'shop', select: 'name contactNumber address' },
      { path: 'service', select: 'name durationMinutes category serviceType owner' },
    ]);
  }

  async getCustomerAppointments(customerId, query = {}) {
    const { page = 1, limit = DEFAULT_PAGE_SIZE, status } = query;
    const skip = (page - 1) * limit;

    const filter = { customer: customerId };
    if (status) filter.status = status;

    const [appointments, total] = await Promise.all([
      Appointment.find(filter)
        .populate('shop', 'name address contactNumber images')
        .populate('service', 'name durationMinutes category serviceType images')
        .sort({ scheduledDate: -1, scheduledTime: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Appointment.countDocuments(filter),
    ]);

    return {
      appointments,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) },
    };
  }

  async getShopAppointments(shopId, ownerId, query = {}) {
    const shop = await Shop.findById(shopId);
    if (!shop) throw new AppError('Shop not found', 404);
    if (shop.owner.toString() !== ownerId.toString()) throw new AppError('Not authorized', 403);

    const { page = 1, limit = DEFAULT_PAGE_SIZE, status, date } = query;
    const skip = (page - 1) * limit;

    const filter = { shop: shopId };
    if (status) filter.status = status;
    if (date) filter.scheduledDate = date;

    const [appointments, total] = await Promise.all([
      Appointment.find(filter)
        .populate('customer', 'fullName email phone')
        .populate('service', 'name durationMinutes category serviceType')
        .sort({ scheduledDate: 1, scheduledTime: 1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Appointment.countDocuments(filter),
    ]);

    return {
      appointments,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) },
    };
  }

  async getAppointmentById(appointmentId, userId, userRole) {
    const appointment = await Appointment.findById(appointmentId)
      .populate('customer', 'fullName email phone')
      .populate('shop', 'name contactNumber address businessHours owner')
      .populate('service', 'name durationMinutes basePrice discountPrice category serviceType images owner');

    if (!appointment) throw new AppError('Appointment not found', 404);

    const isCustomer = appointment.customer._id.toString() === userId.toString();
    const isOwner = appointment.shop
      ? appointment.shop.owner.toString() === userId.toString()
      : appointment.service.owner.toString() === userId.toString();

    if (!isCustomer && !isOwner && userRole !== 'admin') {
      throw new AppError('Not authorized to view this appointment', 403);
    }

    return appointment;
  }

  async confirmAppointment(appointmentId, ownerId) {
    const appointment = await Appointment.findById(appointmentId)
      .populate('shop', 'owner')
      .populate('service', 'owner');
    if (!appointment) throw new AppError('Appointment not found', 404);

    const isOwner = appointment.shop
      ? appointment.shop.owner.toString() === ownerId.toString()
      : appointment.service.owner.toString() === ownerId.toString();
    if (!isOwner) throw new AppError('Not authorized', 403);

    if (appointment.status !== APPOINTMENT_STATUS.PENDING) {
      throw new AppError('Only pending appointments can be confirmed', 400);
    }

    appointment.status = APPOINTMENT_STATUS.CONFIRMED;
    appointment.confirmedBy = ownerId;
    appointment.confirmedAt = new Date();
    await appointment.save();
    return appointment;
  }

  async completeAppointment(appointmentId, ownerId) {
    const appointment = await Appointment.findById(appointmentId)
      .populate('shop', 'owner')
      .populate('service', 'owner');
    if (!appointment) throw new AppError('Appointment not found', 404);

    const isOwner = appointment.shop
      ? appointment.shop.owner.toString() === ownerId.toString()
      : appointment.service.owner.toString() === ownerId.toString();
    if (!isOwner) throw new AppError('Not authorized', 403);

    if (appointment.status !== APPOINTMENT_STATUS.CONFIRMED) {
      throw new AppError('Only confirmed appointments can be marked as completed', 400);
    }

    appointment.status = APPOINTMENT_STATUS.COMPLETED;
    appointment.completedAt = new Date();
    await appointment.save();
    return appointment;
  }

  async cancelAppointment(appointmentId, userId, reason) {
    const appointment = await Appointment.findById(appointmentId)
      .populate('shop', 'owner')
      .populate('service', 'owner');
    if (!appointment) throw new AppError('Appointment not found', 404);

    const isCustomer = appointment.customer.toString() === userId.toString();
    const isOwner = appointment.shop
      ? appointment.shop.owner.toString() === userId.toString()
      : appointment.service.owner.toString() === userId.toString();
    if (!isCustomer && !isOwner) throw new AppError('Not authorized to cancel this appointment', 403);

    if (![APPOINTMENT_STATUS.PENDING, APPOINTMENT_STATUS.CONFIRMED].includes(appointment.status)) {
      throw new AppError('This appointment cannot be cancelled', 400);
    }

    appointment.status = APPOINTMENT_STATUS.CANCELLED;
    appointment.cancellationReason = reason;
    appointment.cancelledAt = new Date();
    await appointment.save();
    return appointment;
  }

  async getOwnerAppointments(ownerId, query = {}) {
    const { page = 1, limit = DEFAULT_PAGE_SIZE, status, date } = query;
    const skip = (page - 1) * limit;

    const [shops, standaloneServices] = await Promise.all([
      Shop.find({ owner: ownerId }, '_id'),
      Service.find({ owner: ownerId, shop: null }, '_id'),
    ]);
    const shopIds = shops.map(s => s._id);
    const standaloneServiceIds = standaloneServices.map(s => s._id);

    const orClauses = [];
    if (shopIds.length > 0) orClauses.push({ shop: { $in: shopIds } });
    if (standaloneServiceIds.length > 0) orClauses.push({ shop: null, service: { $in: standaloneServiceIds } });
    if (orClauses.length === 0) return { appointments: [], pagination: { page: 1, limit, total: 0, pages: 0 } };

    const filter = { $or: orClauses };
    if (status) filter.status = status;
    if (date) filter.scheduledDate = date;

    const [appointments, total] = await Promise.all([
      Appointment.find(filter)
        .populate('customer', 'fullName email phone')
        .populate('service', 'name durationMinutes category serviceType')
        .populate('shop', 'name')
        .sort({ scheduledDate: 1, scheduledTime: 1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Appointment.countDocuments(filter),
    ]);

    return {
      appointments,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) },
    };
  }

  async rateAppointment(appointmentId, customerId, rating, review) {
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) throw new AppError('Appointment not found', 404);
    if (appointment.customer.toString() !== customerId.toString()) throw new AppError('Not authorized', 403);
    if (appointment.status !== APPOINTMENT_STATUS.COMPLETED) throw new AppError('Only completed appointments can be rated', 400);
    if (appointment.isRated) throw new AppError('You have already rated this appointment', 400);

    appointment.isRated = true;
    appointment.rating = { value: rating, review, ratedAt: new Date() };
    await appointment.save();

    // Update service rating
    const service = await Service.findById(appointment.service);
    if (service) await service.updateRating(rating);

    return appointment;
  }
}

export default new AppointmentService();
