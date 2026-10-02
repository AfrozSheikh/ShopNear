/**
 * Comparison pages (/compare/<type>/<a>-vs-<b>[-vs-<c>...]).
 *
 * Mirrors frontend/src/config/comparison.js — keep the two in step.
 */

// Fewer than two is not a comparison; more than four makes the table
// unreadable on a phone.
export const COMPARISON_MIN_ITEMS = 2;
export const COMPARISON_MAX_ITEMS = 4;

// Joins the item keys in a comparison URL segment.
export const COMPARISON_SEPARATOR = '-vs-';

export const COMPARISON_TYPES = ['products', 'services', 'shops'];

/**
 * Which product comparisons search engines may index. Indexing every pair
 * would mean millions of near-empty URLs, so only pairs among the most widely
 * stocked catalog products of each subcategory qualify: with 3 per
 * subcategory that is at most 3 pairs each. Every other comparison still
 * works for visitors but is served `noindex`.
 */
export const INDEXABLE_PRODUCTS_PER_SUBCATEGORY = 3;

// Links to other comparisons shown on a comparison or product page.
export const RELATED_COMPARISONS_LIMIT = 6;

// The longest URL segment accepted (4 slugs of up to ~120 characters).
export const COMPARISON_SEGMENT_MAX_LENGTH = 600;
