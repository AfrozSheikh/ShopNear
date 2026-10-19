/**
 * Distance-based delivery charge, end to end through OrderService.createOrder
 * and ShopService.updateShop, against a real MongoDB.
 *
 * Opt-in, because it needs a database:
 *   ORDER_FLOW_TEST_MONGODB_URI=mongodb://localhost:27017/shopnear_order_flow_test npm test
 *
 * The database name must contain "test". The suite uses <name>_delivery_charge
 * and drops it when it ends.
 */
const TEST_URI = process.env.ORDER_FLOW_TEST_MONGODB_URI;
const describeIfDb = TEST_URI ? describe : describe.skip;

// Shop location, and a pin due north of it at an exact straight-line distance
// (along a meridian the haversine distance is R × Δlat).
const SHOP = { lat: 19.8762, lng: 75.3433 };
const KM_PER_DEGREE = (6371 * Math.PI) / 180;
const pinAt = (km) => ({ lat: SHOP.lat + km / KM_PER_DEGREE, lng: SHOP.lng });

describeIfDb('distance-based delivery charge', () => {
  let mongoose;
  let OrderService;
  let ShopService;
  let Shop;
  let Product;
  let Inventory;
  let customer;
  let owner;
  let shopCount = 0;

  const makeShop = async (overrides = {}) => {
    shopCount += 1;
    const shop = await Shop.create({
      owner: owner._id,
      name: `Delivery Test Shop ${shopCount}`,
      address: { street: '1 Market Road', city: 'Chhatrapati Sambhajinagar', state: 'Maharashtra', pincode: '431001' },
      location: { type: 'Point', coordinates: [SHOP.lng, SHOP.lat] },
      contactNumber: '9876543210',
      businessCategory: 'grocery',
      governmentId: { url: 'https://example.com/id.pdf' },
      status: 'approved',
      isActive: true,
      isDeliveryAvailable: true,
      deliveryRadius: 10,
      deliveryCharge: 20,
      deliveryBaseDistance: 2,
      deliveryChargePerKm: 8,
      minOrderAmount: 0,
      ...overrides,
    });
    // ₹100 a unit, no tax, so subtotal = 100 × quantity.
    const product = await Product.create({
      shop: shop._id,
      name: `Rice ${shopCount}`,
      category: 'grocery',
      unit: 'kg',
      quantity: 1,
      price: 100,
      createdBy: owner._id,
    });
    await Inventory.create({ shop: shop._id, product: product._id, quantity: 1000, reservedQuantity: 0 });
    return { shop, product };
  };

  const order = ({ shop, product }, { km, quantity = 1, ...extra } = {}) =>
    OrderService.createOrder(customer._id.toString(), {
      shopId: shop._id.toString(),
      items: [{ productId: product._id.toString(), quantity }],
      paymentMethod: 'cash',
      fulfillmentType: 'delivery',
      deliveryDetails: {
        address: {
          street: 'ABC Society',
          city: 'Chhatrapati Sambhajinagar',
          state: 'Maharashtra',
          pincode: '431001',
          ...(km != null ? { location: pinAt(km) } : {}),
        },
        contactNumber: '9812345678',
      },
      ...extra,
    }).then((result) => result.order);

  beforeAll(async () => {
    const dbName = new URL(TEST_URI).pathname.replace('/', '');
    if (!/test/i.test(dbName)) {
      throw new Error(`Refusing to run against "${dbName}" — the database name must contain "test"`);
    }
    // Its own database, so the other DB suites (run in parallel, each dropping
    // their database) cannot wipe this one mid-run.
    const uri = new URL(TEST_URI);
    uri.pathname = `/${dbName}_delivery_charge`;
    process.env.EMAIL_HOST = '127.0.0.1';
    process.env.EMAIL_PORT = '1';
    process.env.EMAIL_USER = '';
    process.env.EMAIL_PASS = '';
    process.env.ENABLE_TRANSACTIONS = 'false';

    mongoose = (await import('mongoose')).default;
    await mongoose.connect(uri.toString());
    await mongoose.connection.dropDatabase();

    OrderService = (await import('../services/orderService.js')).default;
    ShopService = (await import('../services/shopService.js')).default;
    Shop = (await import('../models/Shop.js')).default;
    Product = (await import('../models/Product.js')).default;
    Inventory = (await import('../models/Inventory.js')).default;
    const User = (await import('../models/User.js')).default;

    const OrderNotificationService = (await import('../services/orderNotificationService.js')).default;
    const InvoiceService = (await import('../services/invoiceService.js')).default;
    OrderNotificationService.sendOrderPlacedNotifications = async () => {};
    InvoiceService.generateAndDeliverInvoice = async () => {};

    customer = await User.create({ email: 'dc.customer.test@example.com', password: 'Test@12345', fullName: 'Asha Customer', phone: '9812345678', role: 'customer' });
    owner = await User.create({ email: 'dc.owner.test@example.com', password: 'Test@12345', fullName: 'Ravi Owner', phone: '9812345679', role: 'shop_owner' });
  }, 60000);

  afterAll(async () => {
    if (mongoose?.connection?.readyState === 1) {
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
  });

  it('charges more the farther the customer is', async () => {
    const shop = await makeShop();
    const cases = [
      [0, 20], [1.5, 20], [2, 20], [2.1, 28], [3, 28], [3.3, 36], [6, 52], [10, 84],
    ];
    for (const [km, expected] of cases) {
      const placed = await order(shop, { km });
      expect({ km, charge: placed.deliveryCharge }).toEqual({ km, charge: expected });
      expect(placed.deliveryDistanceKm).toBeCloseTo(km, 1);
      expect(placed.totalAmount).toBe(100 + expected);
      expect(placed.amountDue).toBe(100 + expected);
    }
  });

  it('keeps the old flat fee for a shop without a per-km rate', async () => {
    const shop = await makeShop({ deliveryChargePerKm: 0, deliveryCharge: 30 });
    expect((await order(shop, { km: 0.5 })).deliveryCharge).toBe(30);
    expect((await order(shop, { km: 9.5 })).deliveryCharge).toBe(30);
  });

  it('treats a shop created before per-km pricing (no new fields) as flat', async () => {
    const { shop, product } = await makeShop({ deliveryCharge: 25 });
    await Shop.collection.updateOne(
      { _id: shop._id },
      { $unset: { deliveryBaseDistance: '', deliveryChargePerKm: '', maxDeliveryCharge: '', freeDeliveryAbove: '' } }
    );
    expect((await order({ shop, product }, { km: 8 })).deliveryCharge).toBe(25);
  });

  it('caps the charge at the maximum, but never below the base', async () => {
    const capped = await makeShop({ maxDeliveryCharge: 60 });
    expect((await order(capped, { km: 10 })).deliveryCharge).toBe(60);
    expect((await order(capped, { km: 3 })).deliveryCharge).toBe(28);

    const lowCap = await makeShop({ maxDeliveryCharge: 5 });
    expect((await order(lowCap, { km: 10 })).deliveryCharge).toBe(20);
  });

  it('waives delivery once the subtotal reaches the free-delivery amount', async () => {
    const shop = await makeShop({ freeDeliveryAbove: 500 });
    const below = await order(shop, { km: 6, quantity: 4 }); // ₹400
    expect(below.deliveryCharge).toBe(52);
    const atThreshold = await order(shop, { km: 6, quantity: 5 }); // ₹500
    expect(atThreshold.deliveryCharge).toBe(0);
    expect(atThreshold.totalAmount).toBe(500);
  });

  it('charges nothing and records no distance for store pickup', async () => {
    const shop = await makeShop();
    const placed = await order(shop, { km: 6, fulfillmentType: 'pickup' });
    expect(placed.deliveryCharge).toBe(0);
    expect(placed.deliveryDistanceKm).toBeUndefined();
    expect(placed.totalAmount).toBe(100);
  });

  it('ignores a delivery charge sent by the client', async () => {
    const shop = await makeShop();
    const placed = await order(shop, { km: 6, deliveryCharge: 0, totalAmount: 1 });
    expect(placed.deliveryCharge).toBe(52);
  });

  it('refuses a pin outside the radius, but not one the checkout rounds onto it', async () => {
    const shop = await makeShop({ deliveryRadius: 5 });
    await expect(order(shop, { km: 5.2 })).rejects.toThrow(/delivers within 5 km/);
    // 5.04 km shows as 5.0 km at checkout, so it must be accepted and priced on 5.0.
    const edge = await order(shop, { km: 5.04 });
    expect(edge.deliveryDistanceKm).toBe(5);
    expect(edge.deliveryCharge).toBe(44);
  });

  it('falls back to the base charge when the shop has no coordinates', async () => {
    const shop = await makeShop();
    await Shop.updateOne({ _id: shop.shop._id }, { location: { type: 'Point', coordinates: [0, 0] } });
    const placed = await order(shop, { km: 9 });
    expect(placed.deliveryCharge).toBe(20);
    expect(placed.deliveryDistanceKm).toBeUndefined();
  });

  it('still enforces the minimum order amount before pricing delivery', async () => {
    const shop = await makeShop({ minOrderAmount: 300 });
    await expect(order(shop, { km: 3, quantity: 2 })).rejects.toThrow(/Minimum order amount/);
  });

  it('saves pricing sent as form fields, and blank optional fields as no limit', async () => {
    const { shop, product } = await makeShop({ maxDeliveryCharge: 60, freeDeliveryAbove: 500 });
    // A multipart edit-shop form sends strings; cleared inputs arrive as ''.
    await ShopService.updateShop(shop._id.toString(), owner._id.toString(), {
      deliveryCharge: '15',
      deliveryBaseDistance: '1.5',
      deliveryChargePerKm: '10',
      maxDeliveryCharge: '',
      freeDeliveryAbove: '',
    });
    const saved = await Shop.findById(shop._id).lean();
    expect(saved.deliveryCharge).toBe(15);
    expect(saved.deliveryBaseDistance).toBe(1.5);
    expect(saved.deliveryChargePerKm).toBe(10);
    expect(saved.maxDeliveryCharge ?? 0).toBe(0);
    expect(saved.freeDeliveryAbove ?? 0).toBe(0);

    // 9 km: 15 + 10 × ceil(9 − 1.5) = 15 + 80, no cap, never free.
    const placed = await order({ shop, product }, { km: 9, quantity: 10 });
    expect(placed.deliveryCharge).toBe(95);
  });

  it('prices a legacy shop given only a per-km rate on its 2 km default, same as the shop page', async () => {
    const { shop, product } = await makeShop({ deliveryCharge: 20, deliveryChargePerKm: 0 });
    await Shop.collection.updateOne({ _id: shop._id }, { $unset: { deliveryBaseDistance: '' } });
    await ShopService.updateShop(shop._id.toString(), owner._id.toString(), { deliveryChargePerKm: '10' });

    // What the shop page / checkout read: the raw document.
    const { computeDeliveryCharge } = await import('../../../frontend/src/utils/deliveryCharge.js');
    const lean = await Shop.findById(shop._id).lean();
    const preview = computeDeliveryCharge(lean, { distanceKm: 3 }).charge;

    const placed = await order({ shop, product }, { km: 3 });
    expect(placed.deliveryCharge).toBe(30); // 20 + 10 × ceil(3 − 2)
    expect(preview).toBe(placed.deliveryCharge);
  });

  it('stores a cleared base distance as 0 km, and the checkout agrees', async () => {
    const { shop, product } = await makeShop();
    await ShopService.updateShop(shop._id.toString(), owner._id.toString(), { deliveryBaseDistance: '' });
    const lean = await Shop.findById(shop._id).lean();
    expect(lean.deliveryBaseDistance).toBe(0);
    const placed = await order({ shop, product }, { km: 1 });
    expect(placed.deliveryCharge).toBe(28); // 20 + 8 × 1
  });

  it('rejects negative pricing on the model', async () => {
    await expect(makeShop({ deliveryChargePerKm: -5 })).rejects.toThrow();
    await expect(makeShop({ deliveryBaseDistance: 30 })).rejects.toThrow();
  });
});
