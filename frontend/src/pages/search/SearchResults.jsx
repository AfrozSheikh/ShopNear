import React, { useState, useEffect, useCallback } from 'react';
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
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { searchApi } from '../../api/search';
import { useLocation } from '../../context/LocationContext';
import { useDebounce } from '../../hooks/useDebounce';
import { BUSINESS_CATEGORIES, SORT_OPTIONS } from '../../utils/constants';
import { formatCurrency, calculateDistance } from '../../utils/helpers';
import toast from 'react-hot-toast';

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

  // Filters
  const [filters, setFilters] = useState({
    category: searchParams.get('category') || '',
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
  }, [location, activeTab, filters, searchTerm]);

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

      if (activeTab === 'all') {
        const response = await searchApi.combinedSearch({
          q: searchTerm,
          lat: location.lat,
          lng: location.lng,
          ...filters,
        });
        setResults(response.data);
      } else if (activeTab === 'shops') {
        const response = await searchApi.searchShops({
          q: searchTerm,
          lat: location.lat,
          lng: location.lng,
          ...filters,
        });
        setResults({
          shops: response.data.shops,
          products: [],
          totalShops: response.data.pagination.total,
          totalProducts: 0,
        });
      } else if (activeTab === 'products') {
        const response = await searchApi.searchProducts({
          q: searchTerm,
          lat: location.lat,
          lng: location.lng,
          ...filters,
        });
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
      if (value) params.set(key, value);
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
    performSearch();
  };

  const handleFilterChange = (key, value) => {
    setTempFilters(prev => ({ ...prev, [key]: value }));
  };

  const applyFilters = () => {
    setFilters(tempFilters);
    setShowFilters(false);
  };

  const clearFilters = () => {
    const defaultFilters = {
      category: '',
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

  const RatingStars = ({ rating }) => {
    return (
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((star) => (
          <span key={star}>
            {star <= rating ? (
              <StarIconSolid className="h-4 w-4 text-yellow-400" />
            ) : (
              <StarIcon className="h-4 w-4 text-yellow-400" />
            )}
          </span>
        ))}
      </div>
    );
  };

  if (!location) {
    return (
      <div className="min-h-screen bg-secondary-50 py-12">
        <div className="container-custom">
          <div className="max-w-2xl mx-auto text-center">
            <h1 className="text-3xl font-bold mb-4">Search Nearby</h1>
            <p className="text-secondary-600 mb-8">
              Enable location to find shops and products near you
            </p>
            <button
              onClick={getCurrentLocation}
              className="btn-primary"
            >
              Enable Location
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50">
      {/* Search Header */}
      <div className="bg-white border-b sticky top-16 z-40">
        <div className="container-custom py-4">
          <form onSubmit={handleSearch} className="relative">
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onFocus={() => setShowSuggestions(true)}
                  placeholder="Search for products, shops, or categories..."
                  className="w-full px-4 py-3 pl-12 pr-10 border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                <MagnifyingGlassIcon className="absolute left-4 top-3.5 h-5 w-5 text-secondary-400" />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={clearSearch}
                    className="absolute right-4 top-3.5"
                  >
                    <XMarkIcon className="h-5 w-5 text-secondary-400 hover:text-secondary-600" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
              >
                Search
              </button>
            </div>

            {/* Suggestions Dropdown */}
            <AnimatePresence>
              {showSuggestions && suggestions.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-lg shadow-lg z-50"
                >
                  {suggestions.map((suggestion, index) => (
                    <button
                      key={index}
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="w-full px-4 py-3 text-left hover:bg-secondary-50 flex items-center space-x-3 first:rounded-t-lg last:rounded-b-lg"
                    >
                      {suggestion.type === 'shop' ? (
                        <BuildingStorefrontIcon className="h-5 w-5 text-secondary-400" />
                      ) : (
                        <ShoppingBagIcon className="h-5 w-5 text-secondary-400" />
                      )}
                      <div>
                        <span className="font-medium">{suggestion.text}</span>
                        <span className="ml-2 text-xs text-secondary-500">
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

      {/* Results Header */}
      <div className="bg-white border-b">
        <div className="container-custom">
          {/* Tabs */}
          <div className="flex space-x-8">
            <button
              onClick={() => setActiveTab('all')}
              className={`py-4 px-2 border-b-2 font-medium transition-colors relative ${
                activeTab === 'all'
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-secondary-500 hover:text-secondary-700'
              }`}
            >
              All Results
              {(results.totalShops + results.totalProducts) > 0 && (
                <span className="absolute -top-1 -right-2 bg-secondary-100 text-secondary-600 text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {results.totalShops + results.totalProducts}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('shops')}
              className={`py-4 px-2 border-b-2 font-medium transition-colors relative ${
                activeTab === 'shops'
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-secondary-500 hover:text-secondary-700'
              }`}
            >
              Shops
              {results.totalShops > 0 && (
                <span className="absolute -top-1 -right-2 bg-secondary-100 text-secondary-600 text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {results.totalShops}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('products')}
              className={`py-4 px-2 border-b-2 font-medium transition-colors relative ${
                activeTab === 'products'
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-secondary-500 hover:text-secondary-700'
              }`}
            >
              Products
              {results.totalProducts > 0 && (
                <span className="absolute -top-1 -right-2 bg-secondary-100 text-secondary-600 text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {results.totalProducts}
                </span>
              )}
            </button>
          </div>

          {/* Filter Bar */}
          <div className="py-4 flex items-center justify-between">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center space-x-2 px-4 py-2 border border-secondary-300 rounded-lg hover:bg-secondary-50"
            >
              <FunnelIcon className="h-5 w-5" />
              <span>Filters</span>
              <ChevronDownIcon className={`h-4 w-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
            </button>

            <select
              value={filters.sortBy}
              onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
              className="px-4 py-2 border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {SORT_OPTIONS.map(option => (
                <option key={option.value} value={option.value}>
                  Sort by: {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Filters Panel */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="py-4 border-t"
              >
                <div className="grid md:grid-cols-4 gap-4">
                  {/* Category Filter */}
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      Category
                    </label>
                    <select
                      value={tempFilters.category}
                      onChange={(e) => handleFilterChange('category', e.target.value)}
                      className="input-field"
                    >
                      <option value="">All Categories</option>
                      {BUSINESS_CATEGORIES.map(cat => (
                        <option key={cat.value} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Price Range */}
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      Min Price (₹)
                    </label>
                    <input
                      type="number"
                      value={tempFilters.minPrice}
                      onChange={(e) => handleFilterChange('minPrice', e.target.value)}
                      className="input-field"
                      placeholder="Min"
                      min="0"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      Max Price (₹)
                    </label>
                    <input
                      type="number"
                      value={tempFilters.maxPrice}
                      onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
                      className="input-field"
                      placeholder="Max"
                      min="0"
                    />
                  </div>

                  {/* Radius */}
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      Radius (km)
                    </label>
                    <select
                      value={tempFilters.radius}
                      onChange={(e) => handleFilterChange('radius', e.target.value)}
                      className="input-field"
                    >
                      <option value="5">5 km</option>
                      <option value="10">10 km</option>
                      <option value="20">20 km</option>
                      <option value="50">50 km</option>
                    </select>
                  </div>

                  {/* In Stock Only */}
                  {activeTab !== 'shops' && (
                    <div className="md:col-span-4">
                      <label className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={tempFilters.inStock === 'true'}
                          onChange={(e) => handleFilterChange('inStock', e.target.checked ? 'true' : '')}
                          className="rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
                        />
                        <span className="text-sm text-secondary-700">
                          Show only in-stock items
                        </span>
                      </label>
                    </div>
                  )}
                </div>

                {/* Filter Actions */}
                <div className="flex justify-end space-x-4 mt-4">
                  <button
                    onClick={clearFilters}
                    className="btn-secondary"
                  >
                    Clear All
                  </button>
                  <button
                    onClick={applyFilters}
                    className="btn-primary"
                  >
                    Apply Filters
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Results Content */}
      <div className="container-custom py-8">
        {loading ? (
          <div className="space-y-8">
            {/* Skeleton for shops */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => (
                <div key={i} className="card animate-pulse">
                  <div className="h-48 bg-secondary-200"></div>
                  <div className="p-4 space-y-3">
                    <div className="h-4 bg-secondary-200 rounded w-3/4"></div>
                    <div className="h-4 bg-secondary-200 rounded w-1/2"></div>
                  </div>
                </div>
              ))}
            </div>
            {/* Skeleton for products */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="card animate-pulse">
                  <div className="h-32 bg-secondary-200"></div>
                  <div className="p-3 space-y-2">
                    <div className="h-3 bg-secondary-200 rounded w-3/4"></div>
                    <div className="h-3 bg-secondary-200 rounded w-1/2"></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Search Stats */}
            {(results.totalShops > 0 || results.totalProducts > 0) && (
              <p className="text-secondary-600 mb-6">
                Found {results.totalShops + results.totalProducts} results for "{searchTerm}"
                {filters.category && ` in ${BUSINESS_CATEGORIES.find(c => c.value === filters.category)?.label}`}
              </p>
            )}

            {/* Shops Section */}
            {(activeTab === 'all' || activeTab === 'shops') && results.shops.length > 0 && (
              <div className="mb-12">
                {activeTab === 'all' && (
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-semibold">Shops</h2>
                    <button
                      onClick={() => setActiveTab('shops')}
                      className="text-primary-600 hover:text-primary-700 text-sm"
                    >
                      View all shops →
                    </button>
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {results.shops.map((shop) => (
                    <motion.div
                      key={shop._id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      whileHover={{ y: -5 }}
                      className="card group cursor-pointer"
                      onClick={() => window.location.href = `/shops/${shop._id}`}
                    >
                      <div className="relative h-48 overflow-hidden">
                        <img
                          src={shop.images?.[0]?.url || '/images/shop-placeholder.jpg'}
                          alt={shop.name}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        />
                        {shop.distance && (
                          <span className="absolute top-2 right-2 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-xs font-semibold shadow-lg">
                            {shop.distance} km
                          </span>
                        )}
                      </div>
                      <div className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-semibold group-hover:text-primary-600 transition-colors">
                            {shop.name}
                          </h3>
                          {shop.rating > 0 && (
                            <div className="flex items-center">
                              <RatingStars rating={shop.rating} />
                              <span className="text-xs text-secondary-500 ml-1">
                                ({shop.totalRatings})
                              </span>
                            </div>
                          )}
                        </div>
                        <p className="text-sm text-secondary-600 mb-2">
                          {shop.address?.city}, {shop.address?.state}
                        </p>
                        <div className="flex items-center justify-between">
                          <span className="badge-primary">{shop.businessCategory}</span>
                          {shop.isDeliveryAvailable && (
                            <span className="text-xs text-green-600">Delivery Available</span>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* Products Section */}
            {(activeTab === 'all' || activeTab === 'products') && results.products.length > 0 && (
              <div>
                {activeTab === 'all' && (
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-semibold">Products</h2>
                    <button
                      onClick={() => setActiveTab('products')}
                      className="text-primary-600 hover:text-primary-700 text-sm"
                    >
                      View all products →
                    </button>
                  </div>
                )}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {results.products.map((product) => (
                    <motion.div
                      key={product._id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      whileHover={{ y: -5 }}
                      className="card group cursor-pointer"
                      onClick={() => window.location.href = `/products/${product._id}`}
                    >
                      <div className="relative h-40 overflow-hidden">
                        <img
                          src={product.images?.[0]?.url || '/images/product-placeholder.jpg'}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        />
                        {product.isInStock ? (
                          <span className="absolute top-2 right-2 bg-green-500 text-white px-2 py-1 rounded-full text-xs">
                            In Stock
                          </span>
                        ) : (
                          <span className="absolute top-2 right-2 bg-red-500 text-white px-2 py-1 rounded-full text-xs">
                            Out of Stock
                          </span>
                        )}
                      </div>
                      <div className="p-3">
                        <h3 className="font-semibold text-sm mb-1 truncate group-hover:text-primary-600">
                          {product.name}
                        </h3>
                        <p className="text-xs text-secondary-600 truncate mb-2">
                          {product.shopDetails?.name}
                        </p>
                        <div className="flex justify-between items-center">
                          <span className="text-primary-600 font-bold text-sm">
                            {formatCurrency(product.price)}
                          </span>
                          {product.distance && (
                            <span className="text-xs text-secondary-500">
                              {product.distance} km
                            </span>
                          )}
                        </div>
                        {product.mrp > product.price && (
                          <p className="text-xs text-secondary-400 line-through mt-1">
                            {formatCurrency(product.mrp)}
                          </p>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* No Results */}
            {results.shops.length === 0 && results.products.length === 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-16"
              >
                <img
                  src="/images/no-results.svg"
                  alt="No results"
                  className="w-48 h-48 mx-auto mb-4 opacity-50"
                />
                <h3 className="text-xl font-semibold mb-2">No results found</h3>
                <p className="text-secondary-600 mb-6 max-w-md mx-auto">
                  We couldn't find any matches for "{searchTerm}". Try adjusting your search or filters.
                </p>
                <div className="space-x-4">
                  <button
                    onClick={clearFilters}
                    className="btn-primary"
                  >
                    Clear Filters
                  </button>
                  <button
                    onClick={() => navigate('/')}
                    className="btn-secondary"
                  >
                    Go Home
                  </button>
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