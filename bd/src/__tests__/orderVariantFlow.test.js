/**
 * End-to-end order flow with product specialities, run against a real MongoDB.
 *
 * Opt-in, because it needs a database:
 *   ORDER_FLOW_TEST_MONGODB_URI=mongodb://localhost:27017/shopnear_order_flow_test npm test
 *
 * The database name must contain "test"; it is dropped when the suite ends.
 */
const TEST_URI = process.env.ORDER_FLOW_TEST_MONGODB_URI;
const describeIfDb = TEST_URI ? describe : describe.skip;

describeIfDb('order flow with product specialities', () => {
  let mongoose;
  let OrderService;
  let User;
  let Shop;
  let Product;
  let Inventory;
  let Order;
  let checkShopOwnership;

  let customer;
  let otherCustomer;
  let owner;
  let otherOwner;
  let shop;
  let otherShop;
  let shirt;
  let mug;
  let rice;

  const shopData = (ownerId, name) => ({
    owner: ownerId,
    name,
    address: { street: '1 Market Road', city: 'Chhatrapati Sambhajinagar', state: 'Maharashtra', pincode: '431001' },
    location: { type: 'Point', coordinates: [75.3433, 19.8762] },
    contactNumber: '9876543210',
    businessCategory: 'fashion',
    governmentId: { url: 'https://example.com/id.pdf' },
    status: 'approved',
    isActive: true,
    isDeliveryAvailable: true,
    deliveryCharge: 20,
    minOrderAmount: 0,
  });

  const productData = (shopId, createdBy, overrides) => ({
    shop: shopId,
    category: 'fashion',
    unit: 'piece',
    quantity: 1,
    createdBy,
    images: [{ url: 'https://cdn.example.com/p.jpg', isPrimary: true }],
    ...overrides,
  });

  const deliveryDetails = {
    address: {
      street: 'ABC Society',
      area: 'CIDCO',
      city: 'Chhatrapati Sambhajinagar',
      state: 'Maharashtra',
      pincode: '431001',
      location: { lat: 19.8762, lng: 75.3433 },
    },
    contactNumber: '9812345678',
  };

  const placeOrder = (items, extra = {}) =>
    OrderService.createOrder(customer._id.toString(), {
      shopId: shop._id.toString(),
      items,
      paymentMethod: 'cash',
      fulfillmentType: 'delivery',
      deliveryDetails,
      ...extra,
    });

  const runMiddleware = (middleware, req) =>
    new Promise((resolve) => {
      middleware(req, {}, (error) => resolve(error || null));
    });

  beforeAll(async () => {
    const dbName = new URL(TEST_URI).pathname.replace('/', '');
    if (!/test/i.test(dbName)) {
      throw new Error(`Refusing to run against "${dbName}" — the database name must contain "test"`);
    }

    // No real email may leave a test run: point the mailer at a dead local port
    // before the service reads its config.
    process.env.EMAIL_HOST = '127.0.0.1';
    process.env.EMAIL_PORT = '1';
    process.env.EMAIL_USER = '';
    process.env.EMAIL_PASS = '';
    process.env.ENABLE_TRANSACTIONS = 'false';

    mongoose = (await import('mongoose')).default;
    await mongoose.connect(TEST_URI);
    await mongoose.connection.dropDatabase();

    OrderService = (await import('../services/orderService.js')).default;
    User = (await import('../models/User.js')).default;
    Shop = (await import('../models/Shop.js')).default;
    Product = (await import('../models/Product.js')).default;
    Inventory = (await import('../models/Inventory.js')).default;
    Order = (await import('../models/Order.js')).default;
    ({ checkShopOwnership } = await import('../middleware/auth.js'));

    // Background email / invoice jobs are not what this suite tests.
    const OrderNotificationService = (await import('../services/orderNotificationService.js')).default;
    const InvoiceService = (await import('../services/invoiceService.js')).default;
    OrderNotificationService.sendOrderPlacedNotifications = async () => {};
    InvoiceService.generateAndDeliverInvoice = async () => {};

    const makeUser = (email, role, fullName) =>
      User.create({ email, password: 'Test@12345', fullName, phone: '9812345678', role });

    customer = await makeUser('rahul.test@example.com', 'customer', 'Rahul Patil');
    otherCustomer = await makeUser('other.test@example.com', 'customer', 'Other Customer');
    owner = await makeUser('owner.test@example.com', 'shop_owner', 'Shop Owner');
    otherOwner = await makeUser('owner2.test@example.com', 'shop_owner', 'Other Owner');

    shop = await Shop.create(shopData(owner._id, 'Test Fashion House'));
    otherShop = await Shop.create(shopData(otherOwner._id, 'Other Shop'));

    shirt = await Product.create(productData(shop._id, owner._id, {
      name: "Men's Casual Shirt",
      price: 400,
      mrp: 500,
      options: [
        { key: 'size', label: 'Size', values: ['S', 'M', 'L', 'XL', 'XXL'] },
        { key: 'color', label: 'Color', values: ['White', 'Blue'] },
        { key: 'material', label: 'Material', values: ['Cotton'] },
      ],
    }));
    mug = await Product.create(productData(shop._id, owner._id, {
      name: 'Coffee Mug',
      price: 150,
      options: [{ key: 'color', label: 'Color', values: ['Black', 'Red'] }],
    }));
    rice = await Product.create(productData(shop._id, owner._id, {
      name: 'Basmati Rice',
      price: 120,
      unit: 'kg',
    }));

    for (const [product, quantity] of [[shirt, 10], [mug, 5], [rice, 100]]) {
      await Inventory.create({ shop: shop._id, product: product._id, quantity, reservedQuantity: 0 });
    }
  }, 60000);

  afterAll(async () => {
    if (mongoose?.connection?.readyState === 1) {
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
  });

  it('orders a product without specialities', async () => {
    const { order } = await placeOrder([{ productId: rice._id.toString(), quantity: 2 }]);
    expect(order.items).toHaveLength(1);
    expect(order.items[0].variants).toEqual([]);
    expect(order.items[0].price).toBe(120);
    expect(order.items[0].totalPrice).toBe(240);
    expect(order.subtotal).toBe(240);
    expect(order.totalAmount).toBe(260); // + the shop's delivery charge
  });

  it('snapshots one speciality, the image and the address with area and pin', async () => {
    const { order } = await placeOrder([{ productId: mug._id.toString(), quantity: 1, variants: { color: 'black' } }]);
    const [item] = order.items;
    expect(item.variants.map(({ key, label, value }) => ({ key, label, value })))
      .toEqual([{ key: 'color', label: 'Color', value: 'Black' }]);
    expect(item.image).toBe('https://cdn.example.com/p.jpg');
    expect(order.deliveryDetails.address.area).toBe('CIDCO');
    expect(order.deliveryDetails.address.location.lat).toBeCloseTo(19.8762);
    expect(order.deliveryDetails.address.fullAddress)
      .toBe('ABC Society, CIDCO, Chhatrapati Sambhajinagar, Maharashtra - 431001');
  });

  it('keeps several specialities, merges identical lines and separates different ones', async () => {
    const { order } = await placeOrder([
      { productId: shirt._id.toString(), quantity: 1, variants: { size: 'M', color: 'Blue', material: 'Cotton' } },
      { productId: shirt._id.toString(), quantity: 2, variants: { size: 'XL', color: 'White', material: 'Cotton' } },
      { productId: shirt._id.toString(), quantity: 1, variants: { size: 'm', color: 'blue', material: 'cotton' } },
      { productId: rice._id.toString(), quantity: 1 },
    ]);

    expect(order.items).toHaveLength(3);
    const blueM = order.items.find((item) => item.variants.some((v) => v.value === 'M'));
    const whiteXl = order.items.find((item) => item.variants.some((v) => v.value === 'XL'));
    expect(blueM.quantity).toBe(2);
    expect(blueM.totalPrice).toBe(800);
    expect(whiteXl.quantity).toBe(2);
    expect(whiteXl.variants.map((v) => `${v.label}: ${v.value}`))
      .toEqual(['Size: XL', 'Color: White', 'Material: Cotton']);
    expect(order.subtotal).toBe(800 + 800 + 120);
  });

  it('ignores a client-sent price and shop fields', async () => {
    const { order } = await placeOrder(
      [{ productId: rice._id.toString(), quantity: 1, price: 1, unitPrice: 1, totalPrice: 1 }],
      { totalAmount: 1, deliveryCharge: 0, status: 'completed', customer: otherCustomer._id.toString() }
    );
    expect(order.items[0].price).toBe(120);
    expect(order.totalAmount).toBe(140);
    expect(order.status).toBe('requested');
    expect(order.customer.toString()).toBe(customer._id.toString());
  });

  it('rejects a missing or invalid speciality', async () => {
    await expect(placeOrder([{ productId: shirt._id.toString(), quantity: 1, variants: { size: 'M' } }]))
      .rejects.toThrow('Please choose Color');
    await expect(placeOrder([{ productId: shirt._id.toString(), quantity: 1, variants: { size: 'XXXL', color: 'Blue', material: 'Cotton' } }]))
      .rejects.toThrow('"XXXL" is not an available Size');
    await expect(placeOrder([{ productId: rice._id.toString(), quantity: 1, variants: { size: 'M' } }]))
      .rejects.toThrow('has no option called');
  });

  it('rejects out-of-stock quantities by product name, counting every variant line', async () => {
    await expect(placeOrder([{ productId: rice._id.toString(), quantity: 500 }]))
      .rejects.toThrow(/Basmati Rice/);
    const inventory = await Inventory.findOne({ product: mug._id }).lean();
    await expect(placeOrder([
      { productId: mug._id.toString(), quantity: inventory.availableQuantity, variants: { color: 'Black' } },
      { productId: mug._id.toString(), quantity: 1, variants: { color: 'Red' } },
    ])).rejects.toThrow(/Coffee Mug/);
  });

  it('rejects a product from another shop and invalid quantities', async () => {
    const foreign = await Product.create(productData(otherShop._id, otherOwner._id, { name: 'Foreign Item', price: 10 }));
    await expect(placeOrder([{ productId: foreign._id.toString(), quantity: 1 }]))
      .rejects.toThrow('no longer available');
    await expect(placeOrder([{ productId: rice._id.toString(), quantity: 0 }]))
      .rejects.toThrow('quantity between 1');
  });

  it('runs the shop lifecycle with a delivery estimate the customer can read', async () => {
    const { order: placed } = await placeOrder([
      { productId: shirt._id.toString(), quantity: 1, variants: { size: 'L', color: 'White', material: 'Cotton' } },
    ]);
    const orderId = placed._id.toString();
    const shopId = shop._id.toString();
    const ownerId = owner._id.toString();

    await expect(OrderService.setDeliveryEstimate(orderId, shopId, ownerId, { estimatedMinutes: 60 }))
      .rejects.toThrow('Accept the order before setting a delivery time');

    await OrderService.acceptOrder(orderId, shopId, ownerId);

    const before = Date.now();
    const withEstimate = await OrderService.setDeliveryEstimate(orderId, shopId, ownerId, { estimatedMinutes: 60 });
    expect(withEstimate.deliveryDetails.estimatedMinutes).toBe(60);
    const expectedMs = withEstimate.deliveryDetails.estimatedTime.getTime();
    expect(expectedMs).toBeGreaterThanOrEqual(before + 60 * 60 * 1000 - 1000);

    await OrderService.updateFulfillmentStatus(orderId, shopId, ownerId, 'preparing');

    const seenByCustomer = await OrderService.getOrderById(orderId, customer._id.toString(), 'customer');
    expect(seenByCustomer.status).toBe('preparing');
    expect(new Date(seenByCustomer.deliveryDetails.estimatedTime).getTime()).toBe(expectedMs);
    expect(seenByCustomer.items[0].variants.map((v) => v.value)).toEqual(['L', 'White', 'Cotton']);

    const seenByOwner = await OrderService.getOrderById(orderId, ownerId, 'shop_owner');
    expect(seenByOwner.customer.fullName).toBe('Rahul Patil');
    expect(seenByOwner.deliveryDetails.contactNumber).toBe('9812345678');

    await OrderService.updateFulfillmentStatus(orderId, shopId, ownerId, 'out_for_delivery');
    const delivered = await OrderService.updateFulfillmentStatus(orderId, shopId, ownerId, 'completed');
    expect(delivered.status).toBe('completed');

    await expect(OrderService.setDeliveryEstimate(orderId, shopId, ownerId, { estimatedMinutes: 30 }))
      .rejects.toThrow('can no longer be changed');
  });

  it('blocks other customers and other shops from the order', async () => {
    const { order } = await placeOrder([{ productId: rice._id.toString(), quantity: 1 }]);
    const orderId = order._id.toString();

    await expect(OrderService.getOrderById(orderId, otherCustomer._id.toString(), 'customer'))
      .rejects.toThrow('not authorized');
    await expect(OrderService.getOrderById(orderId, otherOwner._id.toString(), 'shop_owner'))
      .rejects.toThrow('not authorized');

    // The route middleware refuses a shop the caller does not own…
    const denied = await runMiddleware(checkShopOwnership, {
      params: { shopId: shop._id.toString() },
      user: { id: otherOwner._id.toString(), role: 'shop_owner' },
    });
    expect(denied?.statusCode).toBe(403);

    // …and through their own shop, the other owner cannot reach this order.
    await OrderService.acceptOrder(orderId, shop._id.toString(), owner._id.toString());
    await expect(OrderService.setDeliveryEstimate(orderId, otherShop._id.toString(), otherOwner._id.toString(), { estimatedMinutes: 30 }))
      .rejects.toThrow('Order not found');
    await expect(OrderService.updateFulfillmentStatus(orderId, otherShop._id.toString(), otherOwner._id.toString(), 'preparing'))
      .rejects.toThrow('Order not found');
  });

  it('keeps the purchased snapshot after the product is edited, and tells the customer each step', async () => {
    const { order: placed } = await placeOrder([
      { productId: shirt._id.toString(), quantity: 2, variants: { size: 'XL', color: 'White', material: 'Cotton' } },
    ]);
    const orderId = placed._id.toString();
    const shopId = shop._id.toString();
    const ownerId = owner._id.toString();
    const customerId = customer._id.toString();

    // The shop renames, reprices, re-images and drops the XL/White choices.
    await Product.updateOne({ _id: shirt._id }, {
      $set: {
        name: 'Renamed Shirt',
        price: 999,
        images: [{ url: 'https://cdn.example.com/new.jpg', isPrimary: true }],
        options: [{ key: 'size', label: 'Size', values: ['S'] }],
      },
    });

    await OrderService.acceptOrder(orderId, shopId, ownerId);
    await OrderService.setDeliveryEstimate(orderId, shopId, ownerId, { estimatedMinutes: 60 });
    await OrderService.updateFulfillmentStatus(orderId, shopId, ownerId, 'preparing');
    await OrderService.updateFulfillmentStatus(orderId, shopId, ownerId, 'out_for_delivery');
    await OrderService.updateFulfillmentStatus(orderId, shopId, ownerId, 'completed');

    const seen = await OrderService.getOrderById(orderId, customerId, 'customer');
    const [item] = seen.items;
    expect(seen.status).toBe('completed');
    expect(item.name).toBe("Men's Casual Shirt");
    expect(item.price).toBe(400);
    expect(item.quantity).toBe(2);
    expect(item.totalPrice).toBe(800);
    expect(item.image).toBe('https://cdn.example.com/p.jpg');
    expect(item.variants.map((v) => `${v.label}: ${v.value}`)).toEqual(['Size: XL', 'Color: White', 'Material: Cotton']);
    expect(seen.statusHistory.map((entry) => entry.status))
      .toEqual(['requested', 'accepted', 'preparing', 'out_for_delivery', 'completed']);

    // Notifications are fire-and-forget; give them a moment to land.
    await new Promise((resolve) => setTimeout(resolve, 300));
    const Notification = (await import('../models/Notification.js')).default;
    const titles = (await Notification.find({ user: customer._id, 'data.orderId': placed._id }).sort({ createdAt: 1 }).lean())
      .map((notification) => notification.title);
    expect(titles).toEqual(expect.arrayContaining([
      'Order accepted',
      'Delivery time confirmed',
      'Your order is being prepared',
      'Your order is out for delivery',
      'Order delivered',
    ]));
  });

  it('never lets a customer act as the shop', async () => {
    const denied = await runMiddleware(checkShopOwnership, {
      params: { shopId: shop._id.toString() },
      user: { id: customer._id.toString(), role: 'customer' },
    });
    expect(denied?.statusCode).toBe(403);
  });

  it('still reads historical orders that have no variants, image or estimate', async () => {
    const legacy = await Order.collection.insertOne({
      orderNumber: 'ORD-LEGACYTEST1',
      customer: customer._id,
      shop: shop._id,
      items: [{ product: rice._id, name: 'Basmati Rice', quantity: 1, price: 100, totalPrice: 100 }],
      status: 'completed',
      subtotal: 100,
      totalAmount: 100,
      paymentMethod: 'cash',
      paymentStatus: 'success',
      amountPaid: 100,
      amountDue: 0,
      paymentSummary: { totalTransactions: 1, successfulTransactions: 1 },
      deliveryDetails: { address: { street: 'Old Street', city: 'Pune', pincode: '411001' } },
      createdAt: new Date('2025-01-01'),
      updatedAt: new Date('2025-01-01'),
    });

    const order = await OrderService.getOrderById(legacy.insertedId.toString(), customer._id.toString(), 'customer');
    expect(order.items[0].name).toBe('Basmati Rice');
    expect(order.items[0].variants ?? []).toEqual([]);
    expect(order.deliveryDetails.estimatedTime).toBeUndefined();

    const { orders } = await OrderService.getShopOrders(shop._id.toString(), { limit: 50 });
    expect(orders.some((entry) => entry.orderNumber === 'ORD-LEGACYTEST1')).toBe(true);
  });

  describe('closed shops and per-km delivery', () => {
    const ALL_CLOSED = Object.fromEntries(
      ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((day) => [day, { closed: true }])
    );
    // About 3 km north of the shop.
    const farther = { ...deliveryDetails, address: { ...deliveryDetails.address, location: { lat: 19.9032, lng: 75.3433 } } };

    afterEach(async () => {
      await Shop.updateOne(
        { _id: shop._id },
        {
          $set: { businessCategory: 'fashion', deliveryCharge: 20, deliveryChargePerKm: 0, deliveryBaseDistance: 2, freeDeliveryAbove: 0 },
          $unset: { businessHours: 1 },
        }
      );
    });

    it('refuses an order from a closed restaurant', async () => {
      await Shop.updateOne({ _id: shop._id }, { $set: { businessCategory: 'restaurant', businessHours: ALL_CLOSED } });
      await expect(placeOrder([{ productId: rice._id.toString(), quantity: 1 }]))
        .rejects.toMatchObject({ statusCode: 409 });
    });

    it("takes a closed shop's order as a pre-order", async () => {
      await Shop.updateOne({ _id: shop._id }, { $set: { businessHours: ALL_CLOSED } });
      const { order } = await placeOrder([{ productId: rice._id.toString(), quantity: 1 }]);
      expect(order.placedWhileShopClosed).toBe(true);
      expect(order.status).toBe('requested');
    });

    it('quotes the same delivery charge and total the order is placed at', async () => {
      const { calculateDistance } = await import('../utils/geocoding.js');
      const { roundDistanceKm } = await import('../utils/deliveryCharge.js');
      const km = roundDistanceKm(calculateDistance(19.9032, 75.3433, 19.8762, 75.3433));

      // ₹5 covers the first 2 km, then ₹10 for every started km beyond.
      await Shop.updateOne(
        { _id: shop._id },
        { $set: { deliveryCharge: 5, deliveryBaseDistance: 2, deliveryChargePerKm: 10, freeDeliveryAbove: 1000 } }
      );
      const expectedCharge = 5 + 10 * Math.ceil(km - 2);
      const { order } = await placeOrder([{ productId: rice._id.toString(), quantity: 1 }], { deliveryDetails: farther });
      expect(order.deliveryDistanceKm).toBe(km);
      expect(order.deliveryCharge).toBe(expectedCharge);
      expect(order.totalAmount).toBe(120 + expectedCharge);

      const { order: big } = await placeOrder([{ productId: rice._id.toString(), quantity: 9 }], { deliveryDetails: farther });
      expect(big.deliveryCharge).toBe(0);

      // Quote and order agree.
      const quote = await OrderService.quoteOrder(customer._id.toString(), {
        shopId: shop._id.toString(),
        items: [{ productId: rice._id.toString(), quantity: 1 }],
        fulfillmentType: 'delivery',
        deliveryDetails: farther,
      });
      expect(quote).toMatchObject({ deliveryCharge: order.deliveryCharge, total: order.totalAmount, distanceKm: km });
    });
  });
});
