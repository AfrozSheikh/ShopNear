/**
 * URLs for the product catalogue's category pages. Categories and
 * subcategories each have a slug that is unique where it is used (subcategory
 * slugs are unique within their category), so the hierarchy maps onto paths:
 *
 *   /products/c/<category>
 *   /products/c/<category>/<subcategory>
 *
 * Mirrors categoryPath() in bd/src/services/catalogSeoService.js — keep the two in
 * step so sitemap entries match the links the app renders.
 */
export const categoryPath = (categorySlug, subcategorySlug) => {
  if (!categorySlug) return '/products';
  return `/products/c/${encodeURIComponent(categorySlug)}` +
    (subcategorySlug ? `/${encodeURIComponent(subcategorySlug)}` : '');
};

/** Path for a category (and optional subcategory) document, or null without a slug. */
export const categoryPathFor = (category, subcategory) =>
  (category?.slug ? categoryPath(category.slug, subcategory?.slug) : null);
