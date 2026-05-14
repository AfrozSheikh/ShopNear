import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { shopCatalogApi } from '../../api/shopCatalog';

const CategorySelect = ({
  shopId,
  value,
  onChange,
  disabled = false,
  className = 'input-field',
}) => {
  const { data, isLoading } = useQuery({
    queryKey: ['catalog-categories', shopId],
    queryFn: () => shopCatalogApi.getCategories(shopId),
    enabled: Boolean(shopId),
  });

  const categories = data?.data?.categories || [];
  const getCategoryLabel = (category) => category.name;

  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled || isLoading}
      className={className}
    >
      <option value="">
        {isLoading ? 'Loading categories...' : 'Select category'}
      </option>
      {categories.map((category) => (
        <option key={category._id} value={category._id}>
          {getCategoryLabel(category)}
        </option>
      ))}
    </select>
  );
};

export default CategorySelect;
