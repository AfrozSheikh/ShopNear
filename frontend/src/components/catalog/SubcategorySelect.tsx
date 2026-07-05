// @ts-nocheck
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { shopCatalogApi } from '../../api/shopCatalog';

const SubcategorySelect = ({
  shopId,
  categoryId,
  value,
  onChange,
  disabled = false,
  className = 'input-field',
}) => {
  const { data, isLoading } = useQuery({
    queryKey: ['catalog-subcategories', shopId, categoryId],
    queryFn: () => shopCatalogApi.getSubcategories(shopId, { categoryId }),
    enabled: Boolean(shopId && categoryId),
  });

  const subcategories = data?.data?.subcategories || [];

  const hasNone = !isLoading && categoryId && subcategories.length === 0;

  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled || !categoryId || isLoading || hasNone}
      className={className}
    >
      <option value="">
        {!categoryId
          ? 'Select category first'
          : isLoading
            ? 'Loading subcategories...'
            : hasNone
              ? 'No subcategories in this category'
              : 'Select subcategory'}
      </option>
      {subcategories.map((subcategory) => (
        <option key={subcategory._id} value={subcategory._id}>
          {subcategory.name}
        </option>
      ))}
    </select>
  );
};

export default SubcategorySelect;

