import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import User from '../src/models/User.js';
import Shop from '../src/models/Shop.js';
import Product from '../src/models/Product.js';
import Inventory from '../src/models/Inventory.js';
import ShopInventory from '../src/models/inventory/ShopInventory.js';
import InventoryMovement from '../src/models/inventory/InventoryMovement.js';
import { USER_ROLES, SHOP_STATUS } from '../src/config/constants.js';
import { imageToBase64, processImage } from '../src/middleware/upload.js';

dotenv.config();

// Demo pictures (scripts/data/demo-images, sources in CREDITS.md), stored as base64
// data URIs exactly like real uploads: same sizes as shopController/productController.
const demoImageDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data', 'demo-images');
const SHOP_IMAGE = { width: 800, height: 600 };
const PRODUCT_IMAGE = { width: 500, height: 500 };
const demoImageCache = new Map();
const demoImages = async (name, { width, height }) => {
  const file = path.join(demoImageDir, `${name}.jpg`);
  if (!fs.existsSync(file)) return [];
  if (!demoImageCache.has(name)) {
    const processed = await processImage(
      { buffer: fs.readFileSync(file), mimetype: 'image/jpeg', originalname: `${name}.jpg` },
      { width, height, format: 'jpeg', quality: 80 }
    );
    demoImageCache.set(name, {
      url: imageToBase64(processed.buffer, processed.mimetype),
      contentType: processed.mimetype,
    });
  }
  return [{ ...demoImageCache.get(name), isPrimary: true }];
};

// This script WIPES users, shops, products and inventory before creating demo data.
// Refuse to run against anything other than a local database unless explicitly allowed.
const isLocalDatabase = (uri = '') =>
  /^mongodb:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?\//.test(uri);

async function seedDatabase() {
  try {
    if (!isLocalDatabase(process.env.MONGODB_URI) && process.env.ALLOW_DEMO_SEED !== 'true') {
      console.error(
        'Refusing to run the demo seed: it deletes all users, shops, products and inventory, ' +
          'and MONGODB_URI is not a local database. ' +
          'Set ALLOW_DEMO_SEED=true only if you really want to wipe this database.'
      );
      process.exit(1);
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Shop.deleteMany({}),
      Product.deleteMany({}),
      Inventory.deleteMany({}),
      // Catalog-based shop stock belongs to the shops deleted above; leaving it
      // behind creates orphaned inventory that never shows on the website.
      ShopInventory.deleteMany({}),
      InventoryMovement.deleteMany({}),
    ]);
    console.log('Cleared existing data');

    // Create admin user
    const admin = await User.create({
      email: 'admin@buyntra.in',
      password: 'Admin@123456',
      fullName: 'Admin User',
      phone: '9876543210',
      role: USER_ROLES.ADMIN,
      isEmailVerified: true,
      isActive: true,
    });
    console.log('✓ Admin user created');

    // Create shop owners
    const owners = [];
    for (let i = 1; i <= 5; i++) {
      const owner = await User.create({
        email: `owner${i}@buyntra.in`,
        password: 'Owner@123456',
        fullName: `Shop Owner ${i}`,
        phone: `987654321${i}`,
        role: USER_ROLES.SHOP_OWNER,
        isEmailVerified: true,
        isActive: true,
      });
      owners.push(owner);
      console.log(`✓ Shop owner ${i} created`);
    }

    // Create customers
    for (let i = 1; i <= 10; i++) {
      await User.create({
        email: `customer${i}@buyntra.in`,
        password: 'Customer@123456',
        fullName: `Customer ${i}`,
        phone: `98765432${i}${i}`,
        role: USER_ROLES.CUSTOMER,
        isEmailVerified: true,
        isActive: true,
      });
    }
    console.log('✓ Customers created');

    // Create shops
    const categories = ['grocery', 'electronics', 'fashion', 'pharmacy', 'restaurant'];
    const locations = [
      { lat: 19.0760, lng: 72.8777 }, // Mumbai
      { lat: 28.6139, lng: 77.2090 }, // Delhi
      { lat: 12.9716, lng: 77.5946 }, // Bangalore
      { lat: 17.3850, lng: 78.4867 }, // Hyderabad
      { lat: 13.0827, lng: 80.2707 }, // Chennai
    ];

    const shops = [];
    for (let i = 0; i < owners.length; i++) {
      const owner = owners[i];
      const location = locations[i % locations.length];
      
      const shop = await Shop.create({
        owner: owner._id,
        name: `${categories[i % categories.length]} Shop ${i + 1}`,
        description: `A great place to buy ${categories[i % categories.length]} items`,
        address: {
          street: `${i + 1} Main Street`,
          city: ['Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai'][i % 5],
          state: ['Maharashtra', 'Delhi', 'Karnataka', 'Telangana', 'Tamil Nadu'][i % 5],
          pincode: ['400001', '110001', '560001', '500001', '600001'][i % 5],
          country: 'India',
        },
        location: {
          type: 'Point',
          coordinates: [location.lng, location.lat],
        },
        contactNumber: `98765432${i}${i}`,
        gstNumber: `27AAPFU${String(i + 1).padStart(4, '0')}F1ZV`,
        businessCategory: categories[i % categories.length],
        images: await demoImages(`shop-${categories[i % categories.length]}`, SHOP_IMAGE),
        governmentId: {
          url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MDAiIGhlaWdodD0iMjUwIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjI1MCIgZmlsbD0iI2YwZjBmMCIvPjx0ZXh0IHg9IjIwMCIgeT0iMTI1IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXNpemU9IjI0IiBmaWxsPSIjOTk5Ij5TZWVkIEdvdiBJRDwvdGV4dD48L3N2Zz4=',
          contentType: 'image/svg+xml',
          fileName: 'seed-gov-id.svg',
        },
        status: i % 2 === 0 ? SHOP_STATUS.APPROVED : SHOP_STATUS.PENDING,
        isDeliveryAvailable: i % 2 === 0,
        deliveryRadius: 5,
        businessHours: {
          monday: { open: '09:00', close: '21:00', closed: false },
          tuesday: { open: '09:00', close: '21:00', closed: false },
          wednesday: { open: '09:00', close: '21:00', closed: false },
          thursday: { open: '09:00', close: '21:00', closed: false },
          friday: { open: '09:00', close: '21:00', closed: false },
          saturday: { open: '10:00', close: '22:00', closed: false },
          sunday: { open: '10:00', close: '18:00', closed: true },
        },
      });
      
      shops.push(shop);
      console.log(`✓ Shop ${i + 1} created`);
    }

    // Create products and inventory for approved shops
    const productCategories = {
      grocery: ['Rice', 'Wheat', 'Sugar', 'Oil', 'Dal', 'Spices', 'Snacks'],
      electronics: ['Mobile', 'Laptop', 'Headphones', 'Charger', 'USB Cable', 'Power Bank'],
      fashion: ['Shirt', 'Jeans', 'T-Shirt', 'Shoes', 'Watch', 'Sunglasses'],
      pharmacy: ['Paracetamol', 'Vitamin C', 'First Aid Kit', 'Bandages', 'Syrup'],
      restaurant: ['Biryani', 'Pizza', 'Burger', 'Pasta', 'Sandwich', 'Juice'],
    };

    const units = {
      grocery: ['kg', 'g', 'liter', 'packet'],
      electronics: ['piece'],
      fashion: ['piece'],
      pharmacy: ['piece', 'strip', 'bottle'],
      restaurant: ['piece', 'plate'],
    };

    for (const shop of shops) {
      if (shop.status === SHOP_STATUS.APPROVED) {
        const category = shop.businessCategory;
        const categoryProducts = productCategories[category] || productCategories.grocery;
        const categoryUnits = units[category] || ['piece'];

        for (let j = 0; j < 20; j++) {
          const productName = categoryProducts[j % categoryProducts.length];
          const price = Math.floor(Math.random() * 1000) + 50;
          const quantity = Math.floor(Math.random() * 100);

          const product = await Product.create({
            shop: shop._id,
            name: `${productName} ${j + 1}`,
            description: `High quality ${productName.toLowerCase()} from ${shop.name}`,
            category: category,
            price: price,
            mrp: price * 1.1,
            unit: categoryUnits[j % categoryUnits.length],
            quantity: 1,
            images: await demoImages(`product-${productName.toLowerCase()}`, PRODUCT_IMAGE),
            isActive: true,
            createdBy: shop.owner,
          });

          await Inventory.create({
            shop: shop._id,
            product: product._id,
            quantity: quantity,
            reservedQuantity: 0,
            lowStockThreshold: 5,
            lastUpdatedBy: shop.owner,
          });
        }
        console.log(`✓ Products created for shop: ${shop.name}`);
      }
    }

    console.log('\n✅ Database seeded successfully');
    console.log('\nTest Credentials:');
    console.log('Admin: admin@buyntra.in / Admin@123456');
    console.log('Shop Owner: owner1@buyntra.in / Owner@123456');
    console.log('Customer: customer1@buyntra.in / Customer@123456');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
}

seedDatabase();