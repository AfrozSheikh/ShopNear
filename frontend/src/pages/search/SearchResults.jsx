import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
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
import { useLocation } from '../../context/LocationContext';
import { useDebounce } from '../../hooks/useDebounce';
import { BUSINESS_CATEGORIES, HOMEPAGE_CATEGORY_GROUPS, SORT_OPTIONS } from '../../utils/constants';
import { formatCurrency } from '../../utils/helpers';
import toast from 'react-hot-toast';

const SHOP_PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" fill="%23e2e8f0"><rect width="800" height="600"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="28" fill="%2394a3b8">No Image</text></svg>'
);
const PRODUCT_PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" fill="%23f1f5f9"><rect width="400" height="400"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="20" fill="%2394a3b8">No Image</text></svg>'
);

const getCategoryLabel = (value) =>
  BUSINESS_CATEGORIES.find((c) => c.value === value)?.label || value;

const fmtDistance = (d) => {
  const n = parseFloat(d);
  if (!n || isNaN(n)) return null;
  return `${(n / 1000).toFixed(1)} km`;
};

const SearchResults = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { location, getCurrentLocation } = useLocation();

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
    radius: searchParams.get('radius') || '10',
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
        setResults(response.data);
      } else if (activeTab === 'shops') {
        const response = await searchApi.searchShops(baseParams);
        setResults({
          shops: response.data.shops,
          products: [],
          totalShops: response.data.pagination.total,
          totalProducts: 0,
        });
      } else if (activeTab === 'products') {
        const response = await searchApi.searchProducts(baseParams);
        setResults({
          shops: [],
          products: response.data.products,
          totalShops: 0,
          totalProducts: response.data.pagination.total,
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
      radius: '10',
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

        <div className="flex items-center justify-center py-12">
          <div className="container-custom">
          <div className="max-w-md mx-auto text-center">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg">
              <MapPinIcon className="h-10 w-10 text-white" />
            </div>
            <h1 className="text-3xl font-extrabold text-secondary-900 mb-3">Enable Location</h1>
            <p className="text-secondary-500 mb-8 leading-relaxed">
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
    <div className="min-h-screen bg-secondary-50">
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

      {/* ═══════════════════════════════════════════════════════════
           PREMIUM SEARCH HEADER
         ═══════════════════════════════════════════════════════════ */}
      <div className="bg-white border-b border-secondary-100 sticky top-16 z-40 shadow-sm">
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

      {/* ═══════════════════════════════════════════════════════════
           RESULTS CONTENT
         ═══════════════════════════════════════════════════════════ */}
      <div className="container-custom py-8">
        {loading ? (
          <div className="space-y-10">
            {/* Shimmer skeletons for shops */}
            <div>
              <div className="h-5 bg-secondary-200 rounded-lg w-32 mb-5 animate-pulse" />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map(i => (
                  <div key={i} className="rounded-2xl overflow-hidden border border-secondary-100 bg-white animate-pulse">
                    <div className="h-52 bg-gradient-to-r from-secondary-100 via-secondary-200 to-secondary-100 bg-[length:200%_100%]" style={{ animation: 'shimmer 1.5s infinite' }} />
                    <div className="p-5 space-y-3">
                      <div className="h-5 bg-secondary-200 rounded-lg w-3/4" />
                      <div className="h-4 bg-secondary-200 rounded-lg w-1/2" />
                      <div className="flex gap-2"><div className="h-6 bg-secondary-200 rounded-full w-20" /><div className="h-6 bg-secondary-200 rounded-full w-16" /></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {/* Shimmer skeletons for products */}
            <div>
              <div className="h-5 bg-secondary-200 rounded-lg w-28 mb-5 animate-pulse" />
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="rounded-2xl overflow-hidden border border-secondary-100 bg-white animate-pulse">
                    <div className="h-48 bg-gradient-to-r from-secondary-100 via-secondary-200 to-secondary-100 bg-[length:200%_100%]" style={{ animation: 'shimmer 1.5s infinite' }} />
                    <div className="p-4 space-y-2">
                      <div className="h-4 bg-secondary-200 rounded-lg w-3/4" />
                      <div className="h-3 bg-secondary-200 rounded-lg w-1/2" />
                      <div className="h-5 bg-secondary-200 rounded-lg w-1/3" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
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
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
                        <img
                          src={shop.images?.[0]?.url || SHOP_PLACEHOLDER}
                          alt={shop.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          onError={(e) => { e.target.onerror = null; e.target.src = SHOP_PLACEHOLDER; }}
                        />
                        {fmtDistance(shop.distance) && (
                          <span className="absolute top-3 right-3 bg-white/95 px-2.5 py-1 rounded-full text-xs font-semibold text-secondary-700 shadow-sm flex items-center gap-1">
                            <MapPinIcon className="h-3 w-3 text-primary-500" /> {fmtDistance(shop.distance)}
                          </span>
                        )}
                        {shop.isDeliveryAvailable && (
                          <span className="absolute top-3 left-3 bg-emerald-500 text-white px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
                            <TruckIcon className="h-3 w-3" /> Delivery
                          </span>
                        )}
                      </div>
                      <div className="p-4">
                        <h3 className="font-bold text-secondary-900 mb-1 group-hover:text-primary-600 transition-colors truncate">{shop.name}</h3>
                        <p className="text-secondary-400 text-xs mb-3 flex items-center gap-1">
                          <MapPinIcon className="h-3 w-3 flex-shrink-0" />
                          <span className="truncate">{shop.address?.city}{shop.address?.state ? `, ${shop.address.state}` : ''}</span>
                        </p>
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
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                  {results.products.map((product, i) => (
                    <motion.div
                      key={product._id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      whileHover={{ y: -6 }}
                      className="bg-white rounded-2xl overflow-hidden shadow-sm border border-secondary-100 hover:shadow-xl transition-all duration-300 cursor-pointer group"
                      onClick={() => navigate(`/products/${product._id}`)}
                    >
                      <div className="relative h-48 overflow-hidden">
                        <img
                          src={product.images?.[0]?.url || PRODUCT_PLACEHOLDER}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          onError={(e) => { e.target.onerror = null; e.target.src = PRODUCT_PLACEHOLDER; }}
                        />
                        <span className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-bold shadow-sm ${
                          product.isInStock ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'
                        }`}>
                          {product.isInStock ? 'In Stock' : 'Out of Stock'}
                        </span>
                        {product.mrp && product.mrp > product.price && (
                          <span className="absolute top-3 left-3 bg-red-500 text-white px-2 py-0.5 rounded-full text-xs font-bold shadow-sm">
                            {Math.round(((product.mrp - product.price) / product.mrp) * 100)}% OFF
                          </span>
                        )}
                      </div>
                      <div className="p-4">
                        <h3 className="font-bold text-secondary-900 truncate group-hover:text-primary-600 transition-colors">{product.name}</h3>
                        <p className="text-xs text-secondary-400 truncate mt-0.5 flex items-center">
                          <BuildingStorefrontIcon className="h-3 w-3 mr-1 flex-shrink-0" />{product.shopDetails?.name || product.shop?.name}
                        </p>
                        <div className="flex justify-between items-center mt-3">
                          <div className="flex items-baseline space-x-1.5">
                            <span className="text-lg font-extrabold text-primary-600">{formatCurrency(product.price)}</span>
                            {product.mrp && product.mrp > product.price && (
                              <span className="text-xs text-secondary-400 line-through">{formatCurrency(product.mrp)}</span>
                            )}
                          </div>
                          {fmtDistance(product.distance) && (
                            <span className="text-xs text-secondary-400 flex items-center bg-secondary-50 px-2 py-0.5 rounded-full">
                              <MapPinIcon className="h-3 w-3 mr-0.5" />{fmtDistance(product.distance)}
                            </span>
                          )}
                        </div>
                      </div>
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
                <p className="text-secondary-500 mb-8 max-w-md mx-auto text-sm leading-relaxed">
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
  );
};

export default SearchResults;
