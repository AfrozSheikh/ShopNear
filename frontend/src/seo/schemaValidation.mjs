/**
 * Checks a page's JSON-LD against the rules the site's schema builders
 * (seo/schema.js) are meant to follow, and against what search engines need:
 * required properties, value types, canonical URLs, resolvable @id
 * references, one node per entity. Returns issues instead of throwing:
 * missing optional data is a warning, never a failure.
 *
 * Dependency-free (.mjs) so both the app (development warnings in <Seo>) and
 * `npm run schema:audit` (Node, no bundler) can import it.
 *
 * @typedef {{ severity: 'error' | 'warning', type: string, message: string }} SchemaIssue
 */

const AVAILABILITY = new Set(['InStock', 'OutOfStock', 'PreOrder', 'BackOrder', 'LimitedAvailability', 'SoldOut', 'Discontinued', 'InStoreOnly', 'OnlineOnly']
  .map((v) => `https://schema.org/${v}`));
const PAGE_TYPES = new Set(['WebPage', 'ItemPage', 'CollectionPage', 'AboutPage', 'ContactPage', 'FAQPage', 'SearchResultsPage']);
const BUSINESS_TYPES = new Set(['LocalBusiness', 'Store', 'GroceryStore', 'ElectronicsStore', 'MobilePhoneStore', 'ClothingStore', 'ShoeStore',
  'Pharmacy', 'Restaurant', 'Bakery', 'HardwareStore', 'FurnitureStore', 'JewelryStore', 'BeautySalon']);
const KNOWN_TYPES = new Set([...PAGE_TYPES, ...BUSINESS_TYPES, 'Organization', 'WebSite', 'BreadcrumbList', 'Product', 'Service', 'ItemList', 'Report', 'Dataset']);

const isEmpty = (v) => v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0);
const isPrice = (v) => typeof v === 'string' && /^\d+(\.\d{1,2})?$/.test(v) && Number(v) > 0;

/**
 * @param {unknown} data       the parsed JSON-LD of one page (one script)
 * @param {object}  [options]
 * @param {string}  [options.siteUrl]     canonical origin, e.g. https://www.buyntra.in
 * @param {string}  [options.canonical]   the page's canonical URL, to match the WebPage url
 * @returns {SchemaIssue[]}
 */
export const validateSchemaGraph = (data, { siteUrl, canonical } = {}) => {
  const issues = [];
  const add = (severity, type, message) => issues.push({ severity, type, message });

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    add('error', '-', 'JSON-LD must be one object');
    return issues;
  }
  if (data['@context'] !== 'https://schema.org') add('error', '-', 'missing or wrong @context');
  const nodes = Array.isArray(data['@graph']) ? data['@graph'] : [data];

  const ids = new Map();
  for (const node of nodes) {
    const id = node?.['@id'];
    if (id) ids.set(id, (ids.get(id) || 0) + 1);
  }
  for (const [id, count] of ids) if (count > 1) add('error', '-', `duplicate entity ${id}`);

  const urlOk = (value) => {
    if (typeof value !== 'string') return false;
    try {
      return new URL(value).protocol === 'https:';
    } catch {
      return false;
    }
  };
  const ownUrl = (type, field, value) => {
    if (!urlOk(value)) add('error', type, `${field} is not a valid https URL: ${value}`);
    else if (siteUrl && !value.startsWith(siteUrl)) add('error', type, `${field} is not on ${siteUrl}: ${value}`);
    else if (/[?]|\/$/.test(value.split('#')[0]) && value.split('#')[0] !== `${siteUrl}/`) add('warning', type, `${field} is not canonical (query or trailing slash): ${value}`);
  };

  // Every { "@id": ... } reference must point at a node in this graph.
  const checkRefs = (value, type, field) => {
    if (Array.isArray(value)) return value.forEach((v) => checkRefs(v, type, field));
    if (!value || typeof value !== 'object') return undefined;
    const keys = Object.keys(value);
    if (keys.length === 1 && keys[0] === '@id' && !ids.has(value['@id'])) add('error', type, `${field} points at ${value['@id']}, which is not in the graph`);
    for (const [k, v] of Object.entries(value)) if (k !== '@id') checkRefs(v, type, `${field}.${k}`);
    return undefined;
  };

  const countTypes = new Map();
  for (const node of nodes) {
    const type = node?.['@type'];
    if (!type) { add('error', '-', 'node without @type'); continue; }
    countTypes.set(type, (countTypes.get(type) || 0) + 1);
    if (!KNOWN_TYPES.has(type)) add('warning', type, `unexpected type ${type}`);
    for (const [k, v] of Object.entries(node)) {
      if (isEmpty(v)) add('error', type, `${k} is empty`);
      if (k !== '@id' && k !== '@type') checkRefs(v, type, k);
    }
    if (node['@id']) ownUrl(type, '@id', node['@id']);
    if (node.url) ownUrl(type, 'url', node.url);

    if (PAGE_TYPES.has(type)) {
      if (!node.name) add('error', type, 'page has no name');
      // (The site root is the same URL with or without its slash.)
      const root = (u) => (typeof u === 'string' && /^https?:\/\/[^/]+\/$/.test(u) ? u.slice(0, -1) : u);
      if (canonical && root(node.url) !== root(canonical)) add('error', type, `url ${node.url} differs from the canonical ${canonical}`);
      if (type === 'FAQPage') {
        const qs = Array.isArray(node.mainEntity) ? node.mainEntity : [];
        if (!qs.length) add('error', type, 'FAQPage without questions');
        qs.forEach((q, i) => {
          if (q['@type'] !== 'Question' || !q.name || !q.acceptedAnswer?.text) add('error', type, `question ${i + 1} needs a name and an answer text`);
        });
      }
    }
    if (type === 'BreadcrumbList') {
      const items = node.itemListElement || [];
      if (items.length < 2) add('error', type, 'a breadcrumb needs at least two items');
      items.forEach((item, i) => {
        if (item.position !== i + 1) add('error', type, `item ${i + 1} has position ${item.position}`);
        if (!item.name) add('error', type, `item ${i + 1} has no name`);
        ownUrl(type, `item ${i + 1}`, item.item);
      });
    }
    if (type === 'ItemList') {
      const items = node.itemListElement || [];
      if (!items.length) add('error', type, 'empty list');
      if (node.numberOfItems !== undefined && node.numberOfItems !== items.length) add('error', type, 'numberOfItems does not match the list');
      items.forEach((item, i) => ownUrl(type, `item ${i + 1}`, item.url));
    }
    if (type === 'Product') {
      if (!node.name) add('error', type, 'name is required');
      if (!node.offers && !node.aggregateRating && !node.review) add('warning', type, 'no offers, rating or review: not eligible for product rich results');
      if (!node.image) add('warning', type, 'no image');
      if (node.brand && (node.brand['@type'] !== 'Brand' || !node.brand.name)) add('error', type, 'brand must be a Brand with a name');
      for (const key of ['gtin', 'gtin8', 'gtin12', 'gtin13', 'gtin14']) {
        if (node[key] && !/^\d{8}$|^\d{12,14}$/.test(String(node[key]))) add('error', type, `${key} is not a valid GTIN`);
      }
      if (node.sku && /[\s,]/.test(node.sku)) add('error', type, `sku looks like several codes: ${node.sku}`);
    }
    for (const offer of [node.offers].flat().filter(Boolean)) {
      if (offer['@type'] === 'Offer') {
        if (!isPrice(offer.price)) add('error', type, `offer price ${offer.price} is not a positive amount`);
      } else if (offer['@type'] === 'AggregateOffer') {
        if (!isPrice(offer.lowPrice) || !isPrice(offer.highPrice) || Number(offer.lowPrice) > Number(offer.highPrice)) add('error', type, 'AggregateOffer needs lowPrice <= highPrice');
        if (!(offer.offerCount > 0)) add('error', type, 'AggregateOffer needs offerCount');
      } else {
        add('error', type, `offers has type ${offer['@type']}`);
      }
      if (offer.priceCurrency !== 'INR') add('error', type, `priceCurrency ${offer.priceCurrency}`);
      if (offer.availability && !AVAILABILITY.has(offer.availability)) add('error', type, `availability ${offer.availability}`);
    }
    if (node.aggregateRating) {
      const r = node.aggregateRating;
      if (!(r.ratingValue >= 1 && r.ratingValue <= 5)) add('error', type, `ratingValue ${r.ratingValue} outside 1–5`);
      if (!(Number.isInteger(r.ratingCount) && r.ratingCount > 0) && !(Number.isInteger(r.reviewCount) && r.reviewCount > 0)) add('error', type, 'rating without a count');
    }
    if (BUSINESS_TYPES.has(type)) {
      if (!node.name) add('error', type, 'name is required');
      if (!node.address) add('warning', type, 'no address');
    }
    if (type === 'Service' && !node.name) add('error', type, 'name is required');
    if (type === 'Report') {
      if (!node.headline) add('error', type, 'headline is required');
      if (!node.datePublished) add('error', type, 'datePublished is required');
      if (node.dateModified && node.datePublished && new Date(node.dateModified) < new Date(node.datePublished)) add('error', type, 'dateModified is before datePublished');
    }
    if (type === 'Dataset' && (!node.name || !node.description)) add('error', type, 'a Dataset needs a name and a description');
  }

  for (const type of ['Product', 'Service', 'BreadcrumbList', 'ItemList', 'Organization', 'WebSite', 'Report', 'Dataset']) {
    if ((countTypes.get(type) || 0) > 1) add('error', type, `${countTypes.get(type)} ${type} nodes on one page`);
  }
  const pages = [...countTypes.entries()].filter(([t]) => PAGE_TYPES.has(t)).reduce((n, [, c]) => n + c, 0);
  if (pages !== 1) add('error', '-', `expected one page node, found ${pages}`);
  return issues;
};
