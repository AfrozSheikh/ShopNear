/**
 * Removes the demo/seed data created by scripts/seedData.js.
 *
 * Demo records are identified by the seed's own signature — shop owners and
 * customers created with an @shopnear.com / @buyntra.in seed email, the shops
 * they own, and everything hanging off those shops. Real users, shops, products
 * and orders are never touched.
 *
 * The admin account is deliberately left alone: it is usually the only way into
 * /admin, and deleting it locks the operator out.
 *
 * Usage:
 *   node scripts/removeDemoData.js --dry-run   # report only, change nothing
 *   node scripts/removeDemoData.js             # delete
 */
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const DRY_RUN = process.argv.includes('--dry-run');

// Emails the seed script hands out. The admin is matched too so we can report
// it, but it is filtered out of every delete below.
const SEED_EMAIL = /^(owner|customer)\d+@(shopnear\.com|buyntra\.in)$/i;
const SEED_ADMIN_EMAIL = /^admin@(shopnear\.com|buyntra\.in)$/i;

async function removeDemoData() {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is not set.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  console.log(`Connected to ${mongoose.connection.name}${DRY_RUN ? ' (dry run)' : ''}\n`);

  const demoUsers = await db
    .collection('users')
    .find({ email: SEED_EMAIL }, { projection: { _id: 1, email: 1 } })
    .toArray();
  const demoUserIds = demoUsers.map((u) => u._id);

  const demoShops = await db
    .collection('shops')
    .find({ owner: { $in: demoUserIds } }, { projection: { _id: 1, name: 1 } })
    .toArray();
  const demoShopIds = demoShops.map((s) => s._id);

  const demoProducts = await db
    .collection('products')
    .find({ shop: { $in: demoShopIds } }, { projection: { _id: 1 } })
    .toArray();
  const demoProductIds = demoProducts.map((p) => p._id);

  const demoInventories = await db
    .collection('inventories')
    .find({ shop: { $in: demoShopIds } }, { projection: { _id: 1 } })
    .toArray();
  const demoInventoryIds = demoInventories.map((i) => i._id);

  // An order against a demo shop would be demo too, but a real customer may
  // have ordered from one. Report instead of silently deleting either way.
  const demoOrders = await db
    .collection('orders')
    .countDocuments({ shop: { $in: demoShopIds } });

  console.log(`Demo users      : ${demoUsers.length}  ${demoUsers.map((u) => u.email).join(', ')}`);
  console.log(`Demo shops      : ${demoShops.length}  ${demoShops.map((s) => s.name).join(', ')}`);
  console.log(`Demo products   : ${demoProducts.length}`);
  console.log(`Demo inventories: ${demoInventories.length}`);
  console.log(`Orders on demo shops: ${demoOrders}`);

  const seedAdmin = await db.collection('users').findOne({ email: SEED_ADMIN_EMAIL });
  if (seedAdmin) {
    console.log(`\nLeaving admin account untouched: ${seedAdmin.email}`);
  }

  if (demoShopIds.length === 0 && demoUserIds.length === 0) {
    console.log('\nNothing to remove.');
    await mongoose.disconnect();
    return;
  }

  if (DRY_RUN) {
    console.log('\nDry run — no documents were deleted.');
    await mongoose.disconnect();
    return;
  }

  const byShop = { shop: { $in: demoShopIds } };
  const demoEntityIds = [...demoShopIds, ...demoProductIds, ...demoInventoryIds, ...demoUserIds];

  const results = {
    products: await db.collection('products').deleteMany(byShop),
    inventories: await db.collection('inventories').deleteMany(byShop),
    shop_inventories: await db.collection('shop_inventories').deleteMany(byShop),
    inventory_movements: await db.collection('inventory_movements').deleteMany(byShop),
    product_variants: await db.collection('product_variants').deleteMany({
      product: { $in: demoProductIds },
    }),
    producttrendscores: await db.collection('producttrendscores').deleteMany({
      $or: [byShop, { product: { $in: demoProductIds } }],
    }),
    services: await db.collection('services').deleteMany(byShop),
    appointments: await db.collection('appointments').deleteMany(byShop),
    notifications: await db.collection('notifications').deleteMany({
      $or: [{ user: { $in: demoUserIds } }, byShop],
    }),
    pushsubscriptions: await db.collection('pushsubscriptions').deleteMany({
      user: { $in: demoUserIds },
    }),
    creditaccounts: await db.collection('creditaccounts').deleteMany({
      $or: [{ customer: { $in: demoUserIds } }, byShop],
    }),
    // Audit entries written by a demo user, or describing a demo record. The
    // admin's approvals of real shops survive because neither clause matches.
    auditlogs: await db.collection('auditlogs').deleteMany({
      $or: [{ user: { $in: demoUserIds } }, { entityId: { $in: demoEntityIds } }],
    }),
    shops: await db.collection('shops').deleteMany({ _id: { $in: demoShopIds } }),
    users: await db.collection('users').deleteMany({ _id: { $in: demoUserIds } }),
  };

  console.log('\nDeleted:');
  for (const [name, res] of Object.entries(results)) {
    if (res.deletedCount > 0) console.log(`  ${String(res.deletedCount).padStart(4)}  ${name}`);
  }

  console.log('\nDemo data removed.');
  await mongoose.disconnect();
}

removeDemoData().catch((error) => {
  console.error('Error removing demo data:', error);
  process.exit(1);
});
