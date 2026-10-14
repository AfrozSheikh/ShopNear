import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useInfiniteQuery } from '@tanstack/react-query';
import { MagnifyingGlassIcon, MapPinIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { locationsApi } from '../../api/locations';
import ProductCard from '../product/ProductCard';
import SmartImage from '../ui/SmartImage';
import { Spinner } from '../ui/Loader';
import { getShopImage, getServiceImage, PLACEHOLDERS } from '../../utils/imageUrl';
import { BUSINESS_CATEGORIES } from '../../utils/constants';
import { formatCurrency } from '../../utils/helpers';
import { hasProductOptions } from '../../utils/productOptions';
import { useCart } from '../../context/CartContext';
import { useCustomerAction } from '../../hooks/useCustomerAction';

const categoryLabel = (value) => BUSINESS_CATEGORIES.find((c) => c.value === value)?.label || value;

const ShopTile = ({ shop }) => (
  <Link
    to={`/shops/${shop._id}`}
    className="flex items-center gap-3 p-3 rounded-xl border border-secondary-100 bg-white hover:border-primary-200 hover:shadow-sm transition-all min-w-0"
  >
    <SmartImage src={getShopImage(shop)} alt="" fallback={PLACEHOLDERS.shop} backdrop={false} className="w-14 h-14 rounded-lg shrink-0" />
    <span className="min-w-0">
      <span className="block font-semibold text-sm text-secondary-900 truncate">{shop.name}</span>
      <span className="block text-xs text-secondary-500 truncate">{categoryLabel(shop.businessCategory)}</span>
      <span className="flex items-center gap-1 text-xs text-secondary-400 truncate">
        <MapPinIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
        {shop.cityName || shop.address?.city}
        {shop.isDeliveryAvailable ? ` · Delivers within ${shop.deliveryRadius} km` : ' · Pickup'}
      </span>
    </span>
  </Link>
);

const ServiceTile = ({ service }) => {
  const price = service.discountPrice && service.discountPrice < service.basePrice ? service.discountPrice : service.basePrice;
  return (
    <Link
      to={`/services/${service._id}`}
      className="flex items-center gap-3 p-3 rounded-xl border border-secondary-100 bg-white hover:border-primary-200 hover:shadow-sm transition-all min-w-0"
    >
      <SmartImage src={getServiceImage(service)} alt="" fallback={PLACEHOLDERS.service} backdrop={false} className="w-14 h-14 rounded-lg shrink-0" />
      <span className="min-w-0">
        <span className="block font-semibold text-sm text-secondary-900 truncate">{service.name}</span>
        <span className="block text-xs text-secondary-500 truncate">
          {[service.categoryDetails?.name || service.category, service.shop?.name].filter(Boolean).join(' · ')}
        </span>
        {price > 0 && (
          <span className="block text-xs font-bold text-primary-600">
            {formatCurrency(price)}{service.durationMinutes ? ` · ${service.durationMinutes} min` : ''}
          </span>
        )}
      </span>
    </Link>
  );
};

/**
 * One listing section of a location page: shops, products or services in a
 * state, city or city + category. Filtering and paging happen on the server;
 * "Load more" appends the next page without changing the URL, so paging never
 * creates extra indexable addresses.
 *
 * @param {{state: string, city?: string, category?: string}} scope
 * @param {'shops'|'products'|'services'} type
 */
const LocationListings = ({ scope, type, title, searchable = false, hideWhenEmpty = false, initialTotal, onFirstPage }) => {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { requireCustomer } = useCustomerAction();
  const [draft, setDraft] = useState('');
  const [q, setQ] = useState('');

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, isError, refetch } = useInfiniteQuery({
    queryKey: ['location-listings', scope.state, scope.city || '', scope.category || '', type, q],
    queryFn: async ({ pageParam }) =>
      (await locationsApi.getListings({ ...scope, type, page: pageParam, ...(q && { q }) })).data,
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.pages ? last.page + 1 : undefined),
    staleTime: 5 * 60 * 1000,
  });

  const items = data?.pages.flatMap((p) => p.items) || [];
  const total = data?.pages[0]?.total ?? initialTotal ?? 0;

  // Lets the page describe its first results in structured data.
  const firstPage = data?.pages[0]?.items;
  useEffect(() => {
    if (firstPage && onFirstPage) onFirstPage(firstPage);
  }, [firstPage]); // eslint-disable-line react-hooks/exhaustive-deps
  const headingId = `loc-${type}-heading`;

  // Sections that might be empty for this place (services on a grocery page)
  // are left out rather than shown as "(0)".
  if (hideWhenEmpty && !q && !isLoading && !isError && total === 0) return null;

  const handleAddToCart = (product) => {
    if (!requireCustomer('Please login to add to cart')) return;
    if (hasProductOptions(product)) { navigate(`/products/${product._id}`); return; }
    addToCart(product, product.shop?._id || product.shop);
  };

  return (
    <section aria-labelledby={headingId} className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id={headingId} className="text-lg sm:text-xl font-extrabold text-secondary-900">
          {title} <span className="text-secondary-400 font-semibold text-base tabular-nums">({total})</span>
        </h2>
        {searchable && (
          <form
            onSubmit={(e) => { e.preventDefault(); setQ(draft.trim().slice(0, 60)); }}
            className="relative w-full sm:w-72"
            role="search"
          >
            <label htmlFor={`loc-search-${type}`} className="sr-only">Search {title.toLowerCase()}</label>
            <input
              id={`loc-search-${type}`}
              type="search"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={60}
              placeholder={`Search ${type}…`}
              className="w-full pl-9 pr-9 py-2 text-sm rounded-xl border border-secondary-200 bg-white focus:outline-none focus:ring-2 focus:ring-primary-400"
            />
            <MagnifyingGlassIcon className="absolute left-3 top-2.5 h-4 w-4 text-secondary-400" aria-hidden="true" />
            {q && (
              <button type="button" onClick={() => { setDraft(''); setQ(''); }} className="absolute right-2 top-2 p-0.5 text-secondary-400 hover:text-secondary-700" aria-label="Clear search">
                <XMarkIcon className="h-4 w-4" />
              </button>
            )}
          </form>
        )}
      </div>

      {isLoading ? (
        <div className="py-8 flex justify-center"><Spinner size="md" /></div>
      ) : isError ? (
        <p className="text-sm text-secondary-500">
          Could not load {title.toLowerCase()}.{' '}
          <button type="button" onClick={() => refetch()} className="text-primary-600 font-semibold hover:underline">Try again</button>
        </p>
      ) : items.length === 0 ? (
        <p className="text-sm text-secondary-500 bg-secondary-50 rounded-xl px-4 py-6 text-center">
          {q ? `No ${title.toLowerCase()} match "${q}" here.` : `No ${title.toLowerCase()} listed here yet.`}
        </p>
      ) : type === 'products' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {items.map((product) => (
            <ProductCard key={product._id} product={product} onAddToCart={handleAddToCart} size="compact" />
          ))}
        </div>
      ) : (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map((item) => (
            <li key={item._id} className="min-w-0">
              {type === 'shops' ? <ShopTile shop={item} /> : <ServiceTile service={item} />}
            </li>
          ))}
        </ul>
      )}

      {hasNextPage && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl border border-secondary-200 text-sm font-semibold text-secondary-700 hover:border-primary-300 hover:text-primary-700 disabled:opacity-60"
          >
            {isFetchingNextPage && <Spinner size="xs" />}
            Load more {title.toLowerCase()}
          </button>
        </div>
      )}
    </section>
  );
};

export default LocationListings;
