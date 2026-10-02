/**
 * JSON-LD builders. Every field comes from real data already on the page —
 * nothing is filled in when the source value is missing, and no ratings or
 * reviews are emitted (shop ratings are self-hosted, which Google does not
 * accept for review snippets).
 */
import { SITE_URL, SITE_NAME, DEFAULT_IMAGE, canonicalUrl } from './config';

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

const compact = (obj) =>
  Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0))
  );

export const organizationSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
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

export const websiteSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  name: SITE_NAME,
  url: SITE_URL,
  publisher: { '@id': `${SITE_URL}/#organization` },
});

/** @param {Array<{name: string, path: string}>} items  Ordered from Home down. */
export const breadcrumbSchema = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: item.name,
    item: canonicalUrl(item.path),
  })),
});

const postalAddress = (address) => {
  if (!address || typeof address !== 'object') return undefined;
  const result = compact({
    '@type': 'PostalAddress',
    streetAddress: address.street,
    addressLocality: address.city,
    addressRegion: address.state,
    postalCode: address.pincode,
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

// Only days with a well-formed open/close pair are emitted; a day with missing
// hours is left out rather than guessed.
const openingHours = (businessHours) => {
  if (!businessHours) return undefined;
  const specs = DAYS.flatMap((day) => {
    const h = businessHours[day];
    if (!h || h.closed || !HHMM.test(h.open || '') || !HHMM.test(h.close || '')) return [];
    return [{
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: `https://schema.org/${day[0].toUpperCase()}${day.slice(1)}`,
      opens: h.open,
      closes: h.close,
    }];
  });
  return specs.length ? specs : undefined;
};

export const localBusinessSchema = (shop) =>
  compact({
    '@context': 'https://schema.org',
    '@type': 'Store',
    '@id': `${canonicalUrl(`/shops/${shop._id}`)}#store`,
    name: shop.name,
    description: shop.description,
    url: canonicalUrl(`/shops/${shop._id}`),
    image: entityImageUrls(shop),
    telephone: shop.contactNumber,
    address: postalAddress(shop.address),
    geo: geoCoordinates(shop.location),
    openingHoursSpecification: openingHours(shop.businessHours),
  });

export const productSchema = (product, shop) => {
  const url = canonicalUrl(`/products/${product._id}`);
  const price = Number(product.price);
  return compact({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: entityImageUrls(product),
    sku: product.sku,
    brand: product.brand ? { '@type': 'Brand', name: product.brand } : undefined,
    url,
    offers: Number.isFinite(price) && price > 0
      ? compact({
          '@type': 'Offer',
          url,
          price: price.toFixed(2),
          priceCurrency: 'INR',
          availability: product.isInStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: shop?.name ? { '@type': 'Organization', name: shop.name } : undefined,
        })
      : undefined,
  });
};

export const serviceSchema = (service, { price, providerName } = {}) => {
  const url = canonicalUrl(`/services/${service._id}`);
  const amount = Number(price);
  return compact({
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.name,
    description: service.description,
    image: entityImageUrls(service),
    serviceType: service.categoryDetails?.name,
    url,
    provider: providerName ? { '@type': 'LocalBusiness', name: providerName } : undefined,
    offers: Number.isFinite(amount) && amount > 0
      ? { '@type': 'Offer', url, price: amount.toFixed(2), priceCurrency: 'INR' }
      : undefined,
  });
};

/**
 * ItemList of the items a listing page shows (products by default, or shops
 * via `itemPath`), in display order. Uses only each item's own URL and name, so
 * it never claims more than the page actually lists.
 */
export const itemListSchema = (items, { name, path, itemPath = (item) => `/products/${item._id}` } = {}) => compact({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name,
  url: path ? canonicalUrl(path) : undefined,
  numberOfItems: items.length,
  itemListElement: items.map((item, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    url: canonicalUrl(itemPath(item)),
    name: item.name,
  })),
});
