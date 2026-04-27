import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  ShoppingBagIcon,
  TruckIcon,
  ShieldCheckIcon,
  MapPinIcon,
  ArrowRightIcon,
  SparklesIcon,
  UserGroupIcon,
  BuildingStorefrontIcon,
  CubeIcon,
  HeartIcon,
  CheckBadgeIcon,
  BoltIcon,
  ClockIcon,
  GlobeAltIcon,
  StarIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
import { useLocation } from '../context/LocationContext';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/auth';
import { shopsApi } from '../api/shops';
import { productsApi } from '../api/products';
import axiosInstance from '../api/axios';
import { BUSINESS_CATEGORIES } from '../utils/constants';
import RadiusSelector from '../components/RadiusSelector';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3000';
const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" fill="%23e2e8f0"><rect width="800" height="600"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="32" fill="%2394a3b8">No Image</text></svg>'
);

const getImgUrl = (url) => {
  if (!url) return PLACEHOLDER;
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

const getCategoryLabel = (category) =>
  BUSINESS_CATEGORIES.find((item) => item.value === category)?.label || category;

const calculateDistanceKm = (origin, coordinates = []) => {
  if (!origin || coordinates.length < 2) return null;

  const [lng, lat] = coordinates;
  const toRadians = (degrees) => degrees * (Math.PI / 180);
  const earthRadiusKm = 6371;
  const latDiff = toRadians(lat - origin.lat);
  const lngDiff = toRadians(lng - origin.lng);
  const a =
    Math.sin(latDiff / 2) * Math.sin(latDiff / 2) +
    Math.cos(toRadians(origin.lat)) * Math.cos(toRadians(lat)) *
    Math.sin(lngDiff / 2) * Math.sin(lngDiff / 2);

  return Math.round(earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
};

// ─── Scroll-reveal wrapper ────────────────────────────────────
const Reveal = ({ children, delay = 0, direction = 'up', className = '' }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-60px' });
  const dirs = { up: [40, 0], down: [-40, 0], left: [0, -40], right: [0, 40] };
  const [y, x] = dirs[direction] || [40, 0];
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y, x }} animate={isInView ? { opacity: 1, y: 0, x: 0 } : {}} transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }} className={className}>
      {children}
    </motion.div>
  );
};

// ─── Animated counter ─────────────────────────────────────────
const Counter = ({ target, suffix = '', duration = 2 }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!isInView) return;
    let start = 0;
    const increment = target / (duration * 60);
    const timer = setInterval(() => {
      start += increment;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, 1000 / 60);
    return () => clearInterval(timer);
  }, [isInView, target, duration]);
  return <span ref={ref}>{count.toLocaleString()}{suffix}</span>;
};

// ─── Typing effect for hero ───────────────────────────────────
const TypingWords = ({ words, className = '' }) => {
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => setCurrent(prev => (prev + 1) % words.length), 3000);
    return () => clearInterval(interval);
  }, [words.length]);
  return (
    <AnimatePresence mode="wait">
      <motion.span key={current} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.4 }} className={className}>
        {words[current]}
      </motion.span>
    </AnimatePresence>
  );
};

// ─── Category maps ────────────────────────────────────────────
const categoryEmojis = {
  grocery: '🛒', dairy: '🥛', electronics: '📱', mobile_accessories: '🎧',
  fashion: '👗', textile: '🧵', footwear: '👟', pharmacy: '💊',
  ayurveda: '🌿', health_fitness: '💪', baby_products: '🍼', personal_care: '🧴',
  restaurant: '🍽️', bakery: '🧁', paan_tobacco: '🌿', stationery: '✏️',
  hardware: '🔧', furniture: '🪑', jewellery: '💍', vegetables_fruits: '🥦',
  meat_seafood: '🐟', salon: '✂️', other: '🏷️',
};
const categoryColors = {
  grocery: 'from-green-400 to-emerald-500',
  dairy: 'from-sky-300 to-blue-400',
  electronics: 'from-blue-400 to-indigo-500',
  mobile_accessories: 'from-cyan-400 to-blue-500',
  fashion: 'from-pink-400 to-rose-500',
  textile: 'from-purple-300 to-violet-500',
  footwear: 'from-amber-500 to-orange-600',
  pharmacy: 'from-teal-400 to-cyan-500',
  ayurveda: 'from-lime-400 to-green-500',
  health_fitness: 'from-red-400 to-pink-500',
  baby_products: 'from-yellow-300 to-amber-400',
  personal_care: 'from-fuchsia-400 to-purple-500',
  restaurant: 'from-orange-400 to-red-500',
  bakery: 'from-amber-400 to-yellow-500',
  paan_tobacco: 'from-green-500 to-teal-600',
  stationery: 'from-violet-400 to-purple-500',
  hardware: 'from-slate-400 to-gray-500',
  furniture: 'from-lime-400 to-green-500',
  jewellery: 'from-yellow-400 to-amber-500',
  vegetables_fruits: 'from-emerald-400 to-green-600',
  meat_seafood: 'from-red-300 to-rose-500',
  salon: 'from-rose-400 to-pink-600',
  other: 'from-fuchsia-400 to-pink-500',
};

// ─── Featured categories to spotlight ────────────────────────
const FEATURED_CATEGORIES = ['health_fitness', 'baby_products', 'personal_care'];

// ─── Trending product card ─────────────────────────────────────
const RANK_GRADIENTS = [
  'from-yellow-400 to-amber-500',
  'from-slate-300 to-slate-400',
  'from-amber-600 to-orange-700',
  'from-primary-400 to-purple-500',
];
const TrendCard = ({ item, rank, navigate, showDistance = false }) => {
  const discount = item.mrp && item.mrp > item.price
    ? Math.round(((item.mrp - item.price) / item.mrp) * 100)
    : 0;
  return (
    <motion.div
      whileHover={{ y: -6, scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
      onClick={() => navigate(`/products/${item._id}`)}
      className="cursor-pointer rounded-2xl overflow-hidden bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all duration-300 group"
    >
      {/* Image */}
      <div className="relative h-36 overflow-hidden">
        <img
          src={item.images?.[0]?.url || '/images/product-placeholder.jpg'}
          alt={item.name}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

        {/* Rank badge */}
        <div className={`absolute top-2 left-2 w-7 h-7 rounded-full bg-gradient-to-br ${RANK_GRADIENTS[rank - 1] || RANK_GRADIENTS[3]} flex items-center justify-center shadow-lg`}>
          <span className="text-[10px] font-black text-white">#{rank}</span>
        </div>

        {/* Discount badge */}
        {discount > 0 && (
          <span className="absolute top-2 right-2 bg-red-500 text-white px-1.5 py-0.5 rounded-full text-[10px] font-bold shadow">
            {discount}% OFF
          </span>
        )}

        {/* Fire + orders indicator */}
        {item.ordersLast7d > 0 && (
          <div className="absolute bottom-2 left-2 inline-flex items-center gap-1 bg-black/50 backdrop-blur-sm px-2 py-0.5 rounded-full">
            <span className="text-[10px]">🔥</span>
            <span className="text-[10px] text-white/80 font-bold">{item.ordersLast7d} this week</span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3">
        <h3 className="text-white font-bold text-xs truncate group-hover:text-red-300 transition-colors">{item.name}</h3>
        <p className="text-white/40 text-[10px] truncate mt-0.5 flex items-center gap-1">
          <BuildingStorefrontIcon className="h-2.5 w-2.5 flex-shrink-0" />
          {item.shopName}
        </p>
        <div className="flex items-center justify-between mt-2">
          <div className="flex items-baseline gap-1">
            <span className="text-sm font-extrabold text-white">₹{item.price}</span>
            {item.mrp && item.mrp > item.price && (
              <span className="text-[10px] text-white/30 line-through">₹{item.mrp}</span>
            )}
          </div>
          {showDistance && item.distance != null ? (
            <span className="text-[10px] text-white/40 flex items-center gap-0.5 bg-white/10 px-1.5 py-0.5 rounded-full">
              <MapPinIcon className="h-2.5 w-2.5" />{item.distance} km
            </span>
          ) : (
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${item.isInStock ? 'text-emerald-400 bg-emerald-500/15' : 'text-red-400 bg-red-500/15'}`}>
              {item.isInStock ? '✓ Stock' : 'Sold Out'}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
};

const Home = () => {
  const { location, getCurrentLocation } = useLocation();
  const { user, isAuthenticated } = useAuth();
  const [nearbyShops, setNearbyShops] = useState([]);
  const [favoriteShops, setFavoriteShops] = useState([]);
  const [favoriteShopsLoading, setFavoriteShopsLoading] = useState(false);
  const [popularProducts, setPopularProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchRadius, setSearchRadius] = useState(10);
  const [platformStats, setPlatformStats] = useState({ totalShops: 0, totalProducts: 0, totalCustomers: 0 });
  // ── Trending state ──────────────────────────────────────────────────────────
  const [trendingArea, setTrendingArea] = useState([]);
  const [trendingPlatform, setTrendingPlatform] = useState([]);
  const [trendingLoading, setTrendingLoading] = useState(true);
  const [trendTab, setTrendTab] = useState('area'); // 'area' | 'platform'
  const navigate = useNavigate();
  const favoriteShopIdsKey = user?.favoriteShops
    ?.map((favorite) => favorite?.shop?._id || favorite?.shop || '')
    .filter(Boolean)
    .join(',') || '';

  useEffect(() => { if (location) fetchNearbyData(); }, [location, searchRadius]);
  useEffect(() => { fetchPlatformStats(); fetchTrending(); }, []);
  useEffect(() => { if (location) fetchTrending(); }, [location]);
  useEffect(() => {
    let isMounted = true;

    const fetchFavoriteShops = async () => {
      try {
        setFavoriteShopsLoading(true);
        const response = await authApi.getFavoriteShops({ limit: 6 });
        if (isMounted) {
          setFavoriteShops(response.data.favoriteShops || []);
        }
      } catch (error) {
        console.error('Failed to fetch favorite shops:', error);
        if (isMounted) {
          setFavoriteShops([]);
        }
      } finally {
        if (isMounted) {
          setFavoriteShopsLoading(false);
        }
      }
    };

    if (!isAuthenticated || user?.role !== 'customer' || !user?.favoriteShops?.length) {
      setFavoriteShops([]);
      setFavoriteShopsLoading(false);
      return () => {
        isMounted = false;
      };
    }

    fetchFavoriteShops();

    return () => {
      isMounted = false;
    };
  }, [favoriteShopIdsKey, isAuthenticated, user?.role]);

  const fetchNearbyData = async () => {
    try {
      setLoading(true);
      const [shopsRes, productsRes] = await Promise.all([
        shopsApi.searchNearbyShops({ lat: location.lat, lng: location.lng, radius: searchRadius, limit: 6 }),
        productsApi.searchProducts({ lat: location.lat, lng: location.lng, radius: searchRadius, limit: 8, sortBy: 'relevance' }),
      ]);
      setNearbyShops(shopsRes.data.shops);
      setPopularProducts(productsRes.data.products);
    } catch (error) { console.error('Failed to fetch nearby data:', error); }
    finally { setLoading(false); }
  };

  const fetchTrending = async () => {
    try {
      setTrendingLoading(true);
      const params = { limit: 4 };
      if (location) { params.lat = location.lat; params.lng = location.lng; params.radius = 25; }
      const res = await productsApi.getTrending(params);
      if (res.data) {
        setTrendingArea(res.data.area || []);
        setTrendingPlatform(res.data.platform || []);
        // default to platform tab when no location
        if (!location) setTrendTab('platform');
      }
    } catch (err) { console.error('Trending fetch failed:', err); }
    finally { setTrendingLoading(false); }
  };

  const fetchPlatformStats = async () => {
    try {
      const response = await axiosInstance.get('/stats');
      if (response.data?.data) setPlatformStats(response.data.data);
    } catch { /* stats are non-critical */ }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
  };

  return (
    <div className="min-h-screen overflow-hidden">

      {/* ═══════════════════════════════════════════════════════════
           SECTION 1 — HERO
         ═══════════════════════════════════════════════════════════ */}
      <section className="relative min-h-[94vh] flex items-center hero-gradient overflow-hidden">
        {/* Ambient shapes */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-[8%] w-80 h-80 bg-primary-500/15 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-24 right-[12%] w-[28rem] h-[28rem] bg-purple-500/12 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute top-1/3 right-[8%] w-56 h-56 bg-pink-500/10 rounded-full blur-2xl animate-float-delay" />
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
        </div>

        <div className="container-custom relative z-10 text-center py-20">
          {/* Badge */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white/90 text-sm font-medium mb-8"
          >
            <SparklesIcon className="h-4 w-4 text-amber-400" />
            <span>India's Hyper-Local Shopping Platform</span>
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </motion.div>

          {/* Headline */}
          <motion.h1 className="text-5xl md:text-6xl lg:text-7xl font-extrabold text-white leading-tight mb-6"
            initial="hidden" animate="visible"
            variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.08 } } }}
          >
            {['Shop', 'Local,', 'Shop'].map((word, i) => (
              <motion.span key={i} className="inline-block mr-3" variants={{ hidden: { opacity: 0, y: 30 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5 } } }}>
                {word}
              </motion.span>
            ))}
            <br className="hidden md:block" />
            <TypingWords words={['Smarter 🧠', 'Faster ⚡', 'Better 🎯', 'Cheaper 💰']} className="bg-gradient-to-r from-primary-300 via-purple-300 to-pink-300 bg-clip-text text-transparent" />
          </motion.h1>

          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}
            className="text-lg md:text-xl text-white/55 max-w-xl mx-auto mb-10 leading-relaxed"
          >
            Discover nearby stores, check real-time stock, and get doorstep delivery — all in one place.
          </motion.p>

          {/* Search bar */}
          <motion.form onSubmit={handleSearch} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="max-w-2xl mx-auto relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-primary-500/20 via-purple-500/20 to-pink-500/20 rounded-3xl blur-xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />
            <div className="relative flex items-center">
              <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, shops, or categories..."
                className="w-full px-6 py-5 pl-14 pr-36 rounded-2xl bg-white/10 backdrop-blur-lg border border-white/20 text-white placeholder-white/35 text-lg focus:outline-none focus:ring-2 focus:ring-primary-400/50 focus:bg-white/15 transition-all duration-300"
              />
              <MagnifyingGlassIcon className="absolute left-5 h-6 w-6 text-white/40" />
              <button type="submit" className="absolute right-2.5 px-7 py-3 bg-gradient-to-r from-primary-500 to-purple-600 text-white rounded-xl font-bold text-sm hover:shadow-xl hover:shadow-primary-500/30 active:scale-95 transition-all duration-300">
                Search
              </button>
            </div>
          </motion.form>

          {/* Quick trust indicators */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} className="flex flex-wrap justify-center gap-6 mt-10">
            {[
              { icon: ShieldCheckIcon, color: 'text-emerald-400', text: 'Verified Shops' },
              { icon: ClockIcon, color: 'text-blue-400', text: 'Real-Time Stock' },
              { icon: TruckIcon, color: 'text-amber-400', text: 'Same-Day Delivery' },
            ].map((stat, i) => (
              <span key={i} className="flex items-center space-x-2 text-white/50 text-sm">
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
                <span>{stat.text}</span>
              </span>
            ))}
          </motion.div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-white to-transparent" />
      </section>

      {/* ═══════════════════════════════════════════════════════════
           SECTION 2 — BROWSE CATEGORIES
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-20 bg-white">
        <div className="container-custom">
          <Reveal>
            <div className="text-center mb-14">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary-50 text-primary-600 text-xs font-bold uppercase tracking-wider mb-3">
                <CubeIcon className="h-3.5 w-3.5 mr-1" /> Browse by Category
              </span>
              <h2 className="text-3xl md:text-4xl font-extrabold text-secondary-900">What are you looking for?</h2>
              <p className="text-secondary-500 mt-2 max-w-lg mx-auto">From groceries to gadgets — explore products from your favourite local shops.</p>
            </div>
          </Reveal>

          {/* ── Featured / New Categories Spotlight ── */}
          <Reveal delay={0.05}>
            <div className="mb-6 flex items-center gap-3">
              <span className="text-sm font-extrabold text-secondary-900 uppercase tracking-wide">✨ New Categories</span>
              <div className="flex-1 h-px bg-gradient-to-r from-primary-200 to-transparent" />
            </div>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-12">
            {BUSINESS_CATEGORIES.filter(cat => FEATURED_CATEGORIES.includes(cat.value)).map((cat, i) => {
              const featuredDesc = {
                health_fitness: 'Gyms, supplements, fitness equipment & wellness stores near you',
                baby_products: 'Diapers, toys, baby food, clothing & everything your little one needs',
                personal_care: 'Skincare, haircare, grooming & hygiene products from local shops',
              };
              return (
                <Reveal key={cat.value} delay={i * 0.1}>
                  <motion.div
                    whileHover={{ y: -8, scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => navigate(`/search?category=${cat.value}`)}
                    className="relative cursor-pointer rounded-2xl overflow-hidden shadow-md hover:shadow-2xl transition-all duration-300 group"
                  >
                    {/* gradient bg */}
                    <div className={`absolute inset-0 bg-gradient-to-br ${categoryColors[cat.value]} opacity-90`} />
                    {/* dot pattern overlay */}
                    <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '20px 20px' }} />

                    <div className="relative p-7 text-white">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-sm text-white text-[10px] font-extrabold uppercase tracking-widest mb-4 border border-white/25">
                        ✦ New
                      </span>
                      <div className="text-5xl mb-4 drop-shadow-md group-hover:scale-110 transition-transform duration-300">{categoryEmojis[cat.value]}</div>
                      <h3 className="text-xl font-extrabold mb-1 drop-shadow-sm">{cat.label}</h3>
                      <p className="text-white/75 text-xs leading-relaxed">{featuredDesc[cat.value]}</p>
                      <div className="mt-5 inline-flex items-center text-white/80 text-xs font-bold group-hover:text-white transition-colors">
                        <span>Explore</span>
                        <ArrowRightIcon className="h-3.5 w-3.5 ml-1 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </motion.div>
                </Reveal>
              );
            })}
          </div>

          {/* ── All Categories Grid ── */}
          <Reveal delay={0.05}>
            <div className="mb-6 flex items-center gap-3">
              <span className="text-sm font-extrabold text-secondary-900 uppercase tracking-wide">🏪 All Categories</span>
              <div className="flex-1 h-px bg-gradient-to-r from-secondary-200 to-transparent" />
            </div>
          </Reveal>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {BUSINESS_CATEGORIES.filter(cat => !FEATURED_CATEGORIES.includes(cat.value)).map((cat, i) => (
              <Reveal key={cat.value} delay={i * 0.04}>
                <motion.div
                  whileHover={{ y: -8, scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => navigate(`/search?category=${cat.value}`)}
                  className="cursor-pointer p-5 text-center bg-white rounded-2xl border border-secondary-100 shadow-sm hover:shadow-xl hover:border-primary-200 transition-all duration-300 group"
                >
                  <div className={`w-13 h-13 w-12 h-12 mx-auto mb-3 rounded-2xl bg-gradient-to-br ${categoryColors[cat.value]} flex items-center justify-center text-2xl shadow-md group-hover:scale-110 transition-transform duration-300`}>
                    {categoryEmojis[cat.value]}
                  </div>
                  <p className="text-xs font-bold text-secondary-700 group-hover:text-primary-600 transition-colors leading-tight">{cat.label}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
           SECTION 3 — NEARBY SHOPS
         ═══════════════════════════════════════════════════════════ */}
      {(favoriteShopsLoading || favoriteShops.length > 0) && (
        <section className="py-20 bg-white">
          <div className="container-custom">
            <Reveal>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-10">
                <div>
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-bold uppercase tracking-wider mb-3">
                    <HeartIcon className="h-3.5 w-3.5 mr-1" /> Just For You
                  </span>
                  <h2 className="text-3xl md:text-4xl font-extrabold text-secondary-900">Your Favorite Shops</h2>
                  <p className="text-secondary-500 mt-1">Jump straight back to the local stores you have already saved.</p>
                </div>
                <Link to="/favorites" className="inline-flex items-center space-x-1.5 text-rose-600 hover:text-rose-700 font-bold text-sm bg-rose-50 px-4 py-2 rounded-xl hover:bg-rose-100 transition-colors group">
                  <span>View All Favorites</span>
                  <ArrowRightIcon className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </Reveal>

            {favoriteShopsLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((item) => (
                  <div key={item} className="rounded-2xl overflow-hidden animate-pulse border border-secondary-100">
                    <div className="h-52 bg-secondary-200" />
                    <div className="p-5 space-y-3">
                      <div className="h-5 bg-secondary-200 rounded w-2/3" />
                      <div className="h-4 bg-secondary-200 rounded w-1/2" />
                      <div className="h-4 bg-secondary-200 rounded w-1/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {favoriteShops.map((favorite, index) => {
                  const shop = favorite.shop;
                  if (!shop) return null;

                  const distance = calculateDistanceKm(location, shop.location?.coordinates);

                  return (
                    <Reveal key={shop._id} delay={index * 0.08}>
                      <motion.div
                        whileHover={{ y: -6 }}
                        className="bg-white rounded-2xl overflow-hidden border border-secondary-100 shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer group"
                        onClick={() => navigate(`/shops/${shop._id}`)}
                      >
                        <div className="relative h-52 overflow-hidden">
                          <img
                            src={getImgUrl(shop.images?.[0]?.url)}
                            alt={shop.name}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                            onError={(event) => {
                              event.target.onerror = null;
                              event.target.src = PLACEHOLDER;
                            }}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                          <span className="absolute top-3 left-3 bg-rose-500 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-sm flex items-center">
                            <HeartIcon className="h-3.5 w-3.5 mr-1.5" /> Favorite
                          </span>
                          {distance != null && (
                            <span className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-full text-xs font-bold text-secondary-700 shadow-sm flex items-center">
                              <MapPinIcon className="h-3 w-3 mr-1 text-primary-500" /> {distance} km
                            </span>
                          )}
                          <div className="absolute bottom-0 left-0 right-0 p-4">
                            <h3 className="font-bold text-lg text-white drop-shadow-lg">{shop.name}</h3>
                            <p className="text-xs text-white/75 mt-1">
                              Saved on {new Date(favorite.addedAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </p>
                          </div>
                        </div>
                        <div className="p-5">
                          <p className="text-secondary-500 text-sm mb-3 flex items-center space-x-1.5">
                            <MapPinIcon className="h-3.5 w-3.5 text-secondary-400" />
                            <span>
                              {shop.address?.city}
                              {shop.address?.state ? `, ${shop.address.state}` : ''}
                            </span>
                          </p>
                          <div className="flex items-center justify-between gap-3">
                            <span className="px-3 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-bold">
                              {getCategoryLabel(shop.businessCategory)}
                            </span>
                            {shop.rating > 0 && (
                              <div className="flex items-center space-x-1 bg-amber-50 px-2.5 py-1 rounded-full">
                                <StarSolid className="h-3.5 w-3.5 text-amber-400" />
                                <span className="text-xs font-bold text-amber-700">{shop.rating.toFixed(1)}</span>
                                {shop.totalRatings > 0 && (
                                  <span className="text-[11px] text-amber-600/70">({shop.totalRatings})</span>
                                )}
                              </div>
                            )}
                          </div>
                          {shop.description && (
                            <p className="text-sm text-secondary-500 mt-4 line-clamp-2">{shop.description}</p>
                          )}
                        </div>
                      </motion.div>
                    </Reveal>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      <section className="py-20 bg-secondary-50">
        <div className="container-custom">
          <Reveal>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-10">
              <div>
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold uppercase tracking-wider mb-3">
                  <MapPinIcon className="h-3.5 w-3.5 mr-1" /> Near You
                </span>
                <h2 className="text-3xl md:text-4xl font-extrabold text-secondary-900">Shops in Your Neighbourhood</h2>
                <p className="text-secondary-500 mt-1">Verified local stores, ready to serve you today.</p>
              </div>
              <Link to="/search?type=shops" className="mt-4 sm:mt-0 inline-flex items-center space-x-1.5 text-primary-600 hover:text-primary-700 font-bold text-sm bg-primary-50 px-4 py-2 rounded-xl hover:bg-primary-100 transition-colors group">
                <span>View All Shops</span>
                <ArrowRightIcon className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </Reveal>

          {location && (
            <Reveal delay={0.1}>
              <div className="mb-8">
                <RadiusSelector value={searchRadius} onChange={setSearchRadius} />
              </div>
            </Reveal>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-2xl overflow-hidden animate-pulse border border-secondary-100">
                  <div className="h-52 bg-secondary-200" />
                  <div className="p-5 space-y-3"><div className="h-5 bg-secondary-200 rounded w-3/4" /><div className="h-4 bg-secondary-200 rounded w-1/2" /></div>
                </div>
              ))}
            </div>
          ) : nearbyShops.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {nearbyShops.map((shop, i) => (
                <Reveal key={shop._id} delay={i * 0.08}>
                  <motion.div whileHover={{ y: -6 }}
                    className="bg-white rounded-2xl overflow-hidden border border-secondary-100 shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer group"
                    onClick={() => navigate(`/shops/${shop._id}`)}
                  >
                    <div className="relative h-52 overflow-hidden">
                      <img src={shop.images?.[0]?.url || '/images/shop-placeholder.jpg'} alt={shop.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                      {shop.distance && (
                        <span className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-full text-xs font-bold text-secondary-700 shadow-sm flex items-center">
                          <MapPinIcon className="h-3 w-3 mr-1 text-primary-500" /> {shop.distance} km
                        </span>
                      )}
                      {shop.isDeliveryAvailable && (
                        <span className="absolute top-3 left-3 bg-emerald-500 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-sm">🚚 Delivery</span>
                      )}
                      <div className="absolute bottom-0 left-0 right-0 p-4">
                        <h3 className="font-bold text-lg text-white drop-shadow-lg">{shop.name}</h3>
                      </div>
                    </div>
                    <div className="p-5">
                      <p className="text-secondary-500 text-sm mb-3 flex items-center space-x-1.5">
                        <MapPinIcon className="h-3.5 w-3.5 text-secondary-400" />
                        <span>{shop.address?.city}</span>
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-bold capitalize">{shop.businessCategory}</span>
                        {shop.rating > 0 && (
                          <div className="flex items-center space-x-1 bg-amber-50 px-2.5 py-1 rounded-full">
                            <StarSolid className="h-3.5 w-3.5 text-amber-400" />
                            <span className="text-xs font-bold text-amber-700">{shop.rating.toFixed(1)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                </Reveal>
              ))}
            </div>
          ) : !location ? (
            <Reveal>
              <div className="text-center py-16 bg-gradient-to-br from-primary-50 to-purple-50 rounded-2xl border border-primary-100">
                <div className="w-16 h-16 rounded-2xl bg-primary-100 flex items-center justify-center mx-auto mb-5">
                  <MapPinIcon className="h-8 w-8 text-primary-500" />
                </div>
                <h3 className="text-xl font-bold text-secondary-900 mb-2">Enable Location</h3>
                <p className="text-secondary-500 mb-6 text-sm max-w-sm mx-auto">Allow location access to discover amazing shops right in your neighbourhood.</p>
                <motion.button onClick={getCurrentLocation} className="px-8 py-3 bg-gradient-to-r from-primary-600 to-purple-600 text-white rounded-xl font-bold shadow-lg shadow-primary-500/30 hover:shadow-xl transition-all" whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                  📍 Set My Location
                </motion.button>
              </div>
            </Reveal>
          ) : (
            <Reveal>
              <div className="text-center py-16 bg-white rounded-2xl border border-secondary-100">
                <div className="w-16 h-16 rounded-2xl bg-secondary-100 flex items-center justify-center mx-auto mb-4">
                  <BuildingStorefrontIcon className="h-8 w-8 text-secondary-300" />
                </div>
                <p className="text-secondary-500 font-medium mb-2">No shops found nearby</p>
                <p className="text-secondary-400 text-sm">Try expanding your search radius above.</p>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
           SECTION 4 — TRENDING NOW (Area + Platform split 50/50)
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-20 bg-gradient-to-br from-secondary-950 via-secondary-900 to-secondary-800 relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)' }}>
        {/* ambient blobs */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-10 left-[10%] w-64 h-64 bg-red-500/10 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-10 right-[15%] w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
        </div>

        <div className="container-custom relative z-10">
          {/* Header */}
          <Reveal>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-10">
              <div>
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-red-500/20 text-red-400 text-xs font-bold uppercase tracking-wider mb-3 border border-red-500/25">
                  🔥 Trending Now
                </span>
                <h2 className="text-3xl md:text-4xl font-extrabold text-white">What's Flying Off Shelves</h2>
                <p className="text-white/40 mt-1 text-sm">Scores refresh every 15 min · powered by order velocity + recency signals</p>
              </div>
              <Link to="/search?type=products"
                className="mt-4 sm:mt-0 inline-flex items-center space-x-1.5 text-white/70 hover:text-white font-bold text-sm bg-white/10 px-4 py-2 rounded-xl hover:bg-white/15 transition-colors group border border-white/10">
                <span>View All</span>
                <ArrowRightIcon className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </Reveal>

          {/* ── Mobile tabs (hidden on md+) ──────────────────────────────────── */}
          {location && (
            <div className="flex md:hidden gap-2 mb-6">
              {[{ key: 'area', label: '📍 Near You' }, { key: 'platform', label: '🌍 Platform Wide' }].map(tab => (
                <button key={tab.key}
                  onClick={() => setTrendTab(tab.key)}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all duration-200 ${
                    trendTab === tab.key
                      ? 'bg-gradient-to-r from-red-500 to-pink-600 text-white shadow-lg shadow-red-500/25'
                      : 'bg-white/10 text-white/60 hover:bg-white/15'
                  }`}>
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          {/* ── Desktop: side-by-side 50/50; Mobile: single active tab ─────── */}
          {trendingLoading ? (
            // Skeleton
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[0, 1].map(col => (
                <div key={col}>
                  <div className="h-8 w-40 bg-white/10 rounded-lg mb-4 animate-pulse" />
                  <div className="grid grid-cols-2 gap-3">
                    {[1, 2, 3, 4].map(i => (
                      <div key={i} className="rounded-2xl overflow-hidden bg-white/5 animate-pulse">
                        <div className="h-36 bg-white/10" />
                        <div className="p-3 space-y-2">
                          <div className="h-3 bg-white/10 rounded w-3/4" />
                          <div className="h-3 bg-white/10 rounded w-1/2" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

              {/* ── LEFT: Area Trending ─────────────────────────────────────── */}
              <div className={location ? 'block' : 'hidden md:block'}>
                <div className={`md:block ${trendTab === 'area' ? 'block' : 'hidden'}`}>
                  <div className="flex items-center gap-3 mb-4">
                    <span className="text-sm font-extrabold text-white uppercase tracking-wide">📍 Trending Near You</span>
                    <div className="flex-1 h-px bg-gradient-to-r from-red-500/40 to-transparent" />
                    {location && <span className="text-[10px] text-white/30 font-medium">{location.city || 'Your Area'}</span>}
                  </div>

                  {!location ? (
                    <div className="flex flex-col items-center justify-center py-12 bg-white/5 rounded-2xl border border-white/10 text-center">
                      <MapPinIcon className="h-10 w-10 text-white/20 mb-3" />
                      <p className="text-white/40 text-sm mb-4">Share your location to see what's trending nearby</p>
                      <motion.button onClick={getCurrentLocation}
                        whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                        className="px-6 py-2.5 bg-gradient-to-r from-primary-500 to-purple-600 text-white rounded-xl font-bold text-sm shadow-lg">
                        📍 Enable Location
                      </motion.button>
                    </div>
                  ) : trendingArea.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 bg-white/5 rounded-2xl border border-white/10 text-center">
                      <CubeIcon className="h-10 w-10 text-white/20 mb-3" />
                      <p className="text-white/40 text-sm">No trending data for your area yet. Check back soon!</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      {trendingArea.map((item, i) => (
                        <Reveal key={item._id || i} delay={i * 0.07}>
                          <TrendCard item={item} rank={i + 1} navigate={navigate} showDistance />
                        </Reveal>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* ── RIGHT: Platform Trending ────────────────────────────────── */}
              <div>
                <div className={`md:block ${trendTab === 'platform' ? 'block' : 'hidden'}`}>
                  <div className="flex items-center gap-3 mb-4">
                    <span className="text-sm font-extrabold text-white uppercase tracking-wide">🌍 Platform Wide</span>
                    <div className="flex-1 h-px bg-gradient-to-r from-purple-500/40 to-transparent" />
                    <span className="text-[10px] text-white/30 font-medium">All India</span>
                  </div>

                  {trendingPlatform.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 bg-white/5 rounded-2xl border border-white/10 text-center">
                      <SparklesIcon className="h-10 w-10 text-white/20 mb-3" />
                      <p className="text-white/40 text-sm">Trending data is being computed…</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      {trendingPlatform.map((item, i) => (
                        <Reveal key={item._id || i} delay={i * 0.07}>
                          <TrendCard item={item} rank={i + 1} navigate={navigate} />
                        </Reveal>
                      ))}
                    </div>
                  )}
                </div>
              </div>

            </div>
          )}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
           SECTION 5 — HOW IT WORKS
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-24 bg-secondary-50 relative">
        <div className="container-custom">
          <Reveal>
            <div className="text-center mb-16">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold uppercase tracking-wider mb-3">
                <GlobeAltIcon className="h-3.5 w-3.5 mr-1" /> How It Works
              </span>
              <h2 className="text-3xl md:text-4xl font-extrabold text-secondary-900">Three simple steps to start</h2>
              <p className="text-secondary-500 mt-2 max-w-lg mx-auto">Shopping local has never been this easy.</p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto relative">
            <div className="hidden md:block absolute top-20 left-[20%] right-[20%] h-0.5 bg-gradient-to-r from-primary-200 via-purple-200 to-emerald-200" />
            {[
              { step: '01', emoji: '📍', title: 'Set Your Location', desc: 'Share your location or enter your address. We\'ll find everything nearby.', gradient: 'from-blue-500 to-indigo-600' },
              { step: '02', emoji: '🔍', title: 'Explore & Compare', desc: 'Browse shops, compare prices, check real-time stock — all in one place.', gradient: 'from-purple-500 to-pink-600' },
              { step: '03', emoji: '🛒', title: 'Order & Enjoy', desc: 'Place your order for delivery or pickup. It arrives from down the street, not a warehouse.', gradient: 'from-emerald-500 to-teal-600' },
            ].map((item, i) => (
              <Reveal key={i} delay={i * 0.15}>
                <motion.div whileHover={{ y: -8 }} className="relative text-center bg-white rounded-2xl p-8 border border-secondary-100 shadow-sm hover:shadow-xl transition-all duration-300">
                  <div className={`absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r ${item.gradient} text-white text-xs font-extrabold shadow-lg`}>
                    STEP {item.step}
                  </div>
                  <div className="text-5xl mb-5 mt-3">{item.emoji}</div>
                  <h3 className="font-bold text-xl text-secondary-900 mb-2">{item.title}</h3>
                  <p className="text-sm text-secondary-500 leading-relaxed">{item.desc}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
           SECTION 6 — PLATFORM STATS (dynamic from DB)
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-24 hero-gradient text-white relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-10 left-[20%] w-72 h-72 bg-primary-400/10 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-10 right-[20%] w-96 h-96 bg-purple-400/10 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
        </div>
        <div className="container-custom relative z-10">
          <Reveal>
            <div className="text-center mb-14">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 text-white/80 text-xs font-bold uppercase tracking-wider mb-3 border border-white/10">
                📊 Our Impact
              </span>
              <h2 className="text-3xl md:text-4xl font-extrabold">Empowering local commerce across India</h2>
              <p className="text-white/50 mt-2 max-w-lg mx-auto">Growing every day with a mission to digitise neighbourhood shopping.</p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {[
              { icon: BuildingStorefrontIcon, value: platformStats.totalShops, suffix: '+', label: 'Verified Shops', color: 'from-blue-400 to-indigo-500' },
              { icon: CubeIcon, value: platformStats.totalProducts, suffix: '+', label: 'Products Listed', color: 'from-emerald-400 to-teal-500' },
              { icon: UserGroupIcon, value: platformStats.totalCustomers, suffix: '+', label: 'Happy Customers', color: 'from-amber-400 to-orange-500' },
            ].map((stat, i) => (
              <Reveal key={i} delay={i * 0.1}>
                <div className="text-center bg-white/5 backdrop-blur-sm rounded-2xl p-8 border border-white/10 hover:bg-white/10 transition-colors duration-300">
                  <div className={`w-12 h-12 mx-auto mb-4 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-lg`}>
                    <stat.icon className="h-6 w-6 text-white" />
                  </div>
                  <div className="text-4xl font-extrabold mb-1">
                    <Counter target={stat.value} suffix={stat.suffix} />
                  </div>
                  <p className="text-white/50 text-sm font-medium">{stat.label}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
           SECTION 7 — DUAL CTA
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-24 bg-gradient-to-br from-primary-600 via-primary-700 to-purple-800 text-white relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-20 -left-20 w-72 h-72 bg-white/5 rounded-full blur-3xl animate-float" />
          <div className="absolute -bottom-20 -right-20 w-96 h-96 bg-white/5 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
        </div>
        <div className="container-custom relative z-10">
          <Reveal>
            <div className="max-w-4xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* For Customers */}
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/10">
                  <span className="text-3xl mb-4 block">🛍️</span>
                  <h3 className="text-2xl font-extrabold mb-3">For Customers</h3>
                  <p className="text-white/60 text-sm leading-relaxed mb-6">Discover the best of your neighbourhood. Find products, compare prices, and get everything delivered — quickly.</p>
                  <ul className="space-y-2 mb-8">
                    {['Real-time stock visibility', 'Same-day local delivery', 'Support local businesses'].map((item, i) => (
                      <li key={i} className="flex items-center text-sm text-white/70"><CheckBadgeIcon className="h-4 w-4 text-emerald-400 mr-2 flex-shrink-0" />{item}</li>
                    ))}
                  </ul>
                  <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                    <Link to="/register" className="inline-flex items-center space-x-2 bg-white text-primary-700 px-7 py-3.5 rounded-xl font-bold shadow-xl hover:shadow-2xl transition-all duration-300">
                      <span>Start Shopping</span>
                      <ArrowRightIcon className="h-4 w-4" />
                    </Link>
                  </motion.div>
                </div>

                {/* For Shop Owners */}
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/10">
                  <span className="text-3xl mb-4 block">🏪</span>
                  <h3 className="text-2xl font-extrabold mb-3">For Shop Owners</h3>
                  <p className="text-white/60 text-sm leading-relaxed mb-6">Put your shop on the digital map. Reach thousands of nearby customers and grow your business effortlessly.</p>
                  <ul className="space-y-2 mb-8">
                    {['No monthly fees, ever', '24-48 hr onboarding', 'Easy inventory management'].map((item, i) => (
                      <li key={i} className="flex items-center text-sm text-white/70"><CheckBadgeIcon className="h-4 w-4 text-emerald-400 mr-2 flex-shrink-0" />{item}</li>
                    ))}
                  </ul>
                  <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                    <Link to="/register?role=shop_owner" className="inline-flex items-center space-x-2 bg-white text-primary-700 px-7 py-3.5 rounded-xl font-bold shadow-xl hover:shadow-2xl transition-all duration-300">
                      <span>Register Your Shop</span>
                      <ArrowRightIcon className="h-4 w-4" />
                    </Link>
                  </motion.div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
};

export default Home;
