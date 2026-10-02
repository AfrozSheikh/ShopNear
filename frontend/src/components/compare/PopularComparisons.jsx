import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { compareApi } from '../../api/compare';
import RelatedComparisons from './RelatedComparisons';

const routerLink = (href, children, className) => (
  <Link to={href} className={className}>{children}</Link>
);

/**
 * Indexable comparisons involving a product (product pages) or within a
 * subcategory (category pages). Renders nothing when there are none, so
 * pages never show an empty section.
 */
const PopularComparisons = ({ productId, subcategoryId, title, limit = 4, className = '' }) => {
  const enabled = Boolean(productId || subcategoryId);
  const { data } = useQuery({
    queryKey: ['compare-popular', productId || null, subcategoryId || null, limit],
    queryFn: () => compareApi.getPopular({ productId, subcategoryId, limit }),
    enabled,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });

  if (!enabled || !data?.length) return null;
  return <RelatedComparisons comparisons={data} title={title} renderLink={routerLink} className={className} />;
};

export default PopularComparisons;
