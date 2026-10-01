// @ts-nocheck
import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { shopCatalogApi } from '../../api/shopCatalog';
import { useDebounce } from '../../hooks/useDebounce';
import { formatCurrency } from '../../utils/helpers';
import SmartImage from '../ui/SmartImage';
import {
  formatAttributes,
  getMasterProductImage,
  getMasterProductUnitLabel,
} from '../../utils/catalogInventory';

const ProductAutocomplete = ({
  shopId,
  categoryId,
  subcategoryId,
  selectedProduct,
  onSelect,
  onClear,
  disabled = false,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [open, setOpen] = useState(false);
  const debouncedSearchTerm = useDebounce(searchTerm, 350);

  useEffect(() => {
    setSearchTerm(selectedProduct?.productName || '');
  }, [selectedProduct]);

  useEffect(() => {
    if (!categoryId || !subcategoryId) {
      setSearchTerm('');
      setOpen(false);
    }
  }, [categoryId, subcategoryId]);

  const { data, isLoading } = useQuery({
    queryKey: [
      'catalog-product-search',
      shopId,
      categoryId,
      subcategoryId,
      debouncedSearchTerm,
    ],
    queryFn: () =>
      shopCatalogApi.searchProducts(shopId, {
        categoryId,
        subcategoryId,
        q: debouncedSearchTerm || undefined,
        limit: 12,
      }),
    enabled: Boolean(shopId && categoryId && subcategoryId && open),
  });

  const products = data?.data?.products || [];
  const canSearch = Boolean(shopId && categoryId && subcategoryId) && !disabled;

  const handleChange = (event) => {
    const value = event.target.value;
    setSearchTerm(value);
    setOpen(true);

    if (selectedProduct && value !== selectedProduct.productName) {
      onClear();
    }
  };

  const handleSelect = (product) => {
    onSelect(product);
    setSearchTerm(product.productName);
    setOpen(false);
  };

  const handleClear = () => {
    setSearchTerm('');
    setOpen(false);
    onClear();
  };

  return (
    <div className="relative">
      <div className="relative">
        <input
          type="text"
          value={searchTerm}
          onChange={handleChange}
          onFocus={() => canSearch && setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 150)}
          disabled={!canSearch}
          placeholder={
            !categoryId
              ? 'Select category first'
              : !subcategoryId
                ? 'Select subcategory first'
                : 'Search master catalog products'
          }
          className="w-full rounded-xl border border-secondary-200 bg-white px-4 py-3 pl-11 pr-11 text-sm text-secondary-900 shadow-sm transition-colors focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100 disabled:bg-secondary-50 disabled:text-secondary-400"
        />
        <MagnifyingGlassIcon className="pointer-events-none absolute left-4 top-3.5 h-5 w-5 text-secondary-400" />
        {searchTerm && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-3 top-3 rounded-full p-1 text-secondary-400 transition-colors hover:bg-secondary-100 hover:text-secondary-600"
          >
            <XMarkIcon className="h-4 w-4" />
          </button>
        )}
      </div>

      {open && canSearch && (
        <div className="absolute z-20 mt-2 max-h-80 w-full overflow-y-auto rounded-2xl border border-secondary-200 bg-white p-2 shadow-2xl">
          {isLoading ? (
            <div className="px-4 py-6 text-center text-sm text-secondary-500">
              Searching catalog...
            </div>
          ) : products.length === 0 ? (
            <div className="px-4 py-6 text-center text-sm text-secondary-500">
              No matching products found in this subcategory.
            </div>
          ) : (
            <div className="space-y-1">
              {products.map((product) => (
                <button
                  key={product._id}
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => handleSelect(product)}
                  className="flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-primary-50"
                >
                  <SmartImage
                    src={getMasterProductImage(product)}
                    alt={product.productName}
                    className="h-12 w-12 rounded-lg border border-secondary-100"
                    backdrop={false}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-secondary-900">
                      {product.productName}
                    </p>
                    <p className="truncate text-xs text-secondary-500">
                      {[getMasterProductUnitLabel(product)]
                        .filter(Boolean)
                        .join(' • ')}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-primary-700">
                      Admin price {formatCurrency(product.pricing?.defaultPrice || 0)}
                    </p>
                    {formatAttributes(product.attributes) && (
                      <p className="mt-1 line-clamp-1 text-xs text-secondary-400">
                        {formatAttributes(product.attributes)}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ProductAutocomplete;

