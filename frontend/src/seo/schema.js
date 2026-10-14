/**
 * Schema.org JSON-LD builders — the one place structured data is made.
 *
 * Every value comes from data the page already shows; a missing value is
 * left out, never filled in. No ratings or reviews are emitted: shop ratings
 * have no review system behind them.
 *
 * Builders return graph nodes with stable @id values (canonical URL + #fragment)
 * so entities link to each other. <Seo jsonLd={[...]}> merges them into one
 * @graph, adds the Organization, WebSite and WebPage nodes, and only emits it
 * on indexable pages (see components/seo/Seo.jsx and seo/schemaValidate.js).
 *
 * This file must stay importable outside Vite (scripts/schema-audit.js), so it
 * reads import.meta.env defensively and imports no UI code.
 */
import { SITE_URL, SITE_NAME, DEFAULT_DESCRIPTION, DEFAULT_IMAGE, canonicalUrl } from './config.js';

// Read on use: in Node (link-preview function, audits) the env may be set
// after this module loads.
const apiBase = () => (
  import.meta.env?.VITE_API_URL
  || (typeof process !== 'undefined' ? process.env?.SCHEMA_API_URL || process.env?.PREVIEW_API_URL || process.env?.VITE_API_URL : '')
  || ''
).replace('/api/v1', '');

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

/** Stable node id for an entity on a page, e.g. nodeId('/shops/abc', 'business'). */
export const nodeId = (path, fragment) => `${canonicalUrl(path)}#${fragment}`;

/**
 * Structured data and og:image need an absolute, fetchable URL. Uploads stored
 * as base64 data URIs cannot be used, so they yield null.
 */
export const absoluteImageUrl = (url) => {
  if (!url || typeof url !== 'string') return null;
  if (url.startsWith('https://') || url.startsWith('http://')) return url;
  const base = apiBase();
  if (url.startsWith('data:') || url.startsWith('blob:') || !base.startsWith('http')) return null;
  return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
};

/** All usable absolute image URLs from an entity's `images[]` array. */
export const entityImageUrls = (entity) =>
  (Array.isArray(entity?.images) ? entity.images : [])
    .map((img) => absoluteImageUrl(typeof img === 'string' ? img : img?.url))
    .filter(Boolean);

/** An og:image object for the first usable image, or undefined for the default. */
export const ogImage = (entity, alt) => {
  const url = entityImageUrls(entity)[0];
  return url ? { url, alt } : undefined;
};

/** Drops undefined / null / '' / empty arrays, so no property is ever emitted empty. */
export const compact = (obj) =>
  Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0))
  );

const tidy = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : v);
const money = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n.toFixed(2) : null;
};

// ── Site-wide nodes ──────────────────────────────────────────────────────────
export const organizationSchema = () => ({
  '@type': 'Organization',
  '@id': ORGANIZATION_ID,
  name: SITE_NAME,
  url: SITE_URL,
  logo: DEFAULT_IMAGE.url,
  email: 'support@buyntra.in',
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'customer support',
    email: 'support@buyntra.in',
    areaServed: 'IN',
  },
});

// /search?q=… is a real, public results page (pages/search/SearchResults.jsx reads `q`).
export const websiteSchema = () => ({
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  name: SITE_NAME,
  url: SITE_URL,
  description: DEFAULT_DESCRIPTION,
  inLanguage: 'en-IN',
  publisher: { '@id': ORGANIZATION_ID },
  potentialAction: {
    '@type': 'SearchAction',
    target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/search?q={search_term_string}` },
    'query-input': 'required name=search_term_string',
  },
});

/**
 * The page itself. `type` is a WebPage subtype that matches the page:
 * ItemPage (one product/shop/service), CollectionPage (listings), AboutPage,
 * ContactPage, FAQPage. Added by <Seo>, which knows the title and description.
 */
export const webPageSchema = ({ path, type = 'WebPage', name, description, image, breadcrumbId, mainEntityId, extra = {} }) =>
  compact({
    '@type': type,
    '@id': nodeId(path, 'webpage'),
    url: canonicalUrl(path),
    name,
    description,
    inLanguage: 'en-IN',
    isPartOf: { '@id': WEBSITE_ID },
    primaryImageOfPage: image ? { '@type': 'ImageObject', url: image } : undefined,
    breadcrumb: breadcrumbId ? { '@id': breadcrumbId } : undefined,
    mainEntity: mainEntityId ? { '@id': mainEntityId } : undefined,
    ...extra,
  });

// ── Navigation and lists ─────────────────────────────────────────────────────
/**
 * Breadcrumbs from the same array the page shows (`{ name, to }`, Home first,
 * the current page last). Steps that point at filtered or search URLs are
 * left out, because their canonical URL is a different page. Returns null when
 * fewer than two steps remain.
 */
export const breadcrumbSchema = (items, pagePath) => {
  const steps = (items || []).filter((i) => i?.name);
  if (!steps.length) return null;
  const last = steps[steps.length - 1];
  const path = pagePath || last.path || last.to;
  const usable = steps
    .map((s, i) => ({ name: s.name, path: i === steps.length - 1 ? path : (s.path || s.to) }))
    .filter((s) => typeof s.path === 'string' && s.path.startsWith('/') && !s.path.includes('?'));
  if (usable.length < 2) return null;
  return {
    '@type': 'BreadcrumbList',
    '@id': nodeId(path, 'breadcrumb'),
    itemListElement: usable.map((s, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: tidy(s.name),
      item: canonicalUrl(s.path),
    })),
  };
};

/**
 * Pages shown on a listing (only the items visible on the first page).
 * @param {string} name
 * @param {Array<{name: string, path: string}>} items
 * @param {string} [pagePath]  the listing's own path, for a stable @id
 * @param {string} [key]       distinguishes several lists on one page
 */
export const itemListSchema = (name, items, pagePath, key = 'list') => {
  const list = (items || []).filter((i) => i?.name && i?.path);
  if (!list.length) return null;
  return compact({
    '@type': 'ItemList',
    '@id': pagePath ? nodeId(pagePath, key) : undefined,
    name,
    numberOfItems: list.length,
    itemListElement: list.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: tidy(item.name),
      url: canonicalUrl(item.path),
    })),
  });
};

// ── Shops ────────────────────────────────────────────────────────────────────
// Specific Schema.org types where the shop's category clearly is one; anything
// else stays a generic Store (selling goods) or LocalBusiness (services).
const BUSINESS_TYPES = {
  grocery: 'GroceryStore',
  vegetables_fruits: 'GroceryStore',
  dairy: 'GroceryStore',
  meat_seafood: 'GroceryStore',
  electronics: 'ElectronicsStore',
  mobile_accessories: 'MobilePhoneStore',
  fashion: 'ClothingStore',
  textile: 'ClothingStore',
  footwear: 'ShoeStore',
  pharmacy: 'Pharmacy',
  restaurant: 'Restaurant',
  bakery: 'Bakery',
  hardware: 'HardwareStore',
  furniture: 'FurnitureStore',
  jewellery: 'JewelryStore',
  salon: 'BeautySalon',
  personal_care: 'HealthAndBeautyBusiness',
  health_fitness: 'HealthAndBeautyBusiness',
};

export const businessType = (shop) =>
  BUSINESS_TYPES[shop?.businessCategory] || (shop?.businessType === 'service_center' ? 'LocalBusiness' : 'Store');

export const businessId = (shop) => nodeId(`/shops/${shop._id}`, 'business');

/** A short reference to a shop's business node, for Offer.seller / Service.provider. */
export const businessRef = (shop) =>
  shop?._id ? compact({ '@type': businessType(shop), '@id': businessId(shop), name: tidy(shop.name) }) : undefined;

const postalAddress = (address) => {
  if (!address || typeof address !== 'object') return undefined;
  const result = compact({
    '@type': 'PostalAddress',
    streetAddress: tidy(address.street),
    addressLocality: tidy(address.city),
    addressRegion: tidy(address.state),
    postalCode: tidy(address.pincode),
    addressCountry: address.country === 'India' || !address.country ? 'IN' : address.country,
  });
  return result.streetAddress || result.addressLocality ? result : undefined;
};

const geoCoordinates = (location) => {
  const coords = location?.coordinates;
  if (!Array.isArray(coords) || coords.length !== 2) return undefined;
  const [lng, lat] = coords.map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) return undefined;
  return { '@type': 'GeoCoordinates', latitude: lat, longitude: lng };
};

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Only days with a well-formed open/close pair are emitted; closed days and
 * days with missing hours are left out rather than guessed. Days with the same
 * hours are grouped, as Schema.org allows.
 */
export const openingHours = (businessHours) => {
  if (!businessHours) return undefined;
  const groups = new Map();
  DAYS.forEach((day) => {
    const h = businessHours[day];
    if (!h || h.closed || !HHMM.test(h.open || '') || !HHMM.test(h.close || '')) return;
    const key = `${h.open}-${h.close}`;
    if (!groups.has(key)) groups.set(key, { opens: h.open, closes: h.close, days: [] });
    groups.get(key).days.push(`https://schema.org/${day[0].toUpperCase()}${day.slice(1)}`);
  });
  const specs = [...groups.values()].map((g) => ({
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: g.days.length === 1 ? g.days[0] : g.days,
    opens: g.opens,
    closes: g.closes,
  }));
  return specs.length ? specs : undefined;
};

export const localBusinessSchema = (shop) =>
  compact({
    '@type': businessType(shop),
    '@id': businessId(shop),
    name: tidy(shop.name),
    description: tidy(shop.description),
    url: canonicalUrl(`/shops/${shop._id}`),
    image: entityImageUrls(shop),
    telephone: tidy(shop.contactNumber),
    address: postalAddress(shop.address),
    geo: geoCoordinates(shop.location),
    openingHoursSpecification: openingHours(shop.businessHours),
  });

// ── Products ─────────────────────────────────────────────────────────────────
/** A GTIN only when the barcode is 8/12/13/14 digits with a valid GS1 check digit. */
export const gtinProperty = (barcode) => {
  const digits = String(barcode || '').replace(/\s+/g, '');
  if (!/^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(digits)) return undefined;
  const body = digits.slice(0, -1).split('').reverse().map(Number);
  const sum = body.reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === Number(digits.at(-1)) ? { [`gtin${digits.length}`]: digits } : undefined;
};

const IN_STOCK = 'https://schema.org/InStock';
const OUT_OF_STOCK = 'https://schema.org/OutOfStock';

/**
 * Product + its offer from the selling shop. The price matches what the page
 * shows before a customer picks options: one price, or — when sizes/colours
 * are priced differently — an AggregateOffer from the lowest to the highest
 * active combination price ("From ₹X" on the page). Combinations are not
 * emitted as separate products: they share one page and one URL.
 */
/**
 * Active variant prices, lowest and highest. Shared with the meta description
 * (seo/metadata.js) so both state the same price.
 */
export const productPrices = (product) => {
  const combos = (Array.isArray(product?.variantCombinations) ? product.variantCombinations : [])
    .filter((r) => r && r.isActive !== false && Number.isFinite(Number(r.price)) && Number(r.price) > 0);
  const prices = combos.map((r) => Number(r.price));
  return {
    combos,
    low: prices.length ? Math.min(...prices) : null,
    high: prices.length ? Math.max(...prices) : null,
  };
};

export const productSchema = (product, shop) => {
  const path = `/products/${product._id}`;
  const url = canonicalUrl(path);
  const { combos, low, high } = productPrices(product);
  const seller = businessRef(shop);
  const availability = product.isInStock ? IN_STOCK : OUT_OF_STOCK;

  let offers;
  if (low !== null && high !== low) {
    offers = compact({
      '@type': 'AggregateOffer',
      url,
      priceCurrency: 'INR',
      lowPrice: money(low),
      highPrice: money(high),
      offerCount: combos.length,
      availability: combos.some((r) => Number(r.availableQuantity) > 0) || product.isInStock ? IN_STOCK : OUT_OF_STOCK,
      itemCondition: 'https://schema.org/NewCondition',
      seller,
    });
  } else {
    const price = money(low ?? product.price);
    offers = price ? compact({
      '@type': 'Offer',
      url,
      price,
      priceCurrency: 'INR',
      availability,
      itemCondition: 'https://schema.org/NewCondition',
      seller,
    }) : undefined;
  }

  const brandName = tidy(product.brand || product.meta?.brandName);
  return compact({
    '@type': 'Product',
    '@id': nodeId(path, 'product'),
    name: tidy(product.name),
    description: tidy(product.description),
    image: entityImageUrls(product),
    sku: tidy(product.sku),
    ...gtinProperty(product.barcode),
    brand: brandName ? { '@type': 'Brand', name: brandName } : undefined,
    category: tidy(product.meta?.catalogSubcategoryName || product.meta?.catalogCategoryName),
    url,
    offers,
  });
};

// ── Services ─────────────────────────────────────────────────────────────────
/**
 * A bookable service. `provider` is the shop's business node when the service
 * belongs to a shop, or the named independent provider shown on the page.
 */
export const serviceSchema = (service, { price, shop, providerName, city } = {}) => {
  const path = `/services/${service._id}`;
  const url = canonicalUrl(path);
  const amount = money(price);
  return compact({
    '@type': 'Service',
    '@id': nodeId(path, 'service'),
    name: tidy(service.name),
    description: tidy(service.description),
    image: entityImageUrls(service),
    serviceType: tidy(service.categoryDetails?.name),
    url,
    provider: shop?._id ? businessRef(shop) : (providerName ? { '@type': 'Person', name: tidy(providerName) } : undefined),
    areaServed: city ? { '@type': 'City', name: tidy(city) } : undefined,
    offers: amount ? { '@type': 'Offer', url, price: amount, priceCurrency: 'INR' } : undefined,
  });
};

// ── FAQ ──────────────────────────────────────────────────────────────────────
/** Question nodes for an FAQPage, from Q&As that the page shows. */
export const faqQuestions = (faqs) =>
  (faqs || [])
    .filter((f) => f?.q && f?.a)
    .map((f) => ({
      '@type': 'Question',
      name: tidy(f.q),
      acceptedAnswer: { '@type': 'Answer', text: tidy(f.a) },
    }));

// ── Research ─────────────────────────────────────────────────────────────────
/**
 * A published research report: an Article (the page's text) about a Dataset
 * (the aggregated tables, downloadable as CSV). The Article carries the
 * publication dates; the Dataset's temporalCoverage carries the data period,
 * so the markup never makes the data look newer than it is.
 *
 * @param {object} report    public report summary (bd researchService.getPublished)
 * @param {object} snapshot  the published snapshot shown on the page
 * @param {string} csvUrl    absolute URL of the CSV download
 */
export const researchSchemas = ({ report, snapshot, csvUrl }) => {
  const path = report.path;
  const url = canonicalUrl(path);
  const datasetId = nodeId(path, 'dataset');
  const variables = [...new Set((snapshot.result?.tables || [])
    .flatMap((t) => (t.rows.length ? t.columns : []).filter((c) => c.key !== 'label').map((c) => c.label)))];
  const place = report.scope?.cityName
    ? { '@type': 'City', name: `${report.scope.cityName}, ${report.scope.stateName}` }
    : { '@type': 'Country', name: 'India' };
  const iso = (d) => (d ? new Date(d).toISOString() : undefined);

  const article = compact({
    '@type': 'Article',
    '@id': nodeId(path, 'article'),
    headline: tidy(report.title),
    description: tidy(report.summary),
    url,
    inLanguage: 'en-IN',
    datePublished: iso(report.datePublished),
    dateModified: iso(report.dateModified),
    author: { '@id': ORGANIZATION_ID },
    publisher: { '@id': ORGANIZATION_ID },
    about: { '@id': datasetId },
    isAccessibleForFree: true,
  });
  const dataset = compact({
    '@type': 'Dataset',
    '@id': datasetId,
    name: tidy(report.title),
    description: tidy([report.summary, snapshot.result?.methodology?.summary].filter(Boolean).join(' ')),
    url,
    creator: { '@id': ORGANIZATION_ID },
    publisher: { '@id': ORGANIZATION_ID },
    temporalCoverage: snapshot.period ? `${snapshot.period.start}/${snapshot.period.end}` : snapshot.asOf,
    spatialCoverage: place,
    variableMeasured: variables,
    measurementTechnique: tidy(snapshot.result?.methodology?.summary),
    version: String(snapshot.version),
    datePublished: iso(report.datePublished),
    dateModified: iso(report.dateModified),
    isAccessibleForFree: true,
    distribution: csvUrl ? [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: csvUrl }] : undefined,
  });
  return [article, dataset];
};

// ── Page graph ───────────────────────────────────────────────────────────────
const MAIN_ENTITY_FRAGMENTS = ['product', 'business', 'service', 'article'];

/**
 * One @graph for a page: the site-wide Organization and WebSite, the WebPage
 * (typed by `pageType`), and the page's own nodes — de-duplicated by @id, with
 * empty entries dropped. The WebPage links its breadcrumb and, when the page is
 * about one product/shop/service, that entity as mainEntity.
 *
 * @param {object} page
 * @param {string} page.path        canonical path
 * @param {string} [page.pageType]  WebPage subtype
 * @param {string} page.title       the page's <title>
 * @param {string} page.description the page's meta description
 * @param {string} [page.image]     absolute image URL shown on the page
 * @param {object} [page.extra]     extra WebPage properties (e.g. FAQPage mainEntity)
 * @param {object[]} [page.nodes]   nodes from the builders above
 */
export const buildPageGraph = ({ path, pageType, title, description, image, extra, nodes = [] }) => {
  const url = canonicalUrl(path);
  const own = [].concat(nodes).flat().filter((n) => n && typeof n === 'object' && n['@type']);
  // Builders return plain nodes; anything passed with its own @context is unwrapped.
  const unwrapped = own.flatMap((n) => (n['@graph'] ? n['@graph'] : [n])).map(({ '@context': _ctx, ...rest }) => rest);

  const breadcrumb = unwrapped.find((n) => n['@type'] === 'BreadcrumbList');
  const main = unwrapped.find((n) => MAIN_ENTITY_FRAGMENTS.some((f) => n['@id'] === `${url}#${f}`));
  const type = pageType || (main ? 'ItemPage' : 'WebPage');

  const seen = new Set();
  const graph = [organizationSchema(), websiteSchema(), webPageSchema({
    path, type, name: title, description, image,
    breadcrumbId: breadcrumb?.['@id'], mainEntityId: main?.['@id'], extra,
  }), ...unwrapped].filter((n) => {
    const key = n['@id'] || JSON.stringify(n);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return { '@context': 'https://schema.org', '@graph': graph };
};
