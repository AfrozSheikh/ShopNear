/**
 * Seeds the clothing products in scripts/data/clothing-products/ into the master
 * catalog. The server also does this on every start (config/database.js), so
 * this script is only needed to preview or to seed without restarting.
 *
 * Usage:
 *   node scripts/seedClothingCatalog.js --dry-run
 *   node scripts/seedClothingCatalog.js
 *
 * See src/seeds/clothingCatalog.js for the rules.
 */
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { seedClothingCatalog } from '../src/seeds/clothingCatalog.js';

dotenv.config();

const dryRun = process.argv.includes('--dry-run');

const run = async () => {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is not set in .env');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected to ${mongoose.connection.name}`);
  if (dryRun) console.log('DRY RUN — nothing will be written.');

  const stats = await seedClothingCatalog({ dryRun });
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
