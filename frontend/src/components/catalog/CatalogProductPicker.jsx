import React, { useState } from 'react';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import {
  CheckCircleIcon,
  ChevronRightIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { shopCatalogApi } from '../../api/shopCatalog';
import { useDebounce } from '../../hooks/useDebounce';
import { formatCurrency } from '../../utils/helpers';
import SmartImage from '../ui/SmartImage';
import { Skeleton } from '../ui/Skeleton';
import { Spinner } from '../ui/Loader';
import InventoryCategoryChips from '../inventory/InventoryCategoryChips';
import {
  getCatalogItemDefaultPrice,
  getCatalogItemImage,
  getCatalogItemName,
  getCatalogItemUnitLabel,
  getMasterProductImage,
  getMasterProductUnitLabel,
} from '../../utils/catalogInventory';

const PAGE_SIZE = 20;

/**
 * Search-first product chooser for the add-product page. The owner can type
 * straight away across the whole catalog; category and subcategory are
 * optional chips that narrow the list rather than required steps. Results
 * are an inline list with full-width tap targets, which works the same with
 * a mouse or a thumb. Once a product is picked the list collapses to a
 * single card with a Change button.
 */
const CatalogProductPicker = ({
  shopId,
  selectedProduct,
  selectedVariant = null,
  onSelect,
  onClear,
  error = '',
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const query = useDebounce(searchTerm, 300).trim();

  const { data: subcategoriesData } = useQuery({
    queryKey: ['catalog-subcategories', shopId, categoryId],
    queryFn: () => shopCatalogApi.getSubcategories(shopId, { categoryId }),
    enabled: Boolean(shopId && categoryId),
  });
  const subcategories = subcategoriesData?.data?.subcategories || [];

  const {
    data,
    isLoading,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['catalog-product-search', shopId, categoryId, subcategoryId, query],
    queryFn: ({ pageParam }) =>
      shopCatalogApi.searchProducts(shopId, {
        categoryId: categoryId || undefined,
        subcategoryId: subcategoryId || undefined,
        q: query || undefined,
        page: pageParam,
        limit: PAGE_SIZE,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const pagination = lastPage?.data?.pagination;
      return pagination && pagination.page < pagination.pages
        ? pagination.page + 1
        : undefined;
    },
    placeholderData: keepPreviousData,
    enabled: Boolean(shopId) && !selectedProduct,
  });

  const products = data?.pages.flatMap((page) => page?.data?.products || []) || [];
  const total = data?.pages[0]?.data?.pagination?.total ?? products.length;
  const filtered = Boolean(query || categoryId);

  const handleCategoryChange = (value) => {
    setCategoryId(value);
    setSubcategoryId('');
  };

  if (selectedProduct) {
    const category = selectedProduct.categoryId?.name;
    const subcategory = selectedProduct.subcategoryId?.name;
    return (
      <div className="flex items-center gap-3 rounded-2xl border-2 border-primary-200 bg-primary-50/50 p-3">
        <SmartImage
          src={getCatalogItemImage(selectedProduct, selectedVariant)}
          alt={getCatalogItemName(selectedProduct, selectedVariant)}
          className="h-16 w-16 shrink-0 rounded-xl border border-secondary-200"
          background="bg-white"
          backdrop={false}
        />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm font-bold text-secondary-900 sm:text-base">
            {getCatalogItemName(selectedProduct, selectedVariant)}
          </p>
          <p className="truncate text-xs text-secondary-500">
            {[getCatalogItemUnitLabel(selectedProduct, selectedVariant), subcategory || category]
              .filter(Boolean)
              .join(' • ')}
          </p>
          <p className="mt-0.5 text-xs font-semibold text-secondary-700">
            Catalog price {formatCurrency(getCatalogItemDefaultPrice(selectedProduct, selectedVariant))}
          </p>
        </div>
        <button
          type="button"
          onClick={onClear}
          className="shrink-0 rounded-xl border border-secondary-200 bg-white px-3 py-2 text-sm font-semibold text-secondary-700 transition-colors hover:bg-secondary-50"
        >
          Change
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        <MagnifyingGlassIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-secondary-400" />
        <input
          type="search"
          enterKeyHint="search"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          onKeyDown={(event) => {
            // Enter would submit the surrounding form.
            if (event.key === 'Enter') event.preventDefault();
          }}
          placeholder="Search by product name, brand or barcode"
          aria-label="Search the product catalog"
          className={`w-full rounded-xl border bg-white py-3.5 pl-12 pr-11 text-base text-secondary-900 shadow-sm transition-colors focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100 [&::-webkit-search-cancel-button]:hidden ${
            error ? 'border-red-500' : 'border-secondary-200'
          }`}
        />
        {isFetching && !isLoading && !isFetchingNextPage ? (
          <span className="absolute right-4 top-1/2 -translate-y-1/2">
            <Spinner size="sm" />
          </span>
        ) : (
          searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-secondary-400 transition-colors hover:bg-secondary-100 hover:text-secondary-600"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          )
        )}
      </div>
      {error && <p className="text-[11px] font-medium text-red-600">{error}</p>}

      <InventoryCategoryChips shopId={shopId} value={categoryId} onChange={handleCategoryChange} />

      {categoryId && subcategories.length > 0 && (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 scrollbar-hide" aria-label="Filter by subcategory">
          {[{ _id: '', name: 'All' }, ...subcategories].map((subcategory) => {
            const active = subcategoryId === subcategory._id;
            return (
              <button
                key={subcategory._id || 'all'}
                type="button"
                onClick={() => setSubcategoryId(subcategory._id)}
                aria-pressed={active}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? 'border-primary-600 bg-primary-600 text-white'
                    : 'border-secondary-200 bg-white text-secondary-700 hover:border-primary-300'
                }`}
              >
                {subcategory.name}
              </button>
            );
          })}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-secondary-200 bg-white">
        {isLoading ? (
          <div role="status" aria-busy="true" className="divide-y divide-secondary-100">
            <span className="sr-only">Searching catalog</span>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} aria-hidden="true" className="flex items-center gap-3 p-3">
                <Skeleton rounded="rounded-lg" className="h-14 w-14 shrink-0" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-2/3" />
                  <Skeleton className="h-2.5 w-1/3" />
                </div>
                <Skeleton className="h-4 w-14" />
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-sm font-semibold text-secondary-800">No products found</p>
            <p className="mt-1 text-xs text-secondary-500">
              {filtered
                ? 'Try another name or clear the category filter.'
                : 'The catalog has no products yet.'}
            </p>
          </div>
        ) : (
          <>
            <p className="border-b border-secondary-100 bg-secondary-50 px-3 py-2 text-xs font-medium text-secondary-500">
              {filtered ? `${total} matching product${total === 1 ? '' : 's'}` : `All products (${total})`}
              {' — tap one to add it'}
            </p>
            <ul className="max-h-[28rem] divide-y divide-secondary-100 overflow-y-auto overscroll-contain">
              {products.map((product) => (
                <li key={product._id}>
                  <button
                    type="button"
                    onClick={() => onSelect(product)}
                    disabled={product.alreadyInShop}
                    className="flex w-full items-center gap-3 p-3 text-left transition-colors hover:bg-primary-50 focus-visible:bg-primary-50 focus-visible:outline-none disabled:cursor-not-allowed disabled:hover:bg-transparent"
                  >
                    <SmartImage
                      src={getMasterProductImage(product)}
                      alt={product.productName}
                      className={`h-14 w-14 shrink-0 rounded-lg border border-secondary-100 ${product.alreadyInShop ? 'opacity-50' : ''}`}
                      backdrop={false}
                    />
                    <div className="min-w-0 flex-1">
                      <p className={`line-clamp-2 text-sm font-semibold ${product.alreadyInShop ? 'text-secondary-400' : 'text-secondary-900'}`}>
                        {product.productName}
                      </p>
                      <p className="truncate text-xs text-secondary-500">
                        {[getMasterProductUnitLabel(product), product.brandId?.name]
                          .filter(Boolean)
                          .join(' • ')}
                      </p>
                    </div>
                    {product.alreadyInShop ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">
                        <CheckCircleIcon className="h-3.5 w-3.5" />
                        Added
                      </span>
                    ) : (
                      <span className="flex shrink-0 items-center gap-1 text-sm font-bold text-secondary-900">
                        {formatCurrency(product.pricing?.defaultPrice || 0)}
                        <ChevronRightIcon className="h-4 w-4 text-secondary-400" />
                      </span>
                    )}
                  </button>
                </li>
              ))}
              {hasNextPage && (
                <li>
                  <button
                    type="button"
                    onClick={() => fetchNextPage()}
                    disabled={isFetchingNextPage}
                    className="w-full px-3 py-3 text-center text-sm font-semibold text-primary-700 transition-colors hover:bg-primary-50 disabled:text-secondary-400"
                  >
                    {isFetchingNextPage ? (
                      <span className="inline-flex items-center gap-2"><Spinner size="sm" /> Loading...</span>
                    ) : (
                      `Show more (${total - products.length} left)`
                    )}
                  </button>
                </li>
              )}
            </ul>
          </>
        )}
      </div>
    </div>
  );
};

export default CatalogProductPicker;
