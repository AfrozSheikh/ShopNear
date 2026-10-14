import {
  THRESHOLDS,
  isCanonicalPath,
  validateProgrammaticPage,
  buildCatalogPages,
  summarize,
} from '../utils/programmaticSeo.js';

describe('isCanonicalPath', () => {
  test('accepts lowercase slug paths only', () => {
    expect(isCanonicalPath('/products/c/electronics')).toBe(true);
    expect(isCanonicalPath('/brands/samsung')).toBe(true);
    expect(isCanonicalPath('/')).toBe(true);
  });
  test('rejects case, trailing slashes, queries and traversal', () => {
    ['/Products/c/x', '/products/c/x/', '/products/c/x?sort=price', '/products/c/../admin', '/products//x', 'products/c/x', '/products/c/x y', '/a/b/c/d/e/f/g'].forEach((p) =>
      expect(isCanonicalPath(p)).toBe(false));
  });
});

describe('validateProgrammaticPage', () => {
  const t = THRESHOLDS.catalogCategory;
  test('index when enough products from enough shops', () => {
    expect(validateProgrammaticPage({ path: '/products/c/a', counts: { products: 12, shops: 3 }, threshold: t })).toEqual({ status: 'index', reasons: [] });
  });
  test('noindex when thin, with reasons', () => {
    const v = validateProgrammaticPage({ path: '/products/c/a', counts: { products: 3, shops: 1 }, threshold: t });
    expect(v.status).toBe('noindex');
    expect(v.reasons).toHaveLength(2);
  });
  test('skip when empty', () => {
    expect(validateProgrammaticPage({ path: '/products/c/a', counts: {}, threshold: t }).status).toBe('skip');
  });
  test('skip a second record claiming the same path', () => {
    const seen = new Set();
    validateProgrammaticPage({ path: '/brands/x', counts: { products: 9, shops: 2 } }, seen);
    expect(validateProgrammaticPage({ path: '/brands/x', counts: { products: 9, shops: 2 } }, seen).status).toBe('skip');
  });
  test('noindex when identical to its parent', () => {
    const v = validateProgrammaticPage({ path: '/products/c/a/b', counts: { products: 8, shops: 2 }, threshold: t, parentCounts: { products: 8 } });
    expect(v).toEqual({ status: 'noindex', reasons: ['same listings as its parent page'] });
  });
});

describe('buildCatalogPages', () => {
  const categories = [
    { _id: 'c1', name: 'Electronics', slug: 'electronics' },
    { _id: 'c2', name: 'Fashion', slug: 'fashion' },
    { _id: 'c3', name: 'Electronics (old)', slug: 'electronics' }, // duplicate slug
    { _id: 'c4', name: 'Hidden', slug: 'hidden', isActive: false },
  ];
  const subcategories = [
    { _id: 's1', name: 'Laptops', slug: 'laptops', categoryId: 'c1' },
    { _id: 's2', name: 'Phones', slug: 'phones', categoryId: 'c1' },
    { _id: 's3', name: 'Shirts', slug: 'shirts', categoryId: 'c2' },
    { _id: 's4', name: 'Orphan', slug: 'orphan', categoryId: 'gone' },
  ];
  const brands = [{ _id: 'b1', name: 'Acme', slug: 'acme' }, { _id: 'b2', name: 'Nobody', slug: 'nobody' }];
  const groups = [
    { categoryId: 'c1', subcategoryId: 's1', brandId: 'b1', products: 6, shopIds: ['x', 'y'], minPrice: 30000, maxPrice: 80000 },
    { categoryId: 'c1', subcategoryId: 's2', brandId: 'b1', products: 2, shopIds: ['x'], minPrice: 9000, maxPrice: 12000 },
    { categoryId: 'c2', subcategoryId: 's3', brandId: null, products: 7, shopIds: ['z'], minPrice: 400, maxPrice: 900 },
  ];
  const pages = buildCatalogPages({ categories, subcategories, brands, groups });
  const byPath = (p) => pages.find((x) => x.path === p && x.status !== 'skip') || pages.find((x) => x.path === p);

  test('category with 8 products from 2 shops is indexed, with a real price range', () => {
    const p = byPath('/products/c/electronics');
    expect(p).toMatchObject({ status: 'index', counts: { products: 8, shops: 2 }, priceRange: { min: 9000, max: 80000 } });
  });
  test('a single-shop category is noindex', () => {
    expect(byPath('/products/c/fashion').status).toBe('noindex');
  });
  test('duplicate slug is skipped, inactive category ignored', () => {
    expect(pages.filter((p) => p.path === '/products/c/electronics').map((p) => p.status)).toEqual(['index', 'skip']);
    expect(pages.some((p) => p.path === '/products/c/hidden')).toBe(false);
  });
  test('subcategories: indexed, thin, same-as-parent, orphan', () => {
    expect(byPath('/products/c/electronics/laptops').status).toBe('index');
    expect(byPath('/products/c/electronics/phones').status).toBe('noindex');
    expect(byPath('/products/c/fashion/shirts').reasons).toContain('same listings as its parent page');
    expect(pages.some((p) => p.slug === 'orphan')).toBe(false);
  });
  test('brands: only brands with listings get a page', () => {
    expect(byPath('/brands/acme')).toMatchObject({ status: 'index', counts: { products: 8, shops: 2 } });
    expect(byPath('/brands/nobody').status).toBe('skip');
  });
  test('summary counts per template', () => {
    const s = Object.fromEntries(summarize(pages).map((r) => [r.template, r]));
    expect(s.catalogCategory).toMatchObject({ potential: 3, index: 1, noindex: 1, skip: 1, duplicate: 1, valid: 2 });
    expect(s.brand).toMatchObject({ potential: 2, index: 1, skip: 1 });
  });
});
