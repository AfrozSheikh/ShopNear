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

  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled || !categoryId || isLoading}
      className={className}
    >
      <option value="">
        {!categoryId
          ? 'Select category first'
          : isLoading
            ? 'Loading subcategories...'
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
