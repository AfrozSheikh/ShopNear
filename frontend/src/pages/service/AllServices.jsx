import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  AdjustmentsHorizontalIcon,
  ChevronDownIcon,
  MapPinIcon,
  ClockIcon,
  StarIcon,
  CalendarDaysIcon,
  WrenchScrewdriverIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { servicesApi } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const SERVICE_CATEGORIES = [
  { value: '', label: 'All Services', emoji: '✨' },
  { value: 'salon', label: 'Salon', emoji: '✂️' },
  { value: 'repair', label: 'Repair', emoji: '🔧' },
  { value: 'tailoring', label: 'Tailoring', emoji: '🧵' },
  { value: 'electrical', label: 'Electrical', emoji: '⚡' },
  { value: 'plumbing', label: 'Plumbing', emoji: '🔩' },
  { value: 'cleaning', label: 'Cleaning', emoji: '🧹' },
  { value: 'tutoring', label: 'Tutoring', emoji: '📚' },
  { value: 'healthcare', label: 'Healthcare', emoji: '🏥' },
  { value: 'fitness', label: 'Fitness', emoji: '💪' },
  { value: 'photography', label: 'Photography', emoji: '📷' },
  { value: 'other', label: 'Other', emoji: '🛠️' },
];

const SERVICE_TYPES = [
  { value: '', label: 'All Types' },
  { value: 'home_service', label: '🏠 Home Service' },
  { value: 'visit_shop', label: '🏪 Visit Shop' },
  { value: 'both', label: '🏠+🏪 Both' },
];

const SORT_OPTIONS = [
  { value: 'createdAt:-1', label: 'Newest First' },
  { value: 'basePrice:1', label: 'Price: Low to High' },
  { value: 'basePrice:-1', label: 'Price: High to Low' },
  { value: 'rating:-1', label: 'Top Rated' },
  { value: 'totalBookings:-1', label: 'Most Booked' },
];

const CATEGORY_ICONS = {
  salon: '✂️', repair: '🔧', tailoring: '🧵', electrical: '⚡',
  plumbing: '🔩', cleaning: '🧹', tutoring: '📚', healthcare: '🏥',
  fitness: '💪', photography: '📷', other: '🛠️',
};

const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" fill="%23f5f3ff"><rect width="400" height="300"/></svg>'
);

const ServiceCard = ({ service }) => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const ep = service.discountPrice && service.discountPrice < service.basePrice
    ? service.discountPrice : service.basePrice;
  const hasDiscount = service.discountPrice && service.discountPrice < service.basePrice;

  const typeBadge = {
    home_service: { label: '🏠 Home', cls: 'bg-orange-100 text-orange-700' },
    visit_shop: { label: '🏪 Visit', cls: 'bg-blue-100 text-blue-700' },
    both: { label: '🏠+🏪 Both', cls: 'bg-green-100 text-green-700' },
  }[service.serviceType] || { label: '🏪 Visit', cls: 'bg-blue-100 text-blue-700' };

  const handleBook = (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('Please login to book');
      navigate('/login');
      return;
    }
    navigate(`/book/${service.shop?._id}/${service._id}`);
  };

  return (
    <motion.div
      whileHover={{ y: -4 }}
      className="bg-white rounded-2xl border border-secondary-100 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden group flex flex-col"
    >
      {/* Image / Icon Area */}
      <Link to={`/services/${service._id}`} className="relative block overflow-hidden h-44 bg-gradient-to-br from-purple-50 to-violet-100">
        {service.images?.[0]?.url ? (
          <img
            src={service.images[0].url}
            alt={service.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={(e) => { e.target.style.display = 'none'; }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-7xl opacity-20">{CATEGORY_ICONS[service.category] || '🛠️'}</span>
          </div>
        )}

        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${typeBadge.cls}`}>
            {typeBadge.label}
          </span>
        </div>
        {hasDiscount && (
          <span className="absolute top-2 right-2 bg-green-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
            {Math.round(((service.basePrice - service.discountPrice) / service.basePrice) * 100)}% OFF
          </span>
        )}
      </Link>

      {/* Content */}
      <div className="p-4 flex flex-col flex-1">
        {/* Category tag */}
        <div className="flex items-center gap-1.5 mb-2">
          <span className="text-sm">{CATEGORY_ICONS[service.category] || '🛠️'}</span>
          <span className="text-xs font-bold text-purple-600 uppercase tracking-wider capitalize">{service.category}</span>
        </div>

        {/* Shop link */}
        {service.shop?.name && (
          <Link to={`/shops/${service.shop._id}`} className="text-xs text-primary-600 font-semibold mb-1 hover:underline truncate block">
            {service.shop.name}
          </Link>
        )}

        {/* Name */}
        <Link to={`/services/${service._id}`} className="font-bold text-secondary-900 text-sm leading-snug mb-2 hover:text-primary-600 transition-colors line-clamp-2 flex-1 block">
          {service.name}
        </Link>

        {/* Duration */}
        <div className="flex items-center gap-1 text-xs text-secondary-400 mb-3">
          <ClockIcon className="h-3.5 w-3.5" />
          <span>{service.durationMinutes} min</span>
          {service.rating > 0 && (
            <>
              <span className="mx-1">·</span>
              <StarIconSolid className="h-3.5 w-3.5 text-yellow-400" />
              <span>{service.rating.toFixed(1)}</span>
            </>
          )}
        </div>

        {/* Price */}
        <div className="flex items-baseline gap-2 mb-3">
          <span className="text-primary-600 font-extrabold text-lg">₹{ep.toLocaleString('en-IN')}</span>
          {hasDiscount && (
            <span className="text-secondary-400 text-xs line-through">₹{service.basePrice.toLocaleString('en-IN')}</span>
          )}
        </div>

        {/* Buttons */}
        <div className="flex gap-2">
          <Link
            to={`/services/${service._id}`}
            className="flex-1 py-2 text-center border border-primary-300 text-primary-700 text-xs font-bold rounded-xl hover:bg-primary-50 transition-colors"
          >
            Details
          </Link>
          <button
            onClick={handleBook}
            className="flex-1 py-2 bg-primary-600 text-white text-xs font-bold rounded-xl hover:bg-primary-700 transition-colors flex items-center justify-center gap-1 shadow-sm shadow-primary-600/20"
          >
            <CalendarDaysIcon className="h-3.5 w-3.5" />
            Book Now
          </button>
        </div>
      </div>
    </motion.div>
  );
};

const AllServices = () => {
  const [searchParams] = useSearchParams();

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [serviceType, setServiceType] = useState('');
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
      ...(selectedCategory && { category: selectedCategory }),
      ...(serviceType && { serviceType }),
      ...(priceRange.min && { minPrice: priceRange.min }),
      ...(priceRange.max && { maxPrice: priceRange.max }),
    };
  }, [search, selectedCategory, serviceType, priceRange, sort]);

  const fetchServices = useCallback(async (pg = 1, append = false) => {
    try {
      if (pg === 1) setLoading(true);
      else setLoadingMore(true);

      const res = await servicesApi.getAllServices(buildParams(pg));
      const newServices = res.data.services || [];
      const pagination = res.data.pagination;

      setServices(prev => append ? [...prev, ...newServices] : newServices);
      setTotal(pagination.total);
      setHasMore(pg < pagination.pages);
      setPage(pg);
    } catch {
      toast.error('Failed to load services');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [buildParams]);

  useEffect(() => {
    fetchServices(1, false);
  }, [search, selectedCategory, serviceType, priceRange, sort]);

  const handleSearch = (e) => {
    e.preventDefault();
    setSearch(searchInput);
  };

  const clearFilters = () => {
    setSearch('');
    setSearchInput('');
    setSelectedCategory('');
    setServiceType('');
    setPriceRange({ min: '', max: '' });
    setSort('createdAt:-1');
  };

  const hasActiveFilters = search || selectedCategory || serviceType || priceRange.min || priceRange.max;

  return (
    <div className="min-h-screen bg-secondary-50">
      {/* ── Hero Banner ── */}
      <div className="bg-gradient-to-br from-violet-600 via-purple-700 to-fuchsia-800 text-white">
        <div className="container-custom py-14">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center max-w-2xl mx-auto"
          >
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-1.5 rounded-full text-sm font-medium mb-4">
              🧑‍🔧 <span>{total > 0 ? `${total.toLocaleString()} services available` : 'Find local professionals'}</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold mb-4 leading-tight">
              Browse All Services
            </h1>
            <p className="text-purple-100 text-lg mb-8">
              Book trusted local professionals for any service, at home or at their shop
            </p>

            {/* Search Bar */}
            <form onSubmit={handleSearch} className="relative max-w-xl mx-auto">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search services, e.g. haircut, repair..."
                className="w-full px-5 py-4 pl-13 rounded-2xl text-secondary-900 text-base font-medium shadow-2xl focus:outline-none focus:ring-4 focus:ring-white/30"
              />
              <MagnifyingGlassIcon className="absolute left-4 top-4 h-5 w-5 text-secondary-400" />
              <button
                type="submit"
                className="absolute right-2 top-2 px-5 py-2 bg-purple-600 text-white rounded-xl font-semibold hover:bg-purple-700 transition-colors"
              >
                Search
              </button>
            </form>

            {/* Quick type pills */}
            <div className="flex flex-wrap justify-center gap-2 mt-5">
              {SERVICE_TYPES.slice(1).map((t) => (
                <button
                  key={t.value}
                  onClick={() => setServiceType(serviceType === t.value ? '' : t.value)}
                  className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${
                    serviceType === t.value
                      ? 'bg-white text-purple-700 shadow-lg'
                      : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* ── Category Pills ── */}
      <div className="bg-white border-b border-secondary-100 sticky top-16 z-20 shadow-sm">
        <div className="container-custom py-3">
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
            {SERVICE_CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                onClick={() => setSelectedCategory(cat.value)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all shrink-0 ${
                  selectedCategory === cat.value
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                    : 'bg-secondary-100 text-secondary-600 hover:bg-purple-50 hover:text-purple-700'
                }`}
              >
                <span>{cat.emoji}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="container-custom py-8">
        {/* ── Toolbar ── */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <p className="text-secondary-500 text-sm">
            {loading ? 'Loading...' : `Showing ${services.length} of ${total} services`}
            {hasActiveFilters && (
              <button onClick={clearFilters} className="ml-2 text-purple-600 hover:underline font-medium">
                Clear filters
              </button>
            )}
          </p>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl border font-semibold text-sm transition-all ${
                showFilters || hasActiveFilters
                  ? 'bg-purple-50 border-purple-300 text-purple-700'
                  : 'bg-white border-secondary-200 text-secondary-600 hover:border-secondary-300'
              }`}
            >
              <AdjustmentsHorizontalIcon className="h-4 w-4" />
              Filters
              {hasActiveFilters && (
                <span className="bg-purple-600 text-white text-xs rounded-full px-1.5 py-0.5">
                  {[search, selectedCategory, serviceType, priceRange.min, priceRange.max].filter(Boolean).length}
                </span>
              )}
            </button>
            <div className="relative">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="pl-4 pr-8 py-2 rounded-xl border border-secondary-200 bg-white text-sm font-semibold text-secondary-700 focus:outline-none focus:ring-2 focus:ring-purple-500 appearance-none cursor-pointer"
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
              <div className="bg-white rounded-2xl border border-secondary-100 p-6 shadow-sm">
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* Service Type */}
                  <div>
                    <label className="block text-xs font-bold text-secondary-500 uppercase tracking-wider mb-2">Service Type</label>
                    <select
                      value={serviceType}
                      onChange={(e) => setServiceType(e.target.value)}
                      className="w-full px-3 py-2 border border-secondary-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      {SERVICE_TYPES.map(t => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </select>
                  </div>

                  {/* Min Price */}
                  <div>
                    <label className="block text-xs font-bold text-secondary-500 uppercase tracking-wider mb-2">Min Price (₹)</label>
                    <input
                      type="number"
                      value={priceRange.min}
                      onChange={(e) => setPriceRange(p => ({ ...p, min: e.target.value }))}
                      placeholder="0"
                      className="w-full px-3 py-2 border border-secondary-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                      className="w-full px-3 py-2 border border-secondary-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>

                <div className="flex justify-end mt-4 pt-4 border-t border-secondary-100">
                  <button onClick={clearFilters} className="text-sm text-secondary-500 hover:text-red-600 font-medium">
                    Reset all filters
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Services Grid ── */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
            {Array.from({ length: 15 }).map((_, i) => (
              <div key={i} className="animate-pulse bg-white rounded-2xl overflow-hidden border border-secondary-100">
                <div className="h-44 bg-purple-100" />
                <div className="p-4 space-y-2">
                  <div className="h-3 bg-secondary-200 rounded w-1/2" />
                  <div className="h-4 bg-secondary-200 rounded w-3/4" />
                  <div className="h-5 bg-secondary-200 rounded w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : services.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-24"
          >
            <div className="inline-flex items-center justify-center w-24 h-24 bg-purple-50 rounded-full mb-6">
              <WrenchScrewdriverIcon className="h-12 w-12 text-purple-300" />
            </div>
            <h3 className="text-xl font-bold text-secondary-700 mb-2">No services found</h3>
            <p className="text-secondary-400 mb-6">Try adjusting your search or filters</p>
            <button onClick={clearFilters} className="px-6 py-2.5 bg-purple-600 text-white rounded-xl font-semibold hover:bg-purple-700 transition-colors">
              Clear Filters
            </button>
          </motion.div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
              {services.map((service, index) => (
                <motion.div
                  key={service._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index * 0.03, 0.3) }}
                >
                  <ServiceCard service={service} />
                </motion.div>
              ))}
            </div>

            {hasMore && (
              <div className="text-center mt-10">
                <button
                  onClick={() => fetchServices(page + 1, true)}
                  disabled={loadingMore}
                  className="px-10 py-3 bg-white border-2 border-purple-300 text-purple-700 font-bold rounded-2xl hover:bg-purple-50 transition-all disabled:opacity-50"
                >
                  {loadingMore ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Loading...
                    </span>
                  ) : `Load More (${total - services.length} remaining)`}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AllServices;
