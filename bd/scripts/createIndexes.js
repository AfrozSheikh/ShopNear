import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../src/models/User.js';
import Shop from '../src/models/Shop.js';
import Product from '../src/models/Product.js';
import Inventory from '../src/models/Inventory.js';
import Order from '../src/models/Order.js';
import Payment from '../src/models/Payment.js';
import AuditLog from '../src/models/AuditLog.js';
import CatalogCategory from '../src/models/catalog/CatalogCategory.js';
import ProductType from '../src/models/catalog/ProductType.js';
import AttributeDefinition from '../src/models/catalog/AttributeDefinition.js';
import ProductVariant from '../src/models/catalog/ProductVariant.js';
import ShopInventory from '../src/models/inventory/ShopInventory.js';
import ReferralStat from '../src/models/ReferralStat.js';
import ResearchReport from '../src/models/ResearchReport.js';
import MarketDailyStat from '../src/models/MarketDailyStat.js';
import AiContent from '../src/models/AiContent.js';
import AiUsage from '../src/models/AiUsage.js';
import AiJob from '../src/models/AiJob.js';

dotenv.config();

async function createIndexes() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // User indexes
    await User.collection.createIndex({ email: 1 }, { unique: true });
    await User.collection.createIndex({ role: 1, isActive: 1 });
    console.log('✓ User indexes created');

    // Shop indexes
    await Shop.collection.createIndex({ location: '2dsphere' });
    await Shop.collection.createIndex({ name: 'text', description: 'text' });
    await Shop.collection.createIndex({ status: 1, isActive: 1 });
    await Shop.collection.createIndex({ owner: 1 });
    await Shop.collection.createIndex({ businessCategory: 1 });

    // Migrate legacy GST index: old sparse:true index could not skip empty strings,
    // so a second shop saved with gstNumber:"" hit a duplicate-key error. Replace it
    // with a partial unique index that only enforces uniqueness on non-empty strings.
    try {
      await Shop.collection.dropIndex('gstNumber_1');
      console.log('  ↳ Dropped legacy gstNumber_1 sparse index');
    } catch (error) {
      if (error.codeName !== 'IndexNotFound') throw error;
    }
    const gstCleanup = await Shop.collection.updateMany(
      { gstNumber: { $in: ['', null] } },
      { $unset: { gstNumber: '' } }
    );
    if (gstCleanup.modifiedCount > 0) {
      console.log(`  ↳ Cleaned empty gstNumber on ${gstCleanup.modifiedCount} legacy shop(s)`);
    }
    await Shop.collection.createIndex(
      { gstNumber: 1 },
      {
        unique: true,
        partialFilterExpression: { gstNumber: { $type: 'string', $gt: '' } },
      }
    );
    console.log('✓ Shop indexes created');

    // Product indexes
    await Product.collection.createIndex({ name: 'text', description: 'text', tags: 'text' });
    await Product.collection.createIndex({ shop: 1, category: 1 });
    await Product.collection.createIndex({ shop: 1, isActive: 1 });
    await Product.collection.createIndex({ 'meta.catalogCategoryId': 1, 'meta.catalogSubcategoryId': 1, isActive: 1 });
    await Product.collection.createIndex({ price: 1 });
    await Product.collection.createIndex({ createdAt: -1 });
    console.log('✓ Product indexes created');

    // Inventory indexes
    await Inventory.collection.createIndex({ shop: 1, product: 1 }, { unique: true });
    await Inventory.collection.createIndex({ quantity: 1, lowStockThreshold: 1 });
    await Inventory.collection.createIndex({ expiryDate: 1 }, { sparse: true });
    console.log('✓ Inventory indexes created');

    // Flipkart-style catalog and variant listing indexes
    for (const legacyIndexName of ['normalizedName_1', 'slug_1']) {
      try {
        await CatalogCategory.collection.dropIndex(legacyIndexName);
      } catch (error) {
        if (error.codeName !== 'IndexNotFound') {
          throw error;
        }
      }
    }
    await CatalogCategory.collection.createIndex({ parentId: 1, normalizedName: 1 });
    await CatalogCategory.collection.createIndex({ parentId: 1, slug: 1 });
    await CatalogCategory.collection.createIndex({ ancestors: 1, isActive: 1 });
    await ProductType.collection.createIndex(
      { categoryId: 1, subcategoryId: 1, normalizedName: 1 },
      { unique: true }
    );
    await AttributeDefinition.collection.createIndex(
      { productTypeId: 1, key: 1 },
      { unique: true }
    );
    await ProductVariant.collection.createIndex({ duplicateKey: 1 }, { unique: true });
    try {
      await ShopInventory.collection.dropIndex('shopId_1_masterProductId_1');
    } catch (error) {
      if (error.codeName !== 'IndexNotFound') {
        throw error;
      }
    }
    await ShopInventory.collection.createIndex(
      { shopId: 1, masterProductId: 1 },
      {
        unique: true,
        partialFilterExpression: { productVariantId: { $exists: false } },
      }
    );
    await ShopInventory.collection.createIndex(
      { shopId: 1, masterProductId: 1, productVariantId: 1 },
      {
        unique: true,
        partialFilterExpression: { productVariantId: { $exists: true } },
      }
    );
    console.log('Catalog tree, type, attribute, variant, and listing indexes created');

    // Order indexes
    await Order.collection.createIndex({ orderNumber: 1 }, { unique: true });
    await Order.collection.createIndex({ customer: 1, createdAt: -1 });
    await Order.collection.createIndex({ shop: 1, status: 1, createdAt: -1 });
    await Order.collection.createIndex({ status: 1, createdAt: 1 });
    console.log('✓ Order indexes created');

    // Payment indexes
    await Payment.collection.createIndex({ paymentNumber: 1 }, { unique: true });
    await Payment.collection.createIndex({ order: 1 });
    await Payment.collection.createIndex({ user: 1, createdAt: -1 });
    await Payment.collection.createIndex({ 'gatewayDetails.razorpayOrderId': 1 }, { unique: true, sparse: true });
    console.log('✓ Payment indexes created');

    // AuditLog indexes
    await AuditLog.collection.createIndex({ createdAt: -1 });
    await AuditLog.collection.createIndex({ user: 1, createdAt: -1 });
    await AuditLog.collection.createIndex({ entityType: 1, entityId: 1, createdAt: -1 });
    console.log('✓ AuditLog indexes created');

    // Referral counters (unique key + 400-day TTL, as declared on the schema)
    await ReferralStat.createIndexes();
    console.log('✓ ReferralStat indexes created');

    // Original research: reports and the daily market summaries
    await ResearchReport.createIndexes();
    await MarketDailyStat.createIndexes();
    console.log('✓ Research indexes created');

    // AI-assisted content: content versions, usage log (1-year TTL), bulk jobs
    await AiContent.createIndexes();
    await AiUsage.createIndexes();
    await AiJob.createIndexes();
    console.log('✓ AI content indexes created');

    console.log('\n✅ All indexes created successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error creating indexes:', error);
    process.exit(1);
  }
}

createIndexes();
