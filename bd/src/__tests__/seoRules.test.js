import {
  CATEGORY_RULES,
  categoryIndexable,
  isCanonicalPath,
  validateProgrammaticPage,
} from '../utils/seoRules.js';
import { canonicalPlace, locationSlug } from '../utils/locationNames.js';

describe('categoryIndexable', () => {
  const min = CATEGORY_RULES.minProductsToIndex;

  it('needs enough products', () => {
    expect(categoryIndexable({ productCount: min })).toBe(true);
    expect(categoryIndexable({ productCount: min - 1 })).toBe(false);
    expect(categoryIndexable({})).toBe(false);
  });

  it('does not index a subcategory that is just its parent list', () => {
    expect(categoryIndexable({ productCount: 7, parentProductCount: 7 })).toBe(false);
    expect(categoryIndexable({ productCount: 7, parentProductCount: 19 })).toBe(true);
  });
});

describe('isCanonicalPath', () => {
  it('accepts clean slug and id paths', () => {
    expect(isCanonicalPath('/')).toBe(true);
    expect(isCanonicalPath('/locations/maharashtra/chhatrapati-sambhajinagar/fashion')).toBe(true);
    expect(isCanonicalPath('/products/c/electricals/ceiling-fans')).toBe(true);
    expect(isCanonicalPath('/shops/6ab370e8368d9047bd9107d4')).toBe(true);
    // Non-Latin slugs are percent-encoded (upper-case hex) in paths.
    expect(isCanonicalPath(`/locations/maharashtra/${encodeURIComponent('पुणे')}`)).toBe(true);
  });

  it('rejects query strings, trailing slashes, case variants and junk', () => {
    expect(isCanonicalPath('/locations/maharashtra?page=2')).toBe(false);
    expect(isCanonicalPath('/locations/maharashtra/')).toBe(false);
    expect(isCanonicalPath('/locations/Maharashtra')).toBe(false);
    expect(isCanonicalPath('/locations//pune')).toBe(false);
    expect(isCanonicalPath('/products/c/a_b')).toBe(false);
    expect(isCanonicalPath('/products/c/%E0%A4')).toBe(false);
    expect(isCanonicalPath('locations')).toBe(false);
    expect(isCanonicalPath(null)).toBe(false);
  });
});

describe('validateProgrammaticPage', () => {
  const page = (overrides) => ({
    template: 'location-city',
    path: '/locations/maharashtra/pune',
    counts: { shops: 3 },
    meetsThreshold: true,
    parentPath: '/locations/maharashtra',
    ...overrides,
  });
  const known = new Set(['/locations/maharashtra']);

  it('indexes a page with content, a threshold met and a parent', () => {
    expect(validateProgrammaticPage(page(), known)).toEqual({ status: 'index', reasons: [] });
  });

  it('skips a page with nothing listed', () => {
    expect(validateProgrammaticPage(page({ counts: { shops: 0, services: 0 } }), known).status).toBe('skip');
  });

  it('noindexes thin pages, duplicates and orphans, saying why', () => {
    expect(validateProgrammaticPage(page({ meetsThreshold: false, thresholdRule: '2+ businesses' }), known))
      .toEqual({ status: 'noindex', reasons: ['below threshold (2+ businesses)'] });
    expect(validateProgrammaticPage(page({ duplicateOf: '/locations/maharashtra/pune' }), known).status).toBe('noindex');
    expect(validateProgrammaticPage(page(), new Set()).reasons[0]).toMatch(/no parent page/);
  });

  it('marks malformed candidates invalid', () => {
    expect(validateProgrammaticPage(page({ path: '/locations/Pune' }), known).status).toBe('invalid');
    expect(validateProgrammaticPage({ path: '/x' }).status).toBe('invalid');
  });
});

describe('location spellings', () => {
  it('puts every spelling of Chhatrapati Sambhajinagar on one page', () => {
    const slugs = ['Chh Sambhajinagar', 'chh sambajinagar', 'Aurangabad', 'Chhatrapati Sambhajinagar', 'sambhajinagar']
      .map((city) => locationSlug(canonicalPlace('Maharashtra', city).city));
    expect(new Set(slugs)).toEqual(new Set(['chhatrapati-sambhajinagar']));
  });

  it('leaves the Bihar Aurangabad alone', () => {
    expect(canonicalPlace('Bihar', 'Aurangabad').city).toBe('Aurangabad');
  });
});
