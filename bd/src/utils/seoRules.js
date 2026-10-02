/**
 * Quality rules for programmatic (data-generated) pages, and the one check
 * every template goes through before a page may be indexed.
 *
 * Each template decides from its own data whether a page clears its threshold
 * (locations: services/locationService.js LOCATION_RULES; product categories:
 * CATEGORY_RULES below; comparisons: services/comparisonService.js).
 * validateProgrammaticPage() then applies the checks every template shares —
 * canonical path, existing data, duplicates, a parent page linking to it — and
 * classifies the page:
 *
 *   index    real, distinct content; canonical, in the sitemap
 *   noindex  the page exists for visitors but is thin, a duplicate or a variant
 *   skip     nothing to show: the route answers 404, nothing links to it
 *   invalid  malformed path or missing required data — a bug to fix
 */
import { SLUG_PATTERN } from './locationNames.js';

export const CATEGORY_RULES = {
  // Below this many listed products a category page repeats the product pages
  // it links to and adds nothing of its own.
  minProductsToIndex: 3,
};

/**
 * A product category or subcategory page is indexable when it lists enough
 * products, and — for a subcategory — when it is not the same list as its
 * parent category (a category whose products all sit in one subcategory).
 */
export const categoryIndexable = ({ productCount = 0, parentProductCount = null } = {}) => {
  if (productCount < CATEGORY_RULES.minProductsToIndex) return false;
  if (parentProductCount != null && productCount >= parentProductCount) return false;
  return true;
};

const OBJECT_ID = /^[a-f0-9]{24}$/;

/**
 * A canonical path: leading slash, no trailing slash, query or fragment,
 * lower case, and every segment a slug (or a listing id).
 */
export const isCanonicalPath = (path) => {
  if (typeof path !== 'string' || !path.startsWith('/')) return false;
  if (path === '/') return true;
  if (/[?#]|\/$|\/\//.test(path)) return false;
  return path.slice(1).split('/').every((segment) => {
    let decoded;
    try {
      decoded = decodeURIComponent(segment);
    } catch {
      return false;
    }
    // (Checked decoded: percent-encoding itself is upper case.)
    if (decoded !== decoded.toLowerCase()) return false;
    return OBJECT_ID.test(decoded) || SLUG_PATTERN.test(decoded);
  });
};

export const PAGE_STATUSES = ['index', 'noindex', 'skip', 'invalid'];

/**
 * Classify one candidate page.
 *
 * @param {object}  page
 * @param {string}  page.template      e.g. 'location-city'
 * @param {string}  page.path          canonical path the page would have
 * @param {object}  page.counts        what the page lists, e.g. { shops: 3, products: 12 }
 * @param {boolean} page.meetsThreshold the template's own quality rule
 * @param {string}  [page.thresholdRule] the rule, in words, for the report
 * @param {string}  [page.duplicateOf] canonical path of a page with the same content
 * @param {string}  [page.parentPath]  page expected to link here (null for top level)
 * @param {Set<string>} [knownPaths]   every page that exists (skip excluded), for the parent check
 * @returns {{ status: 'index'|'noindex'|'skip'|'invalid', reasons: string[] }}
 */
export const validateProgrammaticPage = (page, knownPaths) => {
  const reasons = [];
  if (!page?.template || !page.path) return { status: 'invalid', reasons: ['missing template or path'] };
  if (!isCanonicalPath(page.path)) return { status: 'invalid', reasons: [`not a canonical path: ${page.path}`] };

  const listed = Object.values(page.counts || {}).reduce((n, v) => n + (Number(v) || 0), 0);
  if (listed === 0) return { status: 'skip', reasons: ['nothing listed'] };

  if (page.duplicateOf) reasons.push(`same content as ${page.duplicateOf}`);
  if (!page.meetsThreshold) reasons.push(`below threshold${page.thresholdRule ? ` (${page.thresholdRule})` : ''}`);
  if (page.parentPath && knownPaths && !knownPaths.has(page.parentPath)) {
    reasons.push(`no parent page ${page.parentPath} links here`);
  }
  return { status: reasons.length ? 'noindex' : 'index', reasons };
};
