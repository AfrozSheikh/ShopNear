// @ts-nocheck
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { shopCatalogApi } from '../../api/shopCatalog';

const ProductTypeSelect = ({
  shopId,
  categoryId,
  subcategoryId,
  value,
  onChange,
  disabled = false,
  className = 'input-field',
}) => {
  const { data, isLoading } = useQuery({
    queryKey: ['catalog-product-types', shopId, categoryId, subcategoryId],
    queryFn: () =>
      shopCatalogApi.getProductTypes(shopId, {
        categoryId: categoryId || undefined,
        subcategoryId: subcategoryId || undefined,
      }),
    enabled: Boolean(shopId && categoryId),
  });

  const productTypes = data?.data?.productTypes || [];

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
            ? 'Loading product types...'
            : 'All product types'}
      </option>
      {productTypes.map((productType) => (
        <option key={productType._id} value={productType._id}>
          {productType.name}
        </option>
      ))}
    </select>
  );
};

export default ProductTypeSelect;

