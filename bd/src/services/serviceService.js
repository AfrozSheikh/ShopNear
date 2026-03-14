import Service from '../models/Service.js';
import Shop from '../models/Shop.js';
import AppError from '../utils/AppError.js';
import { DEFAULT_PAGE_SIZE } from '../config/constants.js';

class ServiceService {
  async createService(shopId, ownerId, serviceData) {
    const shop = await Shop.findById(shopId);
    if (!shop) throw new AppError('Shop not found', 404);
    if (shop.owner.toString() !== ownerId.toString()) {
      throw new AppError('Not authorized to add services to this shop', 403);
    }
    if (shop.businessType === 'retail_store') {
      throw new AppError('Retail stores cannot add services. Change business type first.', 400);
    }

    const service = await Service.create({ ...serviceData, shop: shopId });
    return service;
  }

  async getServicesByShop(shopId, query = {}) {
    const { page = 1, limit = DEFAULT_PAGE_SIZE, category, serviceType, isActive } = query;
    const skip = (page - 1) * limit;

    const filter = { shop: shopId };
    if (category) filter.category = category;
    if (serviceType) filter.serviceType = serviceType;
    if (isActive !== undefined) filter.isActive = isActive === 'true';
    else filter.isActive = true;

    const [services, total] = await Promise.all([
      Service.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).lean(),
      Service.countDocuments(filter),
    ]);

    return {
      services,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async getServiceById(serviceId) {
    const service = await Service.findById(serviceId).populate('shop', 'name contactNumber businessHours businessType isActive status');
    if (!service) throw new AppError('Service not found', 404);
    return service;
  }

  async updateService(serviceId, ownerId, updateData) {
    const service = await Service.findById(serviceId).populate('shop', 'owner');
    if (!service) throw new AppError('Service not found', 404);
    if (service.shop.owner.toString() !== ownerId.toString()) {
      throw new AppError('Not authorized to update this service', 403);
    }

    // Prevent updating shop field
    delete updateData.shop;

    Object.assign(service, updateData);
    await service.save();
    return service;
  }

  async deleteService(serviceId, ownerId) {
    const service = await Service.findById(serviceId).populate('shop', 'owner');
    if (!service) throw new AppError('Service not found', 404);
    if (service.shop.owner.toString() !== ownerId.toString()) {
      throw new AppError('Not authorized to delete this service', 403);
    }
    await service.deleteOne();
  }

  async getAvailableSlots(shopId, serviceId, date) {
    const [shop, service] = await Promise.all([
      Shop.findById(shopId),
      Service.findById(serviceId),
    ]);
    if (!shop) throw new AppError('Shop not found', 404);
    if (!service) throw new AppError('Service not found', 404);

    const dayName = new Date(date).toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    const dayHours = shop.businessHours[dayName];

    if (!dayHours || dayHours.closed) {
      return { slots: [], message: 'Shop is closed on this day' };
    }

    const { slotDurationMinutes = 30, breakTime } = shop.bookingSettings || {};
    const duration = service.durationMinutes;

    const slots = generateTimeSlots(
      dayHours.open,
      dayHours.close,
      duration,
      slotDurationMinutes,
      breakTime
    );

    // Filter out already-booked slots
    const Appointment = (await import('../models/Appointment.js')).default;
    const booked = await Appointment.find({
      shop: shopId,
      scheduledDate: date,
      status: { $in: ['pending', 'confirmed'] },
    }).select('scheduledTime endTime');

    const available = slots.filter((slot) => {
      return !booked.some((b) => overlaps(slot.start, slot.end, b.scheduledTime, b.endTime));
    });

    return { slots: available };
  }
}

function timeToMinutes(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function minutesToTime(m) {
  const h = Math.floor(m / 60).toString().padStart(2, '0');
  const min = (m % 60).toString().padStart(2, '0');
  return `${h}:${min}`;
}

function overlaps(aStart, aEnd, bStart, bEnd) {
  const as = timeToMinutes(aStart);
  const ae = timeToMinutes(aEnd);
  const bs = timeToMinutes(bStart);
  const be = timeToMinutes(bEnd);
  return as < be && ae > bs;
}

function generateTimeSlots(open, close, durationMinutes, slotInterval, breakTime) {
  const slots = [];
  let current = timeToMinutes(open);
  const end = timeToMinutes(close);
  const breakStart = breakTime?.start ? timeToMinutes(breakTime.start) : null;
  const breakEnd = breakTime?.end ? timeToMinutes(breakTime.end) : null;

  while (current + durationMinutes <= end) {
    const slotEnd = current + durationMinutes;
    // Skip slots that overlap with break time
    if (breakStart && breakEnd && current < breakEnd && slotEnd > breakStart) {
      current = breakEnd;
      continue;
    }
    slots.push({ start: minutesToTime(current), end: minutesToTime(slotEnd) });
    current += slotInterval;
  }

  return slots;
}

export default new ServiceService();
