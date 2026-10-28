import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Shop from '../models/Shop.js';
import User from '../models/User.js';
import Payment from '../models/Payment.js';
import Inventory from '../models/Inventory.js';
import InventoryService, { ORDER_INVENTORY_STATE } from './inventoryService.js';
import PaymentService from './paymentService.js';
import RouteService from './routeService.js';
import CreditAccountService from './creditAccountService.js';
import InvoiceService from './invoiceService.js';
import OrderNotificationService from './orderNotificationService.js';
import NotificationService from './notificationService.js';
import AppError from '../utils/AppError.js';
import AuditLog from '../models/AuditLog.js';
import logger from '../utils/logger.js';
import { calculateDistance, getCoordinatesFromAddress, parseLatLng } from '../utils/geocoding.js';
import { getOrderingStatus } from './orderingStatusService.js';
import {
  computeDeliveryEstimate,
  findCombination,
  resolveSelectedVariants,
  variantSignature,
} from '../utils/productOptions.js';
import {
  ORDER_STATUS,
  FULFILLMENT_TYPE,
  ORDER_TYPE,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  NOTIFICATION_TYPES,
  NOTIFICATION_CATEGORY,
  DELIVERY_OTP_STATUSES,
} from '../config/constants.js';
import { requiresDeliveryOtp } from '../utils/deliveryOtp.js';
import { computeDeliveryCharge, deliveryPricingOf, roundDistanceKm } from '../utils/deliveryCharge.js';

const MAX_ORDER_LINES = 50;
const ORDER_ITEM_DESCRIPTION_LENGTH = 300;
const MAX_LINE_QUANTITY = 999;

// Geocoding goes to Nominatim, which allows about one request a second. The
// checkout quote and the order itself look up the same address, so remember
// recent answers for a while.
const GEOCODE_CACHE_TTL_MS = 60 * 60 * 1000;
const GEOCODE_CACHE_MAX = 500;
const geocodeCache = new Map();

const geocodeCached = async (query) => {
  const key = query.toLowerCase();
  const hit = geocodeCache.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.point;
  const geo = await getCoordinatesFromAddress(query);
  const point = { lat: geo.coordinates[1], lng: geo.coordinates[0] };
  if (geocodeCache.size >= GEOCODE_CACHE_MAX) geocodeCache.delete(geocodeCache.keys().next().value);
  geocodeCache.set(key, { point, expiresAt: Date.now() + GEOCODE_CACHE_TTL_MS });
  return point;
};

const outOfRadiusMessage = (radiusKm, distanceKm) =>
  `Delivery not available for your location. The shop delivers within ${radiusKm} km and your address is ${distanceKm.toFixed(1)} km away. Choose store pickup or a different address.`;

// Where a delivery is going and how far it is from the shop. The point is the
// customer's pin when they sent one, otherwise the address is geocoded.
// `distanceKm` is null when the shop has no coordinates to measure from.
const measureDelivery = async (shop, address, pin) => {
  const radiusKm = Number(shop.deliveryRadius) || 0;
  const [shopLng, shopLat] = shop.location?.coordinates || [];
  if (!Number.isFinite(shopLat) || !Number.isFinite(shopLng) || (shopLat === 0 && shopLng === 0)) {
    logger.warn(`[OrderService] Shop ${shop._id} has no coordinates; skipping delivery radius check`);
    return { point: pin, distanceKm: null, radiusKm, withinRadius: true };
  }

  let point = pin;
  if (!point) {
    const query = [address.street, address.area, address.city, address.state, address.pincode, 'India']
      .filter(Boolean)
      .join(', ');
    try {
      point = await geocodeCached(query);
    } catch {
      // Fall back to the pincode alone, which Nominatim resolves far more often.
      try {
        point = await geocodeCached(`${address.pincode}, India`);
      } catch {
        throw new AppError("We couldn't locate your delivery address. Please set a delivery pin on the map.", 400);
      }
    }
  }

  const distanceKm = roundDistanceKm(calculateDistance(point.lat, point.lng, shopLat, shopLng));
  return { point, distanceKm, radiusKm, withinRadius: distanceKm <= radiusKm };
};

const trimAddressField = (value) => (typeof value === 'string' ? value.trim().slice(0, 300) : '');

// The address a delivery order goes to. The shop needs a complete address, so
// when none was sent fall back to the customer's saved default address (unless
// `useSavedFallback` is off) and refuse when neither is complete.
const resolveDeliveryAddress = async (userId, deliveryDetails, { useSavedFallback = true } = {}) => {
  let contactNumber = deliveryDetails?.contactNumber;
  let address = {
    street: trimAddressField(deliveryDetails?.address?.street),
    area: trimAddressField(deliveryDetails?.address?.area),
    city: trimAddressField(deliveryDetails?.address?.city),
    state: trimAddressField(deliveryDetails?.address?.state),
    pincode: trimAddressField(deliveryDetails?.address?.pincode),
  };

  // A map pin is optional; keep it only when it is a real coordinate pair.
  let location = parseLatLng(deliveryDetails?.address?.location);

  if (!address.street && useSavedFallback) {
    const customer = await User.findById(userId).select('addresses phone');
    const defaultAddr = customer?.addresses?.find((saved) => saved.isDefault) || customer?.addresses?.[0];
    if (defaultAddr) {
      location = parseLatLng(defaultAddr.location);
      address = {
        street: trimAddressField(defaultAddr.street),
        area: trimAddressField(defaultAddr.area),
        city: trimAddressField(defaultAddr.city),
        state: trimAddressField(defaultAddr.state),
        pincode: trimAddressField(defaultAddr.pincode),
      };
    }
    if (!contactNumber && customer?.phone) {
      contactNumber = customer.phone;
    }
  }

  if (!address.street || !address.city || !address.pincode) {
    throw new AppError('Please provide a complete delivery address (street, city and pincode)', 400);
  }

  return { address, location, contactNumber };
};

// Statuses in which the shop can still quote or revise when the order arrives.
const DELIVERY_ESTIMATE_STATUSES = [
  ORDER_STATUS.ACCEPTED,
  ORDER_STATUS.PREPARING,
  ORDER_STATUS.READY_FOR_PICKUP,
  ORDER_STATUS.OUT_FOR_DELIVERY,
];

// Money is stored in rupees but charged in paise. Percentage tax leaves float error
// behind (199 * 0.05 is not exactly 9.95), and Razorpay rejects a non-integer paise
// amount outright — so every rupee figure that feeds a total gets rounded here first.
const toMoney = (value) => Math.round((Number(value) || 0) * 100) / 100;

// Resolve every line against the database: the product must belong to this
// shop and be live, and the chosen options must be ones it offers. Price,
// name and image come from the product, never from the request. The same
// product with the same options is merged into one line; different options
// stay separate lines. Shared by the checkout quote and order creation.
const priceOrderLines = async (shopId, items, session = null) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError('Your order has no items', 400);
  }
  if (items.length > MAX_ORDER_LINES) {
    throw new AppError(`An order can contain at most ${MAX_ORDER_LINES} items`, 400);
  }

  const productsById = new Map();
  const lines = new Map();

  for (const item of items) {
    const productId = String(item?.productId || '');
    let product = productsById.get(productId);

    if (!product) {
      product = mongoose.isValidObjectId(productId)
        ? await Product.findOne({ _id: productId, shop: shopId, isActive: true }).session(session)
        : null;

      if (!product) {
        throw new AppError(
          'Some items in your cart are no longer available from this shop. Please remove them and try again.',
          404
        );
      }
      productsById.set(productId, product);
    }

    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_LINE_QUANTITY) {
      throw new AppError(`Please choose a quantity between 1 and ${MAX_LINE_QUANTITY} for ${product.name}`, 400);
    }

    const variants = resolveSelectedVariants(product.options, item.variants, product.name);
    const lineKey = `${productId}#${variantSignature(variants)}`;
    const existingLine = lines.get(lineKey);

    if (existingLine) {
      existingLine.quantity += quantity;
    } else {
      // Listings tracked per combination sell a specific combination: it
      // must exist and be switched on, and it may carry its own price.
      let combination = null;
      if (product.variantCombinations?.length) {
        combination = findCombination(product.variantCombinations, variants);
        if (!combination || combination.isActive === false) {
          const picked = variants.map((variant) => variant.value).join(' / ');
          throw new AppError(`${product.name} is not available in ${picked || 'that combination'}`, 400);
        }
      }
      lines.set(lineKey, { product, variants, quantity, combination });
    }
  }

  const orderLines = [...lines.values()];

  // Per-combination stock is checked against the combination itself.
  for (const { product, variants, quantity, combination } of orderLines) {
    if (!combination) continue;
    const available = combination.availableQuantity || 0;
    if (quantity > available) {
      const picked = variants.map((variant) => variant.value).join(' / ');
      throw new AppError(
        available > 0
          ? `Only ${available} of ${product.name} (${picked}) left in stock`
          : `${product.name} (${picked}) is out of stock`,
        400
      );
    }
  }

  // Tell the customer which product is short, by name. The reservation below
  // is still what actually guarantees the stock.
  const requestedByProduct = new Map();
  orderLines.forEach(({ product, quantity, combination }) => {
    if (combination) return;
    const id = String(product._id);
    requestedByProduct.set(id, (requestedByProduct.get(id) || 0) + quantity);
  });
  const stockRows = await Inventory.find({ shop: shopId, product: { $in: [...requestedByProduct.keys()] } })
    .select('product availableQuantity')
    .session(session)
    .lean();
  for (const row of stockRows) {
    const requested = requestedByProduct.get(String(row.product)) || 0;
    const available = row.availableQuantity || 0;
    if (requested > available) {
      const productName = productsById.get(String(row.product))?.name || 'An item';
      throw new AppError(
        available > 0
          ? `Only ${available} of ${productName} left in stock`
          : `${productName} is out of stock`,
        400
      );
    }
  }

  const orderItems = [];
  let subtotal = 0;

  for (const { product, variants, quantity, combination } of orderLines) {
    const unitPrice = combination?.price ?? product.price;
    const totalPrice = toMoney(unitPrice * quantity);
    const taxAmount = toMoney(totalPrice * (product.taxRate / 100));
    const primaryImage = product.images?.find((image) => image.isPrimary) || product.images?.[0];

    orderItems.push({
      product: product._id,
      name: product.name,
      // Inline base64 images would bloat every order; only URLs are copied.
      image: primaryImage?.url && !primaryImage.url.startsWith('data:') ? primaryImage.url : undefined,
      brand: product.brand || undefined,
      description: product.description ? product.description.slice(0, ORDER_ITEM_DESCRIPTION_LENGTH) : undefined,
      variants,
      variantKey: combination ? combination.signature : undefined,
      quantity,
      price: unitPrice,
      mrp: Math.max(product.mrp || 0, unitPrice),
      unit: product.unit,
      totalPrice,
      taxRate: product.taxRate,
      taxAmount,
    });

    subtotal += totalPrice;
  }

  subtotal = toMoney(subtotal);
  const taxTotal = toMoney(orderItems.reduce((sum, item) => sum + item.taxAmount, 0));

  return { orderLines, orderItems, subtotal, taxTotal };
};

// What the customer is told when the shop moves their order along. The polled
// notification feed is how an open order page learns it should refresh.
const CUSTOMER_STATUS_MESSAGES = {
  [ORDER_STATUS.ACCEPTED]: {
    type: NOTIFICATION_TYPES.ORDER_STATUS_UPDATED,
    title: 'Order accepted',
    message: (number) => `The shop accepted order ${number}.`,
  },
  [ORDER_STATUS.REJECTED]: {
    type: NOTIFICATION_TYPES.ORDER_CANCELLED,
    title: 'Order rejected',
    message: (number) => `The shop could not take order ${number}.`,
  },
  [ORDER_STATUS.PREPARING]: {
    type: NOTIFICATION_TYPES.ORDER_STATUS_UPDATED,
    title: 'Your order is being prepared',
    message: (number) => `The shop is preparing order ${number}.`,
  },
  [ORDER_STATUS.READY_FOR_PICKUP]: {
    type: NOTIFICATION_TYPES.ORDER_STATUS_UPDATED,
    title: 'Ready for pickup',
    message: (number) => `Order ${number} is ready to collect.`,
  },
  [ORDER_STATUS.OUT_FOR_DELIVERY]: {
    type: NOTIFICATION_TYPES.ORDER_OUT_FOR_DELIVERY,
    title: 'Your order is out for delivery',
    message: (number) => `Order ${number} is on its way.`,
  },
  [ORDER_STATUS.COMPLETED]: {
    type: NOTIFICATION_TYPES.ORDER_DELIVERED,
    title: 'Order delivered',
    message: (number) => `Order ${number} has been completed.`,
  },
};

// Fire-and-forget: a failed notification must never undo a status change.
const notifyCustomerOfStatus = (order, status) => {
  const copy = CUSTOMER_STATUS_MESSAGES[status];
  if (!copy || !order?.customer) return;

  NotificationService.create(order.customer, {
    type: copy.type,
    category: NOTIFICATION_CATEGORY.ORDER,
    title: copy.title,
    message: copy.message(order.orderNumber),
    link: `/orders/${order._id}`,
    data: { orderId: order._id, orderNumber: order.orderNumber, shopId: order.shop },
  }).catch((error) => console.error('[OrderService] Customer status notification error:', error));
};

class OrderService {
  async backfillLegacyOrderLedgers(match) {
    const legacyOrders = await Order.find({
      $and: [
        match,
        {
          $or: [
            { amountPaid: { $exists: false } },
            { amountDue: { $exists: false } },
            { paymentSummary: { $exists: false } },
          ],
        },
      ],
    })
      .select('_id')
      .limit(100)
      .lean();

    for (const order of legacyOrders) {
      await PaymentService.syncOrderPaymentLedger(order._id);
    }
  }

  async getOrderSummary(match) {
    const [summary] = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
          totalPaid: { $sum: '$amountPaid' },
          totalDue: { $sum: '$amountDue' },
          totalRefunded: { $sum: '$amountRefunded' },
          openOrdersCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gt: ['$amountDue', 0] },
                    {
                      $not: [
                        { $in: ['$status', [ORDER_STATUS.CANCELLED, ORDER_STATUS.REJECTED]] },
                      ],
                    },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]);

    return summary || {
      totalOrders: 0,
      totalAmount: 0,
      totalPaid: 0,
      totalDue: 0,
      totalRefunded: 0,
      openOrdersCount: 0,
    };
  }

  async getCustomerShopSummary(customerId, shopId) {
    return this.getOrderSummary({
      customer: new mongoose.Types.ObjectId(customerId),
      shop: new mongoose.Types.ObjectId(shopId),
    });
  }

  // Manual compensation for a half-built online order. Used when the payment gateway
  // rejects the order after the Order document and its stock reservation already
  // exist, and no transaction is available to roll them back for us. Best-effort:
  // the caller is already throwing, so a cleanup failure must not mask the real cause.
  async discardFailedOnlineOrder(order, userId) {
    try {
      await InventoryService.releaseOrderStock(order, userId);
    } catch (releaseError) {
      console.error('[OrderService] Failed to release reservation for discarded order:', releaseError);
    }

    try {
      await Order.deleteOne({ _id: order._id });
    } catch (deleteError) {
      console.error('[OrderService] Failed to delete discarded order:', deleteError);
    }
  }

  // Create order
  async createOrder(userId, orderData) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();
    let shouldSendPlacedNotifications = false;

    try {
      const { shopId, items, paymentMethod, deliveryDetails, fulfillmentType, orderType } = orderData;
      const isOnlinePayment = paymentMethod === PAYMENT_METHODS.RAZORPAY;

      const shop = await Shop.findOne({
        _id: shopId,
        status: 'approved',
        isActive: true,
      }).session(session);

      if (!shop) {
        throw new AppError('Shop not found or inactive', 404);
      }

      // Food and service shops can't take orders while closed; any other shop
      // takes the order as a pre-order, handled when it opens.
      const orderingStatus = await getOrderingStatus(shop);
      if (!orderingStatus.acceptingOrders) {
        throw new AppError(orderingStatus.message, 409);
      }
      const placedWhileShopClosed = !orderingStatus.isOpen && orderingStatus.hoursSet;

      // fulfillmentType defaults to delivery, so this must not depend on the
      // client sending it.
      const isPickupOrder = fulfillmentType === FULFILLMENT_TYPE.PICKUP;
      let resolvedDeliveryDetails = { contactNumber: deliveryDetails?.contactNumber };
      let deliveryDistanceKm = null;

      if (!isPickupOrder) {
        if (!shop.isDeliveryAvailable) {
          throw new AppError("This shop doesn't deliver. Please choose store pickup instead.", 400);
        }

        const { address, location, contactNumber } = await resolveDeliveryAddress(userId, deliveryDetails);
        const delivery = await measureDelivery(shop, address, location);
        if (!delivery.withinRadius) {
          throw new AppError(outOfRadiusMessage(delivery.radiusKm, delivery.distanceKm), 400);
        }
        deliveryDistanceKm = delivery.distanceKm;

        resolvedDeliveryDetails = {
          contactNumber,
          address: {
            ...address,
            area: address.area || undefined,
            location: delivery.point,
            fullAddress: [address.street, address.area, address.city, address.state].filter(Boolean).join(', ') + ` - ${address.pincode}`,
          },
          instructions: typeof deliveryDetails?.instructions === 'string' ? deliveryDetails.instructions.trim() : undefined,
          alternateNumber: deliveryDetails?.alternateNumber,
        };
      }

      const { orderLines, orderItems, subtotal, taxTotal } = await priceOrderLines(shopId, items, session);

      const reservationLines = orderLines.map(({ product, quantity, combination }) => ({
        productId: product._id,
        quantity,
        variantKey: combination ? combination.signature : undefined,
      }));

      // Enforce the shop's minimum order value on delivery orders. Pickups are
      // exempt because there is no delivery leg.
      if (!isPickupOrder && shop.minOrderAmount > 0 && subtotal < shop.minOrderAmount) {
        throw new AppError(
          `Minimum order amount for this shop is ₹${shop.minOrderAmount}`,
          400
        );
      }

      // Delivery charge is priced from the shop's settings and the distance
      // measured above, never trusted from the client, so a caller cannot
      // tamper with the amount they owe.
      const deliveryQuote = isPickupOrder ? null : computeDeliveryCharge(shop, { distanceKm: deliveryDistanceKm, subtotal });
      const effectiveDeliveryCharge = deliveryQuote ? deliveryQuote.charge : 0;
      const totalAmount = toMoney(subtotal + taxTotal + effectiveDeliveryCharge);
      let creditAccount = null;

      if (paymentMethod === PAYMENT_METHODS.PAY_LATER) {
        creditAccount = await CreditAccountService.assertEligibleForPayLater(
          userId,
          shopId,
          totalAmount,
          session
        );
      }

      // The id is minted up front so the stock reservation can be tagged with it.
      const orderId = new mongoose.Types.ObjectId();
      await InventoryService.reserveForNewOrder(orderId, shopId, reservationLines, userId, session);

      let order;
      try {
        [order] = await Order.create([{
          _id: orderId,
          inventoryState: ORDER_INVENTORY_STATE.RESERVED,
          customer: userId,
          shop: shopId,
          creditAccount: creditAccount?._id,
          items: orderItems,
          subtotal,
          taxTotal,
          deliveryCharge: effectiveDeliveryCharge,
          deliveryDistanceKm: deliveryDistanceKm ?? undefined,
          placedWhileShopClosed,
          totalAmount,
          paymentMethod,
          paymentStatus: PAYMENT_STATUS.PENDING,
          amountPaid: 0,
          amountRefunded: 0,
          amountDue: totalAmount,
          fulfillmentType: fulfillmentType || FULFILLMENT_TYPE.DELIVERY,
          orderType: orderType || ORDER_TYPE.SINGLE,
          deliveryDetails: resolvedDeliveryDetails,
          status: ORDER_STATUS.REQUESTED,
          checkoutStage: isOnlinePayment ? 'awaiting_payment' : 'confirmed',
          confirmedAt: isOnlinePayment ? null : new Date(),
          confirmationNotifiedAt: isOnlinePayment ? null : new Date(),
        }], { session });
      } catch (createError) {
        // Without a transaction the reservation above would outlive the failed insert.
        if (!session) {
          await InventoryService.releaseForNewOrder(orderId, shopId, reservationLines, userId).catch((releaseError) =>
            console.error('[OrderService] Failed to release reservation for unsaved order:', releaseError)
          );
        }
        throw createError;
      }

      let payment = null;
      if (paymentMethod === PAYMENT_METHODS.RAZORPAY) {
        try {
          payment = await PaymentService.createPayment(order, session);
        } catch (paymentError) {
          // Without transactions (ENABLE_TRANSACTIONS unset) the abort in the outer
          // catch is a no-op, so a gateway failure here would leave the order and its
          // stock reservation behind forever: it can never be accepted (no successful
          // payment) and never abandoned (no Payment row to look up). Undo by hand.
          if (!session) {
            await this.discardFailedOnlineOrder(order, userId);
          }
          throw paymentError;
        }
      }

      if (paymentMethod === PAYMENT_METHODS.PAY_LATER && creditAccount) {
        await CreditAccountService.syncAccountLedger(creditAccount._id, session);
      }
      shouldSendPlacedNotifications = !isOnlinePayment;

      await AuditLog.log({
        user: { _id: userId },
        action: 'create',
        entityType: 'Order',
        entityId: order._id,
        changes: { after: orderData },
        metadata: { method: 'createOrder' },
        shop: shopId,
      }, session);

      if (session) await session.commitTransaction();

      if (shouldSendPlacedNotifications) {
        setImmediate(() => {
          OrderNotificationService.sendOrderPlacedNotifications(order._id).catch((error) =>
            console.error('[OrderService] Order placed notification error:', error)
          );
        });
      }

      return {
        order,
        payment: payment ? {
          id: payment._id,
          razorpayOrderId: payment.gatewayDetails?.razorpayOrderId,
          amount: payment.amount,
        } : null,
      };
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  // Price a checkout without placing it: items, tax, delivery charge for the
  // distance, minimum-order shortfall and whether the shop is taking orders.
  // The same helpers as createOrder, so the total the customer sees is the
  // total they are charged. Reserves nothing and writes nothing.
  async quoteOrder(userId, { shopId, items, fulfillmentType, deliveryDetails } = {}) {
    const shop = await Shop.findOne({ _id: shopId, status: 'approved', isActive: true });
    if (!shop) {
      throw new AppError('Shop not found or inactive', 404);
    }

    const orderingStatus = await getOrderingStatus(shop);
    const { subtotal, taxTotal } = await priceOrderLines(shopId, items);
    const isPickup = fulfillmentType === FULFILLMENT_TYPE.PICKUP;

    const quote = {
      subtotal,
      taxTotal,
      deliveryCharge: 0,
      distanceKm: null,
      deliveryAvailable: true,
      // Set when the address isn't complete or can't be located yet; the charge
      // shown is then only the shop's minimum charge (base, or the first km).
      deliveryPending: false,
      deliveryMessage: null,
      freeDeliveryApplied: false,
      // baseCharge, baseDistanceKm, chargePerKm, maxCharge, freeAbove.
      deliveryRates: { ...deliveryPricingOf(shop), radiusKm: shop.deliveryRadius || 0 },
      minOrderAmount: shop.minOrderAmount || 0,
      minOrderShortfall: 0,
      orderingStatus,
    };

    if (!isPickup) {
      if (!shop.isDeliveryAvailable) {
        quote.deliveryAvailable = false;
        quote.deliveryMessage = "This shop doesn't deliver. Please choose store pickup instead.";
      } else {
        let delivery = null;
        try {
          const { address, location } = await resolveDeliveryAddress(userId, deliveryDetails, { useSavedFallback: false });
          delivery = await measureDelivery(shop, address, location);
        } catch (error) {
          if (!(error instanceof AppError)) throw error;
          quote.deliveryPending = true;
          quote.deliveryMessage = error.message;
        }

        if (delivery && !delivery.withinRadius) {
          quote.distanceKm = delivery.distanceKm;
          quote.deliveryAvailable = false;
          quote.deliveryMessage = outOfRadiusMessage(delivery.radiusKm, delivery.distanceKm);
        } else {
          quote.distanceKm = delivery?.distanceKm ?? null;
          const priced = computeDeliveryCharge(shop, { distanceKm: quote.distanceKm, subtotal });
          quote.deliveryCharge = priced.charge;
          quote.freeDeliveryApplied = priced.freeDelivery;
        }
      }

      if (quote.minOrderAmount > 0 && subtotal < quote.minOrderAmount) {
        quote.minOrderShortfall = toMoney(quote.minOrderAmount - subtotal);
      }
    }

    quote.total = toMoney(subtotal + taxTotal + quote.deliveryCharge);
    return quote;
  }

  // Get orders for customer
  async getCustomerOrders(userId, query = {}) {
    const { page = 1, limit = 10, status, fromDate, toDate } = query;
    const pageNumber = parseInt(page, 10);
    const limitNumber = parseInt(limit, 10);
    const skip = (pageNumber - 1) * limitNumber;

    const filter = { customer: userId };

    if (status) {
      filter.status = status.includes(',') ? { $in: status.split(',') } : status;
    }

    if (fromDate || toDate) {
      filter.createdAt = {};
      if (fromDate) filter.createdAt.$gte = new Date(fromDate);
      if (toDate) filter.createdAt.$lte = new Date(toDate);
    }

    await this.backfillLegacyOrderLedgers({ customer: userId });

    const [orders, total, summary] = await Promise.all([
      Order.find(filter)
        // The customer holds the OTP; the link token is the delivery boy's half.
        .select('-deliveryToken')
        .populate('shop', 'name address images')
        // One image per product, for items whose own snapshot has none.
        .populate({ path: 'items.product', select: { name: 1, images: { $slice: 1 } } })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNumber)
        .lean(),
      Order.countDocuments(filter),
      this.getOrderSummary({ customer: new mongoose.Types.ObjectId(userId), ...(filter.status ? { status: filter.status } : {}) }),
    ]);

    return {
      orders,
      summary,
      pagination: {
        page: pageNumber,
        limit: limitNumber,
        total,
        pages: Math.ceil(total / limitNumber),
      },
    };
  }

  // Get orders for shop
  async getShopOrders(shopId, query = {}) {
    const { page = 1, limit = 10, status, fromDate, toDate, search } = query;
    const pageNumber = parseInt(page, 10);
    const limitNumber = parseInt(limit, 10);
    const skip = (pageNumber - 1) * limitNumber;

    // An order still sitting in the Razorpay modal — or stranded there by a gateway
    // failure — is not yet a real order for the shop: it cannot be accepted until the
    // money lands. Hide it in every tab rather than render an Accept button that is
    // guaranteed to 400. Abandoned attempts move to 'payment_failed' and reappear
    // under Cancelled; legacy orders have no checkoutStage and are unaffected by $ne.
    const filter = { shop: shopId, checkoutStage: { $ne: 'awaiting_payment' } };

    if (status) {
      filter.status = status.includes(',') ? { $in: status.split(',') } : status;
    }

    if (fromDate || toDate) {
      filter.createdAt = {};
      if (fromDate) filter.createdAt.$gte = new Date(fromDate);
      if (toDate) filter.createdAt.$lte = new Date(toDate);
    }

    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      const matchedCustomers = await User.find({
        $or: [
          { fullName: regex },
          { email: regex },
          { phone: regex },
        ],
      }).select('_id');

      const customerIds = matchedCustomers.map((customer) => customer._id);
      filter.$or = [{ orderNumber: regex }];
      if (customerIds.length) {
        filter.$or.push({ customer: { $in: customerIds } });
      }
    }

    await this.backfillLegacyOrderLedgers({ shop: shopId });

    const [orders, total, summary] = await Promise.all([
      Order.find(filter)
        .populate('customer', 'fullName email phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNumber)
        .lean(),
      Order.countDocuments(filter),
      this.getOrderSummary({
        shop: new mongoose.Types.ObjectId(shopId),
        checkoutStage: { $ne: 'awaiting_payment' },
      }),
    ]);

    return {
      orders,
      summary,
      pagination: {
        page: pageNumber,
        limit: limitNumber,
        total,
        pages: Math.ceil(total / limitNumber),
      },
    };
  }

  // Get order by ID
  async getOrderById(orderId, userId, userRole) {
    const existingOrder = await Order.findById(orderId).select('amountPaid amountDue paymentSummary');
    if (existingOrder && (existingOrder.amountPaid == null || existingOrder.amountDue == null || !existingOrder.paymentSummary)) {
      await PaymentService.syncOrderPaymentLedger(orderId);
    }

    const order = await Order.findById(orderId)
      .select('+deliveryOtp')
      .populate('customer', 'fullName email phone')
      .populate('shop', 'name address contactNumber owner images')
      .populate('items.product', 'name price unit category brand description images')
      .lean();

    if (!order) {
      throw new AppError('Order not found', 404);
    }

    const customerId = order.customer?._id?.toString();
    const shopOwnerId = order.shop?.owner?.toString();
    const isCustomer = customerId === userId;
    const isShopOwner = shopOwnerId === userId;
    const isAdmin = userRole === 'admin';

    if (!isCustomer && !isShopOwner && !isAdmin) {
      throw new AppError('You are not authorized to view this order', 403);
    }

    // The delivery OTP proves the customer received the order, so only the
    // customer sees it, and only while there is still a delivery to prove. The
    // link token goes the other way: anyone holding both could complete the
    // order without a delivery happening.
    if (!isCustomer || !DELIVERY_OTP_STATUSES.includes(order.status)) {
      delete order.deliveryOtp;
    }
    if (isCustomer && !isShopOwner && !isAdmin) {
      delete order.deliveryToken;
    }

    const [payments, customerShopSummary] = await Promise.all([
      PaymentService.getOrderPayments(orderId),
      this.getCustomerShopSummary(customerId, order.shop._id.toString()),
    ]);

    return {
      ...order,
      payments,
      customerShopSummary,
    };
  }

  // Accept order (shop owner)
  async acceptOrder(orderId, shopId, userId) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      let order = await Order.findOne({
        _id: orderId,
        shop: shopId,
        status: ORDER_STATUS.REQUESTED,
      }).session(session);

      if (!order) {
        throw new AppError('Order not found or cannot be accepted', 404);
      }

      if (order.paymentMethod === PAYMENT_METHODS.RAZORPAY && order.paymentStatus !== PAYMENT_STATUS.SUCCESS) {
        // Our record can lag the gateway whenever the customer's browser never
        // completed the verify call. Ask Razorpay directly before refusing, so a
        // genuinely paid order heals itself on the shop owner's first accept.
        const settled = await PaymentService.reconcileRazorpayOrder(order, session);

        if (!settled) {
          throw new AppError(
            'This online order cannot be accepted — Razorpay reports no captured payment for it yet',
            400
          );
        }

        // Reconciliation rewrote the order through its own document; re-read so we
        // do not save a stale copy over it.
        order = await Order.findById(orderId).session(session);

        if (!order || order.status !== ORDER_STATUS.REQUESTED) {
          throw new AppError('Order not found or cannot be accepted', 404);
        }
      }

      await InventoryService.commitOrderStock(order, userId, session);
      await order.accept(userId);

      await AuditLog.log({
        user: { _id: userId },
        action: 'order_status_change',
        entityType: 'Order',
        entityId: order._id,
        changes: { before: { status: ORDER_STATUS.REQUESTED }, after: { status: ORDER_STATUS.ACCEPTED } },
        metadata: { method: 'acceptOrder' },
        shop: shopId,
      }, session);

      if (session) await session.commitTransaction();
      notifyCustomerOfStatus(order, ORDER_STATUS.ACCEPTED);
      return order;
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  // Reject order (shop owner)
  async rejectOrder(orderId, shopId, userId, reason) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      const order = await Order.findOne({
        _id: orderId,
        shop: shopId,
        status: ORDER_STATUS.REQUESTED,
      }).session(session);

      if (!order) {
        throw new AppError('Order not found or cannot be rejected', 404);
      }

      await InventoryService.releaseOrderStock(order, userId, session);
      await order.reject(userId, reason);

      const successfulPayments = await Payment.find({
        order: orderId,
        status: PAYMENT_STATUS.SUCCESS,
      }).session(session);

      for (const payment of successfulPayments) {
        await PaymentService.processRefund(payment._id, userId, 'Order rejected by shop', session);
      }

      await PaymentService.syncOrderPaymentLedger(orderId, session);
      if (order.paymentMethod === PAYMENT_METHODS.PAY_LATER) {
        await CreditAccountService.syncCustomerShopAccount(shopId, order.customer, session);
      }

      await AuditLog.log({
        user: { _id: userId },
        action: 'order_status_change',
        entityType: 'Order',
        entityId: order._id,
        changes: { before: { status: ORDER_STATUS.REQUESTED }, after: { status: ORDER_STATUS.REJECTED } },
        metadata: { method: 'rejectOrder', reason },
        shop: shopId,
      }, session);

      if (session) await session.commitTransaction();
      notifyCustomerOfStatus(order, ORDER_STATUS.REJECTED);

      // Send the customer's money back through Razorpay. processRefund above only
      // updated our ledger; this issues the real gateway refund (with reverse_all for
      // a routed payment, recovering it from the shop's linked account first).
      setImmediate(() => {
        PaymentService.issueGatewayRefundsForOrder(order._id).catch((error) =>
          console.error('[OrderService] Gateway refund error:', error.message)
        );
      });

      return order;
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  // Cash-on-delivery orders only reach paymentStatus SUCCESS if the shop owner
  // separately records the cash collected — otherwise invoice generation (which
  // gates on paymentStatus === 'success') never fires even though the order is
  // done. Auto-settle the outstanding balance as cash when a cash order completes.
  async autoSettleCashOnCompletion(order, userId, session) {
    if (order.paymentMethod !== PAYMENT_METHODS.CASH || order.paymentStatus === PAYMENT_STATUS.SUCCESS) {
      return false;
    }

    const freshOrder = await Order.findById(order._id).session(session);
    if (!freshOrder || freshOrder.amountDue <= 0) {
      return false;
    }

    const result = await PaymentService.recordManualPayment(freshOrder, {
      amount: freshOrder.amountDue,
      method: PAYMENT_METHODS.CASH,
      recordedBy: userId,
      notes: 'Auto-recorded on order completion (cash on delivery)',
    }, session);

    return result.order?.paymentStatus === PAYMENT_STATUS.SUCCESS;
  }

  // Complete order
  async completeOrder(orderId, shopId, userId) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();
    let shouldGenerateInvoice = false;

    try {
      const order = await Order.findOne({
        _id: orderId,
        shop: shopId,
      }).session(session);

      if (!order) {
        throw new AppError('Order not found or cannot be completed', 404);
      }

      const previousStatus = order.status;
      await order.complete();
      shouldGenerateInvoice = await this.autoSettleCashOnCompletion(order, userId, session);

      await AuditLog.log({
        user: { _id: userId },
        action: 'order_status_change',
        entityType: 'Order',
        entityId: order._id,
        changes: { before: { status: previousStatus }, after: { status: ORDER_STATUS.COMPLETED } },
        // The shop may still complete a delivery order itself (the customer's
        // phone is dead, say) — but the log records the OTP was never entered.
        metadata: { method: 'completeOrder', otpBypassed: requiresDeliveryOtp(order) },
        shop: shopId,
      }, session);

      if (session) await session.commitTransaction();
      notifyCustomerOfStatus(order, ORDER_STATUS.COMPLETED);

      // Route: the shop's money was held on capture — release it now the order is done.
      setImmediate(() => {
        RouteService.releaseTransfersForOrder(order._id).catch((error) =>
          console.error('[OrderService] Route release error:', error.message)
        );
      });

      if (shouldGenerateInvoice) {
        setImmediate(() => {
          InvoiceService.generateAndDeliverInvoice(order._id).catch((error) =>
            console.error('[OrderService] Completion invoice error:', error)
          );
        });
      }

      return order;
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  // Cancel order (customer)
  async cancelOrder(orderId, userId, reason) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      const order = await Order.findOne({
        _id: orderId,
        customer: userId,
        status: { $in: [ORDER_STATUS.REQUESTED, ORDER_STATUS.ACCEPTED, ORDER_STATUS.PREPARING] },
      }).session(session);

      if (!order) {
        throw new AppError('Order not found or cannot be cancelled', 404);
      }

      const previousStatus = order.status;
      if (previousStatus === ORDER_STATUS.REQUESTED) {
        await InventoryService.releaseOrderStock(order, userId, session);
      } else if (order.inventoryState === ORDER_INVENTORY_STATE.COMMITTED) {
        // Already accepted, so the units were taken off the shelf — put them back.
        await InventoryService.restockOrderStock(order, userId, session);
      }
      // An accepted order from before inventoryState existed took its stock on the
      // legacy path; there is no reliable record of it to return, so it is left as is.
      await order.cancel(userId, reason);

      const successfulPayments = await Payment.find({
        order: orderId,
        status: PAYMENT_STATUS.SUCCESS,
      }).session(session);

      for (const payment of successfulPayments) {
        await PaymentService.processRefund(payment._id, userId, 'Order cancelled by customer', session);
      }

      await PaymentService.syncOrderPaymentLedger(orderId, session);
      if (order.paymentMethod === PAYMENT_METHODS.PAY_LATER) {
        await CreditAccountService.syncCustomerShopAccount(order.shop, order.customer, session);
      }

      await AuditLog.log({
        user: { _id: userId },
        action: 'order_status_change',
        entityType: 'Order',
        entityId: order._id,
        changes: { before: { status: previousStatus }, after: { status: ORDER_STATUS.CANCELLED } },
        metadata: { method: 'cancelOrder', reason },
        shop: order.shop,
      }, session);

      if (session) await session.commitTransaction();

      // Send the customer's money back through Razorpay (see rejectOrder).
      setImmediate(() => {
        PaymentService.issueGatewayRefundsForOrder(order._id).catch((error) =>
          console.error('[OrderService] Gateway refund error:', error.message)
        );
      });

      return order;
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  async recordManualPayment(orderId, shopId, userId, paymentData) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();
    let shouldGenerateInvoice = false;

    try {
      const order = await Order.findOne({
        _id: orderId,
        shop: shopId,
      }).session(session);

      if (!order) {
        throw new AppError('Order not found', 404);
      }

      const previousPaid = order.amountPaid;
      const previousDue = order.amountDue;
      const result = await PaymentService.recordManualPayment(order, {
        ...paymentData,
        recordedBy: userId,
      }, session);
      shouldGenerateInvoice = result.order?.paymentStatus === PAYMENT_STATUS.SUCCESS;

      await AuditLog.log({
        user: { _id: userId },
        action: 'payment',
        entityType: 'Order',
        entityId: order._id,
        changes: {
          before: { amountPaid: previousPaid, amountDue: previousDue },
          after: { amountPaid: result.order.amountPaid, amountDue: result.order.amountDue },
        },
        metadata: {
          method: 'recordManualPayment',
          paymentId: result.payment._id,
          amount: result.payment.amount,
          paymentMethod: result.payment.method,
        },
        shop: shopId,
      }, session);

      if (order.paymentMethod === PAYMENT_METHODS.PAY_LATER) {
        await CreditAccountService.syncCustomerShopAccount(order.shop, order.customer, session);
      }

      if (session) await session.commitTransaction();

      if (shouldGenerateInvoice) {
        setImmediate(() => {
          InvoiceService.generateAndDeliverInvoice(order._id).catch((error) =>
            console.error('[OrderService] Manual payment invoice error:', error)
          );
        });
      }

      return result;
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  // Update fulfillment status
  async updateFulfillmentStatus(orderId, shopId, userId, newStatus) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();
    let shouldGenerateInvoice = false;

    try {
      const order = await Order.findOne({
        _id: orderId,
        shop: shopId,
      }).session(session);

      if (!order) {
        throw new AppError('Order not found', 404);
      }

      const previousStatus = order.status;
      const validTransitions = {
        [ORDER_STATUS.ACCEPTED]: [ORDER_STATUS.PREPARING],
        [ORDER_STATUS.PREPARING]: [ORDER_STATUS.READY_FOR_PICKUP, ORDER_STATUS.OUT_FOR_DELIVERY],
        [ORDER_STATUS.READY_FOR_PICKUP]: [ORDER_STATUS.COMPLETED],
        [ORDER_STATUS.OUT_FOR_DELIVERY]: [ORDER_STATUS.COMPLETED],
      };

      const allowed = validTransitions[order.status] || [];
      if (!allowed.includes(newStatus)) {
        throw new AppError(`Cannot transition order from '${order.status}' to '${newStatus}'`, 400);
      }

      if (newStatus === ORDER_STATUS.READY_FOR_PICKUP && order.fulfillmentType !== FULFILLMENT_TYPE.PICKUP) {
        throw new AppError('Ready-for-pickup is only valid for pickup orders', 400);
      }
      if (newStatus === ORDER_STATUS.OUT_FOR_DELIVERY && order.fulfillmentType !== FULFILLMENT_TYPE.DELIVERY) {
        throw new AppError('Out-for-delivery is only valid for delivery orders', 400);
      }

      switch (newStatus) {
        case ORDER_STATUS.PREPARING:
          await order.markPreparing(userId);
          break;
        case ORDER_STATUS.READY_FOR_PICKUP:
          await order.markReadyForPickup();
          break;
        case ORDER_STATUS.OUT_FOR_DELIVERY:
          await order.markOutForDelivery();
          break;
        case ORDER_STATUS.COMPLETED:
          await order.complete();
          shouldGenerateInvoice = await this.autoSettleCashOnCompletion(order, userId, session);
          break;
        default:
          throw new AppError('Invalid status', 400);
      }

      await AuditLog.log({
        user: { _id: userId },
        action: 'order_status_change',
        entityType: 'Order',
        entityId: order._id,
        changes: { before: { status: previousStatus }, after: { status: newStatus } },
        metadata: {
          method: 'updateFulfillmentStatus',
          newStatus,
          ...(newStatus === ORDER_STATUS.COMPLETED && { otpBypassed: requiresDeliveryOtp(order) }),
        },
        shop: shopId,
      }, session);

      if (session) await session.commitTransaction();
      notifyCustomerOfStatus(order, newStatus);

      // Route: completing through the fulfilment lifecycle must release the shop's
      // held money exactly like completeOrder does — otherwise it stays held forever.
      if (newStatus === ORDER_STATUS.COMPLETED) {
        setImmediate(() => {
          RouteService.releaseTransfersForOrder(order._id).catch((error) =>
            console.error('[OrderService] Route release error:', error.message)
          );
        });
      }

      if (shouldGenerateInvoice) {
        setImmediate(() => {
          InvoiceService.generateAndDeliverInvoice(order._id).catch((error) =>
            console.error('[OrderService] Completion invoice error:', error)
          );
        });
      }

      return order;
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  // Shop owner quotes (or revises) when an accepted order will reach the
  // customer. Only the estimate fields are written — nothing else from the
  // request touches the order.
  async setDeliveryEstimate(orderId, shopId, userId, { estimatedMinutes, expectedAt } = {}) {
    const order = await Order.findOne({ _id: orderId, shop: shopId });

    if (!order) {
      throw new AppError('Order not found', 404);
    }

    if (!DELIVERY_ESTIMATE_STATUSES.includes(order.status)) {
      throw new AppError(
        order.status === ORDER_STATUS.REQUESTED
          ? 'Accept the order before setting a delivery time'
          : 'Delivery time can no longer be changed for this order',
        400
      );
    }

    const estimate = computeDeliveryEstimate({ estimatedMinutes, expectedAt });
    const previous = {
      estimatedTime: order.deliveryDetails?.estimatedTime,
      estimatedMinutes: order.deliveryDetails?.estimatedMinutes,
    };

    order.set('deliveryDetails.estimatedTime', estimate.expectedAt);
    order.set('deliveryDetails.estimatedMinutes', estimate.estimatedMinutes);
    order.set('deliveryDetails.estimatedTimeSetAt', new Date());
    await order.save();

    await AuditLog.log({
      user: { _id: userId },
      action: 'update',
      entityType: 'Order',
      entityId: order._id,
      changes: {
        before: previous,
        after: { estimatedTime: estimate.expectedAt, estimatedMinutes: estimate.estimatedMinutes },
      },
      metadata: { method: 'setDeliveryEstimate' },
      shop: shopId,
    });

    const isPickup = order.fulfillmentType === FULFILLMENT_TYPE.PICKUP;
    const when = estimate.expectedAt.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    });

    NotificationService.create(order.customer, {
      type: NOTIFICATION_TYPES.ORDER_ESTIMATE_UPDATED,
      category: NOTIFICATION_CATEGORY.ORDER,
      title: isPickup ? 'Pickup time confirmed' : 'Delivery time confirmed',
      message: `Order ${order.orderNumber} is expected ${isPickup ? 'to be ready' : 'to arrive'} by ${when}.`,
      link: `/orders/${order._id}`,
      data: { orderId: order._id, orderNumber: order.orderNumber, shopId },
    }).catch((error) => console.error('[OrderService] Delivery estimate notification error:', error));

    return order;
  }

  // Get order statistics
  async getOrderStatistics(shopId, period = 'month') {
    const now = new Date();
    let startDate;

    switch (period) {
      case 'day':
        startDate = new Date(now.setDate(now.getDate() - 1));
        break;
      case 'week':
        startDate = new Date(now.setDate(now.getDate() - 7));
        break;
      case 'year':
        startDate = new Date(now.setFullYear(now.getFullYear() - 1));
        break;
      case 'month':
      default:
        startDate = new Date(now.setMonth(now.getMonth() - 1));
        break;
    }

    const [statistics] = await Order.aggregate([
      {
        $match: {
          shop: new mongoose.Types.ObjectId(shopId),
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalRevenue: { $sum: '$totalAmount' },
          totalCollected: { $sum: '$amountPaid' },
          totalOutstanding: { $sum: '$amountDue' },
          completedOrders: {
            $sum: { $cond: [{ $eq: ['$status', ORDER_STATUS.COMPLETED] }, 1, 0] },
          },
          cancelledOrders: {
            $sum: { $cond: [{ $eq: ['$status', ORDER_STATUS.CANCELLED] }, 1, 0] },
          },
          rejectedOrders: {
            $sum: { $cond: [{ $eq: ['$status', ORDER_STATUS.REJECTED] }, 1, 0] },
          },
          averageOrderValue: { $avg: '$totalAmount' },
        },
      },
    ]);

    return {
      period,
      startDate,
      ...(statistics || {
        totalOrders: 0,
        totalRevenue: 0,
        totalCollected: 0,
        totalOutstanding: 0,
        completedOrders: 0,
        cancelledOrders: 0,
        rejectedOrders: 0,
        averageOrderValue: 0,
      }),
    };
  }

  // Rate order
  async rateOrder(orderId, userId, rating, review = '') {
    const order = await Order.findOne({
      _id: orderId,
      customer: userId,
      status: ORDER_STATUS.COMPLETED,
    });

    if (!order) {
      throw new AppError('Order not found or cannot be rated', 404);
    }

    if (order.isRated) {
      throw new AppError('Order already rated', 400);
    }

    order.isRated = true;
    order.rating = {
      value: rating,
      review,
      ratedAt: new Date(),
    };

    await order.save();

    const shop = await Shop.findById(order.shop);
    if (shop) {
      await shop.updateRating(rating);
    }

    return order;
  }
}

export default new OrderService();
