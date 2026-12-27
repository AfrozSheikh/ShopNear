/**
 * Seeds the everyday products (grocery, personal care, cleaning, fashion ...) in
 * scripts/data/daily-use-products/ into the master catalog shop owners pick from.
 *
 *   DAILY-USE.json       products, from the Buyntra daily-use catalogue PDF
 *   images/*.jpg         one photo per product
 *   IMAGE-SOURCES.json   where each photo came from, and its licence
 *   PRICE-SOURCES.json   the online listing each price is based on
 *
 * Uses the clothing seeder's rules (src/seeds/clothingCatalog.js): each product is
 * seeded once, existing products are never changed, and a product without a price is
 * held back (isActive: false / 'needs_fix') until an admin sets one. Unlike the
 * clothing data, this folder is NOT seeded on server start; run this script.
 *
 * Usage:
 *   node scripts/seedDailyUseCatalog.js --dry-run
 *   node scripts/seedDailyUseCatalog.js
 *   node scripts/seedDailyUseCatalog.js --apply-prices   # price products seeded without one
 *
 * --apply-prices only touches products that are still unpriced and held back, so a
 * price an admin has set is never overwritten. Combine with --dry-run to preview.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { seedClothingCatalog } from '../src/seeds/clothingCatalog.js';
import MasterProduct from '../src/models/catalog/MasterProduct.js';
import { buildDuplicateKey } from '../src/utils/catalog.js';

dotenv.config();

const dataDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data', 'daily-use-products');
const dryRun = process.argv.includes('--dry-run');

const applyPrices = async () => {
  const { products } = JSON.parse(fs.readFileSync(path.join(dataDir, 'DAILY-USE.json'), 'utf8'));
  const stats = { priced: 0, skipped: 0, notInDatabase: 0 };

  for (const product of products) {
    if (!(product.price > 0)) continue;
    const doc = await MasterProduct.findOne({ 'identifiers.sku': product.sku });
    if (!doc) {
      stats.notInDatabase += 1;
      continue;
    }
    if (doc.pricing.defaultPrice > 0 || doc.catalogQuality.status !== 'needs_fix') {
      stats.skipped += 1;
      continue;
    }

    const { type, value } = product.unit;
    doc.set({
      description: product.description,
      unit: { type, value, label: `${value} ${type}` },
      'pricing.defaultPrice': product.price,
      'pricing.mrp': product.mrp || product.price,
      'catalogQuality.status': 'approved',
      'catalogQuality.notes': 'Indicative online price; see PRICE-SOURCES.json. Review before selling.',
      isActive: true,
      duplicateKey: buildDuplicateKey({
        brandName: product.brand,
        productName: product.productName,
        unitType: type,
        unitValue: value,
        subcategoryId: doc.subcategoryId,
        sku: product.sku,
      }),
    });
    await doc.validate();
    if (!dryRun) await doc.save();
    stats.priced += 1;
  }

  console.log(
    `[DailyUseCatalog] ${dryRun ? 'would price' : 'priced'} ${stats.priced} product(s), ` +
      `${stats.skipped} already priced (left untouched), ${stats.notInDatabase} not in the database`
  );
};

const run = async () => {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is not set in .env');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected to ${mongoose.connection.name}`);
  if (dryRun) console.log('DRY RUN — nothing will be written.');

  if (process.argv.includes('--apply-prices')) {
    await applyPrices();
    await mongoose.disconnect();
    return;
  }

  const stats = await seedClothingCatalog({
    dryRun,
    dataDir,
    log: (message) => console.log(message.replace('[ClothingCatalog]', '[DailyUseCatalog]')),
  });
  const { created, existing } = stats.products;
  if (!created && !existing && !stats.failures.length) {
    console.log('Nothing to seed — every product in the data folder has been seeded before.');
  }

  await mongoose.disconnect();
  if (stats.failures.length) process.exit(1);
};

run().catch(async (error) => {
  console.error('Failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
