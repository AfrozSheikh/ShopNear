/**
 * Adds the official product photos in scripts/data/electronics-images/ to the
 * electronics master products (scripts/data/electronics-catalog.json) that have none.
 *
 * Only productImage is written, and only on products that have no primary image
 * yet, so prices, status and anything an admin edited stay untouched. Products are
 * matched by brand + product name, then by SKU (= model), then by the sourceId alias,
 * because older databases imported these products with different slugs/keys.
 *
 * Usage:
 *   node scripts/addElectronicsImages.js --dry-run
 *   node scripts/addElectronicsImages.js
 *   node scripts/addElectronicsImages.js --force   # also replace existing images
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

import Brand from '../src/models/catalog/Brand.js';
import MasterProduct from '../src/models/catalog/MasterProduct.js';
import { imageToBase64, processImageAsJpeg } from '../src/middleware/upload.js';
import { escapeRegex, normalizeName } from '../src/utils/catalog.js';

dotenv.config();

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const dataFile = path.join(scriptDir, 'data', 'electronics-catalog.json');
const imageDir = path.join(scriptDir, 'data', 'electronics-images');

const dryRun = process.argv.includes('--dry-run');
const force = process.argv.includes('--force');

// Same renditions the admin upload produces (adminCatalogController).
const PRIMARY_IMAGE = { size: 600, quality: 82 };
const GALLERY_IMAGE = { size: 900, quality: 84 };

const loadImage = async (buffer, { size, quality }) => {
  const processed = await processImageAsJpeg(
    { buffer, mimetype: 'image/jpeg', originalname: 'product.jpg' },
    { width: size, height: size, quality }
  );
  return imageToBase64(processed.buffer, processed.mimetype);
};

const findProduct = async (product, brandIds) => {
  const byName = await MasterProduct.findOne({
    normalizedName: normalizeName(product.productName),
    ...(brandIds.length ? { brandId: { $in: brandIds } } : {}),
  });
  if (byName) return byName;

  const model = String(product.model || '').trim();
  if (model) {
    const bySku = await MasterProduct.findOne({
      'identifiers.sku': { $regex: `^${escapeRegex(model)}$`, $options: 'i' },
    });
    if (bySku) return bySku;
  }
  return MasterProduct.findOne({ aliases: product.sourceId });
};

const run = async () => {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is not set in .env');
    process.exit(1);
  }

  const { products } = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected to ${mongoose.connection.name}`);
  if (dryRun) console.log('DRY RUN — nothing will be written.');

  const stats = { updated: 0, alreadyHasImage: 0, noImageFile: 0, notInDatabase: 0 };
  const missing = [];

  for (const product of products) {
    const file = path.join(imageDir, `${product.sourceId}.jpg`);
    if (!fs.existsSync(file)) {
      stats.noImageFile += 1;
      continue;
    }

    const brands = await Brand.find({ normalizedName: normalizeName(product.brand) }).select('_id');
    const doc = await findProduct(product, brands.map((b) => b._id));
    if (!doc) {
      stats.notInDatabase += 1;
      missing.push(`${product.sourceId} ${product.brand} ${product.productName}`);
      continue;
    }
    if (doc.productImage?.primaryUrl && !force) {
      stats.alreadyHasImage += 1;
      continue;
    }

    stats.updated += 1;
    if (dryRun) continue;

    const buffer = fs.readFileSync(file);
    doc.productImage = {
      primaryUrl: await loadImage(buffer, PRIMARY_IMAGE),
      gallery: [{ url: await loadImage(buffer, GALLERY_IMAGE), alt: doc.productName, sortOrder: 0 }],
    };
    await doc.save();
  }

  console.log('');
  console.log(`  images added        ${stats.updated}`);
  console.log(`  already had image   ${stats.alreadyHasImage}${force ? '' : ' (left untouched; --force replaces)'}`);
  console.log(`  no image file       ${stats.noImageFile}`);
  console.log(`  not in database     ${stats.notInDatabase}`);
  missing.slice(0, 20).forEach((m) => console.log(`    ${m}`));

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error('Failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
