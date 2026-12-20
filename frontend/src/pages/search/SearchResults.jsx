import React, { useState, useEffect, useMemo, Suspense, lazy } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import {
  MagnifyingGlassIcon,
  MapPinIcon,
  ShoppingBagIcon,
  BuildingStorefrontIcon,
  AdjustmentsHorizontalIcon,
  TruckIcon,
  Squares2X2Icon,
  Bars3BottomLeftIcon,
  MapIcon,
  CheckBadgeIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { searchApi } from '../../api/search';
import { isDemoItem, showDemoNotice } from '../../demo/demoNotice';
import { hasProductOptions } from '../../utils/productOptions';
import { useLocation } from '../../context/LocationContext';
import { useCart } from '../../context/CartContext';
import { useCustomerAction } from '../../hooks/useCustomerAction';
import { BUSINESS_CATEGORIES, HOMEPAGE_CATEGORY_GROUPS, SORT_OPTIONS } from '../../utils/constants';
import { getCategoryLabel } from '../../utils/catalogMeta';
import { getOpenStatus } from '../../utils/shopHours';
import { formatCurrency } from '../../utils/helpers';
import { PLACEHOLDERS, resolveImageUrl } from '../../utils/imageUrl';
import ProductCard from '../../components/product/ProductCard';
import ProductListCard from '../../components/product/ProductListCard';
import FacetedFilterSidebar, { MobileFilterSheet } from '../../components/search/FacetedFilterSidebar';
import ActiveFilterChips from '../../components/search/ActiveFilterChips';
import Breadcrumbs from '../../components/seo/Breadcrumbs';
import DemoBadge from '../../components/demo/DemoBadge';
import SmartImage from '../../components/ui/SmartImage';
import { Skeleton, SkeletonScreen, ProductCardSkeleton } from '../../components/ui/Skeleton';
import toast from 'react-hot-toast';

// Lazy-load Leaflet map so it never bloats the main bundle
const NearbyShopsMap = lazy(() => import('../../components/search/NearbyShopsMap'));

const fmtDistance = (d) => {
  const n = parseFloat(d);
  return Number.isNaN(n) ? null : `${n.toFixed(1)} km`;
};

const MatchingProducts = ({ match, className = '' }) => {
  if (!match?.count) return null;
  const more = match.count - match.names.length;
  return (
    <p className={`flex items-start gap-1 text-xs text-emerald-700 ${className}`}>
      <ShoppingBagIcon className="h-3.5 w-3.5 mt-0.5 shrink-0" />
      <span className="line-clamp-2">
        Sells {match.names.join(', ')}
        {more > 0 && ` +${more} more`}
        {match.minPrice > 0 && ` · from ${formatCurrency(match.minPrice)}`}
      </span>
    </p>
  );
};

const ShopResultCard = ({ shop }) => {
  const openStatus = getOpenStatus(shop.businessHours);
  const dist = fmtDistance(shop.distance);
  const outOfRange =
    shop.distance != null &&
    (Number(shop.distance) > Number(shop.deliveryRadius || 25) || Number(shop.distance) > 25);

  return (
    <Link
      to={`/shops/${shop._id}`}
      className="bg-white rounded-2xl overflow-hidden border border-secondary-200/80 shadow-xs hover:shadow-lg hover:border-primary-200 hover:-translate-y-0.5 transition-all duration-200 group flex flex-col"
    >
      <div className="relative h-44 overflow-hidden bg-secondary-100">
        <SmartImage
          src={resolveImageUrl(shop.images?.[0]?.url, PLACEHOLDERS.shop)}
          alt={shop.name}
          fallback={PLACEHOLDERS.shop}
          fit="cover"
          background="bg-secondary-100"
          className="absolute inset-0"
          imgClassName="group-hover:scale-105"
        />
        <DemoBadge item={shop} className="absolute bottom-2.5 right-2.5" />
        {dist && (
          <span className="absolute top-2.5 right-2.5 bg-white/95 px-2 py-0.5 rounded-full text-[11px] font-bold text-secondary-800 shadow-xs flex items-center gap-1">
            <MapPinIcon className="h-3 w-3 text-primary-600" /> {dist}
          </span>
        )}
        {shop.isDeliveryAvailable && (
          <span
            className={`absolute top-2.5 left-2.5 text-white px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 shadow-xs ${
              outOfRange ? 'bg-rose-600/90' : 'bg-emerald-600/95'
            }`}
          >
            <TruckIcon className="h-3 w-3" />
            {outOfRange ? 'Outside delivery range' : 'Delivery'}
          </span>
        )}
      </div>

      <div className="p-3.5 flex flex-col flex-1 gap-1.5">
        <h3 className="font-bold text-secondary-900 group-hover:text-primary-700 transition-colors truncate flex items-center gap-1 text-sm">
          <span className="truncate">{shop.name}</span>
          {shop.status === 'approved' && (
            <CheckBadgeIcon className="h-4 w-4 text-emerald-600 shrink-0" />
          )}
        </h3>
        <p className="text-secondary-500 text-xs flex items-center gap-1 truncate">
          <MapPinIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">
            {shop.address?.city}
            {shop.address?.state ? `, ${shop.address.state}` : ''}
          </span>
        </p>

        <MatchingProducts match={shop.matchingProducts} />

        <div className="mt-auto pt-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="px-2 py-0.5 rounded-md bg-secondary-100 text-secondary-700 text-[11px] font-semibold truncate">
              {getCategoryLabel(shop.businessCategory)}
            </span>
            {openStatus !== null && (
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                  openStatus ? 'bg-emerald-50 text-emerald-700' : 'bg-secondary-100 text-secondary-600'
                }`}
              >
                {openStatus ? 'Open' : 'Closed'}
              </span>
            )}
          </div>
          {shop.rating > 0 && (
            <span className="inline-flex items-center gap-0.5 bg-emerald-700 text-white px-1.5 py-0.5 rounded text-[11px] font-bold shrink-0 price-tabular">
              {shop.rating.toFixed(1)}
              <StarIconSolid className="h-2.5 w-2.5" />
            </span>
          )}
        </div>
      </div>
    </Link>
  );
};

const SearchResults = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { location, getCurrentLocation, radius: sharedRadius } = useLocation();
  const { addToCart } = useCart();
  const { requireCustomer } = useCustomerAction();
  const defaultRadius = String(sharedRadius);

  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'all');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
  const [showMap, setShowMap] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState({ shops: [], products: [], totalShops: 0, totalProducts: 0 });

  const searchTerm = searchParams.get('q') || '';

  const filters = useMemo(
    () => ({
      category: searchParams.get('category') || '',
      categoryGroup: searchParams.get('categoryGroup') || '',
      categoryId: searchParams.get('categoryId') || '',
      subcategoryId: searchParams.get('subcategoryId') || '',
      masterProductId: searchParams.get('masterProductId') || '',
      productVariantId: searchParams.get('productVariantId') || '',
      minPrice: searchParams.get('minPrice') || '',
      maxPrice: searchParams.get('maxPrice') || '',
      radius: searchParams.get('radius') || defaultRadius,
      sortBy: searchParams.get('sortBy') || 'relevance',
      inStock: searchParams.get('inStock') || '',
      deliveryOnly: searchParams.get('deliveryOnly') || '',
      openNow: searchParams.get('openNow') || '',
      minRating: searchParams.get('minRating') || '',
      minDiscount: searchParams.get('minDiscount') || '',
    }),
    [searchParams, defaultRadius]
  );

  // Follow tab changes from header scope selector
  useEffect(() => {
    const t = searchParams.get('tab');
    if (t && ['all', 'shops', 'products'].includes(t)) setActiveTab(t);
  }, [searchParams]);

  const updateFilters = (next) => {
    const params = new URLSearchParams(searchParams);
    Object.entries(next).forEach(([key, value]) => {
      if (value) params.set(key, String(value));
      else params.delete(key);
    });
    setSearchParams(params, { replace: true });
  };

  const clearFilters = () => {
    const params = new URLSearchParams();
    if (searchTerm) params.set('q', searchTerm);
    if (activeTab !== 'all') params.set('tab', activeTab);
    setSearchParams(params, { replace: true });
  };

  const switchTab = (tab) => {
    setActiveTab(tab);
    const params = new URLSearchParams(searchParams);
    if (tab === 'all') params.delete('tab');
    else params.set('tab', tab);
    setSearchParams(params, { replace: true });
  };

  // Run search whenever URL query, filters, activeTab, or location changes
  useEffect(() => {
    if (!location) return undefined;
    let cancelled = false;

    const performSearch = async () => {
      try {
        setLoading(true);
        const baseParams = {
          q: searchTerm,
          lat: location.lat,
          lng: location.lng,
          ...(filters.category && { category: filters.category }),
          ...(filters.categoryGroup && { categoryGroup: filters.categoryGroup }),
          ...(filters.categoryId && { categoryId: filters.categoryId }),
          ...(filters.subcategoryId && { subcategoryId: filters.subcategoryId }),
          ...(filters.masterProductId && { masterProductId: filters.masterProductId }),
          ...(filters.productVariantId && { productVariantId: filters.productVariantId }),
          ...(filters.minPrice && { minPrice: filters.minPrice }),
          ...(filters.maxPrice && { maxPrice: filters.maxPrice }),
          ...(filters.radius && { radius: filters.radius }),
          ...(filters.sortBy && { sortBy: filters.sortBy }),
          ...(filters.inStock && { inStock: filters.inStock }),
        };

        if (activeTab === 'all') {
          const response = await searchApi.combinedSearch(baseParams);
          let data = response.data || { shops: [], products: [] };
          if ((data.shops?.length || 0) < 5 && parseFloat(baseParams.radius || '10') < 200) {
            try {
              const fb = await searchApi.combinedSearch({ ...baseParams, radius: 200 });
              const seenS = new Set((data.shops || []).map((s) => s._id));
              const seenP = new Set((data.products || []).map((p) => p._id));
              const mergedShops = [...(data.shops || [])];
              const mergedProducts = [...(data.products || [])];
              (fb.data?.shops || []).forEach((s) => { if (!seenS.has(s._id)) { seenS.add(s._id); mergedShops.push(s); } });
              (fb.data?.products || []).forEach((p) => { if (!seenP.has(p._id)) { seenP.add(p._id); mergedProducts.push(p); } });
              data = {
                ...data,
                shops: mergedShops,
                products: mergedProducts,
                totalShops: Math.max(data.totalShops || 0, mergedShops.length),
                totalProducts: Math.max(data.totalProducts || 0, mergedProducts.length),
              };
            } catch { /* fallback ignored */ }
          }
          if (!cancelled) setResults(data);
        } else if (activeTab === 'shops') {
          const response = await searchApi.searchShops(baseParams);
          let shops = response.data?.shops || [];
          let total = response.data?.pagination?.total || shops.length;
          if (shops.length < 5 && parseFloat(baseParams.radius || '10') < 200) {
            try {
              const fb = await searchApi.searchShops({ ...baseParams, radius: 200 });
              const seen = new Set(shops.map((s) => s._id));
              (fb.data?.shops || []).forEach((s) => { if (!seen.has(s._id)) { seen.add(s._id); shops.push(s); } });
              total = Math.max(total, shops.length);
            } catch { /* ignore */ }
          }
          if (!cancelled) setResults({ shops, products: [], totalShops: total, totalProducts: 0 });
        } else {
          const response = await searchApi.searchProducts(baseParams);
          let products = response.data?.products || [];
          let total = response.data?.pagination?.total || products.length;
          if (products.length < 5 && parseFloat(baseParams.radius || '10') < 200) {
            try {
              const fb = await searchApi.searchProducts({ ...baseParams, radius: 200 });
              const seen = new Set(products.map((p) => p._id));
              (fb.data?.products || []).forEach((p) => { if (!seen.has(p._id)) { seen.add(p._id); products.push(p); } });
              total = Math.max(total, products.length);
            } catch { /* ignore */ }
          }
          if (!cancelled) setResults({ shops: [], products, totalShops: 0, totalProducts: total });
        }
      } catch {
        if (!cancelled) toast.error('Search failed. Please try again.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    performSearch();
    return () => { cancelled = true; };
  }, [location, activeTab, searchTerm, filters]);

  // Apply client-side enrichment facets cleanly without breaking API pagination
  const filteredShops = useMemo(() => {
    return (results.shops || []).filter((shop) => {
      if (filters.deliveryOnly === 'true' && !shop.isDeliveryAvailable) return false;
      if (filters.openNow === 'true' && getOpenStatus(shop.businessHours) !== true) return false;
      if (filters.minRating && Number(shop.rating || 0) < Number(filters.minRating)) return false;
      return true;
    });
  }, [results.shops, filters.deliveryOnly, filters.openNow, filters.minRating]);

  const filteredProducts = useMemo(() => {
    return (results.products || []).filter((product) => {
      if (filters.inStock === 'true' && product.isInStock === false) return false;
      if (filters.minRating && Number(product.rating || 0) < Number(filters.minRating)) return false;
      if (filters.minDiscount) {
        const pct = product.mrp > product.price ? Math.round(((product.mrp - product.price) / product.mrp) * 100) : 0;
        if (pct < Number(filters.minDiscount)) return false;
      }
      return true;
    });
  }, [results.products, filters.inStock, filters.minRating, filters.minDiscount]);

  const handleAddToCart = (product) => {
    if (isDemoItem(product)) { showDemoNotice(); return; }
    if (!requireCustomer('Please login to add to cart')) return;
    if (hasProductOptions(product)) { navigate(`/products/${product._id}`); return; }
    addToCart(product, product.shop?._id || product.shop);
  };

  // Build removable active chips
  const activeChips = useMemo(() => {
    const chips = [];
    if (filters.category) {
      chips.push({ key: 'category', label: getCategoryLabel(filters.category), onRemove: () => updateFilters({ ...filters, category: '' }) });
    }
    if (filters.categoryGroup) {
      const g = HOMEPAGE_CATEGORY_GROUPS.find((x) => x.value === filters.categoryGroup);
      chips.push({ key: 'categoryGroup', label: g?.label || filters.categoryGroup, onRemove: () => updateFilters({ ...filters, categoryGroup: '' }) });
    }
    if (filters.categoryId) {
      chips.push({ key: 'categoryId', label: 'Category filtered', onRemove: () => updateFilters({ ...filters, categoryId: '', subcategoryId: '', masterProductId: '', productVariantId: '' }) });
    }
    if (filters.minPrice || filters.maxPrice) {
      const label = filters.minPrice && filters.maxPrice
        ? `₹${filters.minPrice} – ₹${filters.maxPrice}`
        : filters.minPrice ? `₹${filters.minPrice}+` : `Under ₹${filters.maxPrice}`;
      chips.push({ key: 'price', label, onRemove: () => updateFilters({ ...filters, minPrice: '', maxPrice: '' }) });
    }
    if (filters.inStock === 'true') {
      chips.push({ key: 'inStock', label: 'In Stock', onRemove: () => updateFilters({ ...filters, inStock: '' }) });
    }
    if (filters.deliveryOnly === 'true') {
      chips.push({ key: 'deliveryOnly', label: 'Delivery', onRemove: () => updateFilters({ ...filters, deliveryOnly: '' }) });
    }
    if (filters.openNow === 'true') {
      chips.push({ key: 'openNow', label: 'Open Now', onRemove: () => updateFilters({ ...filters, openNow: '' }) });
    }
    if (filters.minRating) {
      chips.push({ key: 'minRating', label: `${filters.minRating}★ & up`, onRemove: () => updateFilters({ ...filters, minRating: '' }) });
    }
    if (filters.minDiscount) {
      chips.push({ key: 'minDiscount', label: `${filters.minDiscount}%+ off`, onRemove: () => updateFilters({ ...filters, minDiscount: '' }) });
    }
    if (searchParams.get('radius') && searchParams.get('radius') !== defaultRadius) {
      chips.push({ key: 'radius', label: `Within ${filters.radius} km`, onRemove: () => updateFilters({ ...filters, radius: '' }) });
    }
    return chips;
  }, [filters, searchParams, defaultRadius]);

  const totalVisible =
    (activeTab === 'all' ? filteredShops.length + filteredProducts.length : activeTab === 'shops' ? filteredShops.length : filteredProducts.length);

  // Location required screen
  if (!location) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white rounded-2xl border border-secondary-200 shadow-sm p-8 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-primary-50 text-primary-600 flex items-center justify-center">
            <MapPinIcon className="h-8 w-8" />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-secondary-900">Set your location</h1>
          <p className="text-sm text-secondary-500 mt-2 mb-6 leading-relaxed">
            Allow location access to discover nearby shops, live product stock, and distances around you.
          </p>
          <button
            type="button"
            onClick={getCurrentLocation}
            className="w-full py-3 px-6 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-sm shadow-sm transition-colors"
          >
            Enable Location
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-10">
      {/* Sub-header: Breadcrumbs + Tabs + Controls */}
      <div className="bg-white border-b border-secondary-200/80">
        <div className="container-custom py-3 space-y-2.5">
          <Breadcrumbs
            items={[
              { name: 'Home', to: '/' },
              { name: searchTerm ? `Search: "${searchTerm}"` : 'Explore Nearby' },
            ]}
          />

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* Result Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
              {[
                { id: 'all', label: 'All', count: filteredShops.length + filteredProducts.length },
                { id: 'products', label: 'Products', count: filteredProducts.length },
                { id: 'shops', label: 'Shops', count: filteredShops.length },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-secondary-900 text-white border-secondary-900'
                      : 'bg-white text-secondary-700 border-secondary-200 hover:border-secondary-300'
                  }`}
                >
                  <span>{tab.label}</span>
                  {!loading && tab.count > 0 && (
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] price-tabular ${activeTab === tab.id ? 'bg-white/20' : 'bg-secondary-100 text-secondary-600'}`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}

              {/* Quick mobile-friendly Nearby toggle (bug fixed: uses defaultRadius!) */}
              <button
                type="button"
                onClick={() => updateFilters({ ...filters, radius: filters.radius === '2' ? defaultRadius : '2' })}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors shrink-0 lg:hidden ${
                  filters.radius === '2'
                    ? 'bg-primary-600 text-white border-primary-600'
                    : 'bg-white text-secondary-700 border-secondary-200'
                }`}
              >
                <MapPinIcon className="h-3.5 w-3.5" />
                Nearby (2 km)
              </button>
            </div>

            {/* Right controls: Map toggle, View toggle, Sort, Mobile Filter button */}
            <div className="flex items-center gap-2">
              {(activeTab === 'all' || activeTab === 'shops') && (
                <button
                  type="button"
                  onClick={() => setShowMap((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                    showMap
                      ? 'bg-primary-50 border-primary-300 text-primary-700'
                      : 'bg-white border-secondary-200 text-secondary-700 hover:bg-secondary-50'
                  }`}
                >
                  <MapIcon className="h-4 w-4" />
                  <span className="hidden sm:inline">{showMap ? 'Hide Map' : 'Map View'}</span>
                </button>
              )}

              {activeTab !== 'shops' && (
                <div className="hidden sm:flex items-center rounded-xl border border-secondary-200 bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-label="Grid view"
                    className={`p-1.5 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-secondary-900 text-white' : 'text-secondary-500 hover:text-secondary-800'}`}
                  >
                    <Squares2X2Icon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    aria-label="List view"
                    className={`p-1.5 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-secondary-900 text-white' : 'text-secondary-500 hover:text-secondary-800'}`}
                  >
                    <Bars3BottomLeftIcon className="h-4 w-4" />
                  </button>
                </div>
              )}

              <select
                value={filters.sortBy}
                onChange={(e) => updateFilters({ ...filters, sortBy: e.target.value })}
                aria-label="Sort results"
                className="px-3 py-1.5 rounded-xl border border-secondary-200 bg-white text-xs font-bold text-secondary-700 focus:outline-none focus:ring-2 focus:ring-primary-500/30"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-secondary-200 bg-white text-xs font-bold text-secondary-800"
              >
                <AdjustmentsHorizontalIcon className="h-4 w-4" />
                Filters
                {activeChips.length > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-primary-600 text-white text-[10px] flex items-center justify-center price-tabular">
                    {activeChips.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content: Left Sidebar + Results */}
      <div className="container-custom pt-5 flex gap-5 items-start">
        <FacetedFilterSidebar
          filters={filters}
          onChange={updateFilters}
          onClear={clearFilters}
        />

        <div className="flex-1 min-w-0 space-y-5">
          {/* Result Summary + Active Filter Chips */}
          <div className="space-y-2">
            <p className="text-sm text-secondary-600">
              {loading ? (
                <span className="skeleton inline-block h-4 w-48 rounded" />
              ) : (
                <>
                  Showing <strong className="text-secondary-900 price-tabular">{totalVisible}</strong> results
                  {searchTerm && <> for <strong className="text-primary-700">"{searchTerm}"</strong></>}
                  {' '}within <strong className="text-secondary-900">{filters.radius} km</strong>
                </>
              )}
            </p>
            <ActiveFilterChips chips={activeChips} onClearAll={clearFilters} />
          </div>

          {/* Interactive Leaflet Map (lazy-loaded) */}
          {showMap && (activeTab === 'all' || activeTab === 'shops') && (
            <Suspense fallback={<div className="skeleton h-[360px] w-full rounded-2xl" />}>
              <NearbyShopsMap
                userLocation={location}
                shops={filteredShops}
                radiusKm={Number(filters.radius) || 10}
                className="h-[340px] sm:h-[400px]"
              />
            </Suspense>
          )}

          {loading ? (
            <SkeletonScreen label="Searching" className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="bg-white rounded-2xl border border-secondary-200/80 overflow-hidden">
                    <Skeleton rounded="rounded-none" className="h-44 w-full" />
                    <div className="p-3.5 space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                {Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)}
              </div>
            </SkeletonScreen>
          ) : (
            <>
              {/* Shops Section */}
              {(activeTab === 'all' || activeTab === 'shops') && filteredShops.length > 0 && (
                <section className="space-y-3">
                  {activeTab === 'all' && (
                    <div className="flex items-center justify-between">
                      <h2 className="text-base sm:text-lg font-extrabold text-secondary-900 flex items-center gap-2">
                        <BuildingStorefrontIcon className="h-5 w-5 text-primary-600" />
                        Shops ({filteredShops.length})
                      </h2>
                      <button
                        type="button"
                        onClick={() => switchTab('shops')}
                        className="text-xs font-bold text-primary-700 hover:underline"
                      >
                        View all shops →
                      </button>
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-4">
                    {filteredShops.map((shop) => (
                      <ShopResultCard key={shop._id} shop={shop} />
                    ))}
                  </div>
                </section>
              )}

              {/* Products Section */}
              {(activeTab === 'all' || activeTab === 'products') && filteredProducts.length > 0 && (
                <section className="space-y-3">
                  {activeTab === 'all' && (
                    <div className="flex items-center justify-between">
                      <h2 className="text-base sm:text-lg font-extrabold text-secondary-900 flex items-center gap-2">
                        <ShoppingBagIcon className="h-5 w-5 text-primary-600" />
                        Products ({filteredProducts.length})
                      </h2>
                      <button
                        type="button"
                        onClick={() => switchTab('products')}
                        className="text-xs font-bold text-primary-700 hover:underline"
                      >
                        View all products →
                      </button>
                    </div>
                  )}
                  {viewMode === 'list' ? (
                    <div className="space-y-3">
                      {filteredProducts.map((product) => (
                        <ProductListCard
                          key={product._id}
                          product={product}
                          onAddToCart={handleAddToCart}
                          deliveryText={fmtDistance(product.distance) ? `${fmtDistance(product.distance)} away` : undefined}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                      {filteredProducts.map((product) => (
                        <ProductCard
                          key={product._id}
                          product={product}
                          onAddToCart={handleAddToCart}
                          deliveryText={fmtDistance(product.distance) ? `${fmtDistance(product.distance)} away` : undefined}
                        />
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* Empty State */}
              {totalVisible === 0 && (
                <div className="bg-white rounded-2xl border border-secondary-200/80 py-16 px-6 text-center">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-secondary-100 flex items-center justify-center">
                    <MagnifyingGlassIcon className="h-8 w-8 text-secondary-400" />
                  </div>
                  <h3 className="text-lg font-extrabold text-secondary-900">No matching results</h3>
                  <p className="text-sm text-secondary-500 mt-1.5 max-w-md mx-auto">
                    Try widening your distance radius, clearing some filters, or checking a different keyword.
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold"
                    >
                      Clear Filters
                    </button>
                    <button
                      type="button"
                      onClick={() => updateFilters({ ...filters, radius: '200' })}
                      className="px-5 py-2.5 rounded-xl border border-secondary-200 text-secondary-700 hover:bg-secondary-50 text-sm font-bold"
                    >
                      Search 200 km
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Real Mobile Filter Bottom Sheet (previously missing!) */}
      <MobileFilterSheet
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        filters={filters}
        onChange={updateFilters}
        onClear={clearFilters}
        resultCount={totalVisible}
      />
    </div>
  );
};

export default SearchResults;
