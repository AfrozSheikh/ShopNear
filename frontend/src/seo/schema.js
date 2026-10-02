/**
 * Structured data (schema.org JSON-LD) for every page, from one place.
 *
 * Each page gets ONE graph: the site's Organization and WebSite, the page
 * itself (WebPage or a subtype), its breadcrumb trail when the page shows one,
 * and the entities the page is about — linked by stable @id values built from
 * canonical URLs (`<canonical url>#product`, `${SITE_URL}/#organization`).
 * Pages call pageSchema(); nothing else should assemble JSON-LD by hand.
 *
 * Rules every builder follows:
 *  - Only data the page actually shows, from the same objects the page renders
 *    (the server views and the app pages call these with the same API data).
 *  - Missing values are left out, never guessed or defaulted (compact()).
 *  - No GTINs (the catalogue has none); `sku`/`mpn` only when the value is one
 *    real code, not a list of codes.
 *  - Ratings only where the page shows a rating with its count, from customer
 *    ratings (shops and services). Products have no ratings in the data.
 *  - Offers carry the price the page displays and its current stock state.
 *
 * Which template uses which types: SCHEMA_TYPES below.
 */
import { SITE_URL, SITE_NAME, DEFAULT_IMAGE, DEFAULT_DESCRIPTION, STATIC_PAGES, canonicalUrl, clampDescription } from './config';
import { getVariantCombinations, lowestCombinationPrice } from '../utils/productOptions';
import { FAQS } from '../content/faqs';
import {
  productBreadcrumbs,
  productPageMeta,
  serviceBreadcrumbs,
  servicePageMeta,
  servicePrice,
  shopBreadcrumbs,
  shopPageMeta,
} from './entityMeta';

const API_BASE = (process.env.NEXT_PUBLIC_VITE_API_URL || process.env.VITE_API_URL)?.replace('/api/v1', '') || '';

/**
 * Structured data and og:image need an absolute, fetchable URL. Uploads stored
 * as base64 data URIs cannot be used, so they yield null.
 */
export const absoluteImageUrl = (url) => {
  if (!url || typeof url !== 'string') return null;
  if (url.startsWith('https://') || url.startsWith('http://')) return url;
  if (url.startsWith('data:') || url.startsWith('blob:') || !API_BASE.startsWith('http')) return null;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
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

// Text fields are stored HTML-escaped by the API's input sanitiser.
const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#x27;': "'", '&#39;': "'", '&#x2F;': '/', '&#47;': '/' };
const text = (value) => {
  if (value == null) return undefined;
  const clean = String(value).replace(/&(amp|lt|gt|quot|#x27|#39|#x2F|#47);/g, (m) => ENTITIES[m]).replace(/\s+/g, ' ').trim();
  return clean || undefined;
};

/** Drops undefined/null/empty values (and empty arrays/objects) at the top level. */
const compact = (obj) =>
  Object.fromEntries(
    Object.entries(obj).filter(([, v]) =>
      v !== undefined && v !== null && v !== ''
      && !(Array.isArray(v) && v.length === 0)
      && !(typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0))
  );

// ── Identifiers ──────────────────────────────────────────────────────────

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
/** Stable @id for something on the page at `path`: `<canonical url>#<kind>`. */
export const schemaId = (path, kind) => `${canonicalUrl(path)}#${kind}`;
const ref = (id) => ({ '@id': id });

// ── Template → types (the one mapping every page follows) ──────────────

export const SCHEMA_TYPES = {
  home: ['Organization', 'WebSite', 'WebPage'],
  static: ['WebPage | AboutPage | ContactPage'],
  faq: ['FAQPage'],
  shop: ['ItemPage', 'BreadcrumbList', 'LocalBusiness (Store subtype)'],
  product: ['ItemPage', 'BreadcrumbList', 'Product', 'Offer | AggregateOffer', 'Brand', 'LocalBusiness (seller)'],
  service: ['ItemPage', 'BreadcrumbList', 'Service', 'Offer', 'LocalBusiness (provider)'],
  category: ['CollectionPage', 'BreadcrumbList', 'ItemList'],
  location: ['CollectionPage', 'BreadcrumbList', 'ItemList'],
  comparison: ['WebPage', 'BreadcrumbList', 'ItemList'],
  research: ['WebPage', 'BreadcrumbList', 'Report', 'Dataset (the CSV download)'],
  researchIndex: ['CollectionPage', 'ItemList'],
  // search, account, cart, admin, 404 and every noindexed page: none.
};

// ── Site-wide entities ───────────────────────────────────────────────────

const organizationNode = () => ({
  '@type': 'Organization',
  '@id': ORGANIZATION_ID,
  name: SITE_NAME,
  url: SITE_URL,
  logo: { '@type': 'ImageObject', url: DEFAULT_IMAGE.url, width: DEFAULT_IMAGE.width, height: DEFAULT_IMAGE.height },
  description: DEFAULT_DESCRIPTION,
  // The support address published on the Contact page. No social profiles are
  // listed: the site links to none.
  email: 'support@buyntra.in',
  contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: 'support@buyntra.in', areaServed: 'IN' },
});

// /search reads ?q= (spa-pages/search/SearchResults), so the action is real.
const websiteNode = () => ({
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  name: SITE_NAME,
  url: SITE_URL,
  description: DEFAULT_DESCRIPTION,
  inLanguage: 'en-IN',
  publisher: ref(ORGANIZATION_ID),
  potentialAction: {
    '@type': 'SearchAction',
    target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/search?q={search_term_string}` },
    'query-input': 'required name=search_term_string',
  },
});

// ── Building blocks ──────────────────────────────────────────────────────

/** @param {Array<{name: string, path: string}>} crumbs  The visible trail, Home first. */
const breadcrumbNode = (crumbs, path) => ({
  '@type': 'BreadcrumbList',
  '@id': schemaId(path, 'breadcrumb'),
  itemListElement: crumbs.filter((c) => c?.name && c.path).map((crumb, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: text(crumb.name),
    item: canonicalUrl(crumb.path),
  })),
});

const postalAddress = (address) => {
  if (!address || typeof address !== 'object') return undefined;
  const result = compact({
    '@type': 'PostalAddress',
    streetAddress: text(address.street),
    addressLocality: text(address.city),
    addressRegion: text(address.state),
    postalCode: text(address.pincode),
    addressCountry: !address.country || address.country === 'India' ? 'IN' : text(address.country),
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
 * One specification per set of days sharing the same hours. Closed days and
 * days with incomplete hours are left out (schema.org: not listed = closed /
 * unknown). 00:00–23:59 is how 24-hour opening is written.
 */
const openingHours = (businessHours) => {
  if (!businessHours) return undefined;
  const byHours = new Map();
  for (const day of DAYS) {
    const h = businessHours[day];
    if (!h || h.closed || !HHMM.test(h.open || '') || !HHMM.test(h.close || '')) continue;
    const key = `${h.open}-${h.close}`;
    if (!byHours.has(key)) byHours.set(key, { opens: h.open, closes: h.close, days: [] });
    byHours.get(key).days.push(`https://schema.org/${day[0].toUpperCase()}${day.slice(1)}`);
  }
  const specs = [...byHours.values()].map(({ opens, closes, days }) => ({
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: days.length === 1 ? days[0] : days,
    opens,
    closes,
  }));
  return specs.length ? specs : undefined;
};

// Customer ratings, as the page shows them ("4.3 (12 reviews)"): only with a
// real count behind them.
const aggregateRating = (entity) => {
  const value = Number(entity?.rating);
  const count = Number(entity?.totalRatings);
  if (!(value > 0 && value <= 5) || !(Number.isInteger(count) && count > 0)) return undefined;
  return { '@type': 'AggregateRating', ratingValue: Number(value.toFixed(1)), ratingCount: count, bestRating: 5, worstRating: 1 };
};

// Shop business category → the most specific schema.org type that is exactly
// right; everything else is a plain Store.
const BUSINESS_TYPES = {
  grocery: 'GroceryStore',
  electronics: 'ElectronicsStore',
  mobile_accessories: 'MobilePhoneStore',
  fashion: 'ClothingStore',
  footwear: 'ShoeStore',
  pharmacy: 'Pharmacy',
  restaurant: 'Restaurant',
  bakery: 'Bakery',
  hardware: 'HardwareStore',
  furniture: 'FurnitureStore',
  jewellery: 'JewelryStore',
  salon: 'BeautySalon',
};

const shopPath = (shop) => `/shops/${shop._id}`;
export const businessId = (shop) => schemaId(shopPath(shop), 'business');

/**
 * A shop as a LocalBusiness. `full` adds what only the shop's own page shows
 * (description, phone, hours, coordinates, rating); other pages that mention
 * the shop (as seller or provider) carry its name, address and URL.
 */
const businessNode = (shop, { full = false } = {}) => compact({
  '@type': BUSINESS_TYPES[shop.businessCategory] || 'Store',
  '@id': businessId(shop),
  name: text(shop.name),
  url: canonicalUrl(shopPath(shop)),
  image: full ? entityImageUrls(shop) : undefined,
  address: postalAddress(shop.address),
  ...(full ? {
    description: text(shop.description),
    telephone: text(shop.contactNumber),
    geo: geoCoordinates(shop.location),
    openingHoursSpecification: openingHours(shop.businessHours),
    aggregateRating: aggregateRating(shop),
  } : {}),
});

// A single product code: letters/digits with - _ . / separators, no spaces or
// commas (the catalogue sometimes stores several variants' codes in one field).
const SINGLE_CODE = /^[A-Za-z0-9][A-Za-z0-9._/-]{1,63}$/;
const singleCode = (value) => {
  const v = text(value);
  return v && SINGLE_CODE.test(v) && !/\s/.test(v) ? v : undefined;
};

const specValue = (product, ...keys) => {
  const specs = Array.isArray(product?.meta?.specifications) ? product.meta.specifications : [];
  const wanted = keys.map((k) => k.toLowerCase());
  const hit = specs.find((s) => wanted.includes(String(s?.key || s?.label || '').toLowerCase()));
  return hit ? text(hit.value) : undefined;
};

/**
 * The product's brand as the page shows it: the catalogue brand (normalised,
 * one record per brand) when linked, otherwise the listing's own brand field or
 * its "brand" specification.
 */
export const productBrand = (product) =>
  text(product?.meta?.brandName) || text(product?.brand) || specValue(product, 'brand');

/**
 * Offer data exactly as the product page shows it before a customer picks an
 * option: the listing price, or "from" the lowest active combination price;
 * in stock when the listing is.
 */
export const productOffer = (product) => {
  const combinations = getVariantCombinations(product).filter((row) => row.isActive !== false && Number.isFinite(Number(row.price)));
  const availability = product.isInStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock';
  const prices = combinations.map((row) => Number(row.price)).filter((p) => p > 0);
  if (prices.length && new Set(prices).size > 1) {
    return {
      '@type': 'AggregateOffer',
      lowPrice: Math.min(...prices).toFixed(2),
      highPrice: Math.max(...prices).toFixed(2),
      offerCount: prices.length,
      priceCurrency: 'INR',
      availability,
    };
  }
  const price = Number(lowestCombinationPrice(product) ?? product.price);
  if (!(Number.isFinite(price) && price > 0)) return undefined;
  return { '@type': 'Offer', price: price.toFixed(2), priceCurrency: 'INR', availability };
};

const productNode = (product, shop) => {
  const url = canonicalUrl(`/products/${product._id}`);
  const offer = productOffer(product);
  const code = singleCode(product.sku);
  return compact({
    '@type': 'Product',
    '@id': `${url}#product`,
    name: text(product.name),
    description: text(product.description),
    image: entityImageUrls(product),
    sku: code,
    // The catalogue's "Model" is the manufacturer's model number.
    mpn: singleCode(specValue(product, 'model', 'model number', 'mpn')),
    brand: productBrand(product) ? { '@type': 'Brand', name: productBrand(product) } : undefined,
    category: text(product.meta?.catalogSubcategoryName || product.meta?.catalogCategoryName),
    url,
    offers: offer
      ? compact({ ...offer, url, seller: shop?._id ? ref(businessId(shop)) : undefined })
      : undefined,
  });
};

const serviceNode = (service, { price, shop } = {}) => {
  const url = canonicalUrl(`/services/${service._id}`);
  const amount = Number(price);
  return compact({
    '@type': 'Service',
    '@id': `${url}#service`,
    name: text(service.name),
    description: text(service.description),
    image: entityImageUrls(service),
    serviceType: text(service.categoryDetails?.name),
    url,
    // Shop-run services name the shop; a standalone provider is a private
    // person, whose name is not repeated here.
    provider: shop?._id ? ref(businessId(shop)) : undefined,
    aggregateRating: aggregateRating(service),
    offers: Number.isFinite(amount) && amount > 0
      ? { '@type': 'Offer', url, price: amount.toFixed(2), priceCurrency: 'INR' }
      : undefined,
  });
};

/**
 * ItemList of what a listing page shows, in display order — only the items
 * on the page (the first page of a paginated list), each by URL and name.
 */
const itemListNode = (items, { name, path, itemPath }) => ({
  '@type': 'ItemList',
  '@id': schemaId(path, 'itemlist'),
  name: text(name),
  numberOfItems: items.length,
  itemListElement: items.map((item, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    url: canonicalUrl(itemPath(item)),
    name: text(item.name),
  })),
});

// ── Composer ─────────────────────────────────────────────────────────────

/**
 * The structured data for one page, as a single @graph.
 *
 * @param {object}  opts
 * @param {string}  opts.path         canonical path of the page
 * @param {string}  opts.name         page name (the H1 / title without the brand)
 * @param {string}  [opts.description]
 * @param {string}  [opts.pageType]   WebPage subtype: 'WebPage' | 'ItemPage' | 'CollectionPage' | 'AboutPage' | 'ContactPage' | 'FAQPage'
 * @param {Array<{name, path}>} [opts.breadcrumbs]  only when the page shows this trail
 * @param {object}  [opts.product]    + opts.shop → Product (+ seller)
 * @param {object}  [opts.shop]       alone → the shop's own page
 * @param {object}  [opts.service]    + opts.servicePrice, opts.shop → Service (+ provider)
 * @param {{ items, itemPath? }} [opts.itemList]  what the listing shows
 * @param {Array<{q, a}>} [opts.faqs] questions and answers shown on the page
 * @param {string}  [opts.image]      main image URL
 * @param {boolean} [opts.home]       the home page (adds the Organization's full node)
 */
export const pageSchema = (opts) => {
  const { path, name, description, pageType = 'WebPage', breadcrumbs, product, shop, service, servicePrice, itemList, faqs, image, home = false } = opts;
  const url = canonicalUrl(path);
  const nodes = [organizationNode(), websiteNode()];
  let mainEntity;

  if (breadcrumbs?.length >= 2) nodes.push(breadcrumbNode(breadcrumbs, path));

  if (product) {
    const node = productNode(product, shop);
    nodes.push(node);
    mainEntity = node['@id'];
    if (shop?._id) nodes.push(businessNode(shop));
  } else if (service) {
    const node = serviceNode(service, { price: servicePrice, shop });
    nodes.push(node);
    mainEntity = node['@id'];
    if (shop?._id) nodes.push(businessNode(shop));
  } else if (shop) {
    const node = businessNode(shop, { full: true });
    nodes.push(node);
    mainEntity = node['@id'];
  } else if (itemList?.items?.length) {
    const node = itemListNode(itemList.items, {
      name,
      path,
      itemPath: itemList.itemPath || ((item) => `/products/${item._id}`),
    });
    nodes.push(node);
    mainEntity = node['@id'];
  }

  const questions = (faqs || []).filter((f) => text(f.q) && text(f.a)).map((f) => ({
    '@type': 'Question',
    name: text(f.q),
    acceptedAnswer: { '@type': 'Answer', text: text(f.a) },
  }));

  nodes.push(compact({
    '@type': questions.length ? 'FAQPage' : pageType,
    '@id': `${url}#webpage`,
    url,
    name: text(name),
    description: description ? clampDescription(text(description)) : undefined,
    inLanguage: 'en-IN',
    isPartOf: ref(WEBSITE_ID),
    about: home ? ref(ORGANIZATION_ID) : undefined,
    breadcrumb: breadcrumbs?.length >= 2 ? ref(schemaId(path, 'breadcrumb')) : undefined,
    mainEntity: questions.length ? questions : mainEntity ? ref(mainEntity) : undefined,
    primaryImageOfPage: image ? { '@type': 'ImageObject', url: image } : undefined,
  }));

  // One node per @id (a shop that is both the page and a seller appears once).
  const seen = new Set();
  const graph = nodes.filter((node) => {
    if (!node['@id']) return true;
    if (seen.has(node['@id'])) return false;
    seen.add(node['@id']);
    return true;
  });
  return { '@context': 'https://schema.org', '@graph': graph };
};

// ── Listing pages (called with the same data by the app and the server) ──

/** /shops/<id>: the shop as a LocalBusiness. */
export const shopPageSchema = (shop, categoryLabel) => {
  const meta = shopPageMeta(shop, categoryLabel);
  return pageSchema({
    path: `/shops/${shop._id}`,
    name: meta.title,
    description: meta.description,
    pageType: 'ItemPage',
    breadcrumbs: shopBreadcrumbs(shop),
    shop,
    image: entityImageUrls(shop)[0],
  });
};

/**
 * /products/<id>: the product with its offer from `shop`. `category` and
 * `subcategory` are the catalogue entries for its breadcrumb (null until known).
 */
export const productPageSchema = (product, shop, category, subcategory) => {
  const meta = productPageMeta(product, shop);
  return pageSchema({
    path: `/products/${product._id}`,
    name: meta.title,
    description: meta.description,
    pageType: 'ItemPage',
    breadcrumbs: productBreadcrumbs(product, category, subcategory).filter((c) => c.path),
    product,
    shop,
    image: entityImageUrls(product)[0],
  });
};

/** /services/<id>: the service, provided by its shop when it has one. */
export const servicePageSchema = (service, shop) => {
  const meta = servicePageMeta(service, shop);
  return pageSchema({
    path: `/services/${service._id}`,
    name: meta.title,
    description: meta.description,
    pageType: 'ItemPage',
    breadcrumbs: serviceBreadcrumbs(service),
    service,
    servicePrice: servicePrice(service),
    shop,
    image: entityImageUrls(service)[0],
  });
};

/**
 * /research/<slug>: the published report as a schema.org Report, and its
 * downloadable figures as a Dataset. Dates are the report's own: published
 * and modified (when the text or figures changed), and temporalCoverage is
 * the data period — never the publication date.
 */
export const researchPageSchema = (report, { csvUrl } = {}) => {
  const path = `/research/${report.slug}`;
  const url = canonicalUrl(path);
  const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : undefined);
  const coverage = report.dataStart && report.dataEnd
    ? (day(report.dataStart) === day(report.dataEnd) ? day(report.dataEnd) : `${day(report.dataStart)}/${day(report.dataEnd)}`)
    : undefined;
  const graph = pageSchema({
    path,
    name: text(report.title),
    description: text(report.summary),
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Research', path: '/research' },
      { name: text(report.title), path },
    ],
  });
  const reportNode = compact({
    '@type': 'Report',
    '@id': `${url}#report`,
    headline: text(report.title),
    description: text(report.summary),
    url,
    datePublished: report.datePublished,
    dateModified: report.dateModified,
    temporalCoverage: coverage,
    author: ref(ORGANIZATION_ID),
    publisher: ref(ORGANIZATION_ID),
    mainEntityOfPage: ref(`${url}#webpage`),
    inLanguage: 'en-IN',
    isBasedOn: csvUrl ? ref(`${url}#dataset`) : undefined,
  });
  const datasetNode = csvUrl ? compact({
    '@type': 'Dataset',
    '@id': `${url}#dataset`,
    name: `${text(report.title)} (data)`,
    description: text(report.summary) || text(report.question),
    url,
    temporalCoverage: coverage,
    creator: ref(ORGANIZATION_ID),
    isAccessibleForFree: true,
    distribution: { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: csvUrl },
  }) : null;
  graph['@graph'] = graph['@graph'].map((node) => (node['@id'] === `${url}#webpage` ? { ...node, mainEntity: ref(reportNode['@id']) } : node));
  graph['@graph'].push(reportNode, ...(datasetNode ? [datasetNode] : []));
  return graph;
};

// WebPage subtype for the static pages that have a more specific one.
export const STATIC_PAGE_TYPES = {
  '/about': 'AboutPage',
  '/contact': 'ContactPage',
  '/shops': 'CollectionPage',
  '/products': 'CollectionPage',
  '/services': 'CollectionPage',
};

/**
 * FAQ entries marked up on /faq: every question the page shows, except those
 * whose answer is flagged as unconfirmed (`reviewNote` in content/faqs.js) —
 * they stay on the page but are not promoted as answers until confirmed.
 */
export const faqSchemaItems = () => FAQS.filter((faq) => !faq.reviewNote);

/** The graph for a page listed in STATIC_PAGES (home included), or null. */
export const staticPageSchema = (path) => {
  const page = STATIC_PAGES[path];
  if (!page) return null;
  return pageSchema({
    path,
    name: page.title,
    description: page.description,
    pageType: STATIC_PAGE_TYPES[path],
    home: path === '/',
    faqs: path === '/faq' ? faqSchemaItems() : undefined,
  });
};

/**
 * JSON for a <script type="application/ld+json">. `<`, `>` and `&` are
 * escaped (and the two JS line separators), so text from listings can never
 * close the script element or start markup, whatever it contains.
 */
export const serializeJsonLd = (data) =>
  JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(new RegExp(String.fromCharCode(0x2028), 'g'), '\\u2028')
    .replace(new RegExp(String.fromCharCode(0x2029), 'g'), '\\u2029');
