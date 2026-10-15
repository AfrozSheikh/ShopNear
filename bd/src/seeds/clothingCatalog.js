/**
 * Seeds the master catalog with the clothing products in
 * scripts/data/clothing-products/:
 *
 *   <CODE>.json            { source, category, products: [...] }
 *   images/*.jpg           product pictures cropped from the catalogue PDFs
 *
 *   CatalogCategory  "Fashion – Men"   (from the file's "category")
 *     └── CatalogSubcategory   Casual shirts, Jeans & trousers, ...
 *           └── ProductType    Shirt, Trousers, Jeans, ...
 *   Brand                      KROSS / Gandhi, S-Nine, M-I-7, KD, ...
 *   MasterProduct              one per SKU, with its image
 *
 * Runs on every server start (see config/database.js) and from
 * scripts/seedClothingCatalog.js. Seeding rules (seed-once history, existing
 * products left alone, unpriced products held back) are in catalogFolderSeed.js.
 * Clothing products must name a brand, and carry gender / colour / sizes.
 */
import path from 'path';
import { fileURLToPath } from 'url';

import { seedCatalogFolder } from './catalogFolderSeed.js';

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
export const CLOTHING_DATA_DIR = path.resolve(moduleDir, '..', '..', 'scripts', 'data', 'clothing-products');

const colours = (product) => String(product.color ?? '').split('/');

/**
 * @param {object} [options]
 * @param {boolean} [options.dryRun]  read only; report what would be created
 * @param {string}  [options.dataDir]
 * @param {(msg: string) => void} [options.log]
 * @returns {Promise<object>} counts per record type, plus failures
 */
export const seedClothingCatalog = ({ dryRun = false, dataDir = CLOTHING_DATA_DIR, log = console.log } = {}) =>
  seedCatalogFolder({
    label: 'ClothingCatalog',
    dataDir,
    requiredFields: ['brand'],
    buildAttributes: (product) => ({
      Gender: product.gender,
      Colour: product.color,
      Sizes: (product.sizes || []).join(', '),
    }),
    buildTerms: (product) => ({
      tags: [product.gender],
      keywords: [product.gender, ...colours(product), ...(product.sizes || [])],
    }),
    dryRun,
    log,
  });

export default seedClothingCatalog;
