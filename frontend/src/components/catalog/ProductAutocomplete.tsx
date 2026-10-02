// @ts-nocheck
import React, { useEffect, useRef, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { shopCatalogApi } from '../../api/shopCatalog';
import { useDebounce } from '../../hooks/useDebounce';
import { formatCurrency } from '../../utils/helpers';
import SmartImage from '../ui/SmartImage';
import { Skeleton } from '../ui/Skeleton';
import { Spinner } from '../ui/Loader';
import {
  formatAttributes,
  getMasterProductImage,
  getMasterProductUnitLabel,
} from '../../utils/catalogInventory';

const PAGE_SIZE = 50;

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
  // Set when typing clears the selection, so the effect below keeps the typed text
  // instead of wiping the input.
  const clearedByTypingRef = useRef(false);

  useEffect(() => {
    if (selectedProduct) {
      setSearchTerm(selectedProduct.productName || '');
    } else if (clearedByTypingRef.current) {
      clearedByTypingRef.current = false;
    } else {
      setSearchTerm('');
    }
  }, [selectedProduct]);

  useEffect(() => {
    if (!categoryId || !subcategoryId) {
      setSearchTerm('');
      setOpen(false);
    }
  }, [categoryId, subcategoryId]);

  // With a product picked the input just shows its name; list the whole
  // subcategory rather than searching for that exact name.
  const query =
    selectedProduct && debouncedSearchTerm === selectedProduct.productName
      ? ''
      : debouncedSearchTerm.trim();

  const {
    data,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: [
      'catalog-product-search',
      shopId,
      categoryId,
      subcategoryId,
      query,
    ],
    queryFn: ({ pageParam }) =>
      shopCatalogApi.searchProducts(shopId, {
        categoryId,
        subcategoryId,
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
    enabled: Boolean(shopId && categoryId && subcategoryId && open),
  });

  const products = data?.pages.flatMap((page) => page?.data?.products || []) || [];
  const total = data?.pages[0]?.data?.pagination?.total ?? products.length;
  const canSearch = Boolean(shopId && categoryId && subcategoryId) && !disabled;

  const loadMore = () => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  };

  const handleListScroll = (event) => {
    const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
    if (scrollHeight - scrollTop - clientHeight < 48) {
      loadMore();
    }
  };

  const handleChange = (event) => {
    const value = event.target.value;
    setSearchTerm(value);
    setOpen(true);

    if (selectedProduct && value !== selectedProduct.productName) {
      clearedByTypingRef.current = true;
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
        <div
          onScroll={handleListScroll}
          className="absolute z-20 mt-2 max-h-80 w-full overflow-y-auto rounded-2xl border border-secondary-200 bg-white p-2 shadow-2xl"
        >
          {isLoading ? (
            <div role="status" aria-busy="true" className="space-y-1">
              <span className="sr-only">Searching catalog</span>
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} aria-hidden="true" className="flex items-start gap-3 rounded-xl px-3 py-3">
                  <Skeleton rounded="rounded-lg" className="h-12 w-12 shrink-0" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Skeleton className="h-3.5 w-2/3" />
                    <Skeleton className="h-2.5 w-1/3" />
                    <Skeleton className="h-2.5 w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="px-4 py-6 text-center text-sm text-secondary-500">
              {query
                ? 'No matching products found in this subcategory.'
                : 'No products in this subcategory yet.'}
            </div>
          ) : (
            <>
              <p className="px-3 pb-1 pt-1 text-xs text-secondary-500">
                Showing {products.length} of {total}
              </p>
              <div className="space-y-1">
                {products.map((product) => (
                  <button
                    key={product._id}
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => handleSelect(product)}
                    disabled={product.alreadyInShop}
                    className="flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-transparent"
                  >
                    <SmartImage
                      src={getMasterProductImage(product)}
                      alt={product.productName}
                      className="h-12 w-12 rounded-lg border border-secondary-100"
                      backdrop={false}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-secondary-900">
                          {product.productName}
                        </p>
                        {product.alreadyInShop && (
                          <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            In your shop
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-secondary-500">
                        {[getMasterProductUnitLabel(product)]
                          .filter(Boolean)
                          .join(' • ')}
                      </p>
                      {product.alreadyInShop ? (
                        <p className="mt-1 text-xs text-secondary-500">
                          Already in your shop
                        </p>
                      ) : (
                        <p className="mt-1 text-xs font-semibold text-primary-700">
                          Admin price {formatCurrency(product.pricing?.defaultPrice || 0)}
                        </p>
                      )}
                      {formatAttributes(product.attributes) && (
                        <p className="mt-1 line-clamp-1 text-xs text-secondary-400">
                          {formatAttributes(product.attributes)}
                        </p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
              {hasNextPage && (
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={loadMore}
                  disabled={isFetchingNextPage}
                  className="mt-1 w-full rounded-xl px-3 py-2 text-center text-sm font-semibold text-primary-700 transition-colors hover:bg-primary-50 disabled:text-secondary-400"
                >
                  {isFetchingNextPage ? <span className="inline-flex items-center gap-2"><Spinner size="sm" /> Loading...</span> : 'Load more'}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default ProductAutocomplete;

