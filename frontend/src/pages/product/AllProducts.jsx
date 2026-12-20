import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { isDemoItem, showDemoNotice } from '../../demo/demoNotice';
import { hasProductOptions } from '../../utils/productOptions';
import { StaticPageSeo } from '../../components/seo/Seo';
import {
  MapPinIcon,
  CubeTransparentIcon,
  AdjustmentsHorizontalIcon,
  Squares2X2Icon,
  Bars3BottomLeftIcon,
} from '@heroicons/react/24/outline';
import { productsApi } from '../../api/products';
import CatalogCategoryLinks from '../../components/seo/CatalogCategoryLinks';
import Breadcrumbs from '../../components/seo/Breadcrumbs';
import ProductCard from '../../components/product/ProductCard';
import ProductListCard from '../../components/product/ProductListCard';
import FacetedFilterSidebar, { MobileFilterSheet } from '../../components/search/FacetedFilterSidebar';
import ActiveFilterChips from '../../components/search/ActiveFilterChips';
import { SkeletonScreen, ProductCardSkeleton } from '../../components/ui/Skeleton';
import { Spinner } from '../../components/ui/Loader';
import { useCart } from '../../context/CartContext';
import { useCustomerAction } from '../../hooks/useCustomerAction';
import { useLocation } from '../../context/LocationContext';
import toast from 'react-hot-toast';

const SORT_OPTIONS = [
  { value: 'createdAt:-1', label: 'Newest First' },
  { value: 'price:1', label: 'Price: Low to High' },
  { value: 'price:-1', label: 'Price: High to Low' },
  { value: 'name:1', label: 'Name: A–Z' },
];

const AllProducts = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { addToCart } = useCart();
  const { requireCustomer } = useCustomerAction();
  const { location, getCurrentLocation, radius: searchRadius, setRadius: setSearchRadius } = useLocation();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [sort, setSort] = useState('createdAt:-1');

  const search = searchParams.get('q') || '';
  const filters = useMemo(
    () => ({
      categoryId: searchParams.get('categoryId') || '',
      subcategoryId: searchParams.get('subcategoryId') || '',
      masterProductId: searchParams.get('masterProductId') || '',
      productVariantId: searchParams.get('productVariantId') || '',
      inStock: searchParams.get('inStock') || '',
      minPrice: searchParams.get('minPrice') || '',
      maxPrice: searchParams.get('maxPrice') || '',
      minRating: searchParams.get('minRating') || '',
      minDiscount: searchParams.get('minDiscount') || '',
      radius: String(searchRadius),
    }),
    [searchParams, searchRadius]
  );

  const updateFilters = (next) => {
    if (next.radius && String(next.radius) !== String(searchRadius)) {
      setSearchRadius(next.radius);
    }
    const params = new URLSearchParams(searchParams);
    ['categoryId', 'subcategoryId', 'masterProductId', 'productVariantId', 'inStock', 'minPrice', 'maxPrice', 'minRating', 'minDiscount'].forEach((key) => {
      if (next[key]) params.set(key, String(next[key]));
      else params.delete(key);
    });
    setSearchParams(params, { replace: true });
  };

  const LIMIT = 20;

  const buildParams = useCallback((pg = 1) => {
    const [sortBy, sortOrder] = sort.split(':');
    return {
      page: pg,
      limit: LIMIT,
      sortBy,
      sortOrder,
      ...(search && { search }),
      ...(filters.categoryId && { categoryId: filters.categoryId }),
      ...(filters.subcategoryId && { subcategoryId: filters.subcategoryId }),
      ...(filters.masterProductId && { masterProductId: filters.masterProductId }),
      ...(filters.productVariantId && { productVariantId: filters.productVariantId }),
      ...(filters.inStock === 'true' && { inStock: 'true' }),
      ...(filters.minPrice && { minPrice: filters.minPrice }),
      ...(filters.maxPrice && { maxPrice: filters.maxPrice }),
      ...(location && { lat: location.lat, lng: location.lng, radius: searchRadius }),
    };
  }, [search, filters, sort, location, searchRadius]);

  const fetchProducts = useCallback(async (pg = 1, append = false) => {
    try {
      if (pg === 1) setLoading(true);
      else setLoadingMore(true);
      const apiCall = location ? productsApi.searchProducts : productsApi.getAllProducts;
      const res = await apiCall(buildParams(pg));
      const newProducts = res.data.products || [];
      const pagination = res.data.pagination || { total: newProducts.length, pages: 1 };
      setProducts((prev) => (append ? [...prev, ...newProducts] : newProducts));
      setTotal(pagination.total);
      setHasMore(pg < pagination.pages);
      setPage(pg);
    } catch {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [buildParams, location]);

  useEffect(() => {
    fetchProducts(1, false);
  }, [fetchProducts]);

  const visibleProducts = useMemo(() => {
    return products.filter((p) => {
      if (filters.minRating && Number(p.rating || 0) < Number(filters.minRating)) return false;
      if (filters.minDiscount) {
        const pct = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
        if (pct < Number(filters.minDiscount)) return false;
      }
      return true;
    });
  }, [products, filters.minRating, filters.minDiscount]);

  const handleAddToCart = (product) => {
    if (isDemoItem(product)) { showDemoNotice(); return; }
    if (!requireCustomer('Please login to add to cart')) return;
    if (hasProductOptions(product)) { navigate(`/products/${product._id}`); return; }
    addToCart(product, product.shop?._id || product.shop);
  };

  const clearFilters = () => {
    setSort('createdAt:-1');
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const activeChips = useMemo(() => {
    const chips = [];
    if (search) chips.push({ key: 'q', label: `"${search}"`, onRemove: () => { const p = new URLSearchParams(searchParams); p.delete('q'); setSearchParams(p, { replace: true }); } });
    if (filters.categoryId) chips.push({ key: 'categoryId', label: 'Category filtered', onRemove: () => updateFilters({ ...filters, categoryId: '', subcategoryId: '', masterProductId: '', productVariantId: '' }) });
    if (filters.inStock === 'true') chips.push({ key: 'inStock', label: 'In Stock', onRemove: () => updateFilters({ ...filters, inStock: '' }) });
    if (filters.minPrice || filters.maxPrice) {
      const label = filters.minPrice && filters.maxPrice ? `₹${filters.minPrice} – ₹${filters.maxPrice}` : filters.minPrice ? `₹${filters.minPrice}+` : `Under ₹${filters.maxPrice}`;
      chips.push({ key: 'price', label, onRemove: () => updateFilters({ ...filters, minPrice: '', maxPrice: '' }) });
    }
    if (filters.minRating) chips.push({ key: 'minRating', label: `${filters.minRating}★ & up`, onRemove: () => updateFilters({ ...filters, minRating: '' }) });
    if (filters.minDiscount) chips.push({ key: 'minDiscount', label: `${filters.minDiscount}%+ off`, onRemove: () => updateFilters({ ...filters, minDiscount: '' }) });
    return chips;
  }, [search, filters, searchParams]);

  return (
    <>
      <StaticPageSeo path="/products" />
      <div className="min-h-screen pb-12">
        {/* Page Header */}
        <div className="bg-white border-b border-secondary-200/80">
          <div className="container-custom py-4 space-y-2.5">
            <Breadcrumbs items={[{ name: 'Home', to: '/' }, { name: 'All Products' }]} />
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-secondary-900">All Products</h1>
                <p className="text-secondary-500 text-xs sm:text-sm mt-0.5">
                  {location
                    ? `Live local inventory within ${searchRadius} km`
                    : 'Set your location to sort by distance from nearby shops'}
                </p>
              </div>
              {!location && (
                <button
                  type="button"
                  onClick={getCurrentLocation}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold shrink-0 self-start sm:self-auto"
                >
                  <MapPinIcon className="h-4 w-4" /> Enable Location
                </button>
              )}
            </div>
            <CatalogCategoryLinks categoryId={filters.categoryId} subcategoryId={filters.subcategoryId} />
          </div>
        </div>

        {/* Main Sidebar + Grid Layout */}
        <div className="container-custom pt-5 flex gap-5 items-start">
          <FacetedFilterSidebar
            filters={filters}
            onChange={updateFilters}
            onClear={clearFilters}
            showShopCategory={false}
            showQuickToggles
          />

          <div className="flex-1 min-w-0 space-y-4">
            {/* Toolbar */}
            <div className="bg-white rounded-2xl border border-secondary-200/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
              <p className="text-xs sm:text-sm text-secondary-600">
                {loading ? (
                  <span className="skeleton inline-block h-4 w-40 rounded" />
                ) : (
                  <>
                    Showing <strong className="text-secondary-900 price-tabular">{visibleProducts.length}</strong> of{' '}
                    <strong className="text-secondary-900 price-tabular">{total}</strong> products
                  </>
                )}
              </p>

              <div className="flex items-center gap-2">
                <div className="hidden sm:flex items-center rounded-xl border border-secondary-200 bg-secondary-50 p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-label="Grid view"
                    className={`p-1.5 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-secondary-900 text-white' : 'text-secondary-500'}`}
                  >
                    <Squares2X2Icon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    aria-label="List view"
                    className={`p-1.5 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-secondary-900 text-white' : 'text-secondary-500'}`}
                  >
                    <Bars3BottomLeftIcon className="h-4 w-4" />
                  </button>
                </div>

                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  aria-label="Sort products"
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

            <ActiveFilterChips chips={activeChips} onClearAll={clearFilters} />

            {/* Products Grid / List */}
            {loading ? (
              <SkeletonScreen label="Loading products">
                <div aria-hidden="true" className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                  {Array.from({ length: 12 }).map((_, i) => <ProductCardSkeleton key={i} />)}
                </div>
              </SkeletonScreen>
            ) : visibleProducts.length === 0 ? (
              <div className="bg-white rounded-2xl border border-secondary-200/80 text-center py-16 px-6">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-secondary-100 rounded-2xl mb-4">
                  <CubeTransparentIcon className="h-8 w-8 text-secondary-400" />
                </div>
                <h3 className="text-lg font-extrabold text-secondary-900">No products found</h3>
                <p className="text-sm text-secondary-500 mt-1 mb-5">Try adjusting your filters or distance radius.</p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-bold hover:bg-primary-700"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <>
                {viewMode === 'list' ? (
                  <div className="space-y-3">
                    {visibleProducts.map((product) => (
                      <ProductListCard key={product._id} product={product} onAddToCart={handleAddToCart} />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                    {visibleProducts.map((product) => (
                      <ProductCard key={product._id} product={product} onAddToCart={handleAddToCart} />
                    ))}
                  </div>
                )}

                {hasMore && (
                  <div className="text-center pt-4 space-y-2">
                    <div className="max-w-xs mx-auto h-1.5 rounded-full bg-secondary-200 overflow-hidden">
                      <div
                        className="h-full bg-primary-600 rounded-full transition-all"
                        style={{ width: `${Math.min(100, Math.round((products.length / Math.max(total, 1)) * 100))}%` }}
                      />
                    </div>
                    <p className="text-xs text-secondary-500 price-tabular">
                      Viewed {products.length} of {total} products
                    </p>
                    <button
                      type="button"
                      onClick={() => fetchProducts(page + 1, true)}
                      disabled={loadingMore}
                      className="px-8 py-2.5 bg-white border border-secondary-300 text-secondary-800 font-bold text-sm rounded-xl hover:border-primary-400 hover:text-primary-700 transition-colors disabled:opacity-50"
                    >
                      {loadingMore ? (
                        <span className="inline-flex items-center gap-2"><Spinner size="sm" /> Loading…</span>
                      ) : `Load More (${total - products.length} left)`}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <MobileFilterSheet
          open={mobileFiltersOpen}
          onClose={() => setMobileFiltersOpen(false)}
          filters={filters}
          onChange={updateFilters}
          onClear={clearFilters}
          showShopCategory={false}
          resultCount={visibleProducts.length}
        />
      </div>
    </>
  );
};

export default AllProducts;
