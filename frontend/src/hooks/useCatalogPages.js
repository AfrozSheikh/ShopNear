import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { seoPagesApi } from '../api/seoPages';

/**
 * Which catalog category, subcategory and brand pages exist, so other pages
 * can link a catalog id to its clean URL. Fetched once and shared.
 *
 * @returns {(template: 'catalogCategory'|'catalogSubcategory'|'brand', id: string) => string|null}
 */
export const useCatalogPages = () => {
  const { data } = useQuery({
    queryKey: ['seo-page-index'],
    queryFn: async () => (await seoPagesApi.getLinkIndex()).data.pages,
    staleTime: 10 * 60 * 1000,
  });
  const byKey = useMemo(() => new Map((data || []).map((p) => [`${p.template}:${p.id}`, p.path])), [data]);
  return useCallback((template, id) => (id ? byKey.get(`${template}:${String(id)}`) || null : null), [byKey]);
};
