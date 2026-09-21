/**
 * One-shot server bootstrap for a fresh Buyntra install.
 *
 * Creates the database (Mongo creates it on first write), builds every index the
 * models declare, seeds the admin account and the service categories the booking
 * screens read on load. Nothing else — the app is expected to start with an empty
 * catalog, no shops and no orders.
 *
 * Safe to re-run: every step checks before it writes, and an existing admin keeps
 * its password unless --reset-admin-password is passed.
 *
 * Usage:
 *   node scripts/bootstrap.js
 *   node scripts/bootstrap.js --reset-admin-password
 *   node scripts/bootstrap.js --with-delivery-user
 *   node scripts/bootstrap.js --skip-indexes
 */
import mongoose from 'mongoose';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import dotenv from 'dotenv';
import { USER_ROLES } from '../src/config/constants.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MODELS_ROOT = path.join(__dirname, '..', 'src', 'models');

const flags = new Set(process.argv.slice(2));
const resetAdminPassword = flags.has('--reset-admin-password');
const withDeliveryUser = flags.has('--with-delivery-user');
const skipIndexes = flags.has('--skip-indexes');

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@buyntra.in').toLowerCase();
const ADMIN_NAME = process.env.ADMIN_NAME || 'Buyntra Admin';
const ADMIN_PHONE = process.env.ADMIN_PHONE || '9000000000';

// A password that lives in no file and no shell history: generated here and printed
// once. Set ADMIN_PASSWORD in .env to choose your own instead.
const generatePassword = () =>
  'Byn' + crypto.randomBytes(12).toString('base64url').replace(/[-_]/g, 'x') + '@1';

const SERVICE_CATEGORIES = [
  { name: 'Salon', slug: 'salon', icon: 'salon', description: 'Hair cut, shaving, facial, and grooming services' },
  { name: 'Repair', slug: 'repair', icon: 'repair', description: 'Appliance, gadget, and general repair services' },
  { name: 'Tailoring', slug: 'tailoring', icon: 'tailoring', description: 'Stitching, altering, and dressmaking services' },
  { name: 'Electrical', slug: 'electrical', icon: 'electrical', description: 'Electrical installations, repairs, and wiring' },
  { name: 'Plumbing', slug: 'plumbing', icon: 'plumbing', description: 'Pipe leak repairs, cleaning, and fittings' },
  { name: 'Cleaning', slug: 'cleaning', icon: 'cleaning', description: 'Home, office, sofa, and kitchen deep cleaning' },
  { name: 'Tutoring', slug: 'tutoring', icon: 'tutoring', description: 'Academic coaching, programming, languages, and skills' },
  { name: 'Healthcare', slug: 'healthcare', icon: 'healthcare', description: 'Physiotherapy, home nursing, and health checkups' },
  { name: 'Fitness', slug: 'fitness', icon: 'fitness', description: 'Personal trainer, yoga, and gymnastics coaching' },
  { name: 'Photography', slug: 'photography', icon: 'photography', description: 'Event, wedding, outdoor, and product photography' },
  { name: 'Other', slug: 'other', icon: 'other', description: 'Miscellaneous local professional services' },
];

const step = (msg) => console.log(`\n> ${msg}`);
const ok = (msg) => console.log(`  [ok] ${msg}`);
const info = (msg) => console.log(`  ... ${msg}`);
const warn = (msg) => console.warn(`  [!] ${msg}`);

function checkEnvironment() {
  step('Checking environment');

  const missing = ['MONGODB_URI', 'JWT_SECRET', 'JWT_REFRESH_SECRET'].filter((key) => !process.env[key]);
  if (missing.length) {
    console.error(`\nMissing required environment variable(s): ${missing.join(', ')}`);
    console.error('Copy bd/.env.example to bd/.env and fill them in before bootstrapping.');
    process.exit(1);
  }

  // A JWT secret left at the example placeholder signs tokens anyone can forge.
  for (const key of ['JWT_SECRET', 'JWT_REFRESH_SECRET']) {
    if (/^your_/.test(process.env[key]) || process.env[key].length < 32) {
      warn(`${key} is a placeholder or shorter than 32 chars — replace it before going live.`);
    }
  }

  ok(`NODE_ENV=${process.env.NODE_ENV || 'development'}`);
  ok(`MONGODB_URI=${process.env.MONGODB_URI.replace(/\/\/[^@]+@/, '//***:***@')}`);
}

const modelFiles = () => {
  const out = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.js')) out.push(full);
    }
  };
  walk(MODELS_ROOT);
  return out.sort();
};

const registerModels = async () => {
  for (const file of modelFiles()) {
    await import(pathToFileURL(file).href);
  }
  ok(`Registered ${mongoose.modelNames().length} models`);
};

/**
 * Asks Mongo to build the indexes the schemas declare. Mongo creates the database
 * itself the moment the first index or document lands, so there is nothing to
 * create by hand beforehand.
 */
async function buildIndexes() {
  step('Building indexes');
  await registerModels();

  // The original Shop schema used a sparse unique index on gstNumber, which does
  // not skip "" — a second shop saved with an empty GST hit a duplicate-key error.
  // Drop the legacy index so the partial one in the schema can take over.
  try {
    const Shop = mongoose.model('Shop');
    const legacy = (await Shop.collection.indexes()).find(
      (idx) =>
        idx.key && Object.keys(idx.key).length === 1 && idx.key.gstNumber === 1 && !idx.partialFilterExpression
    );
    if (legacy) {
      await Shop.collection.dropIndex(legacy.name);
      info(`Dropped legacy Shop index "${legacy.name}"`);
    }
    const cleaned = await Shop.collection.updateMany(
      { gstNumber: { $in: ['', null] } },
      { $unset: { gstNumber: '' } }
    );
    if (cleaned.modifiedCount > 0) info(`Unset empty gstNumber on ${cleaned.modifiedCount} shop(s)`);
  } catch (error) {
    // NamespaceNotFound just means a fresh install has no shops collection yet.
    if (error.codeName !== 'NamespaceNotFound') warn(`Shop gstNumber migration skipped: ${error.message}`);
  }

  // The ShopInventory uniqueness pair was defined with $exists filters. MongoDB
  // rejects $exists:false outright, and an index built from the old $exists:true
  // definition blocks the corrected one from being created under the same name.
  try {
    const ShopInventory = mongoose.model('ShopInventory');
    for (const idx of await ShopInventory.collection.indexes()) {
      const filter = idx.partialFilterExpression?.productVariantId;
      if (filter && typeof filter === 'object' && '$exists' in filter) {
        await ShopInventory.collection.dropIndex(idx.name);
        info(`Dropped legacy ShopInventory index "${idx.name}" ($exists filter)`);
      }
    }
  } catch (error) {
    if (error.codeName !== 'NamespaceNotFound') warn(`ShopInventory index migration skipped: ${error.message}`);
  }

  const failed = [];
  for (const name of mongoose.modelNames()) {
    try {
      // createIndexes() only adds what the schema declares; it never drops an
      // index somebody added by hand on the server.
      await mongoose.model(name).createIndexes();
    } catch (error) {
      // One bad index definition must not stop the admin from being seeded — the
      // app still runs, just without that index. Reported at the end.
      failed.push(name);
      warn(`${name}: ${error.message.split('\n')[0]}`);
    }
  }
  ok(`Indexes ensured on ${mongoose.modelNames().length - failed.length}/${mongoose.modelNames().length} collections`);
  if (failed.length) warn(`Index build incomplete for: ${failed.join(', ')}`);
}

async function seedAdmin() {
  step('Seeding admin account');
  const User = mongoose.model('User');

  const existing = await User.findOne({ email: ADMIN_EMAIL })
    .collation({ locale: 'en', strength: 2 })
    .select('+password');

  if (existing) {
    const changes = [];
    if (existing.role !== USER_ROLES.ADMIN) {
      existing.role = USER_ROLES.ADMIN;
      changes.push(`role -> ${USER_ROLES.ADMIN}`);
    }
    // An unverified account is refused at login, and nobody reads this inbox.
    if (!existing.isEmailVerified) {
      existing.isEmailVerified = true;
      changes.push('email verified');
    }
    if (!existing.isActive) {
      existing.isActive = true;
      changes.push('reactivated');
    }

    let password = null;
    if (resetAdminPassword) {
      password = process.env.ADMIN_PASSWORD || generatePassword();
      existing.password = password;
      existing.loginAttempts = 0;
      existing.lockUntil = undefined;
      changes.push('password reset');
    }

    if (changes.length) {
      await existing.save();
      ok(`${ADMIN_EMAIL} updated: ${changes.join(', ')}`);
    } else {
      ok(`${ADMIN_EMAIL} already exists — left untouched`);
      info('Pass --reset-admin-password to set a new password.');
    }
    return { email: ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD ? null : password };
  }

  const password = process.env.ADMIN_PASSWORD || generatePassword();
  if (password.length < 8) {
    console.error('\nADMIN_PASSWORD must be at least 8 characters.');
    process.exit(1);
  }

  await User.create({
    email: ADMIN_EMAIL,
    password,
    fullName: ADMIN_NAME,
    phone: ADMIN_PHONE,
    role: USER_ROLES.ADMIN,
    isEmailVerified: true,
    isActive: true,
  });
  ok(`Created admin ${ADMIN_EMAIL}`);
  return { email: ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD ? null : password };
}

async function seedDeliveryUser() {
  step('Seeding delivery account');
  const User = mongoose.model('User');

  const email = (process.env.DELIVERY_USER_EMAIL || 'delivery@buyntra.in').toLowerCase();
  const existing = await User.findOne({ email }).collation({ locale: 'en', strength: 2 });
  if (existing) {
    ok(`${email} already exists — left untouched`);
    info('Run `npm run create-delivery-user -- --reset-password` to change its password.');
    return null;
  }

  const password = process.env.DELIVERY_USER_PASSWORD || generatePassword();
  await User.create({
    email,
    password,
    fullName: 'Buyntra Delivery',
    phone: process.env.DELIVERY_USER_PHONE || '9000000001',
    role: USER_ROLES.DELIVERY,
    isEmailVerified: true,
    isActive: true,
  });
  ok(`Created delivery account ${email}`);
  return { email, password: process.env.DELIVERY_USER_PASSWORD ? null : password };
}

/**
 * The only reference data the app cannot generate for itself: the service category
 * list the booking screens load before any shop exists.
 */
async function seedServiceCategories() {
  step('Seeding service categories');
  const ServiceCategory = mongoose.model('ServiceCategory');

  let created = 0;
  for (const category of SERVICE_CATEGORIES) {
    const result = await ServiceCategory.updateOne(
      { slug: category.slug },
      { $setOnInsert: { ...category, isActive: true } },
      { upsert: true }
    );
    if (result.upsertedCount) created += 1;
  }
  ok(`${created} added, ${SERVICE_CATEGORIES.length - created} already present`);
}

async function summarise(credentials) {
  step('Database summary');
  for (const name of ['User', 'Shop', 'Product', 'Order', 'Service', 'ServiceCategory']) {
    info(`${name}: ${await mongoose.model(name).estimatedDocumentCount()}`);
  }

  console.log('\n----------------------------------------------');
  console.log(' Bootstrap complete.');
  console.log('----------------------------------------------');
  for (const cred of credentials.filter(Boolean)) {
    console.log(` ${cred.label}`);
    console.log(`   email     ${cred.email}`);
    console.log(
      cred.password
        ? `   password  ${cred.password}`
        : '   password  (unchanged, or the one set in .env)'
    );
  }
  console.log('\n Store any password shown above now — it is not printed again.');
  console.log(' Sign in at  <FRONTEND_URL>/login  and finish setup from /admin.');
  console.log('----------------------------------------------\n');
}

async function run() {
  console.log('\nBuyntra bootstrap');

  checkEnvironment();

  step('Connecting to MongoDB');
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  ok(`Connected to database "${mongoose.connection.name}"`);

  if (skipIndexes) {
    // Models still have to be registered for the seeding steps below.
    step('Registering models (index build skipped)');
    await registerModels();
  } else {
    await buildIndexes();
  }

  const admin = await seedAdmin();
  const delivery = withDeliveryUser ? await seedDeliveryUser() : null;
  await seedServiceCategories();

  await summarise([
    admin && { label: 'Admin', ...admin },
    delivery && { label: 'Delivery', ...delivery },
  ]);

  await mongoose.disconnect();
}

run().catch(async (error) => {
  console.error(`\nBootstrap failed: ${error.message}`);
  if (process.env.NODE_ENV !== 'production') console.error(error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
