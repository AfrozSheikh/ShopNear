import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import {
  MapPinIcon,
  ArrowRightIcon,
  UserGroupIcon,
  BuildingStorefrontIcon,
  CubeIcon,
  HeartIcon,
  CheckBadgeIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
import {
  FaCartShopping, FaMicrochip, FaShirt, FaHeartPulse, FaBaby,
  FaUtensils, FaScissors, FaBookOpen, FaHammer, FaStore,
  FaLocationDot, FaMagnifyingGlass, FaBagShopping, FaTruck,
} from 'react-icons/fa6';
import { useLocation } from '../context/LocationContext';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/auth';
import { shopsApi } from '../api/shops';
import axiosInstance from '../api/axios';
import { BUSINESS_CATEGORIES, HOMEPAGE_CATEGORY_GROUPS } from '../utils/constants';
import RadiusSelector from '../components/RadiusSelector';

/* ─── Icon & color maps ─────────────────────────────────────── */

const CATEGORY_ICONS = {
  essentials:         FaCartShopping,
  electronics_mobile: FaMicrochip,
  fashion_lifestyle:  FaShirt,
  health_wellness:    FaHeartPulse,
  baby_kids:          FaBaby,
  food_drink:         FaUtensils,
  beauty_salon:       FaScissors,
  books_stationery:   FaBookOpen,
  home_hardware:      FaHammer,
  speciality:         FaStore,
};

// Full class strings so Tailwind v4 detects them at build time
const CATEGORY_COLORS = {
  essentials:         'bg-emerald-50 text-emerald-600',
  electronics_mobile: 'bg-blue-50 text-blue-600',
  fashion_lifestyle:  'bg-purple-50 text-purple-600',
  health_wellness:    'bg-rose-50 text-rose-600',
  baby_kids:          'bg-pink-50 text-pink-600',
  food_drink:         'bg-orange-50 text-orange-600',
  beauty_salon:       'bg-fuchsia-50 text-fuchsia-600',
  books_stationery:   'bg-indigo-50 text-indigo-600',
  home_hardware:      'bg-amber-50 text-amber-600',
  speciality:         'bg-teal-50 text-teal-600',
};

/* ─── Helpers ───────────────────────────────────────────────── */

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
  const R = 6371;
  const dLat = ((lat - origin.lat) * Math.PI) / 180;
  const dLng = ((lng - origin.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((origin.lat * Math.PI) / 180) * Math.cos((lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
};

/* ─── Shared animation wrapper ──────────────────────────────── */

const Reveal = ({ children, delay = 0, direction = 'up', className = '' }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-60px' });
  const dirs = { up: [32, 0], down: [-32, 0], left: [0, -32], right: [0, 32] };
  const [y, x] = dirs[direction] || [32, 0];
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y, x }}
      animate={isInView ? { opacity: 1, y: 0, x: 0 } : {}}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/* ─── Shop card ─────────────────────────────────────────────── */

const ShopCard = ({ shop, distance, badge, onClick }) => (
  <motion.div
    whileHover={{ y: -6 }}
    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
    className="bg-white rounded-3xl overflow-hidden border border-secondary-100 shadow-[0_2px_16px_rgba(0,0,0,0.07)] hover:shadow-[0_16px_40px_rgba(0,0,0,0.13)] transition-shadow duration-300 cursor-pointer group"
    onClick={onClick}
  >
    {/* ── Image ── */}
    <div className="relative h-52 overflow-hidden bg-secondary-100">
      <img
        src={getImgUrl(shop.images?.[0]?.url)}
        alt={shop.name}
        className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
        onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }}
      />
      {/* layered gradient for depth */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/5 to-transparent" />

      {/* top-left: badge slot or delivery pill */}
      {badge ?? (shop.isDeliveryAvailable && (
        <span className="absolute top-3 left-3 bg-emerald-500/90 backdrop-blur text-white px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 shadow">
          <FaTruck size={9} /> Delivery
        </span>
      ))}

      {/* top-right: distance */}
      {distance != null && (
        <span className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded-full text-[11px] font-bold text-secondary-700 shadow-md flex items-center gap-1">
          <MapPinIcon className="h-3 w-3 text-primary-500" /> {distance} km
        </span>
      )}

      {/* bottom row: rating + category */}
      <div className="absolute inset-x-0 bottom-0 px-3 pb-3 flex items-center justify-between">
        {shop.rating > 0 ? (
          <span className="flex items-center gap-1.5 bg-black/50 backdrop-blur-sm px-2.5 py-1 rounded-full">
            <StarSolid className="h-3.5 w-3.5 text-amber-400" />
            <span className="text-xs font-bold text-white">{shop.rating.toFixed(1)}</span>
          </span>
        ) : <span />}
        <span className="text-[10px] text-white/90 bg-black/40 backdrop-blur-sm px-2.5 py-1 rounded-full font-semibold tracking-wide">
          {getCategoryLabel(shop.businessCategory)}
        </span>
      </div>
    </div>

    {/* ── Body ── */}
    <div className="p-4">
      <div className="flex items-start justify-between gap-2 mb-1">
        <h3 className="font-extrabold text-[15px] text-secondary-900 leading-snug truncate group-hover:text-primary-600 transition-colors duration-200">
          {shop.name}
        </h3>
        {shop.isVerified && (
          <CheckBadgeIcon className="h-[18px] w-[18px] text-primary-500 flex-shrink-0 mt-px" title="Verified" />
        )}
      </div>

      <p className="text-secondary-400 text-xs flex items-center gap-1 mt-0.5">
        <MapPinIcon className="h-3 w-3 flex-shrink-0 text-secondary-300" />
        <span className="truncate">{shop.address?.city}{shop.address?.state ? `, ${shop.address.state}` : ''}</span>
      </p>

      {/* footer bar */}
      <div className="mt-3 pt-3 border-t border-secondary-100 flex items-center justify-between gap-2">
        {shop.isDeliveryAvailable
          ? <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full"><FaTruck size={9}/> Delivers</span>
          : <span className="inline-flex items-center gap-1 text-[11px] text-secondary-400 bg-secondary-50 px-2.5 py-1 rounded-full">In-store only</span>
        }
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary-600 group-hover:gap-1.5 transition-all duration-200">
          View shop <ArrowRightIcon className="h-3 w-3 group-hover:translate-x-0.5 transition-transform duration-200" />
        </span>
      </div>
    </div>
  </motion.div>
);

/* ─── Skeleton card ─────────────────────────────────────────── */
const SkeletonCard = () => (
  <div className="rounded-3xl overflow-hidden animate-pulse border border-secondary-100 bg-white shadow-[0_2px_16px_rgba(0,0,0,0.07)]">
    <div className="h-52 bg-secondary-100" />
    <div className="p-4 space-y-2">
      <div className="h-4 bg-secondary-100 rounded-lg w-3/4" />
      <div className="h-3 bg-secondary-100 rounded-lg w-1/2" />
      <div className="h-px bg-secondary-100 mt-3" />
      <div className="flex justify-between pt-1">
        <div className="h-5 bg-secondary-100 rounded-full w-20" />
        <div className="h-5 bg-secondary-100 rounded-full w-16" />
      </div>
    </div>
  </div>
);

/* ═══════════════════════════════════════════════════════════════
   HOME PAGE
   ═══════════════════════════════════════════════════════════════ */

const Home = () => {
  const { location, getCurrentLocation } = useLocation();
  const { user, isAuthenticated } = useAuth();
  const [nearbyShops, setNearbyShops]         = useState([]);
  const [favoriteShops, setFavoriteShops]     = useState([]);
  const [favoriteShopsLoading, setFavLoading] = useState(false);
  const [loading, setLoading]                 = useState(true);
  const [searchRadius, setSearchRadius]       = useState(10);
  const [platformStats, setPlatformStats]     = useState({ totalShops: 0, totalProducts: 0, totalCustomers: 0 });
  const navigate = useNavigate();

  const favoriteShopIdsKey = user?.favoriteShops
    ?.map((f) => f?.shop?._id || f?.shop || '').filter(Boolean).join(',') || '';

  useEffect(() => { if (location) fetchNearbyData(); }, [location, searchRadius]);
  useEffect(() => { fetchPlatformStats(); }, []);
  useEffect(() => {
    let alive = true;
    if (!isAuthenticated || user?.role !== 'customer' || !user?.favoriteShops?.length) {
      setFavoriteShops([]); setFavLoading(false);
      return () => { alive = false; };
    }
    const run = async () => {
      try {
        setFavLoading(true);
        const res = await authApi.getFavoriteShops({ limit: 6 });
        if (alive) setFavoriteShops(res.data.favoriteShops || []);
      } catch {
        if (alive) setFavoriteShops([]);
      } finally {
        if (alive) setFavLoading(false);
      }
    };
    run();
    return () => { alive = false; };
  }, [favoriteShopIdsKey, isAuthenticated, user?.role]);

  const fetchNearbyData = async () => {
    try {
      setLoading(true);
      const res = await shopsApi.searchNearbyShops({ lat: location.lat, lng: location.lng, radius: searchRadius, limit: 6 });
      setNearbyShops(res.data.shops || []);
    } catch { /* silent */ } finally { setLoading(false); }
  };

  const fetchPlatformStats = async () => {
    try {
      const res = await axiosInstance.get('/stats');
      if (res.data?.data) setPlatformStats(res.data.data);
    } catch { /* non-critical */ }
  };

  /* ── render ──────────────────────────────────────────────── */
  return (
    <div className="min-h-screen bg-white">

      {/* ══════════════════════════════════════════════════════
          HERO
         ══════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-50 via-white to-secondary-50 py-10">
        <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 bg-primary-100/50 rounded-full blur-3xl" />

        <div className="container-custom relative">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center justify-between gap-4">
            <div>
              {location ? (
                <span className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full text-xs font-semibold mb-3">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" /> Location active
                </span>
              ) : (
                <button onClick={getCurrentLocation} className="inline-flex items-center gap-2 bg-amber-50 text-amber-700 border border-amber-200 px-3 py-1 rounded-full text-xs font-semibold hover:bg-amber-100 transition-colors mb-3">
                  <MapPinIcon className="h-3 w-3" /> Enable location
                </button>
              )}
              <h1 className="text-3xl md:text-4xl font-extrabold text-secondary-900 leading-tight">
                Discover shops{' '}
                <span className="bg-gradient-to-r from-primary-600 to-purple-600 bg-clip-text text-transparent">near you</span>
              </h1>
              <p className="text-secondary-500 text-sm mt-1">Real-time stock · local prices · same-day delivery</p>
            </div>

            {(platformStats.totalShops > 0 || platformStats.totalProducts > 0) && (
              <div className="flex items-center gap-5 text-sm text-secondary-500">
                <span className="flex items-center gap-1.5"><BuildingStorefrontIcon className="h-4 w-4 text-primary-500" /><b className="text-secondary-800">{platformStats.totalShops.toLocaleString()}+</b> shops</span>
                <span className="h-3.5 w-px bg-secondary-200" />
                <span className="flex items-center gap-1.5"><CubeIcon className="h-4 w-4 text-primary-500" /><b className="text-secondary-800">{platformStats.totalProducts.toLocaleString()}+</b> products</span>
              </div>
            )}
          </motion.div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          NEARBY SHOPS
         ══════════════════════════════════════════════════════ */}
      <section className="py-14 bg-white">
        <div className="container-custom">
          <Reveal>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-semibold uppercase tracking-wider mb-2">
                  <MapPinIcon className="h-3.5 w-3.5" /> Near You
                </span>
                <h2 className="text-2xl md:text-3xl font-extrabold text-secondary-900">Shops in Your Area</h2>
              </div>
              <Link
                to="/search?type=shops"
                className="mt-3 sm:mt-0 inline-flex items-center gap-1.5 text-primary-600 font-semibold text-sm hover:text-primary-700 group"
              >
                View all <ArrowRightIcon className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </Reveal>

          {location && (
            <Reveal delay={0.06}>
              <div className="mb-6">
                <RadiusSelector value={searchRadius} onChange={setSearchRadius} />
              </div>
            </Reveal>
          )}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
            </div>
          ) : nearbyShops.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {nearbyShops.map((shop, i) => (
                <Reveal key={shop._id} delay={i * 0.06}>
                  <ShopCard
                    shop={shop}
                    distance={shop.distance != null ? +(shop.distance / 1000).toFixed(1) : null}
                    onClick={() => navigate(`/shops/${shop._id}`)}
                  />
                </Reveal>
              ))}
            </div>
          ) : !location ? (
            <Reveal>
              <div className="text-center py-16 bg-gradient-to-br from-primary-50 to-purple-50/30 rounded-2xl border border-primary-100">
                <div className="w-14 h-14 rounded-2xl bg-white border border-primary-100 shadow-sm flex items-center justify-center mx-auto mb-4">
                  <MapPinIcon className="h-7 w-7 text-primary-500" />
                </div>
                <h3 className="text-lg font-bold text-secondary-900 mb-2">Enable Location Access</h3>
                <p className="text-secondary-500 mb-6 text-sm max-w-xs mx-auto">
                  Allow location access to discover shops in your neighbourhood.
                </p>
                <motion.button
                  onClick={getCurrentLocation}
                  whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white rounded-xl font-semibold text-sm hover:bg-primary-700 transition-colors"
                >
                  <FaLocationDot size={13} /> Set My Location
                </motion.button>
              </div>
            </Reveal>
          ) : (
            <Reveal>
              <div className="text-center py-14 bg-secondary-50 rounded-2xl border border-secondary-100">
                <BuildingStorefrontIcon className="h-10 w-10 text-secondary-300 mx-auto mb-3" />
                <p className="text-secondary-600 font-medium">No shops found nearby</p>
                <p className="text-secondary-400 text-sm mt-1">Try expanding the search radius above.</p>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          BROWSE BY CATEGORY
         ══════════════════════════════════════════════════════ */}
      <section className="py-14 bg-secondary-50 border-t border-secondary-100">
        <div className="container-custom">
          <Reveal>
            <div className="mb-8">
              <h2 className="text-2xl md:text-3xl font-extrabold text-secondary-900">Shop by Category</h2>
              <p className="text-secondary-500 mt-1 text-sm">Find exactly what you need from local stores near you</p>
            </div>
          </Reveal>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {HOMEPAGE_CATEGORY_GROUPS.map((group, i) => {
              const color = CATEGORY_COLORS[group.value] || 'bg-secondary-50 text-secondary-600';
              const Icon  = CATEGORY_ICONS[group.value]  || FaStore;
              return (
                <Reveal key={group.value} delay={i * 0.04}>
                  <motion.button
                    whileHover={{ y: -3 }} whileTap={{ scale: 0.97 }}
                    onClick={() => navigate(`/search?categoryGroup=${group.value}`)}
                    className="w-full bg-white rounded-2xl p-4 border border-secondary-100 hover:border-secondary-200 hover:shadow-md transition-all duration-300 group text-left"
                  >
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-3 ${color}`}>
                      <Icon size={20} />
                    </div>
                    <p className="text-sm font-bold text-secondary-800 group-hover:text-secondary-900 leading-tight">{group.label}</p>
                    <p className="text-[11px] text-secondary-400 mt-0.5">{group.categories.length} types</p>
                  </motion.button>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          FAVORITE SHOPS  (authenticated customers only)
         ══════════════════════════════════════════════════════ */}
      {(favoriteShopsLoading || favoriteShops.length > 0) && (
        <section className="py-14 bg-white border-t border-secondary-100">
          <div className="container-custom">
            <Reveal>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-600 text-xs font-semibold uppercase tracking-wider mb-2">
                    <HeartIcon className="h-3.5 w-3.5" /> Saved
                  </span>
                  <h2 className="text-2xl md:text-3xl font-extrabold text-secondary-900">Your Favorites</h2>
                </div>
                <Link
                  to="/favorites"
                  className="mt-3 sm:mt-0 inline-flex items-center gap-1.5 text-rose-500 font-semibold text-sm hover:text-rose-600 group"
                >
                  View all <ArrowRightIcon className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </Reveal>

            {favoriteShopsLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {favoriteShops.map((fav, idx) => {
                  const shop = fav.shop;
                  if (!shop) return null;
                  const dist = calculateDistanceKm(location, shop.location?.coordinates);
                  return (
                    <Reveal key={shop._id} delay={idx * 0.07}>
                      <ShopCard
                        shop={shop}
                        distance={dist}
                        badge={
                          <span className="absolute top-3 left-3 bg-rose-500 text-white px-2 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
                            <HeartIcon className="h-3 w-3" /> Saved
                          </span>
                        }
                        onClick={() => navigate(`/shops/${shop._id}`)}
                      />
                    </Reveal>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ══════════════════════════════════════════════════════
          HOW IT WORKS
         ══════════════════════════════════════════════════════ */}
      <section className="py-14 bg-secondary-50 border-t border-secondary-100">
        <div className="container-custom">
          <Reveal>
            <div className="text-center mb-10">
              <h2 className="text-2xl md:text-3xl font-extrabold text-secondary-900">How it works</h2>
              <p className="text-secondary-500 mt-2 text-sm">Start shopping locally in 3 simple steps</p>
            </div>
          </Reveal>

          <div className="relative max-w-4xl mx-auto">
            {/* Connecting line on desktop */}
            <div className="hidden md:block absolute top-[2.2rem] left-[calc(16.67%+2rem)] right-[calc(16.67%+2rem)] h-px bg-secondary-200" />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                { num: '01', color: 'bg-primary-600', Icon: FaLocationDot,   title: 'Set Your Location',   desc: "Share your location and we'll instantly surface shops right around the corner." },
                { num: '02', color: 'bg-purple-600',  Icon: FaMagnifyingGlass, title: 'Browse & Discover',  desc: 'Explore verified shops, check real-time stock, and compare local prices.'     },
                { num: '03', color: 'bg-emerald-600', Icon: FaBagShopping,   title: 'Order & Enjoy',       desc: 'Place your order for same-day delivery or in-store pickup — your choice.'  },
              ].map((step, i) => (
                <Reveal key={i} delay={i * 0.1}>
                  <div className="relative bg-white rounded-2xl p-6 border border-secondary-100 shadow-sm text-center md:text-left">
                    <div className="flex flex-col md:flex-row items-center md:items-start gap-4 mb-4">
                      <div className={`w-10 h-10 rounded-xl ${step.color} text-white flex items-center justify-center text-xs font-black flex-shrink-0`}>
                        {step.num}
                      </div>
                      <div className="text-secondary-400 flex items-center justify-center md:justify-start pt-1">
                        <step.Icon size={18} />
                      </div>
                    </div>
                    <h3 className="font-bold text-secondary-900 mb-2">{step.title}</h3>
                    <p className="text-sm text-secondary-500 leading-relaxed">{step.desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          CTA — customers + shop owners
         ══════════════════════════════════════════════════════ */}
      <section className="py-14 bg-white border-t border-secondary-100">
        <div className="container-custom">
          <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-5">

            {/* Customer card — primary blue */}
            <Reveal direction="left">
              <div className="relative overflow-hidden bg-gradient-to-br from-primary-600 to-primary-700 rounded-3xl p-8 text-white h-full flex flex-col">
                <div className="pointer-events-none absolute -top-8 -right-8 w-36 h-36 bg-white/10 rounded-full" />
                <div className="pointer-events-none absolute bottom-6 right-10 w-20 h-20 bg-white/10 rounded-full" />
                <div className="relative flex flex-col flex-1">
                  <div className="mb-5 w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
                    <FaBagShopping size={22} />
                  </div>
                  <h3 className="text-xl font-extrabold mb-2">For Customers</h3>
                  <p className="text-primary-100 text-sm leading-relaxed mb-5">
                    Discover local shops, check real-time stock, and get same-day delivery from your neighbourhood.
                  </p>
                  <ul className="space-y-2 mb-8 flex-1">
                    {['Real-time stock visibility', 'Same-day local delivery', 'Support local businesses'].map((item, i) => (
                      <li key={i} className="flex items-center text-sm gap-2 text-white/90">
                        <CheckBadgeIcon className="h-4 w-4 text-white flex-shrink-0" />{item}
                      </li>
                    ))}
                  </ul>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-white text-primary-700 rounded-xl font-bold text-sm hover:bg-primary-50 transition-colors w-fit"
                  >
                    Start Shopping <ArrowRightIcon className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </Reveal>

            {/* Shop owner card — neutral dark */}
            <Reveal direction="right">
              <div className="bg-secondary-900 rounded-3xl p-8 text-white h-full flex flex-col">
                <div className="mb-5 w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center">
                  <FaStore size={22} />
                </div>
                <h3 className="text-xl font-extrabold mb-2">For Shop Owners</h3>
                <p className="text-secondary-300 text-sm leading-relaxed mb-5">
                  Put your shop on the digital map and reach customers right around the corner — no tech skills needed.
                </p>
                <ul className="space-y-2 mb-8 flex-1">
                  {['No monthly fees, ever', '24–48 hr onboarding', 'Easy inventory management'].map((item, i) => (
                    <li key={i} className="flex items-center text-sm gap-2 text-secondary-300">
                      <CheckBadgeIcon className="h-4 w-4 text-emerald-400 flex-shrink-0" />{item}
                    </li>
                  ))}
                </ul>
                <Link
                  to="/register?role=shop_owner"
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-white text-secondary-900 rounded-xl font-bold text-sm hover:bg-secondary-100 transition-colors w-fit"
                >
                  Register Your Shop <ArrowRightIcon className="h-4 w-4" />
                </Link>
              </div>
            </Reveal>

          </div>
        </div>
      </section>

    </div>
  );
};

export default Home;
