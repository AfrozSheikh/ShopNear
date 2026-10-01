/**
 * Re-aligns master products with their subcategory's parent category.
 *
 * Moving a subcategory to another category used to leave its master products
 * pointing at the old category, so they vanished from the shop owner's
 * Category + Subcategory product picker. This finds every master product whose
 * categoryId differs from its subcategory's categoryId and resets categoryId and
 * categoryPath from the subcategory, then resyncs the legacy Product projections
 * of any shop inventory built on those products.
 *
 * Idempotent: a second run finds nothing to fix.
 *
 * Usage (from bd/):
 *   node scripts/repair-master-product-categories.js --dry-run   # report only
 *   node scripts/repair-master-product-categories.js             # repair
 */
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import CatalogCategory from '../src/models/catalog/CatalogCategory.js';
import CatalogSubcategory from '../src/models/catalog/CatalogSubcategory.js';
import MasterProduct from '../src/models/catalog/MasterProduct.js';
import productProjectionService from '../src/services/projections/productProjectionService.js';

dotenv.config();

const DRY_RUN = process.argv.includes('--dry-run');

async function repairMasterProductCategories() {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is not set.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected to ${mongoose.connection.name}${DRY_RUN ? ' (dry run)' : ''}\n`);

  const subcategories = await CatalogSubcategory.find({})
    .select('_id name categoryId')
    .lean();
  const categories = await CatalogCategory.find({
    _id: { $in: subcategories.map((subcategory) => subcategory.categoryId) },
  })
    .select('_id name ancestors')
    .lean();
  const categoryById = new Map(
    categories.map((category) => [category._id.toString(), category])
  );

  let checkedSubcategories = 0;
  let mismatchedProducts = 0;
  let repairedProducts = 0;
  let resyncedInventories = 0;
  let skippedSubcategories = 0;

  for (const subcategory of subcategories) {
    checkedSubcategories += 1;
    const category = categoryById.get(subcategory.categoryId?.toString());
    if (!category) {
      skippedSubcategories += 1;
      console.warn(`  ! Subcategory "${subcategory.name}" has no existing parent category — skipped`);
      continue;
    }

    const mismatched = await MasterProduct.find({
      subcategoryId: subcategory._id,
      categoryId: { $ne: category._id },
    })
      .select('_id')
      .lean();

    if (mismatched.length === 0) {
      continue;
    }

    mismatchedProducts += mismatched.length;
    console.log(
      `  ${subcategory.name} → ${category.name}: ${mismatched.length} product(s)`
    );

    if (DRY_RUN) {
      continue;
    }

    const ids = mismatched.map((product) => product._id);
    const result = await MasterProduct.updateMany(
      { _id: { $in: ids } },
      {
        $set: {
          categoryId: category._id,
          categoryPath: [...(category.ancestors || []), category._id],
        },
      }
    );
    repairedProducts += result.modifiedCount;

    for (const id of ids) {
      resyncedInventories +=
        await productProjectionService.syncProjectionsForMasterProduct(id);
    }
  }

  console.log('\nSummary');
  console.log(`  Subcategories checked:     ${checkedSubcategories}`);
  console.log(`  Subcategories skipped:     ${skippedSubcategories}`);
  console.log(`  Mismatched products:       ${mismatchedProducts}`);
  if (!DRY_RUN) {
    console.log(`  Products repaired:         ${repairedProducts}`);
    console.log(`  Inventory rows resynced:   ${resyncedInventories}`);
  }

  await mongoose.disconnect();
}

repairMasterProductCategories().catch(async (error) => {
  console.error('Repair failed:', error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
