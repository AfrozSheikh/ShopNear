// @ts-nocheck
import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { researchApi } from '../../api/research';
import AiContentBlock from '../../components/content/AiContentBlock';
import { usePublishedContent } from '../../api/aiContent';
import RelatedResearch from '../../components/research/RelatedResearch';
import { isDemoItem, showDemoNotice } from '../../demo/demoNotice';
import { hasProductOptions } from '../../utils/productOptions';
import Seo, { StaticPageSeo } from '../../components/seo/Seo';
import Breadcrumbs from '../../components/seo/Breadcrumbs';
import { pageSchema } from '../../seo/schema';
import { categoryPageMeta } from '../../seo/config';
import { useCatalogCategories, useCatalogSubcategories, catalogSubcategoriesQuery } from '../../hooks/useCatalogCategories';
import { categoryPathFor } from '../../utils/catalogUrls';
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
import CatalogCategoryLinks from '../../components/catalog/CatalogCategoryLinks';
import RadiusSelector from '../../components/RadiusSelector';
import ProductCard from '../../components/product/ProductCard';
import PopularComparisons from '../../components/compare/PopularComparisons';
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
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  // Category pages live at /products/c/<category>[/<subcategory>]. The slugs
  // resolve to catalogue ids through the shared (cached) category list.
  const { categorySlug = '', subcategorySlug = '' } = useParams();
  const { data: catalogCategories = [], isSuccess: categoriesLoaded } = useCatalogCategories();
  const routeCategory = categorySlug ? catalogCategories.find((c) => c.slug === categorySlug) || null : null;
  const { data: routeSubcategories = [], isSuccess: subcategoriesLoaded } = useCatalogSubcategories(
    subcategorySlug ? routeCategory?._id : undefined
  );
  const routeSubcategory = subcategorySlug
    ? routeSubcategories.find((s) => s.slug === subcategorySlug) || null
    : null;
  // Published, reviewed AI-assisted introduction for this category page.
  const aiIntro = usePublishedContent('category', (routeSubcategory || routeCategory)?._id, 'category-intro');
  const routeNotFound = Boolean(categorySlug) && categoriesLoaded && (
    !routeCategory || (Boolean(subcategorySlug) && subcategoriesLoaded && !routeSubcategory)
  );
  const routeResolved = !categorySlug || (Boolean(routeCategory) && (!subcategorySlug || Boolean(routeSubcategory)));

  // Older links used ?categoryId=…&subcategoryId=…; those now move once to the
  // category's own URL.
  const legacyCategoryId = categorySlug ? '' : searchParams.get('categoryId') || '';
  const legacySubcategoryId = categorySlug ? '' : searchParams.get('subcategoryId') || '';
  const legacyPending = Boolean(legacyCategoryId) && !categoriesLoaded;
  const { addToCart } = useCart();
  const { requireCustomer } = useCustomerAction();
  const { location, getCurrentLocation } = useLocation();
  const [searchRadius, setSearchRadius] = useState(10);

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
      categoryId: '',
      subcategoryId: '',
      masterProductId: searchParams.get('masterProductId') || '',
      productVariantId: searchParams.get('productVariantId') || '',
    };
  });
  const urlCategoryId = categorySlug ? routeCategory?._id || '' : legacyCategoryId;
  const urlSubcategoryId = categorySlug ? routeSubcategory?._id || '' : legacySubcategoryId;
  // Category links change the URL on this same page; follow them into the
  // catalogue filters (adjusting state during render when the URL changes).
  const urlCatalogKey = `${urlCategoryId}|${urlSubcategoryId}`;
  const [syncedCatalogKey, setSyncedCatalogKey] = useState('|');
  if (urlCatalogKey !== syncedCatalogKey) {
    setSyncedCatalogKey(urlCatalogKey);
    setCatalogFilters((prev) => ({
      ...prev,
      categoryId: urlCategoryId,
      subcategoryId: urlSubcategoryId,
      masterProductId: '',
      productVariantId: '',
    }));
  }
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

  const catalogPending = !routeResolved || legacyPending || urlCatalogKey !== syncedCatalogKey;
  useEffect(() => {
    if (catalogPending) return;
    fetchProducts(1, false);
  }, [search, catalogFilters, inStock, priceRange, sort, location, searchRadius, catalogPending]);

  useEffect(() => {
    if (routeNotFound) navigate('/404', { replace: true });
  }, [routeNotFound, navigate]);

  // ?categoryId=… → /products/c/<slug>[/<sub>], keeping any other parameters.
  useEffect(() => {
    if (!legacyCategoryId || !categoriesLoaded) return undefined;
    const category = catalogCategories.find((c) => c._id === legacyCategoryId);
    if (!category?.slug) return undefined;
    let cancelled = false;
    (async () => {
      let subcategory = null;
      if (legacySubcategoryId) {
        const res = await queryClient.fetchQuery(catalogSubcategoriesQuery(category._id)).catch(() => null);
        subcategory = (res?.data?.subcategories || []).find((sub) => sub._id === legacySubcategoryId) || null;
      }
      if (cancelled) return;
      const rest = new URLSearchParams(searchParams);
      rest.delete('categoryId');
      rest.delete('subcategoryId');
      const query = rest.toString();
      navigate(`${categoryPathFor(category, subcategory)}${query ? `?${query}` : ''}`, { replace: true });
    })();
    return () => { cancelled = true; };
  }, [legacyCategoryId, legacySubcategoryId, categoriesLoaded, catalogCategories, queryClient, searchParams, navigate]);

  // Picking a category in the filter panel opens that category's page, so the
  // URL and the listing never disagree. Other filter changes stay in place.
  const handleCatalogFiltersChange = async (next) => {
    if (next.categoryId === catalogFilters.categoryId && next.subcategoryId === catalogFilters.subcategoryId) {
      setCatalogFilters(next);
      return;
    }
    const category = catalogCategories.find((c) => c._id === next.categoryId);
    if (next.categoryId && !category?.slug) {
      setCatalogFilters(next);
      return;
    }
    let subcategory = null;
    if (category && next.subcategoryId) {
      const res = await queryClient.fetchQuery(catalogSubcategoriesQuery(category._id)).catch(() => null);
      subcategory = (res?.data?.subcategories || []).find((sub) => sub._id === next.subcategoryId) || null;
    }
    navigate(category ? categoryPathFor(category, subcategory) : '/products');
  };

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
    if (categorySlug) navigate('/products');
    else setSearchParams({}, { replace: true });
    setSearch('');
    setSearchInput('');
    setCatalogFilters({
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
    (!categorySlug && (catalogFilters.categoryId || catalogFilters.subcategoryId)) ||
    catalogFilters.masterProductId ||
    catalogFilters.productVariantId;
  const hasActiveFilters = search || hasCatalogFilters || inStock || priceRange.min || priceRange.max;

  // Published research about this catalogue category (as the server view shows).
  const { data: research = [] } = useQuery({
    queryKey: ['research-about-category', routeCategory?._id || null],
    queryFn: () => researchApi.list({ category: routeCategory._id }).then((res) => res.data.reports),
    enabled: Boolean(routeCategory?._id),
    staleTime: 5 * 60 * 1000,
  });

  // Category page identity: heading, description, trail and head tags.
  const pageCategory = routeCategory;
  const pageSubcategory = routeSubcategory;
  const pagePath = categoryPathFor(pageCategory, pageSubcategory);
  const pageMeta = pageCategory ? categoryPageMeta(pageCategory, pageSubcategory) : null;
  const pageHeading = pageSubcategory?.name || pageCategory?.name || 'All Products';
  const categoryCrumbs = pageCategory
    ? [
      { name: 'Home', path: '/' },
      { name: 'Products', path: '/products' },
      { name: pageCategory.name, path: categoryPathFor(pageCategory) },
      ...(pageSubcategory ? [{ name: pageSubcategory.name, path: pagePath }] : []),
    ]
    : null;

  return (
    <>
    {pageCategory ? (
      <Seo
        title={pageMeta.title}
        description={aiIntro?.fields.metaDescription || pageMeta.description}
        path={pagePath}
        noindex={!pageMeta.indexable}
        jsonLd={pageMeta.indexable ? pageSchema({
          path: pagePath,
          name: pageHeading,
          description: pageMeta.description,
          pageType: 'CollectionPage',
          breadcrumbs: categoryCrumbs,
          itemList: products.length && !loading ? { items: products } : undefined,
        }) : undefined}
      />
    ) : (
      !categorySlug && <StaticPageSeo path="/products" />
    )}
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
          {categoryCrumbs && <Breadcrumbs items={categoryCrumbs} className="mb-4" />}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-2xl sm:text-3xl font-extrabold text-secondary-900">{pageHeading}</h1>
              {pageMeta && (
                <p className="text-secondary-600 text-sm mt-1 max-w-2xl">{pageMeta.description}</p>
              )}
              {aiIntro && <AiContentBlock item={aiIntro} className="mt-3 max-w-3xl" renderLink={(href, children, className) => <Link to={href} className={className}>{children}</Link>} />}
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

          <CatalogCategoryLinks
            categoryId={catalogFilters.categoryId}
            subcategoryId={catalogFilters.subcategoryId}
          />
        </div>
      </div>

      <div className="container-custom py-8">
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
                  onChange={handleCatalogFiltersChange}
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
        {loading || catalogPending ? (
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

        {routeCategory && (
          <div className="mt-10">
            <RelatedResearch reports={research} about={routeCategory.name} renderLink={(href, children, className) => <Link to={href} className={className}>{children}</Link>} />
          </div>
        )}

        {/* Indexable comparisons within this subcategory (renders nothing if none). */}
        {routeSubcategory && (
          <PopularComparisons
            subcategoryId={routeSubcategory._id}
            title={`Compare ${routeSubcategory.name}`}
            limit={6}
            className="mt-10"
          />
        )}
      </div>
    </div>
    </>
  );
};

export default AllProducts;

