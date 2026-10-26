import Shop from '../models/Shop.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { getCoordinatesFromAddress } from '../utils/geocoding.js';
import {
  APPOINTMENT_STATUS,
  CREDIT_ACCOUNT_STATUS,
  ORDER_STATUS,
  SHOP_STATUS,
  USER_ROLES,
  MAX_DISTANCE_KM,
  MAX_PAGE_SIZE,
} from '../config/constants.js';
import { escapeRegex } from '../utils/catalog.js';
import AuditLog from '../models/AuditLog.js';
import mongoose from 'mongoose';
import productProjectionService from './projections/productProjectionService.js';
import { getOrderingStatus } from './orderingStatusService.js';

const normalizeGstNumber = (value) => {
  if (value === null || value === undefined) return undefined;
  if (typeof value !== 'string') return undefined;
  const upper = value.trim().toUpperCase();
  if (!upper || upper === 'NULL' || upper === 'UNDEFINED') return undefined;
  return upper;
};

// Fields a shop owner is allowed to set/change. Anything else (status,
// verifiedBy, rating, totalRatings, owner, isActive, verifiedAt, statusReason,
// meta) is controlled by the server/admin only and must never come from the body.
const OWNER_EDITABLE_SHOP_FIELDS = [
  'name',
  'description',
  'address',
  'location',
  'contactNumber',
  'alternateNumber',
  'email',
  'gstNumber',
  'businessCategory',
  'businessType',
  'businessHours',
  'bookingSettings',
  'images',
  'existingImages',
  'governmentId',
  'isDeliveryAvailable',
  'deliveryRadius',
  'deliveryCharge',
  'deliveryBaseDistance',
  'deliveryChargePerKm',
  'maxDeliveryCharge',
  'freeDeliveryAbove',
  'minOrderAmount',
  'isHomeServiceAvailable',
];

// A cleared "base covers first (km)" input means 0 km, not "use the default":
// store 0 so a stored null is never read as the 2 km default. A cleared cap or
// free-delivery amount means "no limit", also 0. Any other cleared delivery
// number arrives as "" and Mongoose would save it as null, which the order flow
// reads as 0 (a 0 km radius refuses every delivery), so it is left out and the
// stored value, or the schema default on create, stays.
const BLANK_MEANS_ZERO = ['deliveryBaseDistance', 'maxDeliveryCharge', 'freeDeliveryAbove'];
const BLANK_MEANS_UNCHANGED = ['deliveryRadius', 'deliveryCharge', 'deliveryChargePerKm', 'minOrderAmount'];
const isBlank = (value) =>
  value === null || value === undefined || (typeof value === 'string' && ['', 'null', 'undefined'].includes(value.trim()));
const normalizeDeliveryPricing = (data) => {
  for (const key of BLANK_MEANS_ZERO) {
    if (key in data && isBlank(data[key])) data[key] = 0;
  }
  for (const key of BLANK_MEANS_UNCHANGED) {
    if (key in data && isBlank(data[key])) delete data[key];
  }
  return data;
};

const pickFields = (source = {}, allowed) => {
  const out = {};
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(source, key)) out[key] = source[key];
  }
  return out;
};

class ShopService {
  // Create a new shop
  async createShop(ownerId, rawShopData) {
    const shopData = normalizeDeliveryPricing(pickFields(rawShopData, OWNER_EDITABLE_SHOP_FIELDS));
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      // Check if user exists and is shop owner
      const user = await User.findById(ownerId);
      if (!user) {
        throw new AppError('User not found', 404);
      }

      if (user.role !== USER_ROLES.SHOP_OWNER) {
        throw new AppError('Only shop owners can create shops', 403);
      }

      // Normalize empty/whitespace/"null"/"undefined" → undefined so the partial unique
      // index does not see "" as a real value.
      const normalizedGst = normalizeGstNumber(shopData.gstNumber);
      if (normalizedGst) {
        shopData.gstNumber = normalizedGst;
        const existingShop = await Shop.findOne({ gstNumber: normalizedGst }).lean();
        if (existingShop) {
          throw new AppError('Shop with this GST number already exists', 400);
        }
      } else {
        delete shopData.gstNumber;
      }

      // Get coordinates if not provided
      if (!shopData.location || !shopData.location.coordinates) {
        const address = `${shopData.address.street}, ${shopData.address.city}, ${shopData.address.state} - ${shopData.address.pincode}`;
        const location = await getCoordinatesFromAddress(address);
        shopData.location = location;
      }

      // Create shop
      const shop = await Shop.create([{
        ...shopData,
        owner: ownerId,
        status: SHOP_STATUS.PENDING,
      }], { session });

      // Audit log
      await AuditLog.log({
        user,
        action: 'create',
        entityType: 'Shop',
        entityId: shop[0]._id,
        changes: { after: shopData },
        metadata: { method: 'createShop' },
        shop: shop[0]._id,
      }, session);

      if (session) await session.commitTransaction();
      return shop[0];
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  // Get shops by owner
  async getShopsByOwner(ownerId, query = {}) {
    const { page = 1, limit = 10, status } = query;
    const skip = (page - 1) * limit;

    const filter = { owner: ownerId, isActive: { $ne: false } };
    if (status) {
      filter.status = status;
    }

    const [shops, total] = await Promise.all([
      Shop.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Shop.countDocuments(filter),
    ]);

    return {
      shops,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  // Get shop by ID
  // Returns lightweight shop details only. Products are NOT embedded: every product
  // carries a base64 image, so embedding them made the response grow with the shop's
  // catalog (~25 MB for a 500-product shop). Pages load products separately and
  // paginated via GET /products/shop/:shopId. The government ID document is private
  // (admins read it through the admin shops endpoint) and is excluded here.
  async getShopById(shopId) {
    const shop = await Shop.findById(shopId)
      .select('-governmentId')
      .populate('owner', 'fullName')
      .lean();
    if (!shop) {
      throw new AppError('Shop not found', 404);
    }

    // Whether customers can order right now (or only pre-order), so every page
    // shows the same rule the order flow enforces.
    shop.orderingStatus = await getOrderingStatus(shop);
    return shop;
  }

  // Update shop
  async updateShop(shopId, ownerId, rawUpdateData, isAdmin = false) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      const shop = await Shop.findById(shopId).session(session);
      if (!shop) {
        throw new AppError('Shop not found', 404);
      }

      // Check ownership unless admin
      if (!isAdmin && shop.owner.toString() !== ownerId) {
        throw new AppError('You do not own this shop', 403);
      }

      // Owners may only change whitelisted fields. Admins may additionally set
      // verification status. This blocks a shop owner from self-approving,
      // reassigning ownership, or forging ratings via the request body.
      const updateData = normalizeDeliveryPricing(isAdmin
        ? { ...rawUpdateData }
        : pickFields(rawUpdateData, OWNER_EDITABLE_SHOP_FIELDS));

      const before = shop.toObject();

      // If status is being changed, add verification details
      if (updateData.status && isAdmin) {
        updateData.verifiedBy = ownerId;
        updateData.verifiedAt = new Date();
      }

      // Preserve existing location if no valid new location is provided
      if (updateData.location) {
        if (updateData.location.lat && updateData.location.lng) {
          // Convert lat/lng from frontend to GeoJSON format
          updateData.location = {
            type: 'Point',
            coordinates: [parseFloat(updateData.location.lng), parseFloat(updateData.location.lat)],
          };
        } else if (!updateData.location.coordinates || !updateData.location.coordinates.length) {
          // No valid location data — remove so existing location is preserved
          delete updateData.location;
        }
      }

      // Normalize gstNumber on update. If client sent an empty/falsy value, unset the
      // field on the document. If they sent a real GST, verify uniqueness against
      // OTHER shops before saving (otherwise the partial unique index would throw a
      // generic dup-key error).
      if ('gstNumber' in updateData) {
        const normalizedGst = normalizeGstNumber(updateData.gstNumber);
        if (normalizedGst) {
          if (shop.gstNumber !== normalizedGst) {
            const clash = await Shop.findOne({
              gstNumber: normalizedGst,
              _id: { $ne: shop._id },
            }).lean();
            if (clash) {
              throw new AppError('Shop with this GST number already exists', 400);
            }
          }
          updateData.gstNumber = normalizedGst;
        } else {
          shop.gstNumber = undefined;
          delete updateData.gstNumber;
        }
      }

      // Merge existing images to keep and new images
      if ('existingImages' in updateData || 'images' in updateData) {
        const keepIds = updateData.existingImages || [];
        const existingToKeep = (shop.images || []).filter(img => keepIds.includes(img._id.toString()));
        const newImages = updateData.images || [];
        
        const combinedImages = [...existingToKeep, ...newImages];
        // Ensure only the first image is marked as primary
        combinedImages.forEach((img, idx) => {
          img.isPrimary = idx === 0;
        });
        
        updateData.images = combinedImages;
        delete updateData.existingImages;
      }

      // Update shop
      Object.assign(shop, updateData);
      await shop.save({ session });

      // Audit log
      await AuditLog.log({
        user: { _id: ownerId },
        action: 'update',
        entityType: 'Shop',
        entityId: shop._id,
        changes: { before, after: shop.toObject() },
        metadata: { method: 'updateShop' },
        shop: shop._id,
      }, session);

      if (session) await session.commitTransaction();
      return shop;
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  // Delete shop
  async deleteShop(shopId, ownerId, isAdmin = false) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      const shop = await Shop.findById(shopId).session(session);
      if (!shop) {
        throw new AppError('Shop not found', 404);
      }

      // Check ownership unless admin
      if (!isAdmin && shop.owner.toString() !== ownerId) {
        throw new AppError('You do not own this shop', 403);
      }

      // Delete associated data as promised in frontend
      const Product = (await import('../models/Product.js')).default;
      const Inventory = (await import('../models/Inventory.js')).default;
      const Order = (await import('../models/Order.js')).default;
      const Appointment = (await import('../models/Appointment.js')).default;
      const CreditAccount = (await import('../models/CreditAccount.js')).default;
      const Service = (await import('../models/Service.js')).default;
      const Payment = (await import('../models/Payment.js')).default;
      const ProductTrendScore = (await import('../models/ProductTrendScore.js')).default;

      // Delete all products
      await Product.deleteMany({ shop: shopId }).session(session);

      // Delete all inventory
      await Inventory.deleteMany({ shop: shopId }).session(session);

      // Delete all orders
      await Order.deleteMany({ shop: shopId }).session(session);

      // Delete all appointments
      await Appointment.deleteMany({ shop: shopId }).session(session);

      // Delete all credit accounts
      await CreditAccount.deleteMany({ shop: shopId }).session(session);

      // Delete all services
      await Service.deleteMany({ shop: shopId }).session(session);

      // Delete all payments
      await Payment.deleteMany({ shop: shopId }).session(session);

      // Delete all trending scores
      await ProductTrendScore.deleteMany({ shop: shopId }).session(session);

      // Delete the shop itself
      await Shop.findByIdAndDelete(shopId).session(session);

      // Audit log for deletion
      await AuditLog.log({
        user: { _id: ownerId },
        action: 'delete',
        entityType: 'Shop',
        entityId: shop._id,
        changes: { before: shop.toObject(), after: null },
        metadata: { method: 'deleteShop', cascade: ['Products', 'Inventory', 'Orders', 'Appointments', 'CreditAccounts', 'Services', 'Payments', 'ProductTrendScores'] },
        shop: shop._id,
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

  // Verify shop (admin only)
  async verifyShop(shopId, adminId, status, reason = '') {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      const shop = await Shop.findById(shopId).session(session);
      if (!shop) {
        throw new AppError('Shop not found', 404);
      }

      const before = shop.toObject();

      shop.status = status;
      shop.verifiedBy = adminId;
      shop.verifiedAt = new Date();
      if (reason) {
        shop.statusReason = reason;
      }

      await shop.save({ session });

      // Notify shop owner (implement notification service)
      // await notificationService.sendShopVerificationNotification(shop.owner, status);

      // Audit log
      await AuditLog.log({
        user: { _id: adminId },
        action: status === SHOP_STATUS.APPROVED ? 'approve' : 'reject',
        entityType: 'Shop',
        entityId: shop._id,
        changes: { before, after: shop.toObject() },
        metadata: { method: 'verifyShop', reason },
        shop: shop._id,
      }, session);

      if (session) await session.commitTransaction();
      return shop;
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  // Search nearby shops
  async searchNearbyShops(lat, lng, radius = 10, filter = {}) {
    const { category, search, sortBy } = filter;
    const page = Math.max(parseInt(filter.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(filter.limit, 10) || 20, 1), MAX_PAGE_SIZE);
    const skip = (page - 1) * limit;
    const parsedRadius = parseFloat(radius) || 10;
    // > 1000 km is the nationwide cold-start used when the visitor has no location;
    // the reference point is then arbitrary, so no distance is reported.
    const isNationwide = parsedRadius > 1000;
    const effectiveRadius = isNationwide ? parsedRadius : Math.min(parsedRadius, MAX_DISTANCE_KM);

    const within = {
      $geoWithin: {
        $centerSphere: [[lng, lat], effectiveRadius / 6371],
      },
    };

    const query = {
      status: SHOP_STATUS.APPROVED,
      isActive: true,
    };

    if (category) {
      query.businessCategory = category;
    }

    // $text cannot be combined with $near, so match the name instead.
    if (search) {
      query.name = new RegExp(escapeRegex(String(search).trim()), 'i');
    }

    // $near always orders by distance; any other order needs $geoWithin + sort.
    const byRating = sortBy === 'rating';
    const finder = byRating
      ? Shop.find({ ...query, location: within }).sort({ rating: -1, totalRatings: -1, _id: 1 })
      : Shop.find({
        ...query,
        location: {
          $near: {
            $geometry: { type: 'Point', coordinates: [lng, lat] },
            $maxDistance: effectiveRadius * 1000, // Convert to meters
          },
        },
      });

    const [shops, total] = await Promise.all([
      finder
        .select('name address location businessCategory rating totalRatings images isDeliveryAvailable deliveryRadius status businessHours')
        .skip(skip)
        .limit(limit)
        .lean(),
      Shop.countDocuments({ ...query, location: within }),
    ]);

    if (!isNationwide) {
      shops.forEach(shop => {
        const [shopLng, shopLat] = shop.location.coordinates;
        shop.distance = this.calculateDistance(lat, lng, shopLat, shopLng);
      });
    }

    return {
      shops,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  // Calculate distance between two points (Haversine formula)
  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in km
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 10) / 10; // Round to 1 decimal
  }

  deg2rad(deg) {
    return deg * (Math.PI / 180);
  }

  // Get shop statistics
  async getShopStatistics(shopId) {
    const Order = (await import('../models/Order.js')).default;
    const Product = (await import('../models/Product.js')).default;
    const Inventory = (await import('../models/Inventory.js')).default;
    await productProjectionService.ensureBackfillCoverage();
    const visibilityMatch = await productProjectionService.getPublicProductVisibilityMatch({
      shopId,
    });

    const [
      totalProducts,
      totalOrders,
      pendingOrders,
      completedOrders,
      lowStockItems,
      totalRevenue,
    ] = await Promise.all([
      Product.countDocuments({
        shop: shopId,
        isActive: true,
        ...visibilityMatch,
      }),
      Order.countDocuments({ shop: shopId }),
      Order.countDocuments({ shop: shopId, status: 'requested' }),
      Order.countDocuments({ shop: shopId, status: 'completed' }),
      Inventory.find({
        shop: shopId,
        isActive: true,
        $expr: { $lte: ['$quantity', '$lowStockThreshold'] },
      }).countDocuments(),
      Order.aggregate([
        { $match: { shop: new mongoose.Types.ObjectId(shopId), status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
    ]);

    return {
      totalProducts,
      totalOrders,
      pendingOrders,
      completedOrders,
      lowStockItems,
      totalRevenue: totalRevenue[0]?.total || 0,
    };
  }

  async getShopPendingSummary(shopId) {
    const Order = (await import('../models/Order.js')).default;
    const Appointment = (await import('../models/Appointment.js')).default;
    const CreditAccount = (await import('../models/CreditAccount.js')).default;
    const Service = (await import('../models/Service.js')).default;

    // Checkouts still waiting on Razorpay are not orders the shop can act on yet.
    const placed = { checkoutStage: { $ne: 'awaiting_payment' } };

    const [pendingOrders, newOrders, pendingAppointments, pendingCreditAccounts, pendingServices] =
      await Promise.all([
        Order.countDocuments({
          shop: shopId,
          ...placed,
          status: {
            $in: [
              ORDER_STATUS.REQUESTED,
              ORDER_STATUS.ACCEPTED,
              ORDER_STATUS.PREPARING,
              ORDER_STATUS.READY_FOR_PICKUP,
              ORDER_STATUS.OUT_FOR_DELIVERY,
            ],
          },
        }),
        // Not yet accepted or rejected: what the owner still has to look at.
        Order.countDocuments({ shop: shopId, ...placed, status: ORDER_STATUS.REQUESTED }),
        Appointment.countDocuments({
          shop: shopId,
          status: {
            $in: [APPOINTMENT_STATUS.PENDING, APPOINTMENT_STATUS.CONFIRMED],
          },
        }),
        CreditAccount.countDocuments({
          shop: shopId,
          status: CREDIT_ACCOUNT_STATUS.REQUESTED,
        }),
        Service.countDocuments({
          shop: shopId,
          isActive: false,
        }),
      ]);

    return {
      orders: pendingOrders,
      newOrders,
      appointments: pendingAppointments,
      customerCredit: pendingCreditAccounts,
      services: pendingServices,
      total:
        pendingOrders +
        pendingAppointments +
        pendingCreditAccounts +
        pendingServices,
    };
  }
}

export default new ShopService();
