import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import DemoBadge from '../../components/demo/DemoBadge';
import SmartImage from '../../components/ui/SmartImage';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  FunnelIcon,
  XMarkIcon,
  StarIcon,
  ChevronDownIcon,
  MapPinIcon,
  ShoppingBagIcon,
  BuildingStorefrontIcon,
  SparklesIcon,
  AdjustmentsHorizontalIcon,
  TruckIcon,
} from '@heroicons/react/24/outline';
import { FaMagnifyingGlass, FaStore, FaBoxOpen, FaLocationDot } from 'react-icons/fa6';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { searchApi } from '../../api/search';
import PublicCatalogFilters from '../../components/catalog/PublicCatalogFilters';
import ProductCard from '../../components/product/ProductCard';
import { Skeleton, SkeletonScreen, ProductCardSkeleton } from '../../components/ui/Skeleton';
import { useLocation } from '../../context/LocationContext';
import { useDebounce } from '../../hooks/useDebounce';
import { BUSINESS_CATEGORIES, HOMEPAGE_CATEGORY_GROUPS, SORT_OPTIONS } from '../../utils/constants';
import { formatCurrency } from '../../utils/helpers';
import toast from 'react-hot-toast';

const SHOP_PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" fill="#e2e8f0"><rect width="800" height="600"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="28" fill="#94a3b8">No Image</text></svg>'
);
const PRODUCT_PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" fill="#f1f5f9"><rect width="400" height="400"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="20" fill="#94a3b8">No Image</text></svg>'
);

const getCategoryLabel = (value) =>
  BUSINESS_CATEGORIES.find((c) => c.value === value)?.label || value;

// Shop and product search both report distance in km.
const fmtDistance = (d) => {
  const n = parseFloat(d);
  if (Number.isNaN(n)) return null;
  return `${n.toFixed(1)} km`;
};

// Why a shop is in the results for a product search: the matching items it sells.
const MatchingProducts = ({ match, className = '' }) => {
  if (!match?.count) return null;
  const more = match.count - match.names.length;
  return (
    <p className={`flex items-start gap-1 text-xs text-emerald-700 ${className}`}>
      <ShoppingBagIcon className="h-3.5 w-3.5 mt-px shrink-0" />
      <span className="line-clamp-2">
        Sells {match.names.join(', ')}
        {more > 0 && ` +${more} more`}
        {match.minPrice > 0 && ` · from ${formatCurrency(match.minPrice)}`}
      </span>
    </p>
  );
};

const SearchResults = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { location, getCurrentLocation, radius: sharedRadius } = useLocation();
  // Without ?radius, search uses the app-wide radius picked in the header.
  const defaultRadius = String(sharedRadius);

  const [activeTab, setActiveTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || '');
  const [showFilters, setShowFilters] = useState(false);
  const [results, setResults] = useState({
    shops: [],
    products: [],
    totalShops: 0,
    totalProducts: 0,
  });

  const [filters, setFilters] = useState({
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
  });

  const [tempFilters, setTempFilters] = useState(filters);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const debouncedSearch = useDebounce(searchTerm, 300);
  const requestFilters = filters;

  useEffect(() => {
    if (debouncedSearch) {
      fetchSuggestions();
    } else {
      setSuggestions([]);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    if (location) {
      performSearch();
    }
  }, [location, activeTab, filters, debouncedSearch]);

  const fetchSuggestions = async () => {
    if (!location) return;
    try {
      const response = await searchApi.getSuggestions({
        q: searchTerm,
        lat: location.lat,
        lng: location.lng,
      });
      setSuggestions(response.data.suggestions || []);
    } catch (error) {
      console.error('Failed to fetch suggestions:', error);
    }
  };

  const performSearch = async () => {
    if (!location) return;
    try {
      setLoading(true);
      const baseParams = {
        q: debouncedSearch,
        lat: location.lat,
        lng: location.lng,
        ...requestFilters,
      };
      if (activeTab === 'all') {
        const response = await searchApi.combinedSearch(baseParams);
        let data = response.data || { shops: [], products: [] };
        if (location && (data.shops?.length || 0) < 5 && parseFloat(baseParams.radius || '10') < 200) {
          try {
            const fallbackRes = await searchApi.combinedSearch({ ...baseParams, radius: 200 });
            const fbShops = fallbackRes.data?.shops || [];
            const fbProducts = fallbackRes.data?.products || [];
            const existingShopIds = new Set((data.shops || []).map((s) => s._id));
            const mergedShops = [...(data.shops || [])];
            fbShops.forEach((s) => {
              if (!existingShopIds.has(s._id)) {
                mergedShops.push(s);
                existingShopIds.add(s._id);
              }
            });
            const existingProdIds = new Set((data.products || []).map((p) => p._id));
            const mergedProducts = [...(data.products || [])];
            fbProducts.forEach((p) => {
              if (!existingProdIds.has(p._id)) {
                mergedProducts.push(p);
                existingProdIds.add(p._id);
              }
            });
            data = {
              ...data,
              shops: mergedShops,
              products: mergedProducts,
              totalShops: Math.max(data.totalShops || 0, mergedShops.length),
              totalProducts: Math.max(data.totalProducts || 0, mergedProducts.length),
            };
          } catch {
            // ignore fallback error
          }
        }
        setResults(data);
      } else if (activeTab === 'shops') {
        const response = await searchApi.searchShops(baseParams);
        let shops = response.data?.shops || [];
        let total = response.data?.pagination?.total || 0;
        if (location && shops.length < 5 && parseFloat(baseParams.radius || '10') < 200) {
          try {
            const fallbackRes = await searchApi.searchShops({ ...baseParams, radius: 200 });
            const fbShops = fallbackRes.data?.shops || [];
            const existingShopIds = new Set(shops.map((s) => s._id));
            fbShops.forEach((s) => {
              if (!existingShopIds.has(s._id)) {
                shops.push(s);
                existingShopIds.add(s._id);
              }
            });
            total = Math.max(total, shops.length);
          } catch {
            // ignore fallback error
          }
        }
        setResults({
          shops,
          products: [],
          totalShops: total,
          totalProducts: 0,
        });
      } else if (activeTab === 'products') {
        const response = await searchApi.searchProducts(baseParams);
        let products = response.data?.products || [];
        let total = response.data?.pagination?.total || 0;
        if (location && products.length < 5 && parseFloat(baseParams.radius || '10') < 200) {
          try {
            const fallbackRes = await searchApi.searchProducts({ ...baseParams, radius: 200 });
            const fbProducts = fallbackRes.data?.products || [];
            const existingProdIds = new Set(products.map((p) => p._id));
            fbProducts.forEach((p) => {
              if (!existingProdIds.has(p._id)) {
                products.push(p);
                existingProdIds.add(p._id);
              }
            });
            total = Math.max(total, products.length);
          } catch {
            // ignore fallback error
          }
        }
        setResults({
          shops: [],
          products,
          totalShops: 0,
          totalProducts: total,
        });
      }
      updateSearchParams();
    } catch (error) {
      toast.error('Search failed. Please try again.');
    } finally {
      setLoading(false);
      setShowSuggestions(false);
    }
  };

  const updateSearchParams = () => {
    const params = new URLSearchParams();
    if (searchTerm) params.set('q', searchTerm);
    Object.entries(filters).forEach(([key, value]) => {
      if (value) {
        params.set(key, value);
      }
    });
    setSearchParams(params);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      performSearch();
    }
  };

  const handleSuggestionClick = (suggestion) => {
    setSearchTerm(suggestion.text);
    setShowSuggestions(false);
    // useEffect triggers the search once debouncedSearch updates
  };

  const handleFilterChange = (key, value) => {
    setTempFilters((prev) => ({
      ...prev,
      [key]: value,
      ...(key === 'category' && value ? { categoryGroup: '' } : {}),
    }));
  };

  const applyFilters = () => {
    setFilters(tempFilters);
    setShowFilters(false);
  };

  const clearFilters = () => {
    const defaultFilters = {
      category: '',
      categoryGroup: '',
      categoryId: '',
      subcategoryId: '',
      masterProductId: '',
      productVariantId: '',
      minPrice: '',
      maxPrice: '',
      radius: defaultRadius,
      sortBy: 'relevance',
      inStock: '',
    };
    setTempFilters(defaultFilters);
    setFilters(defaultFilters);
  };

  const clearSearch = () => {
    setSearchTerm('');
    setSuggestions([]);
    setResults({ shops: [], products: [], totalShops: 0, totalProducts: 0 });
  };

  const RatingStars = ({ rating }) => (
    <div className="flex items-center">
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star}>
          {star <= rating ? (
            <StarIconSolid className="h-3.5 w-3.5 text-amber-400" />
          ) : (
            <StarIcon className="h-3.5 w-3.5 text-amber-300" />
          )}
        </span>
      ))}
    </div>
  );

  const activeFilterCount = Object.entries(filters).filter(([key, value]) => {
    if (key === 'sortBy' || key === 'radius') return false;
    return Boolean(value);
  }).length;

  const activeCategoryGroup = HOMEPAGE_CATEGORY_GROUPS.find(
    (group) => group.value === filters.categoryGroup
  );

  const tabs = [
    { id: 'all', label: 'All Results', count: results.totalShops + results.totalProducts, Icon: FaMagnifyingGlass },
    { id: 'shops', label: 'Shops', count: results.totalShops, Icon: FaStore },
    { id: 'products', label: 'Products', count: results.totalProducts, Icon: FaBoxOpen },
  ];

  /* ── Location not set ── */
  if (!location) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-secondary-50 via-primary-50/30 to-primary-50/30">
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

        <div className="flex items-center justify-center py-8 sm:py-12">
          <div className="container-custom">
          <div className="max-w-md mx-auto text-center">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg">
              <MapPinIcon className="h-10 w-10 text-white" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-secondary-900 mb-3">Enable Location</h1>
            <p className="text-secondary-500 mb-5 sm:mb-8 leading-relaxed">
              Allow location access to discover amazing shops and products right in your neighbourhood.
            </p>
            <motion.button
              onClick={getCurrentLocation}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              className="inline-flex items-center gap-2 px-8 py-3.5 bg-gradient-to-r from-primary-600 to-primary-600 text-white rounded-xl font-bold shadow-lg shadow-primary-500/30 hover:shadow-xl transition-all"
            >
              <FaLocationDot size={14} /> Set My Location
            </motion.button>
          </div>
        </div>
      </div>
    </div>
    );
  }

  return (
    <>
    {/* ═══════════════════════════════════════════════════════════
        MOBILE SEARCH RESULTS — clean layout
        ═══════════════════════════════════════════════════════════ */}
    <MobileSearchResults
      searchTerm={searchTerm}
      setSearchTerm={setSearchTerm}
      handleSearch={handleSearch}
      clearSearch={clearSearch}
      results={results}
      loading={loading}
      filters={filters}
      setFilters={setFilters}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      activeFilterCount={activeFilterCount}
      navigate={navigate}
      RatingStars={RatingStars}
    />

    <div className="hidden md:block min-h-screen bg-secondary-50">
      {/* ══ NAV BACK ══ */}
      <div className="bg-white border-b border-secondary-100">
        <div className="container-custom">
          <div className="flex items-center gap-3 py-3">
            <Link to="/" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 transition-all">
              ← Home
            </Link>
            <Link to="/shops" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 hover:text-primary-600 transition-all">
              Shops
            </Link>
            <Link to="/services" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 hover:text-primary-600 transition-all">
              Services →
            </Link>
          </div>
        </div>
      </div>

      <div className="bg-white/95 backdrop-blur-md border-b border-secondary-100 sticky top-16 z-40 shadow-sm w-full">
        <div className="container-custom py-4">
          <form onSubmit={handleSearch} className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-primary-500/10 via-purple-500/10 to-pink-500/10 rounded-2xl blur-lg opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />
            <div className="relative flex gap-3">
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onFocus={() => setShowSuggestions(true)}
                  placeholder="Search for products, shops, or categories..."
                  className="w-full px-5 py-3.5 pl-12 pr-10 border border-secondary-200 rounded-xl bg-secondary-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-400 transition-all duration-300 text-secondary-900 placeholder-secondary-400"
                />
                <MagnifyingGlassIcon className="absolute left-4 top-4 h-5 w-5 text-secondary-400" />
                {searchTerm && (
                  <button type="button" onClick={clearSearch} className="absolute right-4 top-4 hover:bg-secondary-100 rounded-full p-0.5 transition-colors">
                    <XMarkIcon className="h-4 w-4 text-secondary-400 hover:text-secondary-600" />
                  </button>
                )}
              </div>
              <motion.button
                type="submit"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="px-7 py-3.5 bg-gradient-to-r from-primary-600 to-primary-600 text-white rounded-xl font-bold text-sm shadow-md shadow-primary-500/20 hover:shadow-lg hover:shadow-primary-500/30 transition-all"
              >
                Search
              </motion.button>
            </div>

            {/* Suggestions Dropdown */}
            <AnimatePresence>
              {showSuggestions && suggestions.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="absolute top-full left-0 right-0 mt-2 bg-white border border-secondary-100 rounded-xl shadow-xl z-50 overflow-hidden"
                >
                  {suggestions.map((suggestion, index) => (
                    <button
                      key={index}
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="w-full px-5 py-3.5 text-left hover:bg-primary-50 flex items-center space-x-3 transition-colors duration-150"
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${suggestion.type === 'shop' ? 'bg-primary-50' : 'bg-amber-50'}`}>
                        {suggestion.type === 'shop' ? (
                          <BuildingStorefrontIcon className="h-4 w-4 text-primary-500" />
                        ) : (
                          <ShoppingBagIcon className="h-4 w-4 text-amber-500" />
                        )}
                      </div>
                      <div>
                        <span className="font-medium text-secondary-900">{suggestion.text}</span>
                        <span className="ml-2 text-xs text-secondary-400 font-medium">
                          {suggestion.type === 'shop' ? 'Shop' : 'Product'}
                        </span>
                      </div>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════
           TABS + FILTERS BAR
         ═══════════════════════════════════════════════════════════ */}
      <div className="bg-white border-b border-secondary-100">
        <div className="container-custom">
          {/* Pill Tabs */}
          <div className="flex items-center justify-between py-3">
            <div className="flex gap-2">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-1.5 px-5 py-2.5 rounded-full text-sm font-semibold transition-all duration-300 ${
                    activeTab === tab.id
                      ? 'bg-gradient-to-r from-primary-600 to-primary-600 text-white shadow-md shadow-primary-500/25'
                      : 'bg-secondary-100/60 text-secondary-600 hover:bg-secondary-100 hover:text-secondary-800'
                  }`}
                >
                  <tab.Icon size={13} />
                  <span>{tab.label}</span>
                  {tab.count > 0 && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-secondary-200 text-secondary-600'
                    }`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              {/* Sort dropdown */}
              <div className="relative">
                <select
                  value={filters.sortBy}
                  onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
                  className="appearance-none pl-4 pr-9 py-2.5 border border-secondary-200 rounded-xl text-sm font-medium text-secondary-700 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/30 cursor-pointer"
                >
                  {SORT_OPTIONS.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon className="absolute right-3 top-3 h-4 w-4 text-secondary-400 pointer-events-none" />
              </div>

              {/* Filter button */}
              <motion.button
                onClick={() => setShowFilters(!showFilters)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`flex items-center space-x-2 px-5 py-2.5 border rounded-xl text-sm font-semibold transition-all duration-200 ${
                  showFilters || activeFilterCount > 0
                    ? 'border-primary-300 bg-primary-50 text-primary-700'
                    : 'border-secondary-200 text-secondary-600 hover:border-primary-200 hover:bg-secondary-50'
                }`}
              >
                <AdjustmentsHorizontalIcon className="h-4 w-4" />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="w-5 h-5 rounded-full bg-primary-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </motion.button>
            </div>
          </div>

          {/* Filter Panel */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="border-t border-secondary-100 overflow-hidden"
              >
                <div className="py-6">
                  <div className="grid md:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-secondary-500 uppercase tracking-wider mb-2">Shop category</label>
                      <select
                        value={tempFilters.category}
                        onChange={(e) => handleFilterChange('category', e.target.value)}
                        className="w-full px-4 py-2.5 border border-secondary-200 rounded-xl text-sm bg-secondary-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-400 transition-all"
                      >
                        <option value="">All Categories</option>
                        {BUSINESS_CATEGORIES.map(cat => (
                          <option key={cat.value} value={cat.value}>{cat.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="md:col-span-4">
                      <PublicCatalogFilters
                        value={tempFilters}
                        onChange={setTempFilters}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-secondary-500 uppercase tracking-wider mb-2">Min Price (₹)</label>
                      <input
                        type="number"
                        value={tempFilters.minPrice}
                        onChange={(e) => handleFilterChange('minPrice', e.target.value)}
                        className="w-full px-4 py-2.5 border border-secondary-200 rounded-xl text-sm bg-secondary-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-400 transition-all"
                        placeholder="Min"
                        min="0"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-secondary-500 uppercase tracking-wider mb-2">Max Price (₹)</label>
                      <input
                        type="number"
                        value={tempFilters.maxPrice}
                        onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
                        className="w-full px-4 py-2.5 border border-secondary-200 rounded-xl text-sm bg-secondary-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-400 transition-all"
                        placeholder="Max"
                        min="0"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-secondary-500 uppercase tracking-wider mb-2">Radius (km)</label>
                      <select
                        value={tempFilters.radius}
                        onChange={(e) => handleFilterChange('radius', e.target.value)}
                        className="w-full px-4 py-2.5 border border-secondary-200 rounded-xl text-sm bg-secondary-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-400 transition-all"
                      >
                        <option value="5">5 km</option>
                        <option value="10">10 km</option>
                        <option value="25">25 km</option>
                        <option value="50">50 km</option>
                        <option value="100">100 km</option>
                        <option value="200">200 km</option>
                        {!['5', '10', '25', '50', '100', '200'].includes(String(tempFilters.radius)) && (
                          <option value={tempFilters.radius}>{tempFilters.radius} km</option>
                        )}
                      </select>
                    </div>

                    {activeTab !== 'shops' && (
                      <div className="md:col-span-4">
                        <label className="flex items-center space-x-2 cursor-pointer group">
                          <input
                            type="checkbox"
                            checked={tempFilters.inStock === 'true'}
                            onChange={(e) => handleFilterChange('inStock', e.target.checked ? 'true' : '')}
                            className="rounded border-secondary-300 text-primary-600 focus:ring-primary-500 w-4 h-4"
                          />
                          <span className="text-sm text-secondary-700 font-medium group-hover:text-primary-600 transition-colors">
                            Show only in-stock items
                          </span>
                        </label>
                      </div>
                    )}
                  </div>

                  {!tempFilters.category && activeCategoryGroup && (
                    <div className="mt-4 rounded-xl border border-primary-100 bg-primary-50 px-4 py-3 text-sm text-primary-700">
                      Browsing homepage group: <span className="font-bold">{activeCategoryGroup.label}</span>
                    </div>
                  )}

                  <div className="flex justify-end space-x-3 mt-5">
                    <motion.button
                      onClick={clearFilters}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="px-5 py-2.5 border border-secondary-200 rounded-xl text-sm font-semibold text-secondary-600 hover:bg-secondary-50 transition-all"
                    >
                      Clear All
                    </motion.button>
                    <motion.button
                      onClick={applyFilters}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="px-6 py-2.5 bg-gradient-to-r from-primary-600 to-primary-600 text-white rounded-xl text-sm font-bold shadow-md shadow-primary-500/20 hover:shadow-lg transition-all"
                    >
                      Apply Filters
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="container-custom py-8">
        {loading ? (
          <DesktopResultsSkeleton />
        ) : (
          <>
            {/* Search stats */}
            {(results.totalShops > 0 || results.totalProducts > 0) && (
              <div className="flex items-center space-x-2 mb-6">
                <SparklesIcon className="h-4 w-4 text-primary-500" />
                <p className="text-sm text-secondary-600 font-medium">
                  Found <span className="font-bold text-secondary-900">{results.totalShops + results.totalProducts}</span> results
                  {searchTerm && <> for "<span className="font-bold text-primary-600">{searchTerm}</span>"</>}
                  {filters.category && <> in <span className="font-bold text-secondary-900">{BUSINESS_CATEGORIES.find(c => c.value === filters.category)?.label}</span></>}
                  {!filters.category && activeCategoryGroup && <> in <span className="font-bold text-secondary-900">{activeCategoryGroup.label}</span></>}
                </p>
              </div>
            )}

            {/* ── SHOPS ── */}
            {(activeTab === 'all' || activeTab === 'shops') && results.shops.length > 0 && (
              <div className="mb-12">
                {activeTab === 'all' && (
                  <div className="flex justify-between items-center mb-5">
                    <div className="flex items-center space-x-2">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-bold uppercase tracking-wider">
                        <BuildingStorefrontIcon className="h-3 w-3 mr-1" /> Shops
                      </span>
                      <span className="text-xs text-secondary-400 font-medium">{results.totalShops} found</span>
                    </div>
                    <button
                      onClick={() => setActiveTab('shops')}
                      className="text-sm font-semibold text-primary-600 hover:text-primary-700 inline-flex items-center space-x-1 group"
                    >
                      <span>View all shops</span>
                      <span className="group-hover:translate-x-1 transition-transform">→</span>
                    </button>
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
                  {results.shops.map((shop, i) => (
                    <motion.div
                      key={shop._id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.06 }}
                      whileHover={{ y: -4 }}
                      className="bg-white rounded-2xl overflow-hidden border border-secondary-100 shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer group"
                      onClick={() => navigate(`/shops/${shop._id}`)}
                    >
                      <div className="relative h-48 overflow-hidden bg-secondary-100">
                        <SmartImage
                          src={shop.images?.[0]?.url ? getImgUrl(shop.images[0].url) : SHOP_PLACEHOLDER}
                          alt={shop.name}
                          fallback={SHOP_PLACEHOLDER}
                          background="bg-secondary-100"
                          className="absolute inset-0"
                          imgClassName="group-hover:scale-105"
                        />
                        <DemoBadge item={shop} className="absolute bottom-3 right-3" />
                        {fmtDistance(shop.distance) && (
                          <span className="absolute top-3 right-3 bg-white/95 px-2.5 py-1 rounded-full text-xs font-semibold text-secondary-700 shadow-sm flex items-center gap-1">
                            <MapPinIcon className="h-3 w-3 text-primary-500" /> {fmtDistance(shop.distance)}
                          </span>
                        )}
                        {shop.isDeliveryAvailable ? (
                          shop.distance != null && (Number(shop.distance) > Number(shop.deliveryRadius || 25) || Number(shop.distance) > 25) ? (
                            <span className="absolute top-3 left-3 bg-rose-600/90 backdrop-blur-sm text-white px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1 shadow-sm">
                              <TruckIcon className="h-3 w-3" /> Delivery Not Available for Your Location
                            </span>
                          ) : (
                            <span className="absolute top-3 left-3 bg-emerald-500 text-white px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1 shadow-sm">
                              <TruckIcon className="h-3 w-3" /> Delivery
                            </span>
                          )
                        ) : null}
                      </div>
                      <div className="p-4">
                        <h3 className="font-bold text-secondary-900 mb-1 group-hover:text-primary-600 transition-colors truncate">{shop.name}</h3>
                        <p className="text-secondary-400 text-xs mb-3 flex items-center gap-1">
                          <MapPinIcon className="h-3 w-3 flex-shrink-0" />
                          <span className="truncate">{shop.address?.city}{shop.address?.state ? `, ${shop.address.state}` : ''}</span>
                        </p>
                        <MatchingProducts match={shop.matchingProducts} className="-mt-1.5 mb-3" />
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2.5 py-1 rounded-full bg-secondary-100 text-secondary-600 text-xs font-medium truncate">
                            {getCategoryLabel(shop.businessCategory)}
                          </span>
                          {shop.rating > 0 && (
                            <div className="flex items-center gap-1 bg-amber-50 px-2 py-0.5 rounded-full flex-shrink-0">
                              <StarIconSolid className="h-3 w-3 text-amber-400" />
                              <span className="text-xs font-bold text-amber-700">{shop.rating.toFixed(1)}</span>
                              {shop.totalRatings > 0 && (
                                <span className="text-[10px] text-secondary-400">({shop.totalRatings})</span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* ── PRODUCTS ── */}
            {(activeTab === 'all' || activeTab === 'products') && results.products.length > 0 && (
              <div>
                {activeTab === 'all' && (
                  <div className="flex justify-between items-center mb-5">
                    <div className="flex items-center space-x-2">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold uppercase tracking-wider">
                        <ShoppingBagIcon className="h-3 w-3 mr-1" /> Products
                      </span>
                      <span className="text-xs text-secondary-400 font-medium">{results.totalProducts} found</span>
                    </div>
                    <button
                      onClick={() => setActiveTab('products')}
                      className="text-sm font-semibold text-primary-600 hover:text-primary-700 inline-flex items-center space-x-1 group"
                    >
                      <span>View all products</span>
                      <span className="group-hover:translate-x-1 transition-transform">→</span>
                    </button>
                  </div>
                )}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
                  {results.products.map((product, i) => (
                    <motion.div
                      key={product._id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                    >
                      <ProductCard
                        product={product}
                        deliveryText={fmtDistance(product.distance) ? `${fmtDistance(product.distance)} away` : undefined}
                      />
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* ── NO RESULTS ── */}
            {results.shops.length === 0 && results.products.length === 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-20"
              >
                <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-secondary-100 to-secondary-200 flex items-center justify-center">
                  <MagnifyingGlassIcon className="h-10 w-10 text-secondary-300" />
                </div>
                <h3 className="text-xl font-extrabold text-secondary-900 mb-2">No results found</h3>
                <p className="text-secondary-500 mb-5 sm:mb-8 max-w-md mx-auto text-sm leading-relaxed">
                  {searchTerm
                    ? <>We couldn't find any matches for "<span className="font-semibold">{searchTerm}</span>". Try adjusting your search or filters.</>
                    : 'No results found for your current filters. Try expanding the radius or clearing filters.'}
                </p>
                <div className="flex justify-center gap-3">
                  <motion.button
                    onClick={clearFilters}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    className="px-6 py-3 bg-gradient-to-r from-primary-600 to-primary-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-primary-500/25"
                  >
                    Clear Filters
                  </motion.button>
                  <motion.button
                    onClick={() => navigate('/')}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    className="px-6 py-3 border border-secondary-200 rounded-xl font-bold text-sm text-secondary-600 hover:bg-secondary-50"
                  >
                    Go Home
                  </motion.button>
                </div>
              </motion.div>
            )}
          </>
        )}
      </div>
    </div>
    </>
  );
};

/* ════════════════════════════════════════════════════════════════
   MOBILE SEARCH RESULTS — clean layout
   ════════════════════════════════════════════════════════════════ */
const API_BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3000';
const getImgUrl = (url) => {
  if (!url) return SHOP_PLACEHOLDER;
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

const MobileSearchResults = ({
  searchTerm,
  setSearchTerm,
  handleSearch,
  clearSearch,
  results,
  loading,
  filters,
  setFilters,
  activeTab,
  setActiveTab,
  activeFilterCount,
  navigate,
  RatingStars,
}) => {
  const [showFilterSheet, setShowFilterSheet] = React.useState(false);

  const filterChips = [
    { key: 'all', label: 'All' },
    { key: 'shops', label: 'Shops' },
    { key: 'products', label: 'Products' },
    { key: 'inStock', label: 'In Stock', isToggle: true },
    { key: 'nearby', label: 'Nearby', isToggle: true },
  ];

  const handleChip = (chip) => {
    if (chip.isToggle) {
      if (chip.key === 'inStock') {
        setFilters({ ...filters, inStock: filters.inStock ? '' : 'true' });
      } else if (chip.key === 'nearby') {
        setFilters({ ...filters, radius: filters.radius === '2' ? defaultRadius : '2' });
      }
    } else {
      setActiveTab(chip.key);
    }
  };

  const chipActive = (chip) => {
    if (chip.isToggle) {
      if (chip.key === 'inStock') return filters.inStock === 'true';
      if (chip.key === 'nearby') return filters.radius === '2';
    }
    return activeTab === chip.key;
  };

  const shops = results.shops || [];
  const products = results.products || [];

  return (
    <div className="md:hidden min-h-screen bg-secondary-50">
      {/* Header — back, search input, cart */}
      <div className="bg-white sticky top-0 z-30 border-b border-secondary-100">
        <div className="flex items-center gap-2 px-3 py-3">
          <button
            onClick={() => navigate(-1)}
            className="p-1.5 rounded-full hover:bg-secondary-100"
          >
            <ChevronDownIcon className="h-6 w-6 -rotate-90 text-secondary-800" />
          </button>
          <form onSubmit={handleSearch} className="flex-1 relative">
            <MagnifyingGlassIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-secondary-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search products near you..."
              className="w-full bg-secondary-100 rounded-full pl-10 pr-9 py-2.5 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-primary-200"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-secondary-200"
              >
                <XMarkIcon className="h-4 w-4 text-secondary-500" />
              </button>
            )}
          </form>
          <button
            onClick={() => navigate('/cart')}
            className="relative p-2 rounded-full bg-primary-50"
          >
            <ShoppingBagIcon className="h-5 w-5 text-primary-600" />
          </button>
        </div>

        {/* Filter chips */}
        <div className="flex items-center gap-2 px-3 pb-3 overflow-x-auto scrollbar-hide">
          {filterChips.map((chip) => {
            const active = chipActive(chip);
            return (
              <button
                key={chip.key}
                onClick={() => handleChip(chip)}
                className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                  active
                    ? 'bg-secondary-900 text-white border-secondary-900'
                    : 'bg-white text-secondary-700 border-secondary-200'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
          <button
            onClick={() => setShowFilterSheet(true)}
            className="flex-shrink-0 ml-1 p-2 rounded-full bg-white border border-secondary-200"
          >
            <AdjustmentsHorizontalIcon className="h-4 w-4 text-secondary-700" />
            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-primary-500 text-white text-[10px] rounded-full h-4 w-4 flex items-center justify-center font-bold">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Map placeholder */}
      <div className="mx-3 mt-3 rounded-2xl overflow-hidden border border-secondary-100 bg-gradient-to-br from-emerald-50 via-secondary-50 to-blue-50 h-44 relative">
        <div className="absolute inset-0 grid grid-cols-6 grid-rows-4">
          {Array.from({ length: 24 }).map((_, i) => (
            <div key={i} className="border-r border-b border-white/60" />
          ))}
        </div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-3 h-3 rounded-full bg-blue-500 ring-4 ring-blue-200" />
        </div>
        {shops.slice(0, 5).map((_, i) => (
          <MapPinIcon
            key={i}
            className="absolute h-7 w-7 text-primary-500 drop-shadow"
            style={{
              left: `${15 + (i * 18) % 70}%`,
              top: `${20 + (i * 13) % 50}%`,
            }}
          />
        ))}
      </div>

      {/* Results count */}
      <div className="px-4 pt-4 pb-2">
        <h2 className="text-sm font-extrabold text-secondary-900">
          {loading
            ? <span aria-hidden="true" className="skeleton inline-block h-4 w-40 rounded-md align-middle" />
            : activeTab === 'products'
              ? `${results.totalProducts} Products Near You`
              : activeTab === 'shops'
                ? `${results.totalShops} Stores Near You`
                : `${(results.totalShops + results.totalProducts) || 0} Results Near You`}
        </h2>
      </div>

      {/* Results list */}
      <div className="px-3 pb-6 space-y-3">
        {loading ? (
          <SkeletonScreen label="Searching" className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} aria-hidden="true" className="bg-white rounded-2xl p-3 shadow-sm border border-secondary-100 flex items-center gap-3">
                <Skeleton rounded="rounded-xl" className="w-16 h-16 shrink-0" />
                <div className="flex-1 min-w-0 space-y-2">
                  <Skeleton className="h-3.5 w-3/4" />
                  <Skeleton className="h-2.5 w-1/3" />
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-4 w-10" />
                    <Skeleton className="h-2.5 w-1/3" />
                  </div>
                </div>
              </div>
            ))}
          </SkeletonScreen>
        ) : (
          <>
            {(activeTab === 'all' || activeTab === 'shops') && shops.map((shop) => (
              <Link
                key={shop._id}
                to={`/shops/${shop._id}`}
                className="block bg-white rounded-2xl p-3 shadow-sm border border-secondary-100"
              >
                <div className="flex items-center gap-3">
                  <SmartImage
                    src={getImgUrl(shop.images?.[0]?.url)}
                    alt={shop.name}
                    fallback={SHOP_PLACEHOLDER}
                    background="bg-secondary-100"
                    backdrop={false}
                    className="w-16 h-16 rounded-xl shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-extrabold text-secondary-900 truncate">{shop.name} <DemoBadge item={shop} className="inline-block align-middle" /></p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      {shop.rating > 0 && (
                        <span className="text-[11px] text-amber-600 font-bold flex items-center gap-0.5">
                          <StarIconSolid className="h-3 w-3" />
                          {shop.rating.toFixed(1)}
                        </span>
                      )}
                      {fmtDistance(shop.distance) && (
                        <span className="text-[11px] text-secondary-500">• {fmtDistance(shop.distance)}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                        Open
                      </span>
                      <span className="text-[11px] text-secondary-500 truncate">
                        {getCategoryLabel(shop.businessCategory || shop.category)}
                      </span>
                    </div>
                    <MatchingProducts match={shop.matchingProducts} className="mt-1" />
                  </div>
                  <div className="flex flex-col gap-1.5 flex-shrink-0">
                    {shop.phone && (
                      <a
                        href={`tel:${shop.phone}`}
                        onClick={(e) => e.stopPropagation()}
                        className="w-9 h-9 rounded-full bg-primary-500 text-white flex items-center justify-center shadow-md shadow-primary-500/30"
                      >
                        <PhoneArrow />
                      </a>
                    )}
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (shop.location?.coordinates) {
                          const [lng, lat] = shop.location.coordinates;
                          window.open(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`, '_blank', 'noopener,noreferrer');
                        }
                      }}
                      className="w-9 h-9 rounded-full bg-white border border-primary-200 text-primary-600 flex items-center justify-center"
                    >
                      <NavigateArrow />
                    </button>
                  </div>
                </div>
              </Link>
            ))}

            {(activeTab === 'all' || activeTab === 'products') && products.map((product) => (
              <Link
                key={product._id}
                to={`/products/${product._id}`}
                className="block bg-white rounded-2xl p-3 shadow-sm border border-secondary-100"
              >
                <div className="flex items-center gap-3">
                  <SmartImage
                    src={getImgUrl(product.images?.[0]?.url) || PRODUCT_PLACEHOLDER}
                    alt={product.name}
                    fallback={PRODUCT_PLACEHOLDER}
                    background="bg-secondary-100"
                    backdrop={false}
                    className="w-16 h-16 rounded-xl shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-extrabold text-secondary-900 truncate">{product.name} <DemoBadge item={product} className="inline-block align-middle" /></p>
                    <p className="text-[11px] text-secondary-500 truncate">{product.shopName || product.shop?.name}</p>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-sm font-extrabold text-primary-600">
                        {formatCurrency(product.price)}
                      </span>
                      {product.mrp > product.price && (
                        <span className="text-[11px] text-secondary-400 line-through">
                          {formatCurrency(product.mrp)}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-primary-600 bg-primary-50 px-2 py-1 rounded-full">
                    View
                  </span>
                </div>
              </Link>
            ))}

            {!loading && shops.length === 0 && products.length === 0 && (
              <div className="text-center py-10 sm:py-16 px-6">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-secondary-100 flex items-center justify-center mb-3">
                  <MagnifyingGlassIcon className="h-8 w-8 text-secondary-400" />
                </div>
                <p className="font-bold text-secondary-900">No results found</p>
                <p className="text-xs text-secondary-500 mt-1">Try different keywords or adjust filters.</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

const PhoneArrow = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
    <path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.02-.24c1.12.37 2.33.57 3.57.57a1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.24.2 2.45.57 3.57a1 1 0 01-.24 1.02l-2.21 2.2z" />
  </svg>
);
const NavigateArrow = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
    <path d="M2 12l20-9-9 20-2-9-9-2z" />
  </svg>
);

export default SearchResults;

/* ─── Loading skeleton (desktop) ──────────────────────────────
   Mirrors the loaded results: a "Shops" section (header + 1/2/3-col shop
   cards) followed by a "Products" section (header + product card grid). */
const SectionHeaderSkeleton = () => (
  <div aria-hidden="true" className="flex justify-between items-center mb-5">
    <div className="flex items-center gap-2">
      <Skeleton rounded="rounded-full" className="h-6 w-20" />
      <Skeleton className="h-3 w-16" />
    </div>
    <Skeleton className="h-4 w-28" />
  </div>
);

const SearchShopCardSkeleton = () => (
  <div aria-hidden="true" className="bg-white rounded-2xl overflow-hidden border border-secondary-100 shadow-sm">
    <Skeleton rounded="rounded-none" className="h-48 w-full" />
    <div className="p-4">
      <Skeleton className="h-4 w-3/4 mb-2" />
      <Skeleton className="h-3 w-1/2 mb-3" />
      <div className="flex items-center justify-between gap-2">
        <Skeleton rounded="rounded-full" className="h-6 w-24" />
        <Skeleton rounded="rounded-full" className="h-5 w-12" />
      </div>
    </div>
  </div>
);

const DesktopResultsSkeleton = () => (
  <SkeletonScreen label="Searching">
    <div className="flex items-center gap-2 mb-6" aria-hidden="true">
      <Skeleton className="h-4 w-4" />
      <Skeleton className="h-4 w-56" />
    </div>
    <div className="mb-12">
      <SectionHeaderSkeleton />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
        {Array.from({ length: 3 }).map((_, i) => <SearchShopCardSkeleton key={i} />)}
      </div>
    </div>
    <div>
      <SectionHeaderSkeleton />
      <div aria-hidden="true" className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
        {Array.from({ length: 5 }).map((_, i) => <ProductCardSkeleton key={i} />)}
      </div>
    </div>
  </SkeletonScreen>
);
