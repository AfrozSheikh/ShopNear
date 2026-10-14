/**
 * Location normalisation for the public location pages.
 *
 * Shops (and standalone services) already store a free-text city and state.
 * This turns those values into one canonical State → City hierarchy so that
 * "Pune", "pune", "PUNE" and "Pune, Maharashtra" all land on the same page,
 * and renamed cities ("Bangalore" → "Bengaluru") are not split in two.
 *
 * Only places that appear in approved listings become pages; nothing here
 * creates a location on its own.
 */

/** URL-safe slug: "New Delhi" → "new-delhi", "Bhāgalpur" → "bhagalpur". */
export const slugify = (value = '') =>
  String(value)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

/** Comparison key for raw text: case, accents, punctuation and spacing ignored. */
export const locationKey = (value = '') => slugify(value).replace(/-/g, ' ');

const titleCase = (value) =>
  value.replace(/\S+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());

const tidy = (value) => String(value || '').replace(/\s+/g, ' ').trim();

// The 28 states and 8 union territories (Government of India), with former
// official names that addresses still use.
const STATES = [
  ['Andhra Pradesh'], ['Arunachal Pradesh'], ['Assam'], ['Bihar'], ['Chhattisgarh', 'Chattisgarh'],
  ['Goa'], ['Gujarat'], ['Haryana'], ['Himachal Pradesh'], ['Jharkhand'], ['Karnataka'],
  ['Kerala'], ['Madhya Pradesh'], ['Maharashtra'], ['Manipur'], ['Meghalaya'], ['Mizoram'],
  ['Nagaland'], ['Odisha', 'Orissa'], ['Punjab'], ['Rajasthan'], ['Sikkim'], ['Tamil Nadu'],
  ['Telangana'], ['Tripura'], ['Uttar Pradesh'], ['Uttarakhand', 'Uttaranchal'], ['West Bengal'],
  ['Andaman and Nicobar Islands', 'Andaman & Nicobar Islands', 'Andaman and Nicobar'],
  ['Chandigarh'],
  ['Dadra and Nagar Haveli and Daman and Diu', 'Dadra and Nagar Haveli', 'Daman and Diu'],
  ['Delhi', 'New Delhi', 'NCT of Delhi', 'National Capital Territory of Delhi'],
  ['Jammu and Kashmir', 'Jammu & Kashmir'], ['Ladakh'], ['Lakshadweep'],
  ['Puducherry', 'Pondicherry'],
];

const STATE_BY_KEY = new Map();
for (const [name, ...aliases] of STATES) {
  const state = { name, slug: slugify(name) };
  for (const alias of [name, ...aliases]) STATE_BY_KEY.set(locationKey(alias), state);
}

/** Canonical state for a raw value, or null when it is not an Indian state/UT. */
export const normalizeState = (raw) => STATE_BY_KEY.get(locationKey(raw)) || null;

// Official renames, scoped to their state so a same-named city elsewhere
// (e.g. Aurangabad in Bihar) is left alone. Keys are locationKey() values.
const CITY_RENAMES = {
  maharashtra: {
    bombay: 'Mumbai',
    poona: 'Pune',
    aurangabad: 'Chhatrapati Sambhajinagar',
    'sambhajinagar': 'Chhatrapati Sambhajinagar',
    ahmednagar: 'Ahilyanagar',
    ahmadnagar: 'Ahilyanagar',
    osmanabad: 'Dharashiv',
  },
  karnataka: { bangalore: 'Bengaluru', mysore: 'Mysuru', mangalore: 'Mangaluru', belgaum: 'Belagavi' },
  'west-bengal': { calcutta: 'Kolkata' },
  'tamil-nadu': { madras: 'Chennai' },
  haryana: { gurgaon: 'Gurugram' },
  kerala: { trivandrum: 'Thiruvananthapuram', cochin: 'Kochi' },
  gujarat: { baroda: 'Vadodara' },
  'uttar-pradesh': { allahabad: 'Prayagraj' },
  delhi: { 'new delhi': 'New Delhi' },
};

/**
 * Canonical city for a raw value within a state. Drops a trailing state name
 * ("Pune, Maharashtra", "Pune Maharashtra") and applies official renames.
 * Returns null for an empty or state-only value.
 */
// Union territories whose capital shares the territory's name.
const CITY_STATES = new Set(['delhi', 'chandigarh', 'puducherry']);

export const normalizeCity = (raw, state) => {
  let value = tidy(raw);
  if (!value) return null;
  if (state) {
    const wholeKey = locationKey(value);
    if (STATE_BY_KEY.get(wholeKey)?.slug === state.slug) {
      // The city field just repeats the state ("Maharashtra") — unusable,
      // except where city and territory share a name ("Delhi", "New Delhi").
      if (!CITY_STATES.has(state.slug)) return null;
    } else {
      const stateKeys = [...STATE_BY_KEY.entries()].filter(([, s]) => s.slug === state.slug).map(([k]) => k);
      for (const stateKey of stateKeys) {
        if (wholeKey.endsWith(` ${stateKey}`)) {
          // Cut the same number of words off the raw value ("Pune, Maharashtra").
          const words = stateKey.split(' ').length;
          const parts = value.split(/[\s,]+/);
          value = parts.slice(0, parts.length - words).join(' ');
          break;
        }
      }
    }
  }
  const key = locationKey(value);
  if (!key) return null;
  const renamed = state && CITY_RENAMES[state.slug]?.[key];
  const name = renamed || value;
  return { key: locationKey(name), slug: slugify(name), name: renamed ? renamed : name, rawKey: key };
};

/** State and city for an address-like { city, state }, or null if either is unusable. */
export const normalizeLocation = (address = {}) => {
  const state = normalizeState(address.state);
  if (!state) return null;
  const city = normalizeCity(address.city, state);
  if (!city) return null;
  return { state, city };
};

export const categorySlug = (value) => slugify(value);

// ── Thresholds ───────────────────────────────────────────────────────────────
// A city with a single listing would only repeat that listing's own page, so
// its location page exists for navigation but is not indexed.
export const MIN_LISTINGS_TO_INDEX_CITY = 2;
// A category page needs at least this many shops of that category in the city,
// and must not simply repeat the city page (every shop in the same category).
export const MIN_SHOPS_FOR_CATEGORY_PAGE = 2;

const haversineKm = (a, b) => {
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
};
export const NEARBY_RADIUS_KM = 150;

/**
 * Builds the location index from listings that are already public.
 *
 * @param {Array<{_id, address, businessCategory, location, updatedAt}>} shops   approved, active shops
 * @param {Array<{_id, address, updatedAt}>} services   approved standalone services (no shop)
 * @param {Map<string, number>} productCountByShop   public product count per shop id
 * @returns {{ states: object[], unresolved: object[], merged: object[] }}
 */
export const buildLocationIndex = (shops = [], services = [], productCountByShop = new Map()) => {
  const states = new Map(); // slug -> state entry
  const unresolved = [];
  const spellings = new Map(); // `${state}/${city}` -> Map(raw spelling -> count)

  const cityEntry = (loc) => {
    if (!states.has(loc.state.slug)) {
      states.set(loc.state.slug, { slug: loc.state.slug, name: loc.state.name, cities: new Map() });
    }
    const state = states.get(loc.state.slug);
    if (!state.cities.has(loc.city.slug)) {
      state.cities.set(loc.city.slug, {
        slug: loc.city.slug,
        name: loc.city.name,
        keys: new Set(),
        shopIds: [],
        serviceIds: [],
        categories: new Map(),
        productCount: 0,
        coords: [],
        lastmod: null,
      });
    }
    return state.cities.get(loc.city.slug);
  };

  const add = (item, kind) => {
    const loc = normalizeLocation(item.address);
    if (!loc) {
      unresolved.push({ kind, id: String(item._id), city: item.address?.city || '', state: item.address?.state || '' });
      return;
    }
    const city = cityEntry(loc);
    city.keys.add(loc.city.rawKey);
    city.keys.add(loc.city.key);
    const spellingKey = `${loc.state.slug}/${loc.city.slug}`;
    if (!spellings.has(spellingKey)) spellings.set(spellingKey, new Map());
    const raw = tidy(item.address.city);
    spellings.get(spellingKey).set(raw, (spellings.get(spellingKey).get(raw) || 0) + 1);
    if (item.updatedAt && (!city.lastmod || item.updatedAt > city.lastmod)) city.lastmod = item.updatedAt;

    if (kind === 'shop') {
      city.shopIds.push(String(item._id));
      city.productCount += productCountByShop.get(String(item._id)) || 0;
      if (item.businessCategory) {
        const cat = city.categories.get(item.businessCategory) || { value: item.businessCategory, slug: categorySlug(item.businessCategory), shopIds: [] };
        cat.shopIds.push(String(item._id));
        city.categories.set(item.businessCategory, cat);
      }
    } else {
      city.serviceIds.push(String(item._id));
    }
    const [lng, lat] = item.location?.coordinates || [];
    if (Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0)) city.coords.push({ lat, lng });
  };

  shops.forEach((s) => add(s, 'shop'));
  services.forEach((s) => add(s, 'service'));

  // Display name: the official name for a renamed city, otherwise the most
  // used spelling (title-cased when everyone typed it in one case).
  const merged = [];
  for (const state of states.values()) {
    for (const city of state.cities.values()) {
      const counts = spellings.get(`${state.slug}/${city.slug}`);
      const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      const top = ranked[0][0];
      const official = Object.values(CITY_RENAMES[state.slug] || {}).find((n) => slugify(n) === city.slug);
      const spelled = normalizeCity(top, { slug: state.slug }).name;
      city.name = official || (spelled === spelled.toLowerCase() || spelled === spelled.toUpperCase() ? titleCase(spelled) : spelled);
      if (counts.size > 1) merged.push({ state: state.slug, city: city.slug, spellings: ranked.map(([s, n]) => `${s} (${n})`) });
    }
  }

  // Finalise: counts, indexability, category pages, centroids, nearby cities.
  const result = [];
  for (const state of states.values()) {
    const cities = [...state.cities.values()].map((c) => {
      const shopCount = c.shopIds.length;
      const listingCount = shopCount + c.serviceIds.length;
      const categories = [...c.categories.values()]
        .map((cat) => ({
          value: cat.value,
          slug: cat.slug,
          shopCount: cat.shopIds.length,
          shopIds: cat.shopIds,
          hasPage: cat.shopIds.length >= MIN_SHOPS_FOR_CATEGORY_PAGE && cat.shopIds.length < shopCount,
        }))
        .sort((a, b) => b.shopCount - a.shopCount || a.value.localeCompare(b.value));
      const centroid = c.coords.length
        ? {
            // Rounded to ~1 km: an area marker, not any one shop's position.
            lat: Math.round((c.coords.reduce((s, p) => s + p.lat, 0) / c.coords.length) * 100) / 100,
            lng: Math.round((c.coords.reduce((s, p) => s + p.lng, 0) / c.coords.length) * 100) / 100,
          }
        : null;
      return {
        slug: c.slug,
        name: c.name,
        path: `/locations/${state.slug}/${c.slug}`,
        keys: [...c.keys],
        shopIds: c.shopIds,
        serviceIds: c.serviceIds,
        shopCount,
        serviceCount: c.serviceIds.length,
        productCount: c.productCount,
        listingCount,
        indexable: listingCount >= MIN_LISTINGS_TO_INDEX_CITY,
        categories,
        centroid,
        lastmod: c.lastmod,
      };
    });
    cities.sort((a, b) => b.listingCount - a.listingCount || a.name.localeCompare(b.name));
    const indexableCities = cities.filter((c) => c.indexable).length;
    result.push({
      slug: state.slug,
      name: state.name,
      path: `/locations/${state.slug}`,
      cities,
      shopCount: cities.reduce((s, c) => s + c.shopCount, 0),
      serviceCount: cities.reduce((s, c) => s + c.serviceCount, 0),
      productCount: cities.reduce((s, c) => s + c.productCount, 0),
      // A state with a single city would repeat that city's page.
      indexable: indexableCities >= 2,
      lastmod: cities.reduce((m, c) => (c.lastmod && (!m || c.lastmod > m) ? c.lastmod : m), null),
    });
  }
  result.sort((a, b) => b.shopCount + b.serviceCount - (a.shopCount + a.serviceCount) || a.name.localeCompare(b.name));

  // Nearby: other cities with pages whose listings centre lies within range.
  const allCities = result.flatMap((s) => s.cities.map((c) => ({ ...c, stateSlug: s.slug, stateName: s.name })));
  for (const state of result) {
    for (const city of state.cities) {
      city.nearby = city.centroid
        ? allCities
            .filter((o) => o.path !== city.path && o.centroid)
            .map((o) => ({ name: o.name, stateName: o.stateName, path: o.path, km: Math.round(haversineKm(city.centroid, o.centroid)) }))
            .filter((o) => o.km <= NEARBY_RADIUS_KM)
            .sort((a, b) => a.km - b.km)
            .slice(0, 6)
        : [];
    }
  }

  return { states: result, unresolved, merged };
};
