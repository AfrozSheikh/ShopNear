import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  AdjustmentsHorizontalIcon,
  HeartIcon,
  MapPinIcon,
  BuildingStorefrontIcon,
  ChevronDownIcon,
  TruckIcon,
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolid, StarIcon as StarSolid } from '@heroicons/react/24/solid';
import { shopsApi } from '../../api/shops';
import { useLocation } from '../../context/LocationContext';
import { useAuth } from '../../context/AuthContext';
import { BUSINESS_CATEGORIES } from '../../utils/constants';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3000';

const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" fill="%23e2e8f0"><rect width="800" height="600"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="32" fill="%2394a3b8">No Image</text></svg>'
);

const getImgUrl = (url) => {
  if (!url) return PLACEHOLDER;
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

const CAT_PILLS = [
  { value: '', label: 'All', emoji: '🏪' },
  { value: 'grocery', label: 'Grocery', emoji: '🛒' },
  { value: 'electronics', label: 'Electronics', emoji: '📱' },
  { value: 'fashion', label: 'Fashion', emoji: '👗' },
  { value: 'pharmacy', label: 'Pharmacy', emoji: '💊' },
  { value: 'restaurant', label: 'Food', emoji: '🍽️' },
  { value: 'bakery', label: 'Bakery', emoji: '🧁' },
  { value: 'stationery', label: 'Stationery', emoji: '✏️' },
  { value: 'hardware', label: 'Hardware', emoji: '🔧' },
  { value: 'other', label: 'Other', emoji: '🏷️' },
];

const SORT_OPTIONS = [
  { value: 'distance', label: 'Nearest First' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'name', label: 'Name A–Z' },
];

const RADIUS_OPTIONS = [
  { value: '5', label: '5 km' },
  { value: '10', label: '10 km' },
  { value: '20', label: '20 km' },
  { value: '50', label: '50 km' },
];

const ShopList = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { location, getCurrentLocation } = useLocation();
  const { isAuthenticated, isShopFavorited, toggleFavoriteShop } = useAuth();

  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [rating, setRating] = useState('');
  const [radius, setRadius] = useState('10');
  const [sortBy, setSortBy] = useState('distance');

  const LIMIT = 12;

  const fetchShops = useCallback(async (pg = 1, append = false) => {
    if (!location) return;
    try {
      if (pg === 1) setLoading(true);
      else setLoadingMore(true);

      const params = {
        lat: location.lat,
        lng: location.lng,
        page: pg,
        limit: LIMIT,
        radius,
        sortBy,
        ...(search && { search }),
        ...(category && { category }),
        ...(rating && { minRating: rating }),
      };

      const res = await shopsApi.searchNearbyShops(params);
      const newShops = res.data.shops || [];
      const pagination = res.data.pagination;

      setShops(prev => append ? [...prev, ...newShops] : newShops);
      setTotal(pagination?.total || 0);
      setHasMore(pg < (pagination?.pages || 1));
      setPage(pg);
    } catch {
      toast.error('Failed to load shops');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [location, search, category, rating, radius, sortBy]);

  useEffect(() => {
    if (location) fetchShops(1);
  }, [location, search, category, rating, radius, sortBy]);

  const handleSearch = (e) => {
    e.preventDefault();
    setSearch(searchInput);
  };

  const handleCatPill = (val) => {
    setCategory(val);
  };

  const loadMore = () => fetchShops(page + 1, true);

  const handleFavoriteToggle = async (event, shopId) => {
    event.stopPropagation();

    if (!isAuthenticated) {
      toast.error('Please login to save favorite shops');
      navigate('/login', { state: { from: `/shops/${shopId}` } });
      return;
    }

    try {
      const wasFavorited = isShopFavorited(shopId);
      await toggleFavoriteShop(shopId);
      toast.success(wasFavorited ? 'Removed from favorites' : 'Added to favorites');
    } catch {
      toast.error('Failed to update favorite shop');
    }
  };

  const activeFilterCount = [rating, category].filter(Boolean).length;

  // ── No Location State ─────────────────────────────────────────────────────
  if (!location) {
    return (
      <div className="min-h-screen overflow-hidden">
        {/* Hero */}
        <section className="relative hero-gradient py-24 overflow-hidden">
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-20 left-[10%] w-72 h-72 bg-primary-500/10 rounded-full blur-3xl animate-float" />
            <div className="absolute bottom-10 right-[15%] w-80 h-80 bg-purple-500/10 rounded-full blur-3xl animate-float-slow" />
          </div>
          <div className="container-custom relative z-10 text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/10 text-white/80 text-sm mb-6"
            >
              <BuildingStorefrontIcon className="h-4 w-4 text-amber-400" />
              <span>Discover local shops around you</span>
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-4xl md:text-6xl font-extrabold text-white mb-4"
            >
              Find Shops <span className="bg-gradient-to-r from-primary-300 to-purple-300 bg-clip-text text-transparent">Near You</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-white/60 text-lg mb-10 max-w-lg mx-auto"
            >
              Share your location to discover verified local shops, check real-time inventory, and order online.
            </motion.p>
            <motion.button
              onClick={getCurrentLocation}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="inline-flex items-center space-x-3 px-8 py-4 bg-white text-primary-700 rounded-2xl font-bold text-lg shadow-2xl hover:shadow-white/20 transition-all duration-300"
            >
              <MapPinIcon className="h-6 w-6" />
              <span>Enable My Location</span>
            </motion.button>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-white to-transparent" />
        </section>

        {/* Info cards */}
        <section className="py-16 bg-white">
          <div className="container-custom">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto">
              {[
                { icon: '📍', title: 'Location-based Search', desc: 'We use your location to find shops within your radius.' },
                { icon: '🔒', title: 'Privacy First', desc: 'Your location is used only for search and never stored.' },
                { icon: '⚡', title: 'Real-time Results', desc: 'Live inventory and shop status updated every hour.' },
              ].map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-secondary-50 rounded-2xl p-6 text-center"
                >
                  <div className="text-3xl mb-3">{item.icon}</div>
                  <h3 className="font-bold text-secondary-900 mb-1">{item.title}</h3>
                  <p className="text-sm text-secondary-500">{item.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50">
      {/* Hero / Search bar */}
      <div className="hero-gradient">
        <div className="container-custom py-10">
          <motion.h1
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-2xl md:text-3xl font-extrabold text-white mb-1"
          >
            Shops Near You
          </motion.h1>
          <p className="text-white/60 text-sm mb-5">
            {total > 0 ? `${total} shops found within ${radius} km` : 'Searching nearby shops...'}
          </p>

          {/* Search */}
          <form onSubmit={handleSearch} className="relative max-w-xl">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search shops by name or category..."
              className="w-full px-5 py-3 pl-12 pr-28 rounded-2xl bg-white/10 backdrop-blur-lg border border-white/20 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-primary-400/50 focus:bg-white/15 transition-all"
            />
            <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-white/40" />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 px-5 py-2 bg-gradient-to-r from-primary-500 to-purple-600 text-white rounded-xl font-semibold text-sm hover:shadow-lg transition-all"
            >
              Search
            </button>
          </form>
        </div>
        <div className="h-6 bg-gradient-to-t from-secondary-50 to-transparent" />
      </div>

      {/* Category pills */}
      <div className="bg-white border-b sticky top-16 z-40 shadow-sm">
        <div className="container-custom py-3">
          <div className="flex items-center gap-3">
            <div className="flex gap-2 overflow-x-auto scrollbar-hide flex-1 pb-1">
              {CAT_PILLS.map((cat) => (
                <button
                  key={cat.value}
                  onClick={() => handleCatPill(cat.value)}
                  className={`flex-shrink-0 flex items-center space-x-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 ${
                    category === cat.value
                      ? 'bg-primary-600 text-white shadow-md shadow-primary-500/30'
                      : 'bg-secondary-100 text-secondary-600 hover:bg-secondary-200'
                  }`}
                >
                  <span>{cat.emoji}</span>
                  <span>{cat.label}</span>
                </button>
              ))}
            </div>

            {/* Filter & Sort */}
            <div className="flex items-center gap-2 flex-shrink-0">
              {/* Sort */}
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="appearance-none pl-3 pr-8 py-2 text-sm border border-secondary-200 rounded-xl bg-white text-secondary-700 focus:outline-none focus:ring-2 focus:ring-primary-400 cursor-pointer"
                >
                  {SORT_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
                <ChevronDownIcon className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-secondary-400 pointer-events-none" />
              </div>

              {/* Filter toggle */}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`relative flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-all duration-200 ${
                  showFilters || activeFilterCount > 0
                    ? 'bg-primary-600 text-white border-primary-600'
                    : 'bg-white text-secondary-700 border-secondary-200 hover:border-primary-400'
                }`}
              >
                <AdjustmentsHorizontalIcon className="h-4 w-4" />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-amber-400 text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Filter panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-secondary-100"
            >
              <div className="container-custom py-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1.5">Min Rating</label>
                    <select
                      value={rating}
                      onChange={(e) => setRating(e.target.value)}
                      className="w-full input-field text-sm"
                    >
                      <option value="">Any Rating</option>
                      <option value="4">4+ Stars</option>
                      <option value="3">3+ Stars</option>
                      <option value="2">2+ Stars</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1.5">Search Radius</label>
                    <select
                      value={radius}
                      onChange={(e) => setRadius(e.target.value)}
                      className="w-full input-field text-sm"
                    >
                      {RADIUS_OPTIONS.map(o => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-3 mt-4">
                  <button
                    onClick={() => { setRating(''); setRadius('10'); }}
                    className="px-4 py-2 text-sm text-secondary-600 hover:text-primary-600 font-medium"
                  >
                    Reset
                  </button>
                  <button
                    onClick={() => setShowFilters(false)}
                    className="px-5 py-2 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700"
                  >
                    Apply
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Shop grid */}
      <div className="container-custom py-8">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="rounded-2xl overflow-hidden animate-pulse bg-white border border-secondary-100">
                <div className="h-48 bg-secondary-200" />
                <div className="p-4 space-y-3">
                  <div className="h-5 bg-secondary-200 rounded-lg w-3/4" />
                  <div className="h-4 bg-secondary-200 rounded-lg w-1/2" />
                  <div className="h-4 bg-secondary-200 rounded-lg w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : shops.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 mx-auto mb-5 rounded-full bg-secondary-100 flex items-center justify-center">
              <BuildingStorefrontIcon className="h-10 w-10 text-secondary-300" />
            </div>
            <h3 className="text-xl font-bold text-secondary-700 mb-2">No shops found</h3>
            <p className="text-secondary-500 mb-6">Try adjusting your filters or expanding the search radius.</p>
            <button
              onClick={() => { setCategory(''); setRating(''); setRadius('20'); setSearch(''); setSearchInput(''); }}
              className="btn-primary"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {shops.map((shop, i) => (
                <motion.div
                  key={shop._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  whileHover={{ y: -6 }}
                  className="bg-white rounded-2xl overflow-hidden border border-secondary-100 shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer group"
                  onClick={() => navigate(`/shops/${shop._id}`)}
                >
                  {/* Image */}
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={getImgUrl(shop.images?.[0]?.url)}
                      alt={shop.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                    {shop.distance && (
                      <span className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded-full text-xs font-bold text-secondary-700 shadow-sm">
                        📍 {shop.distance} km
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(event) => handleFavoriteToggle(event, shop._id)}
                      className={`absolute bottom-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-sm shadow-sm transition-colors ${
                        isShopFavorited(shop._id)
                          ? 'bg-rose-500 text-white'
                          : 'bg-white/90 text-secondary-700 hover:bg-rose-50 hover:text-rose-500'
                      }`}
                    >
                      {isShopFavorited(shop._id) ? (
                        <HeartSolid className="h-4.5 w-4.5" />
                      ) : (
                        <HeartIcon className="h-4.5 w-4.5" />
                      )}
                    </button>
                    {shop.isDeliveryAvailable && (
                      <span className="absolute top-3 left-3 bg-emerald-500 text-white px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
                        <TruckIcon className="h-3 w-3" /> Delivery
                      </span>
                    )}
                    {shop.status === 'approved' && (
                      <span className="absolute bottom-3 left-3 bg-emerald-500/90 backdrop-blur-sm text-white px-2.5 py-1 rounded-full text-xs font-semibold">
                        ✓ Verified
                      </span>
                    )}
                  </div>

                  {/* Info */}
                  <div className="p-4">
                    <h3 className="font-bold text-secondary-900 mb-1 group-hover:text-primary-600 transition-colors truncate">
                      {shop.name}
                    </h3>
                    <p className="text-secondary-500 text-sm mb-3 flex items-center gap-1 truncate">
                      <MapPinIcon className="h-3.5 w-3.5 flex-shrink-0" />
                      {shop.address?.city}{shop.address?.state ? `, ${shop.address.state}` : ''}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-semibold capitalize">
                        {BUSINESS_CATEGORIES.find(c => c.value === shop.businessCategory)?.label || shop.businessCategory}
                      </span>
                      {shop.rating > 0 && (
                        <div className="flex items-center space-x-1">
                          <StarSolid className="h-4 w-4 text-amber-400" />
                          <span className="text-sm font-bold text-secondary-700">{shop.rating.toFixed(1)}</span>
                          {shop.totalRatings > 0 && (
                            <span className="text-xs text-secondary-400">({shop.totalRatings})</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Load more */}
            {hasMore && (
              <div className="text-center mt-10">
                <motion.button
                  onClick={loadMore}
                  disabled={loadingMore}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  className="px-8 py-3 bg-white border-2 border-primary-200 text-primary-600 rounded-2xl font-semibold hover:border-primary-400 hover:bg-primary-50 transition-all duration-200 disabled:opacity-50"
                >
                  {loadingMore ? (
                    <span className="flex items-center space-x-2">
                      <span className="w-4 h-4 border-2 border-primary-400 border-t-transparent rounded-full animate-spin" />
                      <span>Loading...</span>
                    </span>
                  ) : 'Load More Shops'}
                </motion.button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ShopList;
