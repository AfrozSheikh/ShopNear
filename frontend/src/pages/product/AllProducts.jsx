import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { isDemoItem, showDemoNotice } from '../../demo/demoNotice';
import { hasProductOptions } from '../../utils/productOptions';
import { StaticPageSeo } from '../../components/seo/Seo';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  FunnelIcon,
  XMarkIcon,
  MapPinIcon,
  CubeTransparentIcon,
  AdjustmentsHorizontalIcon,
  ChevronDownIcon,
} from '@heroicons/react/24/outline';
import { FaBagShopping } from 'react-icons/fa6';
import { productsApi } from '../../api/products';
import PublicCatalogFilters from '../../components/catalog/PublicCatalogFilters';
import CatalogCategoryLinks from '../../components/seo/CatalogCategoryLinks';
import RadiusSelector from '../../components/RadiusSelector';
import ProductCard from '../../components/product/ProductCard';
import { SkeletonScreen, ProductCardSkeleton } from '../../components/ui/Skeleton';
import { Spinner } from '../../components/ui/Loader';
import { useCart } from '../../context/CartContext';
import { useCustomerAction } from '../../hooks/useCustomerAction';
import { useLocation } from '../../context/LocationContext';
import { BUSINESS_CATEGORIES } from '../../utils/constants';
import toast from 'react-hot-toast';

const PRODUCT_CATEGORIES = [
  { value: '', label: 'All' },
  { value: 'grocery', label: 'Grocery' },
  { value: 'electronics', label: 'Electronics' },
  { value: 'fashion', label: 'Fashion' },
  { value: 'pharmacy', label: 'Pharmacy' },
  { value: 'restaurant', label: 'Food' },
  { value: 'bakery', label: 'Bakery' },
  { value: 'hardware', label: 'Hardware' },
  { value: 'stationery', label: 'Stationery' },
  { value: 'other', label: 'Other' },
];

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
  // The radius is shared with the header picker and the other listing pages.
  const { location, getCurrentLocation, radius: searchRadius, setRadius: setSearchRadius } = useLocation();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [catalogFilters, setCatalogFilters] = useState(() => {
    return {
      categoryId: searchParams.get('categoryId') || '',
      subcategoryId: searchParams.get('subcategoryId') || '',
      masterProductId: searchParams.get('masterProductId') || '',
      productVariantId: searchParams.get('productVariantId') || '',
    };
  });
  // The catalog filters live in the URL so category links (breadcrumbs, the
  // category chips, the footer) land on the right view. Follow the URL when a
  // link changes it while this page is already open...
  const urlCatalog = ['categoryId', 'subcategoryId', 'masterProductId', 'productVariantId']
    .map((key) => searchParams.get(key) || '');
  useEffect(() => {
    const [categoryId, subcategoryId, masterProductId, productVariantId] = urlCatalog;
    setCatalogFilters((prev) => (
      prev.categoryId === categoryId && prev.subcategoryId === subcategoryId
        && prev.masterProductId === masterProductId && prev.productVariantId === productVariantId
        ? prev
        : { categoryId, subcategoryId, masterProductId, productVariantId }
    ));
  }, urlCatalog); // eslint-disable-line react-hooks/exhaustive-deps

  // ...and write filter-panel changes back to it, so the URL always matches.
  const updateCatalogFilters = (next) => {
    setCatalogFilters(next);
    const params = new URLSearchParams(searchParams);
    Object.entries(next).forEach(([key, value]) => {
      if (value) params.set(key, value);
      else params.delete(key);
    });
    setSearchParams(params, { replace: true });
  };

  const [inStock, setInStock] = useState(false);
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });
  const [sort, setSort] = useState('createdAt:-1');

  const LIMIT = 20;

  const buildParams = useCallback((pg = 1) => {
    const [sortBy, sortOrder] = sort.split(':');
    return {
      page: pg,
      limit: LIMIT,
      sortBy,
      sortOrder,
      ...(search && { search }),
      ...(catalogFilters.categoryId && { categoryId: catalogFilters.categoryId }),
      ...(catalogFilters.subcategoryId && { subcategoryId: catalogFilters.subcategoryId }),
      ...(catalogFilters.masterProductId && { masterProductId: catalogFilters.masterProductId }),
      ...(catalogFilters.productVariantId && { productVariantId: catalogFilters.productVariantId }),
      ...(inStock && { inStock: 'true' }),
      ...(priceRange.min && { minPrice: priceRange.min }),
      ...(priceRange.max && { maxPrice: priceRange.max }),
      ...(location && { lat: location.lat, lng: location.lng, radius: searchRadius }),
    };
  }, [search, catalogFilters, inStock, priceRange, sort, location, searchRadius]);

  const fetchProducts = useCallback(async (pg = 1, append = false) => {
    try {
      if (pg === 1) setLoading(true);
      else setLoadingMore(true);

      const apiCall = location ? productsApi.searchProducts : productsApi.getAllProducts;
      const res = await apiCall(buildParams(pg));
      const newProducts = res.data.products || [];
      const pagination = res.data.pagination;

      setProducts(prev => append ? [...prev, ...newProducts] : newProducts);
      setTotal(pagination.total);
      setHasMore(pg < pagination.pages);
      setPage(pg);
    } catch {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [buildParams]);

  useEffect(() => {
    fetchProducts(1, false);
  }, [search, catalogFilters, inStock, priceRange, sort, location, searchRadius]);

  const handleSearch = (e) => {
    e.preventDefault();
    setSearch(searchInput);
  };

  const handleLoadMore = () => {
    fetchProducts(page + 1, true);
  };

  const handleAddToCart = (product) => {
    if (isDemoItem(product)) { showDemoNotice(); return; }
    if (!requireCustomer('Please login to add to cart')) return;
    // Size, colour etc. are chosen on the product page.
    if (hasProductOptions(product)) { navigate(`/products/${product._id}`); return; }
    addToCart(product, product.shop?._id || product.shop);
  };

  const clearFilters = () => {
    setSearch('');
    setSearchInput('');
    updateCatalogFilters({
      categoryId: '',
      subcategoryId: '',
      masterProductId: '',
      productVariantId: '',
    });
    setInStock(false);
    setPriceRange({ min: '', max: '' });
    setSort('createdAt:-1');
  };

  const hasCatalogFilters =
    catalogFilters.categoryId ||
    catalogFilters.subcategoryId ||
    catalogFilters.masterProductId ||
    catalogFilters.productVariantId;
  const hasActiveFilters = search || hasCatalogFilters || inStock || priceRange.min || priceRange.max;

  return (
    <>
    <StaticPageSeo path="/products" />
    <div className="min-h-screen bg-secondary-50">
      {/* ══ NAV BACK ══ */}
      <div className="bg-white border-b border-secondary-100">
        <div className="container-custom">
          <div className="flex items-center gap-3 py-3">
            <Link to="/" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 transition-all">
              ← Home
            </Link>
            <Link to="/shops" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 hover:text-primary-600 transition-all">
              Shops →
            </Link>
          </div>
        </div>
      </div>

      {/* ── Page Header ── */}
      <div className="bg-white border-b border-secondary-100">
        <div className="container-custom py-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-2xl sm:text-3xl font-extrabold text-secondary-900">All Products</h1>
              <p className="text-secondary-500 text-sm mt-1">
                {location
                  ? `Products from shops within ${searchRadius} km of your location`
                  : 'Enable location to see products from nearby shops'}
              </p>
            </div>
            {/* Search — hidden on mobile (global header has search) */}
            <form onSubmit={handleSearch} className="relative w-full sm:max-w-sm hidden md:block">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search products..."
                className="w-full px-4 py-2.5 pl-10 border border-secondary-200 rounded-xl text-sm bg-secondary-50 focus:outline-none focus:ring-2 focus:ring-primary-400 focus:bg-white transition-all"
              />
              <MagnifyingGlassIcon className="absolute left-3 top-2.5 h-5 w-5 text-secondary-400" />
            </form>
          </div>

          {/* Location prompt or radius selector */}
          <div className="mt-4">
            {location ? (
              <RadiusSelector value={searchRadius} onChange={setSearchRadius} />
            ) : (
              <div className="flex items-center gap-3 p-3 bg-primary-50 border border-primary-100 rounded-xl">
                <MapPinIcon className="h-5 w-5 text-primary-500 flex-shrink-0" />
                <p className="text-sm text-primary-700 flex-1">Set your location to see products from nearby shops.</p>
                <button
                  onClick={getCurrentLocation}
                  className="px-4 py-1.5 bg-primary-600 text-white rounded-lg text-xs font-semibold hover:bg-primary-700 transition-colors flex-shrink-0"
                >
                  Enable Location
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="container-custom py-8">
        {/* ── Category → subcategory links ── */}
        <CatalogCategoryLinks categoryId={catalogFilters.categoryId} subcategoryId={catalogFilters.subcategoryId} />

        {/* ── Toolbar ── */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-secondary-500 text-sm">
              {loading ? <span aria-hidden="true" className="skeleton inline-block h-3.5 w-40 rounded-md align-middle" /> : `Showing ${products.length} of ${total} products`}
              {hasActiveFilters && (
                <button onClick={clearFilters} className="ml-2 text-primary-600 hover:underline font-medium">
                  Clear filters
                </button>
              )}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* Filter Toggle */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl border font-semibold text-sm transition-all ${
                showFilters || hasActiveFilters
                  ? 'bg-primary-50 border-primary-300 text-primary-700'
                  : 'bg-white border-secondary-200 text-secondary-600 hover:border-secondary-300'
              }`}
            >
              <AdjustmentsHorizontalIcon className="h-4 w-4" />
                  Filters
                  {hasActiveFilters && (
                    <span className="bg-primary-600 text-white text-xs rounded-full px-1.5 py-0.5">
                  {[
                    search,
                    catalogFilters.categoryId,
                    catalogFilters.subcategoryId,
                    catalogFilters.masterProductId,
                    catalogFilters.productVariantId,
                    inStock,
                    priceRange.min,
                    priceRange.max,
                  ].filter(Boolean).length}
                </span>
                  )}
                </button>

            {/* Sort */}
            <div className="relative">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="pl-4 pr-8 py-2 rounded-xl border border-secondary-200 bg-white text-sm font-semibold text-secondary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 appearance-none cursor-pointer"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              <ChevronDownIcon className="absolute right-2 top-2.5 h-4 w-4 text-secondary-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* ── Filter Panel ── */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden mb-6"
            >
              <div className="bg-white rounded-2xl border border-secondary-100 p-4 sm:p-6 shadow-sm">
                <PublicCatalogFilters
                  value={catalogFilters}
                  onChange={updateCatalogFilters}
                />

                <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
                  {/* In Stock */}
                  <label className="flex items-center gap-3 cursor-pointer group">
                    <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${
                      inStock ? 'bg-primary-600 border-primary-600' : 'border-secondary-300 group-hover:border-primary-400'
                    }`}>
                      {inStock && (
                        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                    <input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} className="sr-only" />
                    <span className="text-sm font-semibold text-secondary-700">In Stock Only</span>
                  </label>

                  {/* Min Price */}
                  <div>
                    <label className="block text-xs font-bold text-secondary-500 uppercase tracking-wider mb-2">Min Price (₹)</label>
                    <input
                      type="number"
                      value={priceRange.min}
                      onChange={(e) => setPriceRange(p => ({ ...p, min: e.target.value }))}
                      placeholder="0"
                      className="w-full px-3 py-2 border border-secondary-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>

                  {/* Max Price */}
                  <div>
                    <label className="block text-xs font-bold text-secondary-500 uppercase tracking-wider mb-2">Max Price (₹)</label>
                    <input
                      type="number"
                      value={priceRange.max}
                      onChange={(e) => setPriceRange(p => ({ ...p, max: e.target.value }))}
                      placeholder="Any"
                      className="w-full px-3 py-2 border border-secondary-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                </div>

                <div className="flex justify-end mt-4 pt-4 border-t border-secondary-100">
                  <button onClick={clearFilters} className="text-sm text-secondary-500 hover:text-red-600 font-medium transition-colors">
                    Reset all filters
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Product Grid ── */}
        {loading ? (
          <SkeletonScreen label="Loading products">
            <div aria-hidden="true" className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
              {Array.from({ length: 15 }).map((_, i) => <ProductCardSkeleton key={i} />)}
            </div>
          </SkeletonScreen>
        ) : products.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-24"
          >
            <div className="inline-flex items-center justify-center w-24 h-24 bg-secondary-100 rounded-full mb-6">
              <CubeTransparentIcon className="h-12 w-12 text-secondary-300" />
            </div>
            <h3 className="text-xl font-bold text-secondary-700 mb-2">No products found</h3>
            <p className="text-secondary-400 mb-6">Try adjusting your search or filters</p>
            <button onClick={clearFilters} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl font-semibold hover:bg-primary-700 transition-colors">
              Clear Filters
            </button>
          </motion.div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
              {products.map((product, index) => (
                <motion.div
                  key={product._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index * 0.03, 0.3) }}
                >
                  <ProductCard product={product} onAddToCart={handleAddToCart} />
                </motion.div>
              ))}
            </div>

            {/* Load More */}
            {hasMore && (
              <div className="text-center mt-10">
                <button
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="px-10 py-3 bg-white border-2 border-primary-300 text-primary-700 font-bold rounded-2xl hover:bg-primary-50 transition-all disabled:opacity-50"
                >
                  {loadingMore ? (
                    <span className="flex items-center gap-2">
                      <Spinner size="sm" />
                      Loading...
                    </span>
                  ) : `Load More (${total - products.length} remaining)`}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
    </>
  );
};

export default AllProducts;
