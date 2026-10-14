import {
  slugify,
  normalizeState,
  normalizeCity,
  normalizeLocation,
  buildLocationIndex,
} from '../utils/locations.js';

const shop = (id, city, state, businessCategory = 'grocery', coords = null) => ({
  _id: id,
  address: { city, state },
  businessCategory,
  location: coords ? { type: 'Point', coordinates: coords } : undefined,
  updatedAt: new Date('2026-10-01'),
});

describe('slugify', () => {
  test('spaces, case, accents and symbols', () => {
    expect(slugify('New Delhi')).toBe('new-delhi');
    expect(slugify('  PUNE ')).toBe('pune');
    expect(slugify('Bhāgalpur')).toBe('bhagalpur');
    expect(slugify('Andaman & Nicobar Islands')).toBe('andaman-and-nicobar-islands');
    expect(slugify('<script>')).toBe('script');
  });
});

describe('normalizeState', () => {
  test('canonical names, case and former names', () => {
    expect(normalizeState('maharashtra')).toEqual({ name: 'Maharashtra', slug: 'maharashtra' });
    expect(normalizeState(' TAMIL  NADU ')).toEqual({ name: 'Tamil Nadu', slug: 'tamil-nadu' });
    expect(normalizeState('Orissa').name).toBe('Odisha');
    expect(normalizeState('NCT of Delhi').slug).toBe('delhi');
  });
  test('unknown values are rejected, not invented', () => {
    expect(normalizeState('Atlantis')).toBeNull();
    expect(normalizeState('')).toBeNull();
    expect(normalizeState(undefined)).toBeNull();
  });
});

describe('normalizeCity', () => {
  const mh = normalizeState('Maharashtra');
  const bihar = normalizeState('Bihar');
  const delhi = normalizeState('Delhi');

  test('case variants share one slug', () => {
    expect(normalizeCity('Pune', mh).slug).toBe('pune');
    expect(normalizeCity('pune', mh).slug).toBe('pune');
    expect(normalizeCity('PUNE', mh).slug).toBe('pune');
  });
  test('a trailing state name is dropped', () => {
    expect(normalizeCity('Pune, Maharashtra', mh).slug).toBe('pune');
    expect(normalizeCity('Pune Maharashtra', mh).slug).toBe('pune');
  });
  test('official renames apply only within their state', () => {
    expect(normalizeCity('Bombay', mh).name).toBe('Mumbai');
    expect(normalizeCity('Aurangabad', mh).slug).toBe('chhatrapati-sambhajinagar');
    expect(normalizeCity('Aurangabad', bihar).slug).toBe('aurangabad');
  });
  test('a city field that only repeats the state is unusable', () => {
    expect(normalizeCity('Maharashtra', mh)).toBeNull();
  });
  test('city-states keep their name', () => {
    expect(normalizeCity('Delhi', delhi).slug).toBe('delhi');
    expect(normalizeCity('New Delhi', delhi).slug).toBe('new-delhi');
  });
});

describe('normalizeLocation', () => {
  test('needs both a known state and a city', () => {
    expect(normalizeLocation({ city: 'Pune', state: 'Maharashtra' })).not.toBeNull();
    expect(normalizeLocation({ city: 'Pune', state: 'Atlantis' })).toBeNull();
    expect(normalizeLocation({ city: '', state: 'Maharashtra' })).toBeNull();
    expect(normalizeLocation(undefined)).toBeNull();
  });
});

describe('buildLocationIndex', () => {
  const shops = [
    shop('a', 'Pune', 'Maharashtra', 'grocery', [73.85, 18.52]),
    shop('b', 'pune', 'maharashtra', 'grocery', [73.86, 18.53]),
    shop('c', 'PUNE', 'Maharashtra', 'electronics', [73.84, 18.51]),
    shop('d', 'Bombay', 'Maharashtra', 'fashion', [72.88, 19.08]),
    shop('e', 'Mumbai', 'Maharashtra', 'fashion', [72.87, 19.07]),
    shop('f', 'Chennai', 'Tamil Nadu', 'restaurant', [80.27, 13.08]),
    shop('g', 'Nowhere', 'Atlantis', 'grocery'),
  ];
  const products = new Map([['a', 5], ['b', 2], ['c', 0], ['f', 3]]);
  const { states, unresolved, merged } = buildLocationIndex(shops, [], products);
  const mh = states.find((s) => s.slug === 'maharashtra');
  const pune = mh.cities.find((c) => c.slug === 'pune');
  const mumbai = mh.cities.find((c) => c.slug === 'mumbai');
  const tn = states.find((s) => s.slug === 'tamil-nadu');

  test('case variants and renamed cities merge into one page each', () => {
    expect(mh.cities.map((c) => c.slug).sort()).toEqual(['mumbai', 'pune']);
    expect(pune.shopCount).toBe(3);
    expect(pune.name).toBe('Pune');
    expect(mumbai.shopCount).toBe(2);
    expect(mumbai.name).toBe('Mumbai');
    expect(merged.map((m) => m.city).sort()).toEqual(['mumbai', 'pune']);
  });

  test('unknown states are reported, not turned into pages', () => {
    expect(states.map((s) => s.slug)).not.toContain('atlantis');
    expect(unresolved).toEqual([{ kind: 'shop', id: 'g', city: 'Nowhere', state: 'Atlantis' }]);
  });

  test('product counts come from the given per-shop counts', () => {
    expect(pune.productCount).toBe(7);
  });

  test('indexability follows the thresholds', () => {
    expect(pune.indexable).toBe(true);
    expect(tn.cities[0].indexable).toBe(false); // one shop: would repeat the shop page
    expect(mh.indexable).toBe(true); // two indexable cities
    expect(tn.indexable).toBe(false); // single city
  });

  test('category pages need 2+ shops and must differ from the city page', () => {
    const grocery = pune.categories.find((c) => c.value === 'grocery');
    const electronics = pune.categories.find((c) => c.value === 'electronics');
    expect(grocery).toMatchObject({ slug: 'grocery', shopCount: 2, hasPage: true });
    expect(electronics.hasPage).toBe(false); // only one shop
    expect(mumbai.categories[0].hasPage).toBe(false); // every Mumbai shop is fashion
  });

  test('nearby cities are by distance and exclude far ones', () => {
    expect(pune.nearby.map((n) => n.path)).toEqual(['/locations/maharashtra/mumbai']);
    expect(pune.nearby[0].km).toBeGreaterThan(100);
    expect(tn.cities[0].nearby).toEqual([]);
  });

  test('centroids are rounded, never a single shop position', () => {
    expect(pune.centroid).toEqual({ lat: 18.52, lng: 73.85 });
  });
});

describe('locationService sitemap entries', () => {
  test('lists only indexable pages and category pages that exist', async () => {
    const { default: locationService } = await import('../services/locationService.js');
    const fixture = buildLocationIndex([
      shop('a', 'Pune', 'Maharashtra', 'grocery', [73.85, 18.52]),
      shop('b', 'Pune', 'Maharashtra', 'grocery', [73.86, 18.53]),
      shop('c', 'Pune', 'Maharashtra', 'electronics', [73.84, 18.51]),
      shop('d', 'Mumbai', 'Maharashtra', 'fashion', [72.88, 19.08]),
      shop('f', 'Chennai', 'Tamil Nadu', 'restaurant', [80.27, 13.08]),
    ]);
    locationService.cache = { ...fixture, builtAt: Date.now() };
    const paths = (await locationService.getSitemapEntries()).map((e) => e.path);
    expect(paths).toEqual([
      '/locations',
      '/locations/maharashtra/pune',
      '/locations/maharashtra/pune/grocery',
    ]);
    // Mumbai (1 shop), Chennai (1 shop) and the single-city states stay out.
    locationService.cache = null;
  });
});
