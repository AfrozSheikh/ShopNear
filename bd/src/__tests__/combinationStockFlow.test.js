/**
 * Per-combination stock ("Black / L") from the owner's dashboard through
 * checkout and the order lifecycle, run against a real MongoDB.
 *
 * Opt-in, because it needs a database:
 *   ORDER_FLOW_TEST_MONGODB_URI=mongodb://localhost:27017/shopnear_order_flow_test npm test
 *
 * The database name must contain "test"; this suite uses its own "_combo"
 * database next to it, which is dropped when the suite ends.
 */
const BASE_URI = process.env.ORDER_FLOW_TEST_MONGODB_URI;
const TEST_URI = BASE_URI ? BASE_URI.replace(/\/([^/?]+)(\?|$)/, '/$1_combo$2') : null;
const describeIfDb = TEST_URI ? describe : describe.skip;

describeIfDb('per-combination stock', () => {
  let mongoose;
  let OrderService;
  let ShopInventoryService;
  let ShopInventory;
  let Product;

  let customer;
  let owner;
  let shop;
  let listing;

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

  const placeOrder = (items) =>
    OrderService.createOrder(customer._id.toString(), {
      shopId: shop._id.toString(),
      items,
      paymentMethod: 'cash',
      fulfillmentType: 'delivery',
      deliveryDetails,
    });

  const shirtLine = (variants, quantity = 1) => ({ productId: listing._id.toString(), quantity, variants });

  const rowFor = async (signature) => {
    const doc = await ShopInventory.findById(listing._id).lean();
    return { doc, row: doc.variantStock.find((entry) => entry.signature === signature) };
  };

  beforeAll(async () => {
    const dbName = new URL(TEST_URI).pathname.replace('/', '');
    if (!/test/i.test(dbName)) {
      throw new Error(`Refusing to run against "${dbName}" — the database name must contain "test"`);
    }

    process.env.EMAIL_HOST = '127.0.0.1';
    process.env.EMAIL_PORT = '1';
    process.env.EMAIL_USER = '';
    process.env.EMAIL_PASS = '';
    process.env.ENABLE_TRANSACTIONS = 'false';

    mongoose = (await import('mongoose')).default;
    await mongoose.connect(TEST_URI);
    await mongoose.connection.dropDatabase();

    OrderService = (await import('../services/orderService.js')).default;
    ShopInventoryService = (await import('../services/inventory/shopInventoryV2Service.js')).default;
    ShopInventory = (await import('../models/inventory/ShopInventory.js')).default;
    Product = (await import('../models/Product.js')).default;
    const User = (await import('../models/User.js')).default;
    const Shop = (await import('../models/Shop.js')).default;
    const CatalogCategory = (await import('../models/catalog/CatalogCategory.js')).default;
    const CatalogSubcategory = (await import('../models/catalog/CatalogSubcategory.js')).default;
    const MasterProduct = (await import('../models/catalog/MasterProduct.js')).default;

    const OrderNotificationService = (await import('../services/orderNotificationService.js')).default;
    const InvoiceService = (await import('../services/invoiceService.js')).default;
    OrderNotificationService.sendOrderPlacedNotifications = async () => {};
    InvoiceService.generateAndDeliverInvoice = async () => {};

    customer = await User.create({
      email: 'combo.customer.test@example.com', password: 'Test@12345', fullName: 'Rahul Patil', phone: '9812345678', role: 'customer',
    });
    owner = await User.create({
      email: 'combo.owner.test@example.com', password: 'Test@12345', fullName: 'Shop Owner', phone: '9812345679', role: 'shop_owner',
    });

    shop = await Shop.create({
      owner: owner._id,
      name: 'Combo Fashion House',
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

    const category = await CatalogCategory.create({ name: 'Clothing', createdBy: owner._id });
    const subcategory = await CatalogSubcategory.create({ name: 'Shirts', categoryId: category._id, createdBy: owner._id });
    const master = await MasterProduct.create({
      productName: 'Oxford Shirt',
      categoryId: category._id,
      subcategoryId: subcategory._id,
      categoryPath: [category._id],
      unit: { type: 'piece', value: 1 },
      pricing: { defaultPrice: 700 },
      productImage: { primaryUrl: 'https://cdn.example.com/oxford.jpg' },
      duplicateKey: 'oxford-shirt-test',
      createdBy: owner._id,
    });

    listing = await ShopInventoryService.createInventory(shop._id, {
      masterProductId: master._id,
      options: [
        { label: 'Color', values: ['Black', 'White'] },
        { label: 'Size', values: ['S', 'L'] },
      ],
      trackVariantStock: true,
      variantStock: [
        { selection: { color: 'Black', size: 'S' }, stockQuantity: 3 },
        { selection: { color: 'Black', size: 'L' }, stockQuantity: 0 },
        { selection: { color: 'White', size: 'S' }, stockQuantity: 2, price: 899 },
        { selection: { color: 'White', size: 'L' }, stockQuantity: 5, isActive: false },
      ],
    }, owner);
  }, 60000);

  afterAll(async () => {
    if (mongoose?.connection?.readyState === 1) {
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
  });

  it('stores one row per combination and totals only sellable stock', async () => {
    expect(listing.trackVariantStock).toBe(true);
    expect(listing.variantStock).toHaveLength(4);
    expect(listing.stock).toMatchObject({ stockQuantity: 10, reservedQuantity: 0, availableQuantity: 5 });

    const product = await Product.findById(listing._id).lean();
    const whiteS = product.variantCombinations.find((row) => row.signature === 'color=white|size=s');
    expect(whiteS).toMatchObject({ availableQuantity: 2, price: 899, isActive: true });
    expect(product.variantCombinations.find((row) => row.signature === 'color=white|size=l').availableQuantity).toBe(0);
  });

  it('prices a line from its combination and reserves only that combination', async () => {
    const { order } = await placeOrder([shirtLine({ color: 'white', size: 's' }, 2)]);
    const [item] = order.items;
    expect(item.price).toBe(899);
    expect(item.totalPrice).toBe(1798);
    expect(item.variantKey).toBe('color=white|size=s');

    const { doc, row } = await rowFor('color=white|size=s');
    expect(row).toMatchObject({ stockQuantity: 2, reservedQuantity: 2, availableQuantity: 0 });
    expect((await rowFor('color=black|size=s')).row.reservedQuantity).toBe(0);
    expect(doc.stock).toMatchObject({ stockQuantity: 10, reservedQuantity: 2, availableQuantity: 3 });

    // Rejecting hands the units back to that combination.
    await OrderService.rejectOrder(order._id.toString(), shop._id.toString(), owner._id.toString(), 'Test');
    expect((await rowFor('color=white|size=s')).row).toMatchObject({ reservedQuantity: 0, availableQuantity: 2 });
  });

  it('uses the listing price when a combination has none, and commits the sale on accept', async () => {
    const { order } = await placeOrder([shirtLine({ color: 'Black', size: 'S' }, 1)]);
    expect(order.items[0].price).toBe(700);

    await OrderService.acceptOrder(order._id.toString(), shop._id.toString(), owner._id.toString());
    const { doc, row } = await rowFor('color=black|size=s');
    expect(row).toMatchObject({ stockQuantity: 2, reservedQuantity: 0, availableQuantity: 2 });
    expect(doc.stock.stockQuantity).toBe(9);
  });

  it('rejects sold-out, switched-off and over-quantity combinations', async () => {
    await expect(placeOrder([shirtLine({ color: 'Black', size: 'L' })])).rejects.toThrow('(Black / L) is out of stock');
    await expect(placeOrder([shirtLine({ color: 'White', size: 'L' })])).rejects.toThrow('not available in White / L');
    await expect(placeOrder([shirtLine({ color: 'Black', size: 'S' }, 5)])).rejects.toThrow('Only 2 of');
    await expect(placeOrder([shirtLine({ color: 'Black' })])).rejects.toThrow('Please choose Size');
  });

  it('keeps entered stock when a value is added, and guards reserved units', async () => {
    const { order } = await placeOrder([shirtLine({ color: 'Black', size: 'S' }, 1)]);

    const updated = await ShopInventoryService.updateInventory(shop._id, listing._id, {
      options: [
        { label: 'Color', values: ['Black', 'White'] },
        { label: 'Size', values: ['S', 'L', 'XL'] },
      ],
    }, owner);
    expect(updated.variantStock).toHaveLength(6);
    expect(updated.variantStock.find((row) => row.signature === 'color=black|size=s'))
      .toMatchObject({ stockQuantity: 2, reservedQuantity: 1 });
    expect(updated.variantStock.find((row) => row.signature === 'color=black|size=xl').stockQuantity).toBe(0);

    await expect(ShopInventoryService.updateInventory(shop._id, listing._id, {
      options: [{ label: 'Color', values: ['White'] }, { label: 'Size', values: ['S', 'L', 'XL'] }],
    }, owner)).rejects.toThrow('cannot be removed yet');
    await expect(ShopInventoryService.updateInventory(shop._id, listing._id, { trackVariantStock: false }, owner))
      .rejects.toThrow('cannot be switched');
    await expect(ShopInventoryService.updateStock(shop._id, listing._id, { quantity: 50 }, owner))
      .rejects.toThrow('per combination');

    await OrderService.rejectOrder(order._id.toString(), shop._id.toString(), owner._id.toString(), 'Test');
  });

  it('returns to whole-product stock when tracking is switched off', async () => {
    const updated = await ShopInventoryService.updateInventory(shop._id, listing._id, {
      trackVariantStock: false,
      stockQuantity: 12,
    }, owner);
    expect(updated.trackVariantStock).toBe(false);
    expect(updated.variantStock).toEqual([]);
    expect(updated.stock).toMatchObject({ stockQuantity: 12, availableQuantity: 12 });

    const product = await Product.findById(listing._id).lean();
    expect(product.variantCombinations).toEqual([]);

    const { order } = await placeOrder([shirtLine({ color: 'Black', size: 'XL' }, 1)]);
    expect(order.items[0].variantKey).toBeUndefined();
    expect((await ShopInventory.findById(listing._id).lean()).stock.reservedQuantity).toBe(1);
  });
});
