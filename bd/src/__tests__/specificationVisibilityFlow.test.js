/**
 * A shop owner hides, edits and adds specifications through the real HTTP API,
 * and the public product endpoint returns exactly what the customer should see.
 *
 * Opt-in, because it needs a database:
 *   ORDER_FLOW_TEST_MONGODB_URI=mongodb://localhost:27017/shopnear_order_flow_test npm test
 *
 * The database name must contain "test"; this suite uses its own "_specs"
 * database next to it, which is dropped when the suite ends.
 */
const BASE_URI = process.env.ORDER_FLOW_TEST_MONGODB_URI;
const TEST_URI = BASE_URI ? BASE_URI.replace(/\/([^/?]+)(\?|$)/, '/$1_specs$2') : null;
const describeIfDb = TEST_URI ? describe : describe.skip;

describeIfDb('specification visibility', () => {
  let mongoose;
  let request;
  let app;
  let shop;
  let master;
  let authHeader;

  const publicSpecs = async (productId) => {
    const response = await request(app).get(`/api/v1/products/${productId}`).expect(200);
    return (response.body.data.product.meta.specifications || []).map(
      (spec) => `${spec.label}=${spec.value}`
    );
  };

  beforeAll(async () => {
    const dbName = new URL(TEST_URI).pathname.replace('/', '');
    if (!/test/i.test(dbName)) {
      throw new Error(`Refusing to run against "${dbName}" — the database name must contain "test"`);
    }

    process.env.MONGODB_URI = TEST_URI;
    process.env.JWT_SECRET = 'spec-visibility-test-secret';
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
    const Shop = (await import('../models/Shop.js')).default;
    const CatalogCategory = (await import('../models/catalog/CatalogCategory.js')).default;
    const CatalogSubcategory = (await import('../models/catalog/CatalogSubcategory.js')).default;
    const MasterProduct = (await import('../models/catalog/MasterProduct.js')).default;

    const owner = await User.create({
      email: 'specs.owner.test@example.com', password: 'Test@12345', fullName: 'Shop Owner', phone: '9812345670', role: 'shop_owner',
    });
    authHeader = `Bearer ${jwt.sign({ id: owner._id.toString(), type: 'access' }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '1h' })}`;

    shop = await Shop.create({
      owner: owner._id,
      name: 'Afroz Kirana',
      address: { street: '1 Market Road', city: 'Chhatrapati Sambhajinagar', state: 'Maharashtra', pincode: '431001' },
      location: { type: 'Point', coordinates: [75.3433, 19.8762] },
      contactNumber: '9876543210',
      businessCategory: 'electronics',
      governmentId: { url: 'https://example.com/id.pdf' },
      status: 'approved',
      isActive: true,
    });

    const category = await CatalogCategory.create({ name: 'Electricals', createdBy: owner._id });
    const subcategory = await CatalogSubcategory.create({ name: 'Ceiling Fans', categoryId: category._id, createdBy: owner._id });
    // Keys shaped like the real imported catalogue, importer bookkeeping included.
    master = await MasterProduct.create({
      productName: 'AiroElevate BLDC Ceiling Fan 1200 mm',
      categoryId: category._id,
      subcategoryId: subcategory._id,
      categoryPath: [category._id],
      unit: { type: 'piece', value: 1 },
      pricing: { defaultPrice: 8700 },
      productImage: { primaryUrl: 'https://cdn.example.com/fan.jpg' },
      attributes: {
        'Power Input': '35 W',
        Sweep: '1200 mm',
        'Star Rating': '5 Star',
        Warranty: '3+2 years',
        'Source Catalogue': 'Ecolink_Launch Deck (002).pdf',
        'Source Page': '2',
      },
      duplicateKey: 'airoelevate-fan-test',
      createdBy: owner._id,
    });
  }, 60000);

  afterAll(async () => {
    if (mongoose?.connection?.readyState === 1) {
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
  });

  it('hides, edits and adds specs exactly as the owner chose, never showing importer data', async () => {
    const created = await request(app)
      .post(`/api/v2/shops/${shop._id}/inventory`)
      .set('Authorization', authHeader)
      .send({
        masterProductId: master._id.toString(),
        useDefaultPrice: true,
        stockQuantity: 5,
        availabilityStatus: 'available',
        // The same payload the Add Product page sends.
        specifications: [
          { key: 'star_rating', label: 'Star Rating', value: '5 Star', hidden: true },
          { key: 'warranty', label: 'Warranty', value: '5 years' },
          { key: 'installation', label: 'Installation', value: 'Free' },
        ],
      })
      .expect(201);
    const inventoryId = created.body.data.inventory._id;

    expect(await publicSpecs(inventoryId)).toEqual([
      'Power Input=35 W',
      'Sweep=1200 mm',
      'Warranty=5 years',
      'Installation=Free',
    ]);

    // The edit page reloads the hidden flag, so the row stays hidden on re-save.
    const owned = await request(app)
      .get(`/api/v2/shops/${shop._id}/inventory/${inventoryId}`)
      .set('Authorization', authHeader)
      .expect(200);
    expect(owned.body.data.inventory.specifications).toEqual(
      expect.arrayContaining([expect.objectContaining({ label: 'Star Rating', hidden: true })])
    );

    // Showing it again on the edit page brings it back for customers.
    await request(app)
      .patch(`/api/v2/shops/${shop._id}/inventory/${inventoryId}`)
      .set('Authorization', authHeader)
      .send({
        specifications: [
          { key: 'warranty', label: 'Warranty', value: '5 years' },
          { key: 'installation', label: 'Installation', value: 'Free' },
        ],
      })
      .expect(200);

    expect(await publicSpecs(inventoryId)).toEqual([
      'Power Input=35 W',
      'Sweep=1200 mm',
      'Star Rating=5 Star',
      'Warranty=5 years',
      'Installation=Free',
    ]);
  });
});
