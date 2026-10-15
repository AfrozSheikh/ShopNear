import mongoose from 'mongoose';
import dotenv from 'dotenv';
import dns from 'dns';

dotenv.config();

// Some ISP resolvers (seen on Windows dev machines) can't answer the SRV
// lookup behind a mongodb+srv:// URI and fail with querySrv ENOTFOUND. Opt in
// with e.g. MONGODB_DNS_SERVERS=8.8.8.8,8.8.4.4 — never forced, since a server
// whose network blocks outside DNS would lose its database connection.
if (process.env.MONGODB_DNS_SERVERS) {
  dns.setServers(process.env.MONGODB_DNS_SERVERS.split(',').map((server) => server.trim()).filter(Boolean));
}

const connectDB = async () => {
  console.log(process.env.MONGODB_URI);
  
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shopnear';
    if (!process.env.MONGODB_URI) {
      console.warn('⚠️ MONGODB_URI not found in environment variables. Using default local fallback: ' + mongoURI);
    }
    const conn = await mongoose.connect(mongoURI, {
      autoIndex: process.env.NODE_ENV === 'development',
      maxPoolSize: 50,
      minPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    console.log(`MongoDB Connected: ${conn.connection.host}`);

    // One-shot, idempotent migration for the Shop.gstNumber unique index. The original
    // schema used sparse:true, which does NOT skip "" — so any second shop saved with
    // gstNumber:"" caused a duplicate-key error. We replace it with a partial unique
    // index that filters out null/undefined AND empty strings, and we $unset legacy
    // empty values that would still collide.
    try {
      const { default: Shop } = await import('../models/Shop.js');
      const indexes = await Shop.collection.indexes();
      const legacy = indexes.find(
        (idx) =>
          idx.key && Object.keys(idx.key).length === 1 && idx.key.gstNumber === 1 && !idx.partialFilterExpression
      );
      if (legacy) {
        await Shop.collection.dropIndex(legacy.name);
        console.log(`↳ Dropped legacy Shop index "${legacy.name}" (sparse unique on gstNumber)`);
      }
      const cleanup = await Shop.collection.updateMany(
        { gstNumber: { $in: ['', null] } },
        { $unset: { gstNumber: '' } }
      );
      if (cleanup.modifiedCount > 0) {
        console.log(`↳ Unset empty gstNumber on ${cleanup.modifiedCount} legacy shop(s)`);
      }
    } catch (migrationError) {
      console.warn('⚠️ Shop gstNumber migration skipped:', migrationError.message);
    }

    // Adds the clothing catalog in scripts/data/clothing-products/ to the master
    // catalog. Each product is seeded once (tracked in catalog_seed_history), so
    // deploying a new product in that folder is enough to publish it. Never fatal.
    // SEED_CLOTHING_CATALOG=false turns it off.
    if (process.env.NODE_ENV !== 'test' && process.env.SEED_CLOTHING_CATALOG !== 'false') {
      try {
        const { seedClothingCatalog } = await import('../seeds/clothingCatalog.js');
        await seedClothingCatalog();
      } catch (seedError) {
        console.warn('⚠️ Clothing catalog seed skipped:', seedError.message);
      }
    }

    // Same for the food catalog in scripts/data/food-products/.
    // SEED_FOOD_CATALOG=false turns it off.
    if (process.env.NODE_ENV !== 'test' && process.env.SEED_FOOD_CATALOG !== 'false') {
      try {
        const { seedFoodCatalog } = await import('../seeds/foodCatalog.js');
        await seedFoodCatalog();
      } catch (seedError) {
        console.warn('⚠️ Food catalog seed skipped:', seedError.message);
      }
    }

    // Handle connection events
    mongoose.connection.on('error', (err) => {
      console.error('MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('MongoDB disconnected. Attempting to reconnect...');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('MongoDB reconnected');
    });

    // Graceful shutdown
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      console.log('MongoDB connection closed through app termination');
      process.exit(0);
    });

  } catch (error) {
    console.error('MongoDB connection failed:', error);
    process.exit(1);
  }
};

export default connectDB;