import Service from '../models/Service.js';
import Shop from '../models/Shop.js';
import AppError from '../utils/AppError.js';
import { DEFAULT_PAGE_SIZE, SERVICE_STATUS } from '../config/constants.js';
import AuditLog from '../models/AuditLog.js';
import mongoose from 'mongoose';
import ServiceCategory from '../models/ServiceCategory.js';
import { DEFAULT_SERVICE_CATEGORIES } from '../config/serviceCategories.js';
import { todayInAppTz, nowMinutesInAppTz } from '../utils/appTime.js';

// Fields a shop owner is allowed to set/change on a service. Verification state
// (status, verifiedBy), aggregates (rating, totalRatings, totalBookings) and
// ownership (owner, shop, serviceCode) are controlled by the server only.
const OWNER_EDITABLE_SERVICE_FIELDS = [
  'name',
  'description',
  'category',
  'serviceType',
  'durationMinutes',
  'basePrice',
  'discountPrice',
  'images',
  'isActive',
  'contactNumber',
  'email',
  'address',
  'location',
  'availabilityHours',
];

const pickFields = (source, allowed) => {
  const out = {};
  if (!source || typeof source !== 'object') return out;
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(source, key)) out[key] = source[key];
  }
  return out;
};

const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const OPTIONAL_NUMBER_FIELDS = ['discountPrice', 'basePrice', 'durationMinutes'];
const OPTIONAL_STRING_FIELDS = ['contactNumber', 'email'];

// Normalise a multipart/form body into the shapes the Service schema expects.
// FormData sends everything as strings, so numbers, booleans and the lat/lng
// pair are converted here. On update, an empty optional field means "clear it"
// and becomes undefined (Mongoose unsets it); on create it is simply dropped.
const normalizeServiceInput = (data, { isUpdate = false } = {}) => {
  const cleaned = { ...data };
  const isEmpty = (v) => v === '' || v === null || v === undefined;

  OPTIONAL_NUMBER_FIELDS.forEach((field) => {
    if (!Object.prototype.hasOwnProperty.call(cleaned, field)) return;
    if (isEmpty(cleaned[field])) {
      // basePrice/durationMinutes are required — never clear them on update.
      if (isUpdate && field === 'discountPrice') cleaned[field] = undefined;
      else delete cleaned[field];
    } else {
      const n = Number(cleaned[field]);
      if (!isNaN(n)) cleaned[field] = n;
    }
  });

  if (cleaned.isActive === 'true') cleaned.isActive = true;
  if (cleaned.isActive === 'false') cleaned.isActive = false;

  // location[lat]/location[lng] → GeoJSON Point
  if (cleaned.location?.lat && cleaned.location?.lng) {
    cleaned.location = {
      type: 'Point',
      coordinates: [parseFloat(cleaned.location.lng), parseFloat(cleaned.location.lat)],
    };
  } else {
    delete cleaned.location;
  }

  if (cleaned.availabilityHours && typeof cleaned.availabilityHours === 'object') {
    Object.keys(cleaned.availabilityHours).forEach((day) => {
      const h = cleaned.availabilityHours[day];
      if (!h || typeof h !== 'object') return;
      if (h.closed === 'true') h.closed = true;
      else if (h.closed === 'false') h.closed = false;
    });
  }

  OPTIONAL_STRING_FIELDS.forEach((field) => {
    if (!Object.prototype.hasOwnProperty.call(cleaned, field)) return;
    if (isEmpty(cleaned[field])) {
      if (isUpdate) cleaned[field] = undefined;
      else delete cleaned[field];
    }
  });

  return cleaned;
};

const assertDiscountBelowBase = (discountPrice, basePrice) => {
  if (discountPrice !== undefined && discountPrice !== null && basePrice !== undefined &&
      discountPrice >= basePrice) {
    throw new AppError('Discount price must be less than base price', 400);
  }
};

const assertActiveCategory = async (slug) => {
  const exists = await ServiceCategory.exists({ slug, isActive: true });
  if (!exists) throw new AppError('Please select a valid category', 400);
};

class ServiceService {
  // Create a service. shopId is optional — null means standalone (no shop).
  async createService(ownerId, serviceData, shopId = null) {
    if (shopId) {
      const shop = await Shop.findById(shopId);
      if (!shop) throw new AppError('Shop not found', 404);
      if (shop.owner.toString() !== ownerId.toString()) {
        throw new AppError('Not authorized to add services to this shop', 403);
      }
    }

    const cleaned = normalizeServiceInput(serviceData);
    assertDiscountBelowBase(cleaned.discountPrice, cleaned.basePrice);
    await assertActiveCategory(cleaned.category);

    const service = await Service.create({
      ...pickFields(cleaned, OWNER_EDITABLE_SERVICE_FIELDS),
      owner: ownerId,
      shop: shopId || null,
      status: SERVICE_STATUS.UNVERIFIED,
    });
    return service;
  }

  // Get all services belonging to an owner (across all shops + standalone)
  async getServicesByOwner(ownerId, query = {}) {
    const { page = 1, limit = DEFAULT_PAGE_SIZE, category, serviceType, isActive } = query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = { owner: ownerId };
    if (category) filter.category = category;
    if (serviceType) filter.serviceType = serviceType;
    if (isActive !== undefined) filter.isActive = isActive === 'true';

    const [services, total] = await Promise.all([
      Service.find(filter)
        .populate('shop', 'name')
        .populate('categoryDetails')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Service.countDocuments(filter),
    ]);

    return {
      services,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    };
  }

  async getServicesByShop(shopId, query = {}, requestingUserId = null, isAdmin = false) {
    const { page = 1, limit = DEFAULT_PAGE_SIZE, category, serviceType, isActive } = query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = { shop: shopId };
    if (category) filter.category = category;
    if (serviceType) filter.serviceType = serviceType;
    
    // Check if requester is shop owner or admin
    let canSeeAll = isAdmin;
    if (!canSeeAll && requestingUserId) {
      const shop = await Shop.findById(shopId);
      if (shop && shop.owner.toString() === requestingUserId.toString()) {
        canSeeAll = true;
      }
    }

    if (isActive === 'all' && canSeeAll) {
      // Owner requesting all services (active + inactive + pending + approved)
    } else if (isActive !== undefined) {
      filter.isActive = isActive === 'true';
      if (isActive === 'true') {
        filter.status = SERVICE_STATUS.APPROVED;
      }
    } else {
      filter.isActive = true;
      filter.status = SERVICE_STATUS.APPROVED;
    }

    const [services, total] = await Promise.all([
      Service.find(filter)
        .populate('categoryDetails')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Service.countDocuments(filter),
    ]);

    return {
      services,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    };
  }

  async getServiceById(serviceId) {
    const service = await Service.findById(serviceId)
      .populate('shop', 'owner name contactNumber businessHours businessType isActive status location address rating')
      .populate('owner', 'fullName email contactNumber phone')
      .populate('categoryDetails');
    if (!service) throw new AppError('Service not found', 404);
    return service;
  }

  async updateService(serviceId, ownerId, updateData) {
    const service = await Service.findById(serviceId).populate('shop', 'owner');
    if (!service) throw new AppError('Service not found', 404);

    const serviceOwner = service.owner?.toString() || service.shop?.owner?.toString();
    if (serviceOwner !== ownerId.toString()) {
      throw new AppError('Not authorized to update this service', 403);
    }

    // Owners may only edit whitelisted fields — never verification status,
    // ratings/booking aggregates, ownership or the service code.
    updateData = pickFields(updateData, OWNER_EDITABLE_SERVICE_FIELDS);

    updateData = normalizeServiceInput(updateData, { isUpdate: true });

    const nextBase = updateData.basePrice ?? service.basePrice;
    const nextDiscount = Object.prototype.hasOwnProperty.call(updateData, 'discountPrice')
      ? updateData.discountPrice
      : service.discountPrice;
    assertDiscountBelowBase(nextDiscount, nextBase);

    // Only check the category when it changes, so services whose category was
    // later deactivated can still be edited.
    if (updateData.category !== undefined && updateData.category !== service.category) {
      await assertActiveCategory(updateData.category);
    }

    Object.assign(service, updateData);
    await service.save();
    return service;
  }

  async deleteService(serviceId, ownerId, isAdmin = false) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      const service = await Service.findById(serviceId).session(session).populate('shop', 'owner');
      if (!service) throw new AppError('Service not found', 404);

      const serviceOwner = service.owner?.toString() || service.shop?.owner?.toString();
      if (!isAdmin && serviceOwner !== ownerId.toString()) {
        throw new AppError('Not authorized to delete this service', 403);
      }

      const Appointment = (await import('../models/Appointment.js')).default;

      // Delete associated appointments
      await Appointment.deleteMany({ service: serviceId }).session(session);

      await Service.findByIdAndDelete(serviceId).session(session);

      // Audit log
      await AuditLog.log({
        user: { _id: ownerId },
        action: 'delete',
        entityType: 'Service',
        entityId: service._id,
        changes: { before: service.toObject(), after: null },
        metadata: { method: 'deleteService', cascade: ['Appointments'] },
        shop: service.shop?._id || undefined,
      }, session);

      if (session) await session.commitTransaction();
      return true;
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  async verifyService(serviceId, adminId, status, reason = '') {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      const service = await Service.findById(serviceId).session(session);
      if (!service) {
        throw new AppError('Service not found', 404);
      }

      const before = service.toObject();

      service.status = status;
      service.verifiedBy = adminId;
      service.verifiedAt = new Date();
      if (reason) {
        service.statusReason = reason;
      }

      await service.save({ session });

      // Audit log
      await AuditLog.log({
        user: { _id: adminId },
        action: status === SERVICE_STATUS.APPROVED ? 'approve' : 'reject',
        entityType: 'Service',
        entityId: service._id,
        changes: { before, after: service.toObject() },
        metadata: { method: 'verifyService', reason },
        shop: service.shop || undefined,
      }, session);

      if (session) await session.commitTransaction();
      return service;
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  async getAvailableSlots(shopId, serviceId, date) {
    const [shop, service] = await Promise.all([
      shopId ? Shop.findById(shopId) : null,
      Service.findById(serviceId),
    ]);
    if (!service) throw new AppError('Service not found', 404);
    if (!service.isActive || service.status !== SERVICE_STATUS.APPROVED) {
      throw new AppError('Service is not currently available or approved', 400);
    }

    if (shopId && !shop) throw new AppError('Shop not found', 404);

    // `date` is a calendar day (YYYY-MM-DD). Read the weekday in UTC so the
    // server's timezone can't shift it to the previous/next day.
    const parsed = new Date(`${date}T00:00:00Z`);
    if (isNaN(parsed.getTime())) throw new AppError('Invalid date. Use YYYY-MM-DD', 400);
    const dayName = DAY_NAMES[parsed.getUTCDay()];

    // The service's own hours (set by the owner on the service form) win; a
    // shop-linked service falls back to the shop's hours, a standalone one to
    // Mon-Sat 9am-6pm.
    let dayHours;
    let bookingSettings = {};
    const custom = service.availabilityHours?.[dayName];
    const hasCustom = custom && (custom.closed === true || (custom.open && custom.close));
    if (shop) {
      dayHours = hasCustom ? custom : shop.businessHours?.[dayName];
      bookingSettings = shop.bookingSettings || {};
    } else {
      if (hasCustom) {
        dayHours = custom;
      } else {
        dayHours = dayName === 'sunday'
          ? { closed: true }
          : { open: '09:00', close: '18:00', closed: false };
      }
    }

    if (!dayHours || dayHours.closed) {
      return { slots: [], message: 'Not available on this day' };
    }

    const { slotDurationMinutes = 30, breakTime } = bookingSettings;
    const duration = service.durationMinutes;

    const slots = generateTimeSlots(
      dayHours.open,
      dayHours.close,
      duration,
      slotDurationMinutes,
      breakTime
    );

    const Appointment = (await import('../models/Appointment.js')).default;
    const bookedFilter = { service: serviceId, scheduledDate: date, status: { $in: ['pending', 'confirmed'] } };
    if (shopId) bookedFilter.shop = shopId;

    const [booked, bookedToday] = await Promise.all([
      Appointment.find(bookedFilter).select('scheduledTime endTime'),
      // The shop-wide daily cap covers every service at the shop.
      shop
        ? Appointment.countDocuments({ shop: shopId, scheduledDate: date, status: { $in: ['pending', 'confirmed'] } })
        : 0,
    ]);
    const dailyCapacity = bookingSettings.dailyCapacity ?? 20;
    const isFull = Boolean(shop) && bookedToday >= dailyCapacity;

    // Older bookings may lack an end time; derive it from the service length.
    const bookedRanges = booked
      .filter((b) => isValidTime(b.scheduledTime))
      .map((b) => ({
        start: b.scheduledTime,
        end: isValidTime(b.endTime) ? b.endTime : minutesToTime(timeToMinutes(b.scheduledTime) + duration),
      }));

    // Hide times that have already passed today (local business time).
    const today = todayInAppTz();
    if (date < today) return { slots: [], message: 'This date has already passed' };
    const nowMinutes = date === today ? nowMinutesInAppTz() : -1;

    // Booked times are returned flagged, not dropped, so the booking screen can
    // show them as taken.
    const result = slots
      .filter((slot) => timeToMinutes(slot.start) > nowMinutes)
      .map((slot) => {
        const isBooked = bookedRanges.some((b) => overlaps(slot.start, slot.end, b.start, b.end));
        if (isBooked) return { ...slot, available: false, reason: 'booked' };
        if (isFull) return { ...slot, available: false, reason: 'full' };
        return { ...slot, available: true };
      });

    return {
      slots: result,
      ...(isFull ? { message: 'Fully booked for this date. Please choose another day.' } : {}),
    };
  }

  // Category management
  async getCategories() {
    // First run on a fresh database (bootstrap not run yet): seed the defaults
    // once so owners can create services. After that, admin edits are respected.
    if ((await ServiceCategory.estimatedDocumentCount()) === 0) {
      await ServiceCategory.insertMany(
        DEFAULT_SERVICE_CATEGORIES.map((c) => ({ ...c, isActive: true })),
        { ordered: false }
      ).catch(() => {}); // concurrent first requests may race on the unique slug
    }
    return await ServiceCategory.find({ isActive: true }).sort({ name: 1 }).lean();
  }

  async getAdminCategories() {
    return await ServiceCategory.find({}).sort({ name: 1 }).lean();
  }

  async createCategory(categoryData) {
    const { name, icon, description, isActive } = categoryData;
    
    const existing = await ServiceCategory.findOne({ name: { $regex: new RegExp(`^${name}$`, 'i') } });
    if (existing) {
      throw new AppError('Category with this name already exists', 400);
    }

    return await ServiceCategory.create({ name, icon, description, isActive });
  }

  async updateCategory(categoryId, updateData) {
    const category = await ServiceCategory.findById(categoryId);
    if (!category) {
      throw new AppError('Category not found', 404);
    }

    if (updateData.name && updateData.name.toLowerCase() !== category.name.toLowerCase()) {
      const existing = await ServiceCategory.findOne({ name: { $regex: new RegExp(`^${updateData.name}$`, 'i') } });
      if (existing) {
        throw new AppError('Category with this name already exists', 400);
      }
      category.slug = updateData.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');
    }

    Object.assign(category, updateData);
    await category.save();
    return category;
  }

  async deleteCategory(categoryId) {
    const category = await ServiceCategory.findById(categoryId);
    if (!category) {
      throw new AppError('Category not found', 404);
    }

    category.isActive = false;
    await category.save();
    return category;
  }
}

function isValidTime(t) {
  return typeof t === 'string' && /^\d{1,2}:\d{2}$/.test(t);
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
