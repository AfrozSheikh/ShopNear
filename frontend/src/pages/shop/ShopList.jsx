import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  FunnelIcon,
  XMarkIcon,
  StarIcon,
  ChevronDownIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { shopsApi } from '../../api/shops';
import { useLocation } from '../../context/LocationContext';
import { BUSINESS_CATEGORIES } from '../../utils/constants';
import toast from 'react-hot-toast';
import InfiniteScroll from 'react-infinite-scroll-component';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3000';

const PLACEHOLDER_IMAGE = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" fill="%23e2e8f0"><rect width="800" height="600"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="32" fill="%2394a3b8">No Image</text></svg>'
);

const getImageUrl = (url) => {
  if (!url) return PLACEHOLDER_IMAGE;
  if (url.startsWith('data:')) return url;
  if (url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

const handleImgError = (e) => {
  e.target.onerror = null;
  e.target.src = PLACEHOLDER_IMAGE;
};

const ShopList = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { location, getCurrentLocation } = useLocation();
  
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  
  // Filters
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    category: searchParams.get('category') || '',
    rating: searchParams.get('rating') || '',
    radius: searchParams.get('radius') || '10',
    sortBy: searchParams.get('sortBy') || 'distance',
    search: searchParams.get('q') || '',
  });

  const [tempFilters, setTempFilters] = useState(filters);

  useEffect(() => {
    if (location) {
      fetchShops();
    }
  }, [location, page, filters]);

  const fetchShops = async () => {
    if (!location) return;

    try {
      setLoading(true);
      const params = {
        lat: location.lat,
        lng: location.lng,
        page,
        limit: 12,
        ...filters,
      };

      if (filters.rating) {
        params.minRating = filters.rating;
      }

      const response = await shopsApi.searchNearbyShops(params);
      
      if (page === 1) {
        setShops(response.data.shops);
      } else {
        setShops(prev => [...prev, ...response.data.shops]);
      }
      
      setTotal(response.data.pagination.total);
      setHasMore(response.data.shops.length === 12);
    } catch (error) {
      toast.error('Failed to fetch shops');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    setFilters({ ...filters, search: tempFilters.search });
    updateSearchParams({ ...filters, search: tempFilters.search });
  };

  const handleFilterChange = (key, value) => {
    setTempFilters(prev => ({ ...prev, [key]: value }));
  };

  const applyFilters = () => {
    setPage(1);
    setFilters(tempFilters);
    updateSearchParams(tempFilters);
    setShowFilters(false);
  };

  const clearFilters = () => {
    const defaultFilters = {
      category: '',
      rating: '',
      radius: '10',
      sortBy: 'distance',
      search: '',
    };
    setTempFilters(defaultFilters);
    setFilters(defaultFilters);
    setPage(1);
    updateSearchParams(defaultFilters);
  };

  const updateSearchParams = (filterValues) => {
    const params = new URLSearchParams();
    Object.entries(filterValues).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    setSearchParams(params);
  };

  const loadMore = () => {
    setPage(prev => prev + 1);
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
          <div className="text-center">
            <h1 className="text-3xl font-bold mb-4">Find Shops Near You</h1>
            <p className="text-secondary-600 mb-8">
              Enable location to see shops in your area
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
      {/* Header */}
      <div className="bg-white border-b sticky top-16 z-40">
        <div className="container-custom py-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            {/* Search Bar */}
            <form onSubmit={handleSearch} className="flex-1 max-w-2xl">
              <div className="relative">
                <input
                  type="text"
                  value={tempFilters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  placeholder="Search shops by name or category..."
                  className="w-full px-4 py-2 pl-10 pr-4 border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                <MagnifyingGlassIcon className="absolute left-3 top-2.5 h-5 w-5 text-secondary-400" />
              </div>
            </form>

            {/* Filter Toggle & Results Count */}
            <div className="flex items-center justify-between md:justify-end gap-4">
              <p className="text-sm text-secondary-600">
                {total} shops found
              </p>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center space-x-2 px-4 py-2 border border-secondary-300 rounded-lg hover:bg-secondary-50"
              >
                <FunnelIcon className="h-5 w-5" />
                <span>Filters</span>
                <ChevronDownIcon className={`h-4 w-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
              </button>
            </div>
          </div>

          {/* Active Filters */}
          <AnimatePresence>
            {Object.entries(filters).some(([key, value]) => value && key !== 'radius') && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4 flex flex-wrap gap-2"
              >
                {filters.category && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-primary-100 text-primary-800">
                    {BUSINESS_CATEGORIES.find(c => c.value === filters.category)?.label}
                    <button
                      onClick={() => {
                        setFilters({ ...filters, category: '' });
                        setTempFilters({ ...tempFilters, category: '' });
                      }}
                      className="ml-2 hover:text-primary-600"
                    >
                      <XMarkIcon className="h-4 w-4" />
                    </button>
                  </span>
                )}
                {filters.rating && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-primary-100 text-primary-800">
                    {filters.rating}+ Stars
                    <button
                      onClick={() => {
                        setFilters({ ...filters, rating: '' });
                        setTempFilters({ ...tempFilters, rating: '' });
                      }}
                      className="ml-2 hover:text-primary-600"
                    >
                      <XMarkIcon className="h-4 w-4" />
                    </button>
                  </span>
                )}
                {filters.search && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-primary-100 text-primary-800">
                    "{filters.search}"
                    <button
                      onClick={() => {
                        setFilters({ ...filters, search: '' });
                        setTempFilters({ ...tempFilters, search: '' });
                      }}
                      className="ml-2 hover:text-primary-600"
                    >
                      <XMarkIcon className="h-4 w-4" />
                    </button>
                  </span>
                )}
                <button
                  onClick={clearFilters}
                  className="text-sm text-secondary-600 hover:text-primary-600 underline"
                >
                  Clear all
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Filters Panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-white border-b"
          >
            <div className="container-custom py-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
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
                    {BUSINESS_CATEGORIES.map((category) => (
                      <option key={category.value} value={category.value}>
                        {category.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Rating Filter */}
                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Minimum Rating
                  </label>
                  <select
                    value={tempFilters.rating}
                    onChange={(e) => handleFilterChange('rating', e.target.value)}
                    className="input-field"
                  >
                    <option value="">Any Rating</option>
                    <option value="4">4+ Stars</option>
                    <option value="3">3+ Stars</option>
                    <option value="2">2+ Stars</option>
                  </select>
                </div>

                {/* Radius Filter */}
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

                {/* Sort By */}
                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Sort By
                  </label>
                  <select
                    value={tempFilters.sortBy}
                    onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                    className="input-field"
                  >
                    <option value="distance">Distance</option>
                    <option value="rating">Rating</option>
                    <option value="name">Name</option>
                  </select>
                </div>
              </div>

              {/* Filter Actions */}
              <div className="flex justify-end space-x-4 mt-6">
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
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Shop Grid */}
      <div className="container-custom py-8">
        {loading && page === 1 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="card animate-pulse">
                <div className="h-48 bg-secondary-200"></div>
                <div className="p-4">
                  <div className="h-4 bg-secondary-200 rounded w-3/4 mb-2"></div>
                  <div className="h-4 bg-secondary-200 rounded w-1/2 mb-2"></div>
                  <div className="h-4 bg-secondary-200 rounded w-2/3"></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <InfiniteScroll
            dataLength={shops.length}
            next={loadMore}
            hasMore={hasMore}
            loader={
              <div className="text-center py-8">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
              </div>
            }
            endMessage={
              shops.length > 0 && (
                <p className="text-center text-secondary-500 py-8">
                  No more shops to load
                </p>
              )
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {shops.map((shop) => (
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
                      src={getImageUrl(shop.images?.[0]?.url)}
                      alt={shop.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      onError={handleImgError}
                    />
                    {shop.distance && (
                      <span className="absolute top-2 right-2 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-xs font-semibold shadow-lg">
                        {shop.distance} km
                      </span>
                    )}
                    {shop.isDeliveryAvailable && (
                      <span className="absolute bottom-2 left-2 bg-green-500 text-white px-2 py-1 rounded-full text-xs">
                        Delivery Available
                      </span>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-lg mb-1 group-hover:text-primary-600 transition-colors">
                      {shop.name}
                    </h3>
                    <p className="text-secondary-600 text-sm mb-2">
                      {shop.address?.city}, {shop.address?.state}
                    </p>
                    <div className="flex items-center justify-between mb-2">
                      <span className="badge-primary">{shop.businessCategory}</span>
                      {shop.rating > 0 && (
                        <div className="flex items-center">
                          <RatingStars rating={shop.rating} />
                          <span className="text-sm text-secondary-600 ml-1">
                            ({shop.totalRatings})
                          </span>
                        </div>
                      )}
                    </div>
                    {shop.isOpen && (
                      <p className="text-xs text-green-600 font-semibold">
                        ● Open Now
                      </p>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </InfiniteScroll>
        )}

        {!loading && shops.length === 0 && (
          <div className="text-center py-16">
            <img
              src="/images/no-results.svg"
              alt="No shops found"
              className="w-48 h-48 mx-auto mb-4 opacity-50"
            />
            <h3 className="text-xl font-semibold mb-2">No shops found</h3>
            <p className="text-secondary-600 mb-4">
              Try adjusting your filters or search query
            </p>
            <button
              onClick={clearFilters}
              className="btn-primary"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ShopList;