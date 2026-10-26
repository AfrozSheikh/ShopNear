/**
 * Checkout quote, closed-shop status and delivery settings over HTTP, against
 * a real MongoDB.
 *
 * Opt-in, because it needs a database:
 *   ORDER_FLOW_TEST_MONGODB_URI=mongodb://localhost:27017/shopnear_order_flow_test npm test
 *
 * The database name must contain "test"; it is dropped when the suite ends.
 */
const BASE_URI = process.env.ORDER_FLOW_TEST_MONGODB_URI;
const describeIfDb = BASE_URI ? describe : describe.skip;

describeIfDb('checkout quote over HTTP', () => {
  let mongoose;
  let request;
  let app;
  let Shop;
  let shop;
  let rice;
  let customerAuth;
  let ownerAuth;

  const ALL_CLOSED = Object.fromEntries(
    ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((day) => [day, { closed: true }])
  );

  const quoteBody = (extra = {}) => ({
    shopId: shop._id.toString(),
    items: [{ productId: rice._id.toString(), quantity: 2 }],
    fulfillmentType: 'delivery',
    deliveryDetails: {
      address: {
        street: 'ABC Society',
        city: 'Chhatrapati Sambhajinagar',
        state: 'Maharashtra',
        pincode: '431001',
        location: { lat: 19.9032, lng: 75.3433 },
      },
    },
    ...extra,
  });

  beforeAll(async () => {
    const url = new URL(BASE_URI);
    url.pathname = `${url.pathname.replace(/\/$/, '')}_quote_http`;
    const TEST_URI = url.toString();
    const dbName = url.pathname.replace('/', '');
    if (!/test/i.test(dbName)) {
      throw new Error(`Refusing to run against "${dbName}" — the database name must contain "test"`);
    }

    process.env.MONGODB_URI = TEST_URI;
    process.env.JWT_SECRET = 'order-quote-test-secret';
    process.env.EMAIL_HOST = '127.0.0.1';
    process.env.EMAIL_PORT = '1';
    process.env.ENABLE_TRANSACTIONS = 'false';

    mongoose = (await import('mongoose')).default;
    await mongoose.connect(TEST_URI);
    await mongoose.connection.dropDatabase();

    request = (await import('supertest')).default;
    app = (await import('../app.js')).default;
    const jwt = (await import('jsonwebtoken')).default;
    const User = (await import('../models/User.js')).default;
    Shop = (await import('../models/Shop.js')).default;
    const Product = (await import('../models/Product.js')).default;
    const Inventory = (await import('../models/Inventory.js')).default;

    const sign = (user) =>
      `Bearer ${jwt.sign({ id: user._id.toString(), type: 'access' }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '1h' })}`;

    const owner = await User.create({
      email: 'quote.owner.test@example.com', password: 'Test@12345', fullName: 'Shop Owner', phone: '9812345671', role: 'shop_owner',
    });
    const customer = await User.create({
      email: 'quote.customer.test@example.com', password: 'Test@12345', fullName: 'Rahul Patil', phone: '9812345672', role: 'customer',
    });
    ownerAuth = sign(owner);
    customerAuth = sign(customer);

    shop = await Shop.create({
      owner: owner._id,
      name: 'Sai Snacks',
      address: { street: '1 Market Road', city: 'Chhatrapati Sambhajinagar', state: 'Maharashtra', pincode: '431001' },
      location: { type: 'Point', coordinates: [75.3433, 19.8762] },
      contactNumber: '9876543210',
      businessCategory: 'grocery',
      governmentId: { url: 'https://example.com/id.pdf' },
      status: 'approved',
      isActive: true,
      isDeliveryAvailable: true,
      deliveryRadius: 10,
      deliveryCharge: 15,
      deliveryChargePerKm: 10,
      minOrderAmount: 300,
    });
    rice = await Product.create({
      shop: shop._id, name: 'Basmati Rice', category: 'grocery', unit: 'kg', quantity: 1, price: 120, createdBy: owner._id,
    });
    await Inventory.create({ shop: shop._id, product: rice._id, quantity: 100, reservedQuantity: 0 });
  }, 60000);

  afterAll(async () => {
    if (mongoose?.connection?.readyState === 1) {
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
  });

  it('prices the delivery by distance and reports the minimum-order shortfall', async () => {
    const res = await request(app).post('/api/v1/orders/quote').set('Authorization', customerAuth).send(quoteBody());
    expect(res.status).toBe(200);
    const { quote } = res.body.data;
    expect(quote.distanceKm).toBe(3);
    // ₹15 covers the first 2 km (the default), then ₹10 for the 3rd km.
    expect(quote).toMatchObject({ subtotal: 240, deliveryCharge: 25, total: 265, deliveryAvailable: true, minOrderShortfall: 60 });
    expect(quote.orderingStatus).toMatchObject({ acceptingOrders: true });
  });

  it('marks the delivery pending, at the base charge, until the address is complete', async () => {
    const res = await request(app).post('/api/v1/orders/quote').set('Authorization', customerAuth)
      .send(quoteBody({ deliveryDetails: undefined }));
    expect(res.status).toBe(200);
    expect(res.body.data.quote).toMatchObject({ deliveryPending: true, deliveryCharge: 15 });
  });

  it('is for customers only and validates the cart', async () => {
    const asOwner = await request(app).post('/api/v1/orders/quote').set('Authorization', ownerAuth).send(quoteBody());
    expect(asOwner.status).toBe(403);
    const badCart = await request(app).post('/api/v1/orders/quote').set('Authorization', customerAuth)
      .send(quoteBody({ items: [] }));
    expect(badCart.status).toBe(400);
  });

  it('does not use up the order-placing rate limit', async () => {
    for (let i = 0; i < 12; i += 1) {
      const res = await request(app).post('/api/v1/orders/quote').set('Authorization', customerAuth).send(quoteBody());
      expect(res.status).toBe(200);
    }
    const list = await request(app).get('/api/v1/orders/my-orders').set('Authorization', customerAuth);
    expect(list.status).toBe(200);
  });

  it('tells the shop page and the quote when a food shop stops taking orders', async () => {
    await Shop.updateOne({ _id: shop._id }, { $set: { businessCategory: 'restaurant', businessHours: ALL_CLOSED } });

    const page = await request(app).get(`/api/v1/shops/${shop._id}`);
    expect(page.status).toBe(200);
    expect(page.body.data.shop.orderingStatus).toMatchObject({ isOpen: false, strict: true, acceptingOrders: false });

    const res = await request(app).post('/api/v1/orders/quote').set('Authorization', customerAuth).send(quoteBody());
    expect(res.body.data.quote.orderingStatus.acceptingOrders).toBe(false);

    await Shop.updateOne({ _id: shop._id }, { $set: { businessCategory: 'grocery' }, $unset: { businessHours: 1 } });
  });

  it('keeps the saved radius when the owner clears the field, and saves per-km pricing', async () => {
    // The edit form always resends the address alongside the delivery fields.
    const res = await request(app)
      .patch(`/api/v1/shops/${shop._id}`)
      .set('Authorization', ownerAuth)
      .field('address[street]', '1 Market Road')
      .field('address[city]', 'Chhatrapati Sambhajinagar')
      .field('address[state]', 'Maharashtra')
      .field('address[pincode]', '431001')
      .field('deliveryRadius', '')
      .field('deliveryChargePerKm', '12')
      .field('freeDeliveryAbove', '800');
    expect(res.status).toBe(200);

    const saved = await Shop.findById(shop._id).lean();
    expect(saved.deliveryRadius).toBe(10);
    expect(saved.deliveryChargePerKm).toBe(12);
    expect(saved.freeDeliveryAbove).toBe(800);
  });
});
