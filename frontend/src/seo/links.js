/**
 * Internal-link helpers shared by breadcrumbs and "related" sections, so every
 * page builds the same URL for the same destination.
 *
 * Listing pages filter by query string (/products?categoryId=…), and their
 * canonical drops the query, so these links never create duplicate indexable
 * URLs — they only help visitors and crawlers reach the filtered view.
 */
import { HOMEPAGE_CATEGORY_GROUPS } from '../utils/constants.js';

// Service categories AllServices can filter to (its CAT_PILLS). A category
// outside this list falls into "Other Services" there, so linking to it by
// slug would land on an empty filter.
const SERVICE_CATEGORY_LABELS = {
  salon: 'Salon',
  repair: 'Repair',
  tailoring: 'Tailoring',
  electrical: 'Electrical',
  plumbing: 'Plumbing',
  cleaning: 'Cleaning',
  tutoring: 'Tutoring',
  healthcare: 'Healthcare',
  fitness: 'Fitness',
};

const OBJECT_ID = /^[a-f\d]{24}$/i;

/**
 * Accepts only same-site paths ("/shops/…"). Anything else — absolute URLs,
 * protocol-relative "//host", "javascript:" — returns null, so data from the
 * API can never turn an internal link into an external or script URL.
 */
export const safeInternalPath = (to) =>
  typeof to === 'string' && to.startsWith('/') && !to.startsWith('//') ? to : null;

/**
 * The product's catalog category (or subcategory) page. Uses the clean
 * programmatic URL (/products/c/…) when that page exists — `pathFor` comes
 * from useCatalogPages() — and the filtered listing otherwise.
 */
export const productCategoryLink = (product, { withSubcategory = false, pathFor } = {}) => {
  const categoryId = product?.meta?.catalogCategoryId;
  const name = product?.meta?.catalogCategoryName;
  if (!OBJECT_ID.test(String(categoryId || '')) || !name) return null;
  const subId = product.meta.catalogSubcategoryId;
  const subName = product.meta.catalogSubcategoryName;
  if (withSubcategory && OBJECT_ID.test(String(subId || '')) && subName) {
    return {
      name: subName,
      to: pathFor?.('catalogSubcategory', subId) || `/products?categoryId=${categoryId}&subcategoryId=${subId}`,
    };
  }
  return { name, to: pathFor?.('catalogCategory', categoryId) || `/products?categoryId=${categoryId}` };
};

/** The product's catalog brand page, only when that page exists. */
export const productBrandLink = (product, { pathFor } = {}) => {
  const brandId = product?.meta?.brandId;
  const name = product?.meta?.brandName;
  if (!OBJECT_ID.test(String(brandId || '')) || !name) return null;
  const to = pathFor?.('brand', brandId);
  return to ? { name, to } : null;
};

/** Services listing filtered to the service's category, when that filter exists. */
export const serviceCategoryLink = (service) => {
  const slug = [service?.categoryDetails?.slug, service?.category]
    .find((value) => value && SERVICE_CATEGORY_LABELS[value]);
  if (!slug) return null;
  return {
    name: service.categoryDetails?.name || SERVICE_CATEGORY_LABELS[slug],
    to: `/services?category=${slug}`,
  };
};

/** The shop-category group (Daily Essentials, …) a business category belongs to. */
export const shopCategoryGroup = (businessCategory) =>
  HOMEPAGE_CATEGORY_GROUPS.find((group) => group.categories.includes(businessCategory)) || null;

/** Shop search filtered to the shop's category group. */
export const shopCategoryLink = (shop) => {
  const group = shopCategoryGroup(shop?.businessCategory);
  return group ? { name: group.label, to: `/search?categoryGroup=${group.value}` } : null;
};
