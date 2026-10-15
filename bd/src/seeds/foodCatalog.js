/**
 * Seeds the master catalog with the food products in scripts/data/food-products/:
 *
 *   <CODE>.json            { source, category, products: [...] }
 *   images/*.jpg           food photos cropped from the menu card
 *
 *   CatalogCategory  "Food & Snacks"   (from the file's "category")
 *     └── CatalogSubcategory   Sandwiches, Pizzas, Momos, ...
 *           └── ProductType    Sandwich, Pizza, Momos, ...
 *   MasterProduct              one per menu item, unbranded
 *     └── ProductVariant       Small / Large for pizzas
 *
 * Runs on every server start (see config/database.js) and from
 * scripts/seedFoodCatalog.js. Seeding rules (seed-once history, existing
 * products left alone, unpriced products held back) are in catalogFolderSeed.js.
 */
import path from 'path';
import { fileURLToPath } from 'url';

import { seedCatalogFolder } from './catalogFolderSeed.js';

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
export const FOOD_DATA_DIR = path.resolve(moduleDir, '..', '..', 'scripts', 'data', 'food-products');

/**
 * @param {object} [options]
 * @param {boolean} [options.dryRun]  read only; report what would be created
 * @param {string}  [options.dataDir]
 * @param {(msg: string) => void} [options.log]
 * @returns {Promise<object>} counts per record type, plus failures
 */
export const seedFoodCatalog = ({ dryRun = false, dataDir = FOOD_DATA_DIR, log = console.log } = {}) =>
  seedCatalogFolder({
    label: 'FoodCatalog',
    dataDir,
    buildTerms: (product) => ({
      tags: [product.attributes?.Diet],
      keywords: [product.attributes?.Diet],
    }),
    dryRun,
    log,
  });

export default seedFoodCatalog;
