import fs from 'fs';
import os from 'os';
import path from 'path';

import { loadCatalogFolder } from '../seeds/catalogFolderSeed.js';
import { FOOD_DATA_DIR } from '../seeds/foodCatalog.js';
import { CLOTHING_DATA_DIR } from '../seeds/clothingCatalog.js';

const product = (overrides = {}) => ({
  sourceId: 'P-1',
  productName: 'Veg Cheese Pizza',
  subcategory: 'Pizzas',
  productType: 'Pizza',
  sku: 'SKU-1',
  unit: { type: 'piece', value: 1 },
  price: 100,
  ...overrides,
});

const writeFolder = (products) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'catalog-folder-'));
  fs.mkdirSync(path.join(dir, 'images'));
  fs.writeFileSync(path.join(dir, 'TEST.json'), JSON.stringify({ code: 'TEST', category: 'Food', products }));
  return dir;
};

describe('loadCatalogFolder', () => {
  it('fills in the file category and the seed key', () => {
    const [loaded] = loadCatalogFolder(writeFolder([product()]));
    expect(loaded.category).toBe('Food');
    expect(loaded.seedKey).toBe('TEST:P-1');
  });

  it('enforces folder-specific required fields', () => {
    const dir = writeFolder([product()]);
    expect(() => loadCatalogFolder(dir)).not.toThrow();
    expect(() => loadCatalogFolder(dir, { requiredFields: ['brand'] })).toThrow('missing required field "brand"');
  });

  it('rejects a SKU reused by another product or a variant', () => {
    expect(() => loadCatalogFolder(writeFolder([product(), product({ sourceId: 'P-2' })]))).toThrow(
      'duplicate SKU "SKU-1"'
    );
    const variants = [{ name: 'Small', sku: 'SKU-1', price: 100 }];
    expect(() => loadCatalogFolder(writeFolder([product({ variants })]))).toThrow('duplicate SKU "SKU-1"');
  });

  it('requires a name and SKU on every variant', () => {
    const variants = [{ sku: 'SKU-1-S', price: 100 }];
    expect(() => loadCatalogFolder(writeFolder([product({ variants })]))).toThrow('variant 1: missing required field "name"');
  });

  it('rejects images outside the images folder or missing on disk', () => {
    expect(() => loadCatalogFolder(writeFolder([product({ image: '../secret.jpg' })]))).toThrow('outside the images folder');
    expect(() => loadCatalogFolder(writeFolder([product({ image: 'images/missing.jpg' })]))).toThrow('image not found');
  });
});

describe('catalog data folders', () => {
  it('the clothing data loads', () => {
    expect(loadCatalogFolder(CLOTHING_DATA_DIR, { requiredFields: ['brand'] }).length).toBeGreaterThan(0);
  });

  it('the food data loads, every item is priced, and pizzas have Small and Large', () => {
    const products = loadCatalogFolder(FOOD_DATA_DIR);
    expect(products).toHaveLength(50);

    const unpriced = products.filter((p) =>
      p.variants ? p.variants.some((v) => !(v.price > 0)) : !(p.price > 0)
    );
    expect(unpriced.map((p) => p.sourceId)).toEqual([]);

    const pizzas = products.filter((p) => p.productType === 'Pizza');
    expect(pizzas).toHaveLength(11);
    pizzas.forEach((pizza) => {
      expect(pizza.variants.map((v) => v.name)).toEqual(['Small', 'Large']);
      expect(pizza.variants[0].price).toBeLessThan(pizza.variants[1].price);
    });
  });
});
