import { useQuery } from '@tanstack/react-query';
import { publicCatalogApi } from '../api/publicCatalog';

const STALE_MS = 10 * 60 * 1000;

/**
 * Active top-level catalogue categories with their visible-product counts.
 * Shared (one cached request) by the product listing, the category links and
 * product breadcrumbs, which all need slug ↔ id lookups.
 */
export const useCatalogCategories = () =>
  useQuery({
    queryKey: ['public-catalog-categories', 'with-counts'],
    queryFn: () => publicCatalogApi.getCategories({ withProductCounts: true }),
    select: (res) => res?.data?.categories || [],
    staleTime: STALE_MS,
  });

export const catalogSubcategoriesQuery = (categoryId) => ({
  queryKey: ['public-catalog-subcategories', categoryId, 'with-counts'],
  queryFn: () => publicCatalogApi.getSubcategories({ categoryId, withProductCounts: true }),
  staleTime: STALE_MS,
});

/** Active subcategories of one category, with visible-product counts. */
export const useCatalogSubcategories = (categoryId) =>
  useQuery({
    ...catalogSubcategoriesQuery(categoryId),
    select: (res) => res?.data?.subcategories || [],
    enabled: Boolean(categoryId),
  });
