/**
 * Checks a JSON-LD graph built by seo/schema.js before it ships.
 *
 * Used by <Seo> in development (console warnings) and by
 * scripts/schema-audit.js. It reports problems; it never throws, so missing
 * optional data can't break a page.
 *
 * @param {{'@context': string, '@graph': object[]}} graph
 * @returns {Array<{ level: 'error'|'warning', node: string, message: string }>}
 */
import { SITE_URL } from './config.js';

const SITE = new URL(SITE_URL);
const AVAILABILITY = /^https:\/\/schema\.org\/(InStock|OutOfStock|PreOrder|LimitedAvailability|SoldOut|Discontinued|BackOrder|OnlineOnly|InStoreOnly)$/;
const PRICE = /^\d+(\.\d{1,2})?$/;
const BUSINESS = /Store$|^LocalBusiness$|^Pharmacy$|^Restaurant$|^Bakery$|^BeautySalon$|^HealthAndBeautyBusiness$/;

const isEmpty = (v) => v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0);

/** Our own URLs must be canonical: https, www host, no query, no trailing slash. */
const checkOwnUrl = (url) => {
  try {
    const u = new URL(url);
    if (u.host !== SITE.host) return null; // external (images on the API host, etc.)
    if (u.protocol !== 'https:') return 'not https';
    if (u.search) return 'has a query string';
    if (u.pathname !== '/' && u.pathname.endsWith('/')) return 'has a trailing slash';
    return null;
  } catch {
    return 'not an absolute URL';
  }
};

export const validateSchemaGraph = (graph) => {
  const issues = [];
  const add = (level, node, message) => issues.push({ level, node, message });

  if (!graph || graph['@context'] !== 'https://schema.org') add('error', '(graph)', 'missing @context https://schema.org');
  const nodes = Array.isArray(graph?.['@graph']) ? graph['@graph'] : [];
  if (!nodes.length) add('error', '(graph)', 'empty @graph');

  const ids = new Map();
  nodes.forEach((n) => {
    const label = `${n['@type'] || '?'} ${n['@id'] || ''}`.trim();
    if (!n['@type']) add('error', label, 'missing @type');
    if (!n['@id']) add('warning', label, 'missing @id (cannot be linked or de-duplicated)');
    else if (ids.has(n['@id'])) add('error', label, 'duplicate @id');
    else ids.set(n['@id'], n['@type']);

    // Empty values anywhere in the node.
    const walk = (value, at) => {
      if (Array.isArray(value)) value.forEach((v, i) => walk(v, `${at}[${i}]`));
      else if (value && typeof value === 'object') Object.entries(value).forEach(([k, v]) => {
        if (isEmpty(v)) add('error', label, `${at}${k} is empty`);
        else walk(v, `${at}${k}.`);
      });
    };
    walk(n, '');

    ['url', 'item'].forEach((k) => {
      if (typeof n[k] === 'string') {
        const problem = checkOwnUrl(n[k]);
        if (problem) add('error', label, `${k} ${problem}: ${n[k]}`);
      }
    });

    const type = n['@type'];
    if (type === 'Product') {
      if (!n.name) add('error', label, 'Product without name');
      if (!n.offers) add('warning', label, 'Product without offers (no price shown)');
      if (!n.image) add('warning', label, 'Product without a public image');
      if (n.aggregateRating || n.review) add('error', label, 'ratings/reviews emitted but the app has no review system');
      const o = n.offers;
      if (o) {
        if (o.priceCurrency !== 'INR') add('error', label, 'offer currency is not INR');
        if (o['@type'] === 'Offer' && !PRICE.test(String(o.price))) add('error', label, `invalid offer price: ${o.price}`);
        if (o['@type'] === 'AggregateOffer' && (!PRICE.test(String(o.lowPrice)) || !PRICE.test(String(o.highPrice)) || Number(o.lowPrice) > Number(o.highPrice))) {
          add('error', label, 'invalid AggregateOffer price range');
        }
        if (!AVAILABILITY.test(o.availability || '')) add('error', label, `invalid availability: ${o.availability}`);
        if (!o.seller) add('warning', label, 'offer without seller');
      }
    }
    if (BUSINESS.test(type || '')) {
      if (!n.name) add('error', label, 'business without name');
      if (!n.address) add('warning', label, 'business without address');
      if (n.aggregateRating || n.review) add('error', label, 'ratings/reviews emitted but the app has no review system');
    }
    if (type === 'Service' && !n.provider) add('warning', label, 'Service without provider');
    if (type === 'BreadcrumbList') {
      const items = n.itemListElement || [];
      if (items.length < 2) add('error', label, 'breadcrumb with fewer than 2 steps');
      items.forEach((it, i) => {
        if (it.position !== i + 1) add('error', label, 'breadcrumb positions out of order');
        const problem = checkOwnUrl(it.item);
        if (problem) add('error', label, `breadcrumb item ${problem}: ${it.item}`);
      });
    }
    if (type === 'Article') {
      if (!n.headline) add('error', label, 'Article without headline');
      else if (n.headline.length > 110) add('warning', label, 'Article headline longer than 110 characters');
      if (!n.datePublished) add('error', label, 'Article without datePublished');
      if (!n.author) add('error', label, 'Article without author');
    }
    if (type === 'Dataset') {
      if (!n.name) add('error', label, 'Dataset without name');
      if (!n.description || n.description.length < 50) add('error', label, 'Dataset description must be at least 50 characters');
      if (!n.temporalCoverage) add('warning', label, 'Dataset without temporalCoverage (data period)');
      (n.distribution || []).forEach((d) => {
        if (!/^https?:\/\//.test(d.contentUrl || '')) add('error', label, 'Dataset download without an absolute contentUrl');
      });
    }
    if (type === 'ItemList' && !(n.itemListElement || []).length) add('error', label, 'empty ItemList');
    if (type === 'FAQPage' && !(n.mainEntity || []).length) add('error', label, 'FAQPage without questions');
  });

  // References must point at nodes on the page (or the site-wide ones).
  const refs = [];
  const collectRefs = (value) => {
    if (Array.isArray(value)) value.forEach(collectRefs);
    else if (value && typeof value === 'object') {
      if (Object.keys(value).length <= 3 && value['@id'] && !value.itemListElement && !value.offers && !value.address) refs.push(value['@id']);
      Object.values(value).forEach(collectRefs);
    }
  };
  nodes.forEach((n) => Object.entries(n).forEach(([k, v]) => k !== '@id' && collectRefs(v)));
  refs.forEach((ref) => {
    if (!ids.has(ref) && !/#business$/.test(ref)) add('warning', ref, 'linked @id is not defined on this page');
  });

  return issues;
};
