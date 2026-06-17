import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  AdjustmentsHorizontalIcon,
  ChevronDownIcon,
  ClockIcon,
  WrenchScrewdriverIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
import {
  FaScissors, FaWrench, FaShirt, FaBolt, FaDroplet, FaBroom,
  FaBook, FaHeartPulse, FaDumbbell, FaCamera, FaScrewdriverWrench,
} from 'react-icons/fa6';
import { servicesApi } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3000';

const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" fill="%23e2e8f0"><rect width="800" height="600"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="28" fill="%2394a3b8">No Image</text></svg>'
);

const getImgUrl = (url) => {
  if (!url) return PLACEHOLDER;
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

const SVC_META = {
  salon:       { Icon: FaScissors,         bg: '#fdf4ff', text: '#a21caf', label: 'Salon' },
  repair:      { Icon: FaWrench,           bg: '#fffbeb', text: '#b45309', label: 'Repair' },
  tailoring:   { Icon: FaShirt,            bg: '#faf5ff', text: '#7e22ce', label: 'Tailoring' },
  electrical:  { Icon: FaBolt,             bg: '#fefce8', text: '#854d0e', label: 'Electrical' },
  plumbing:    { Icon: FaDroplet,          bg: '#fff7ed', text: '#ea580c', label: 'Plumbing' },
  cleaning:    { Icon: FaBroom,            bg: '#f0fdfa', text: '#0f766e', label: 'Cleaning' },
  tutoring:    { Icon: FaBook,             bg: '#fff7ed', text: '#c2410c', label: 'Tutoring' },
  healthcare:  { Icon: FaHeartPulse,       bg: '#fff1f2', text: '#be123c', label: 'Healthcare' },
  fitness:     { Icon: FaDumbbell,         bg: '#fff7ed', text: '#c2410c', label: 'Fitness' },
  photography: { Icon: FaCamera,           bg: '#ecfdf5', text: '#047857', label: 'Photography' },
  other:       { Icon: FaScrewdriverWrench, bg: '#f8fafc', text: '#475569', label: 'Other' },
};

const CAT_PILLS = [
  { value: '', label: 'All Services' },
  { value: 'salon', label: 'Salon' },
  { value: 'repair', label: 'Repairs' },
  { value: 'tailoring', label: 'Tailoring' },
  { value: 'electrical', label: 'Electrical' },
  { value: 'plumbing', label: 'Plumbing' },
  { value: 'cleaning', label: 'Cleaning' },
  { value: 'tutoring', label: 'Tutoring' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'fitness', label: 'Fitness' },
];

const SORT_OPTIONS = [
  { value: 'createdAt', label: 'Recently Added' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'basePrice', label: 'Price' },
  { value: 'name', label: 'Name A–Z' },
];

const ServiceCard = ({ service, navigate }) => {
  const meta = SVC_META[service.categoryDetails?.icon || service.category] || SVC_META.other;
  const ep = service.discountPrice && service.discountPrice < service.basePrice
    ? service.discountPrice : service.basePrice;
  const discount = service.discountPrice && service.discountPrice < service.basePrice
    ? Math.round(((service.basePrice - service.discountPrice) / service.basePrice) * 105) : 0;

  return (
    <motion.div
      whileHover={{ y: -6 }}
      className="bg-white rounded-2xl overflow-hidden border border-secondary-100 shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer group flex flex-col h-full select-none"
      onClick={() => navigate(`/services/${service._id}`)}
    >
      <div className="relative h-48 overflow-hidden bg-secondary-50 flex-shrink-0" style={{ backgroundColor: meta.bg }}>
        {service.images?.[0]?.url ? (
          <img
            src={getImgUrl(service.images[0].url)}
            alt={service.name}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            onError={(e) => { e.target.onerror = null; }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center" style={{ color: meta.text, opacity: 0.35 }}>
            <meta.Icon size={52} />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />

        {/* Discount Pill */}
        {discount > 0 && (
          <span className="absolute top-3 left-3 bg-gradient-to-r from-rose-500 to-orange-500 text-white text-[10px] font-black px-2.5 py-0.5 rounded-full shadow-sm">
            {discount}% OFF
          </span>
        )}

        {/* Rating Badge */}
        {service.rating > 0 && (
          <span className="absolute bottom-3 left-3 bg-black/55 backdrop-blur-sm px-2.5 py-1 rounded-lg flex items-center gap-1 border border-white/10 text-white text-xs font-black shadow-md">
            <StarSolid className="h-3 w-3 text-amber-400" />
            {service.rating.toFixed(1)}
          </span>
        )}

        {/* Duration Badge */}
        <span className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded-full text-xs font-semibold text-secondary-700 shadow-sm flex items-center gap-1 border border-secondary-100">
          <ClockIcon className="h-3.5 w-3.5 text-primary-500" /> {service.durationMinutes} min
        </span>
      </div>

      <div className="p-4 flex flex-col flex-1 gap-2">
        <span className="text-[10px] font-black uppercase tracking-wider" style={{ color: meta.text }}>
          {meta.label}
        </span>
        <h3 className="font-extrabold text-secondary-900 text-sm group-hover:text-primary-600 transition-colors line-clamp-2 leading-snug">
          {service.name}
        </h3>
        
        {service.shop?.name && (
          <p className="text-secondary-500 text-xs truncate flex items-center gap-1 font-semibold">
            {service.shop.name}
          </p>
        )}

        <div className="flex items-baseline gap-1.5 mt-auto pt-2 border-t border-secondary-50">
          <span className="text-secondary-950 font-black text-base">₹{ep?.toLocaleString('en-IN')}</span>
          {service.discountPrice && service.discountPrice < service.basePrice && (
            <span className="text-secondary-400 text-xs line-through">₹{service.basePrice?.toLocaleString('en-IN')}</span>
          )}
        </div>

        <button
          onClick={(e) => { e.stopPropagation(); navigate(`/services/${service._id}`); }}
          className="w-full mt-2 py-2 bg-secondary-900 text-white hover:bg-primary-600 rounded-xl text-xs font-bold transition-all text-center shadow-sm"
        >
          Book Now
        </button>
      </div>
    </motion.div>
  );
};

const AllServices = () => {
  const navigate = useNavigate();

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [rating, setRating] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');

  const LIMIT = 12;

  const fetchServices = useCallback(async (pg = 1, append = false) => {
    try {
      if (pg === 1) setLoading(true);
      else setLoadingMore(true);

      const params = {
        page: pg,
        limit: LIMIT,
        sortBy,
        sortOrder: sortBy === 'basePrice' ? '1' : '-1',
        isActive: true,
        ...(search && { search }),
        ...(category && { category }),
        ...(rating && { minRating: rating }),
      };

      const res = await servicesApi.getAllServices(params);
      const newSvcs = res.data.services || [];
      const pagination = res.data.pagination;

      setServices(prev => append ? [...prev, ...newSvcs] : newSvcs);
      setTotal(pagination?.total || 0);
      setHasMore(pg < (pagination?.pages || 1));
      setPage(pg);
    } catch {
      toast.error('Failed to load services');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [search, category, rating, sortBy]);

  useEffect(() => {
    fetchServices(1);
  }, [search, category, rating, sortBy, fetchServices]);

  const handleSearch = (e) => {
    e.preventDefault();
    setSearch(searchInput);
  };

  const loadMore = () => fetchServices(page + 1, true);

  return (
    <div className="min-h-screen bg-secondary-50">
      
      {/* Hero Header */}
      <section className="relative hero-gradient py-20 overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-[10%] w-72 h-72 bg-primary-500/10 rounded-full blur-3xl" />
          <div className="absolute bottom-10 right-[15%] w-80 h-80 bg-primary-500/10 rounded-full blur-3xl" />
        </div>
        <div className="container-custom relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/10 text-white/80 text-sm mb-6"
          >
            <WrenchScrewdriverIcon className="h-4 w-4 text-amber-400" />
            <span>Book trusted professional services</span>
          </motion.div>
          
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-5xl font-extrabold text-white mb-4"
          >
            Professional Services <span className="bg-gradient-to-r from-primary-300 to-primary-300 bg-clip-text text-transparent">Near You</span>
          </motion.h1>
          
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-white/60 text-base mb-8 max-w-lg mx-auto"
          >
            Find, schedule, and book skilled experts for salon, home repairs, electrical, plumbing, tutoring, and more.
          </motion.p>
          
          <form onSubmit={handleSearch} className="relative max-w-xl mx-auto">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search for services by name or category..."
              className="w-full px-5 py-3.5 pl-12 pr-28 rounded-2xl bg-white/10 backdrop-blur-lg border border-white/20 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-primary-400/50 focus:bg-white/15 transition-all text-sm shadow-inner"
            />
            <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-white/40" />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 px-5 py-2 bg-gradient-to-r from-primary-50 to-primary-100 text-primary-750 rounded-xl font-semibold text-sm hover:shadow-lg transition-all"
            >
              Search
            </button>
          </form>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-secondary-50 to-transparent" />
      </section>

      {/* Sticky Categories & Filter Row */}
      <div className="bg-white/95 backdrop-blur-md border-b sticky top-16 z-40 shadow-sm w-full">
        <div className="container-custom py-3">
          <div className="flex items-center justify-between gap-4 overflow-x-auto scrollbar-hide">
            
            {/* Category Pills */}
            <div className="flex gap-1.5 shrink-0">
              {CAT_PILLS.map((pill) => (
                <button
                  key={pill.value}
                  onClick={() => setCategory(pill.value)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                    category === pill.value
                      ? 'bg-primary-600 border-primary-600 text-white shadow-sm'
                      : 'bg-secondary-50 border-secondary-200 text-secondary-700 hover:bg-secondary-100'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            {/* Sorting controls */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="appearance-none pl-3 pr-8 py-2 text-xs sm:text-sm border border-secondary-200 rounded-xl bg-white text-secondary-700 focus:outline-none focus:ring-2 focus:ring-primary-400 cursor-pointer"
                >
                  {SORT_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
                <ChevronDownIcon className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-secondary-400 pointer-events-none" />
              </div>

              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`relative flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all duration-200 ${
                  showFilters || rating
                    ? 'bg-primary-600 text-white border-primary-600'
                    : 'bg-white text-secondary-700 border-secondary-200 hover:border-primary-400'
                }`}
              >
                <AdjustmentsHorizontalIcon className="h-4 w-4" />
                <span>Filters</span>
                {rating && (
                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-amber-400 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                    1
                  </span>
                )}
              </button>
            </div>
            
          </div>
        </div>

        {/* Filter Panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-secondary-100 bg-secondary-50/50"
            >
              <div className="container-custom py-4">
                <div className="max-w-xs">
                  <label className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1.5">Min Rating</label>
                  <select
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="w-full px-3 py-2.5 border border-secondary-200 rounded-xl bg-white text-secondary-700 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm cursor-pointer"
                  >
                    <option value="">Any Rating</option>
                    <option value="4">4+ Stars</option>
                    <option value="3">3+ Stars</option>
                    <option value="2">2+ Stars</option>
                  </select>
                </div>
                
                <div className="flex justify-end gap-3 mt-4 border-t border-secondary-100 pt-3">
                  <button
                    onClick={() => { setRating(''); }}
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

      {/* Services Grid Catalog */}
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
        ) : services.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-secondary-100 shadow-xs">
            <div className="w-20 h-20 mx-auto mb-5 rounded-full bg-secondary-100 flex items-center justify-center">
              <WrenchScrewdriverIcon className="h-10 w-10 text-secondary-300" />
            </div>
            <h3 className="text-xl font-bold text-secondary-700 mb-2">No services found</h3>
            <p className="text-secondary-500 mb-6">Try adjusting your category or rating filters.</p>
            <button
              onClick={() => { setCategory(''); setRating(''); setSearch(''); setSearchInput(''); }}
              className="px-6 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-bold text-sm transition-all"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {services.map((service, i) => (
                <motion.div
                  key={service._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="h-full"
                >
                  <ServiceCard service={service} navigate={navigate} />
                </motion.div>
              ))}
            </div>

            {/* Load More pagination */}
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
                  ) : 'Load More Services'}
                </motion.button>
              </div>
            )}
          </>
        )}
      </div>

    </div>
  );
};

export default AllServices;
