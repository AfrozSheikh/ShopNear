import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import {
  MapPinIcon,
  ArrowRightIcon,
  BuildingStorefrontIcon,
  CubeIcon,
  HeartIcon,
  CheckBadgeIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  WrenchScrewdriverIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
import {
  FaCartShopping, FaMicrochip, FaShirt, FaHeartPulse, FaBaby,
  FaUtensils, FaScissors, FaBookOpen, FaHammer, FaStore,
  FaLocationDot, FaTruck, FaBagShopping,
} from 'react-icons/fa6';
import { useLocation } from '../context/LocationContext';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/auth';
import { shopsApi } from '../api/shops';
import axiosInstance from '../api/axios';
import { BUSINESS_CATEGORIES, HOMEPAGE_CATEGORY_GROUPS } from '../utils/constants';
import RadiusSelector from '../components/RadiusSelector';

/* ─── Constants ──────────────────────────────────────────────── */

const CATEGORY_ICONS = {
  essentials:          FaCartShopping,
  electronics_mobile:  FaMicrochip,
  fashion_lifestyle:   FaShirt,
  health_wellness:     FaHeartPulse,
  baby_kids:           FaBaby,
  food_drink:          FaUtensils,
  beauty_salon:        FaScissors,
  books_stationery:    FaBookOpen,
  home_hardware:       FaHammer,
  speciality:          FaStore,
};

const CATEGORY_COLORS = {
  essentials:          'bg-emerald-50 text-emerald-600 border-emerald-100',
  electronics_mobile:  'bg-blue-50 text-blue-600 border-blue-100',
  fashion_lifestyle:   'bg-purple-50 text-purple-600 border-purple-100',
  health_wellness:     'bg-rose-50 text-rose-600 border-rose-100',
  baby_kids:           'bg-pink-50 text-pink-600 border-pink-100',
  food_drink:          'bg-orange-50 text-orange-600 border-orange-100',
  beauty_salon:        'bg-fuchsia-50 text-fuchsia-600 border-fuchsia-100',
  books_stationery:    'bg-indigo-50 text-indigo-600 border-indigo-100',
  home_hardware:       'bg-amber-50 text-amber-600 border-amber-100',
  speciality:          'bg-teal-50 text-teal-600 border-teal-100',
};

const TABS = [
  { id: 'nearby',   label: 'Near You' },
  { id: 'famous',   label: 'Famous' },
  { id: 'offers',   label: 'Best Offer' },
  { id: 'trending', label: 'Trending' },
];

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3000';
const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" fill="%23e2e8f0"><rect width="800" height="600"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="28" fill="%2394a3b8">No Image</text></svg>'
);

/* ─── Helpers ───────────────────────────────────────────────── */

const getImgUrl = (url) => {
  if (!url) return PLACEHOLDER;
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

const getCategoryLabel = (cat) =>
  BUSINESS_CATEGORIES.find((c) => c.value === cat)?.label || cat || '';

const calcDist = (origin, coords = []) => {
  if (!origin || coords.length < 2) return null;
  const [lng, lat] = coords;
  const R = 6371;
  const dLat = ((lat - origin.lat) * Math.PI) / 180;
  const dLng = ((lng - origin.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((origin.lat * Math.PI) / 180) *
    Math.cos((lat * Math.PI) / 180) *
    Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
};

/* ─── Reveal wrapper ────────────────────────────────────────── */
const Reveal = ({ children, delay = 0, className = '' }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/* ─── Banner Slider ─────────────────────────────────────────────────────
   3D Cover-Flow carousel:
   • Active card pops forward with deep shadow
   • Adjacent cards recede with rotateY + scale
   • Ambient blurred backdrop picks up image colours
   • Drag / swipe to navigate; auto-advances every 5 s
   ─────────────────────────────────────────────────────────────────────── */
const BannerSlider = ({ shops, navigate }) => {
  const [idx, setIdx]       = useState(0);
  const [paused, setPaused] = useState(false);
  const [dragX, setDragX]   = useState(null);
  const autoRef             = useRef(null);
  const count               = shops.length;

  const go = useCallback((dir) => {
    setIdx((i) => (i + dir + count) % count);
  }, [count]);

  /* reset + start interval */
  const kickAuto = useCallback(() => {
    clearInterval(autoRef.current);
    if (!paused && count > 1) {
      autoRef.current = setInterval(() => go(1), 5000);
    }
  }, [paused, count, go]);

  useEffect(() => { kickAuto(); return () => clearInterval(autoRef.current); }, [kickAuto, idx]);

  /* pointer drag */
  const onPointerDown = (e) => setDragX(e.clientX);
  const onPointerUp   = (e) => {
    if (dragX === null) return;
    const diff = dragX - e.clientX;
    if (Math.abs(diff) > 45) { go(diff > 0 ? 1 : -1); kickAuto(); }
    setDragX(null);
  };

  /* normalise offset: shortest path around the ring */
  const offset = (i) => {
    let o = i - idx;
    while (o >  count / 2) o -= count;
    while (o < -count / 2) o += count;
    return o;
  };

  /* per-offset visual properties */
  const cardProps = (o) => {
    const abs = Math.abs(o);
    return {
      x:       `${o * 87}%`,
      scale:   abs === 0 ? 1 : abs === 1 ? 0.82 : 0.68,
      rotateY: o * -20,
      opacity: abs === 0 ? 1 : abs === 1 ? 0.68 : 0.38,
      zIndex:  10 - abs,
    };
  };

  if (!count) return null;

  const activeShop = shops[idx];

  return (
    <div
      className="relative select-none"
      onMouseEnter={() => { setPaused(true); clearInterval(autoRef.current); }}
      onMouseLeave={() => { setPaused(false); kickAuto(); setDragX(null); }}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
    >
      {/* ── Ambient colour backdrop (blurred active image) ──────── */}
      <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none" aria-hidden>
        <AnimatePresence mode="wait">
          <motion.div
            key={idx}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="absolute inset-0 scale-110"
            style={{
              backgroundImage: `url(${getImgUrl(activeShop?.images?.[0]?.url)})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center 25%',
              filter: 'blur(28px) brightness(0.45) saturate(1.4)',
            }}
          />
        </AnimatePresence>
        {/* vignette */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/40" />
      </div>

      {/* ── Card stage ──────────────────────────────────────────── */}
      <div
        className="relative h-60 sm:h-80 md:h-96 py-4"
        style={{ perspective: '1300px' }}
      >
        {shops.map((shop, i) => {
          const o = offset(i);
          if (Math.abs(o) > 2) return null;
          const isActive = o === 0;
          const props = cardProps(o);

          return (
            <motion.div
              key={shop._id}
              animate={props}
              transition={{ type: 'spring', stiffness: 310, damping: 32, mass: 0.9 }}
              style={{
                position: 'absolute',
                top: 0, bottom: 0,
                left: '11%',
                width: '78%',
                transformStyle: 'preserve-3d',
                cursor: isActive ? 'pointer' : 'default',
              }}
              onClick={() => {
                if (isActive) navigate(`/shops/${shop._id}`);
                else { go(o > 0 ? 1 : -1); kickAuto(); }
              }}
            >
              <div
                className="w-full h-full rounded-2xl md:rounded-3xl overflow-hidden"
                style={{
                  boxShadow: isActive
                    ? '0 32px 80px rgba(0,0,0,0.55), 0 8px 20px rgba(0,0,0,0.3)'
                    : '0 8px 24px rgba(0,0,0,0.2)',
                }}
              >
                {/* Shop image — smart-crop: top 25% anchored */}
                <img
                  src={getImgUrl(shop.images?.[0]?.url)}
                  alt={shop.name}
                  className="w-full h-full object-cover"
                  style={{ objectPosition: 'center 25%' }}
                  onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }}
                />

                {/* Gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />

                {/* Info — only on active card, fades in with key */}
                <AnimatePresence>
                  {isActive && (
                    <motion.div
                      key={`info-${shop._id}`}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      transition={{ duration: 0.35, delay: 0.12 }}
                      className="absolute inset-x-0 bottom-0 p-4 md:p-6 flex items-end justify-between gap-3"
                    >
                      <div className="flex-1 min-w-0">
                        <span className="inline-block bg-white/15 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full mb-2 border border-white/20 uppercase tracking-wide">
                          {getCategoryLabel(shop.businessCategory)}
                        </span>
                        <h2 className="text-white font-extrabold text-lg md:text-2xl leading-tight drop-shadow-sm">
                          {shop.name}
                        </h2>
                        <p className="text-white/70 text-xs flex items-center gap-1 mt-1.5">
                          <MapPinIcon className="h-3 w-3 flex-shrink-0" />
                          <span className="truncate">
                            {shop.address?.city}
                            {shop.address?.state ? `, ${shop.address.state}` : ''}
                            {shop.distance != null ? ` · ${shop.distance} km` : ''}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-2 flex-shrink-0">
                        {shop.rating > 0 && (
                          <div className="flex items-center gap-1 bg-black/55 backdrop-blur-md px-2.5 py-1.5 rounded-full shadow">
                            <StarSolid className="h-3.5 w-3.5 text-amber-400" />
                            <span className="text-white font-bold text-sm leading-none">{shop.rating.toFixed(1)}</span>
                          </div>
                        )}
                        {shop.isDeliveryAvailable && (
                          <span className="flex items-center gap-1 bg-emerald-500/85 backdrop-blur-md text-white text-[10px] font-semibold px-2 py-1 rounded-full">
                            <FaTruck size={8} /> Delivery
                          </span>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* ── Navigation arrows ───────────────────────────────────── */}
      {count > 1 && (
        <>
          <button
            onClick={(e) => { e.stopPropagation(); go(-1); kickAuto(); }}
            className="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur-md border border-white/25 flex items-center justify-center transition-all duration-200 shadow-lg"
            aria-label="Previous"
          >
            <ChevronLeftIcon className="h-4 w-4 text-white" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); go(1); kickAuto(); }}
            className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur-md border border-white/25 flex items-center justify-center transition-all duration-200 shadow-lg"
            aria-label="Next"
          >
            <ChevronRightIcon className="h-4 w-4 text-white" />
          </button>
        </>
      )}

      {/* ── Progress pill indicators ─────────────────────────────── */}
      {count > 1 && (
        <div className="flex justify-center items-center gap-1.5 pt-3 pb-1">
          {shops.map((_, i) => (
            <button
              key={i}
              onClick={() => { setIdx(i); kickAuto(); }}
              aria-label={`Go to slide ${i + 1}`}
              className="h-1.5 rounded-full transition-all duration-300"
              style={{
                width: i === idx ? 24 : 6,
                backgroundColor: i === idx ? 'var(--color-primary-600)' : '#cbd5e1',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};

/* ─── Compact shop card (horizontal row) ────────────────────── */
const CompactShopCard = ({ shop, onClick }) => (
  <motion.div
    whileHover={{ y: -5 }}
    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    className="bg-white rounded-2xl overflow-hidden border border-secondary-100 shadow-[0_2px_12px_rgba(0,0,0,0.06)] hover:shadow-[0_10px_30px_rgba(0,0,0,0.12)] transition-shadow duration-300 cursor-pointer group"
    onClick={onClick}
    style={{ width: 200 }}
  >
    <div className="relative h-36 overflow-hidden bg-secondary-100">
      <img
        src={getImgUrl(shop.images?.[0]?.url)}
        alt={shop.name}
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
        onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
      {shop.distance != null && (
        <span className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm text-secondary-700 text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5 shadow-sm">
          <MapPinIcon className="h-2.5 w-2.5 text-primary-500" />
          {shop.distance} km
        </span>
      )}
      {shop.rating > 0 && (
        <span className="absolute bottom-2 left-2 bg-black/50 backdrop-blur-sm px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
          <StarSolid className="h-2.5 w-2.5 text-amber-400" />
          <span className="text-white text-[10px] font-bold">{shop.rating.toFixed(1)}</span>
        </span>
      )}
      {shop.isDeliveryAvailable && (
        <span className="absolute bottom-2 right-2 bg-emerald-500/85 backdrop-blur-sm text-white text-[9px] font-semibold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
          <FaTruck size={7} /> Del
        </span>
      )}
    </div>
    <div className="p-2.5">
      <h3 className="font-bold text-[13px] text-secondary-900 truncate group-hover:text-primary-600 transition-colors leading-snug">
        {shop.name}
      </h3>
      <p className="text-secondary-400 text-[11px] mt-0.5 truncate">
        {getCategoryLabel(shop.businessCategory)}
      </p>
      {shop.address?.city && (
        <p className="text-secondary-300 text-[10px] mt-0.5 truncate flex items-center gap-0.5">
          <MapPinIcon className="h-2.5 w-2.5 flex-shrink-0" />
          {shop.address.city}
        </p>
      )}
    </div>
  </motion.div>
);

/* ─── Skeleton compact card ─────────────────────────────────── */
const SkeletonCompact = () => (
  <div className="rounded-2xl overflow-hidden border border-secondary-100 animate-pulse bg-white flex-shrink-0" style={{ width: 200 }}>
    <div className="h-36 bg-secondary-100" />
    <div className="p-2.5 space-y-1.5">
      <div className="h-3 bg-secondary-100 rounded-lg w-4/5" />
      <div className="h-2.5 bg-secondary-100 rounded-lg w-3/5" />
      <div className="h-2.5 bg-secondary-100 rounded-lg w-2/5" />
    </div>
  </div>
);

/* ─── Horizontal shop row ───────────────────────────────────── */
const HorizontalShopRow = ({ shops, loading = false, navigate }) => {
  const scrollRef = useRef(null);

  const scroll = (dir) =>
    scrollRef.current?.scrollBy({ left: dir * 420, behavior: 'smooth' });

  if (loading) {
    return (
      <div className="flex gap-3 overflow-x-hidden pb-1">
        {[1, 2, 3, 4].map((i) => <SkeletonCompact key={i} />)}
      </div>
    );
  }

  if (!shops.length) {
    return (
      <div className="py-8 text-center rounded-2xl bg-secondary-50 border border-secondary-100">
        <BuildingStorefrontIcon className="h-8 w-8 text-secondary-300 mx-auto mb-2" />
        <p className="text-secondary-500 text-sm font-medium">No shops found nearby</p>
        <p className="text-secondary-400 text-xs mt-1">Try expanding the search radius</p>
      </div>
    );
  }

  return (
    <div className="relative group/row">
      {/* Left arrow */}
      <button
        onClick={() => scroll(-1)}
        className="hidden md:flex absolute -left-4 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white border border-secondary-200 shadow items-center justify-center opacity-0 group-hover/row:opacity-100 transition-opacity hover:bg-secondary-50"
        aria-label="Scroll left"
      >
        <ChevronLeftIcon className="h-4 w-4 text-secondary-600" />
      </button>

      <div
        ref={scrollRef}
        className="flex gap-3 overflow-x-auto pb-2"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {shops.map((shop) => (
          <div key={shop._id} className="flex-shrink-0">
            <CompactShopCard
              shop={shop}
              onClick={() => navigate(`/shops/${shop._id}`)}
            />
          </div>
        ))}
      </div>

      {/* Right arrow */}
      <button
        onClick={() => scroll(1)}
        className="hidden md:flex absolute -right-4 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white border border-secondary-200 shadow items-center justify-center opacity-0 group-hover/row:opacity-100 transition-opacity hover:bg-secondary-50"
        aria-label="Scroll right"
      >
        <ChevronRightIcon className="h-4 w-4 text-secondary-600" />
      </button>
    </div>
  );
};

/* ─── Grid shop card (full-width grid) ──────────────────────── */
const ShopCard = ({ shop, distance, badge, onClick }) => (
  <motion.div
    whileHover={{ y: -6 }}
    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
    className="bg-white rounded-3xl overflow-hidden border border-secondary-100 shadow-[0_2px_16px_rgba(0,0,0,0.07)] hover:shadow-[0_16px_40px_rgba(0,0,0,0.13)] transition-shadow duration-300 cursor-pointer group"
    onClick={onClick}
  >
    <div className="relative h-52 overflow-hidden bg-secondary-100">
      <img
        src={getImgUrl(shop.images?.[0]?.url)}
        alt={shop.name}
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
        onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/5 to-transparent" />
      {badge ?? (shop.isDeliveryAvailable && (
        <span className="absolute top-3 left-3 bg-emerald-500/90 backdrop-blur text-white px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 shadow">
          <FaTruck size={9} /> Delivery
        </span>
      ))}
      {distance != null && (
        <span className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded-full text-[11px] font-bold text-secondary-700 shadow-md flex items-center gap-1">
          <MapPinIcon className="h-3 w-3 text-primary-500" /> {distance} km
        </span>
      )}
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
      <div className="mt-3 pt-3 border-t border-secondary-100 flex items-center justify-between gap-2">
        {shop.isDeliveryAvailable
          ? <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full"><FaTruck size={9} /> Delivers</span>
          : <span className="inline-flex items-center gap-1 text-[11px] text-secondary-400 bg-secondary-50 px-2.5 py-1 rounded-full">In-store only</span>
        }
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary-600 group-hover:gap-1.5 transition-all duration-200">
          View shop <ArrowRightIcon className="h-3 w-3 group-hover:translate-x-0.5 transition-transform duration-200" />
        </span>
      </div>
    </div>
  </motion.div>
);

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

/* ─── Category Section ──────────────────────────────────────── */
const CategorySection = ({ group, shops, navigate }) => {
  const Icon   = CATEGORY_ICONS[group.value] || FaStore;
  const color  = CATEGORY_COLORS[group.value] || 'bg-secondary-50 text-secondary-600 border-secondary-100';
  const ref    = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });

  return (
    <motion.section
      ref={ref}
      initial={{ opacity: 0, y: 28 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="py-6 border-t border-secondary-100"
    >
      <div className="container-custom">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${color}`}>
              <Icon size={17} />
            </div>
            <div>
              <h2 className="font-extrabold text-secondary-900 text-[17px] leading-tight">{group.label}</h2>
              <p className="text-[11px] text-secondary-400 mt-0.5">
                {shops.length} {shops.length === 1 ? 'shop' : 'shops'} nearby
              </p>
            </div>
          </div>
          <Link
            to={`/search?categoryGroup=${group.value}`}
            className="inline-flex items-center gap-1 text-sm text-primary-600 font-semibold hover:text-primary-700 group/link"
          >
            View All
            <ArrowRightIcon className="h-3.5 w-3.5 group-hover/link:translate-x-0.5 transition-transform duration-200" />
          </Link>
        </div>

        {/* Shop row */}
        <HorizontalShopRow shops={shops} navigate={navigate} />
      </div>
    </motion.section>
  );
};

/* ════════════════════════════════════════════════════════════════
   HOME PAGE
   ════════════════════════════════════════════════════════════════ */
const Home = () => {
  const { location, getCurrentLocation } = useLocation();
  const { user, isAuthenticated }        = useAuth();
  const navigate = useNavigate();

  const [allShops, setAllShops]           = useState([]);
  const [favoriteShops, setFavoriteShops] = useState([]);
  const [favLoading, setFavLoading]       = useState(false);
  const [loading, setLoading]             = useState(false);
  const [searchRadius, setSearchRadius]   = useState(10);
  const [activeTab, setActiveTab]         = useState('nearby');
  const [platformStats, setPlatformStats] = useState({ totalShops: 0, totalProducts: 0 });

  const favKey = user?.favoriteShops?.map((f) => f?.shop?._id || f?.shop || '').filter(Boolean).join(',') || '';

  /* ── data fetching ──────────────────────────────────────────── */
  useEffect(() => {
    if (location) fetchAllShops();
  }, [location, searchRadius]);

  useEffect(() => {
    fetchPlatformStats();
  }, []);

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
  }, [favKey, isAuthenticated, user?.role]);

  const fetchAllShops = async () => {
    try {
      setLoading(true);
      const res = await shopsApi.searchNearbyShops({
        lat: location.lat,
        lng: location.lng,
        radius: searchRadius,
        limit: 80,
      });
      setAllShops(res.data.shops || []);
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  };

  const fetchPlatformStats = async () => {
    try {
      const res = await axiosInstance.get('/stats');
      if (res.data?.data) setPlatformStats(res.data.data);
    } catch {
      /* non-critical */
    }
  };

  /* ── computed ───────────────────────────────────────────────── */
  const bannerShops = useMemo(
    () => allShops.filter((s) => s.images?.length).slice(0, 8),
    [allShops]
  );

  const tabShops = useMemo(() => {
    const nearby   = [...allShops].sort((a, b) => (a.distance ?? 999) - (b.distance ?? 999)).slice(0, 14);
    const famous   = [...allShops].sort((a, b) => b.totalRatings - a.totalRatings).slice(0, 14);
    const offers   = [...allShops].filter((s) => s.isDeliveryAvailable).sort((a, b) => b.rating - a.rating).slice(0, 14);
    const trending = [...allShops].sort((a, b) => b.rating - a.rating || b.totalRatings - a.totalRatings).slice(0, 14);
    return { nearby, famous, offers, trending };
  }, [allShops]);

  const activeCategoryGroups = useMemo(
    () =>
      HOMEPAGE_CATEGORY_GROUPS
        .map((g) => ({
          ...g,
          shops: allShops.filter((s) => g.categories.includes(s.businessCategory)).slice(0, 14),
        }))
        .filter((g) => g.shops.length >= 1),
    [allShops]
  );

  const currentTabShops = tabShops[activeTab] || [];

  /* ── render ─────────────────────────────────────────────────── */
  return (
    <div className="min-h-screen bg-white">

      {/* ══════════════════════════════════════════════════════
          BANNER SLIDER
         ══════════════════════════════════════════════════════ */}
      {(bannerShops.length > 0 || loading) && (
        <section className="pt-4 pb-2">
          <div className="container-custom">
            {loading && !bannerShops.length ? (
              <div className="h-64 sm:h-80 rounded-3xl bg-secondary-100 animate-pulse" />
            ) : (
              <div className="rounded-3xl overflow-hidden bg-secondary-900">
                <BannerSlider shops={bannerShops} navigate={navigate} />
              </div>
            )}
          </div>
        </section>
      )}

      {/* ══════════════════════════════════════════════════════
          QUICK NAV STRIP
         ══════════════════════════════════════════════════════ */}
      <div className="bg-white border-b border-secondary-100">
        <div className="container-custom">
          <div className="flex items-center gap-1 py-2.5 overflow-x-auto" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
            <Link
              to="/search?type=shops"
              className="flex-shrink-0 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:text-primary-600 hover:bg-primary-50 transition-all duration-200"
            >
              <BuildingStorefrontIcon className="h-4 w-4" /> All Shops
            </Link>
            <Link
              to="/products"
              className="flex-shrink-0 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:text-primary-600 hover:bg-primary-50 transition-all duration-200"
            >
              <CubeIcon className="h-4 w-4" /> All Products
            </Link>
            <Link
              to="/services"
              className="flex-shrink-0 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:text-purple-600 hover:bg-purple-50 transition-all duration-200"
            >
              <WrenchScrewdriverIcon className="h-4 w-4" /> Services
            </Link>
            <div className="w-px h-5 bg-secondary-200 mx-1 flex-shrink-0" />
            <Link
              to="/register?role=shop_owner"
              className="flex-shrink-0 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-semibold text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 transition-all duration-200"
            >
              <FaStore size={13} /> Sell on ShopNear
            </Link>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════
          LOCATION PROMPT  (no location set)
         ══════════════════════════════════════════════════════ */}
      {!location && (
        <section className="py-16 container-custom">
          <div className="max-w-sm mx-auto text-center">
            <div className="w-16 h-16 rounded-2xl bg-primary-50 border border-primary-100 flex items-center justify-center mx-auto mb-5">
              <MapPinIcon className="h-8 w-8 text-primary-500" />
            </div>
            <h2 className="text-xl font-extrabold text-secondary-900 mb-2">Discover shops near you</h2>
            <p className="text-secondary-500 text-sm mb-6">
              Enable location to see real-time shops, categories, and offers around you.
            </p>
            <motion.button
              onClick={getCurrentLocation}
              whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              className="inline-flex items-center gap-2 px-7 py-3 bg-primary-600 text-white rounded-xl font-semibold text-sm hover:bg-primary-700 transition-colors shadow-lg shadow-primary-200"
            >
              <FaLocationDot size={14} /> Set My Location
            </motion.button>
          </div>
        </section>
      )}

      {/* ══════════════════════════════════════════════════════
          NEAR YOU  — tabbed horizontal scroll
         ══════════════════════════════════════════════════════ */}
      {location && (
        <section className="py-8">
          <div className="container-custom">
            {/* Header row */}
            <Reveal>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-semibold uppercase tracking-wider mb-1.5">
                    <MapPinIcon className="h-3.5 w-3.5" /> Shops
                  </span>
                  <h2 className="text-2xl font-extrabold text-secondary-900">Near You</h2>
                </div>
                <RadiusSelector value={searchRadius} onChange={setSearchRadius} />
              </div>
            </Reveal>

            {/* Tabs */}
            <Reveal delay={0.05}>
              <div className="flex gap-2 mb-5 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-shrink-0 px-4 py-1.5 rounded-full text-[13px] font-semibold transition-all duration-200 ${
                      activeTab === tab.id
                        ? 'bg-primary-600 text-white shadow-sm shadow-primary-200'
                        : 'bg-secondary-100 text-secondary-600 hover:bg-secondary-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </Reveal>

            {/* Horizontal row */}
            <Reveal delay={0.08}>
              <HorizontalShopRow
                shops={currentTabShops}
                loading={loading}
                navigate={navigate}
              />
            </Reveal>
          </div>
        </section>
      )}

      {/* ══════════════════════════════════════════════════════
          DYNAMIC CATEGORY SECTIONS
         ══════════════════════════════════════════════════════ */}
      {activeCategoryGroups.map((group) => (
        <CategorySection
          key={group.value}
          group={group}
          shops={group.shops}
          navigate={navigate}
        />
      ))}

      {/* ══════════════════════════════════════════════════════
          PLATFORM STATS  (if no location or while loading)
         ══════════════════════════════════════════════════════ */}
      {(platformStats.totalShops > 0 || platformStats.totalProducts > 0) && !location && (
        <Reveal>
          <div className="py-8 bg-secondary-50 border-t border-secondary-100">
            <div className="container-custom">
              <div className="flex flex-wrap justify-center gap-8 text-center">
                <div>
                  <p className="text-2xl font-extrabold text-secondary-900">{platformStats.totalShops.toLocaleString()}+</p>
                  <p className="text-secondary-500 text-sm mt-1 flex items-center gap-1 justify-center"><BuildingStorefrontIcon className="h-4 w-4" /> Shops</p>
                </div>
                <div className="w-px bg-secondary-200 self-stretch" />
                <div>
                  <p className="text-2xl font-extrabold text-secondary-900">{platformStats.totalProducts.toLocaleString()}+</p>
                  <p className="text-secondary-500 text-sm mt-1 flex items-center gap-1 justify-center"><CubeIcon className="h-4 w-4" /> Products</p>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      )}

      {/* ══════════════════════════════════════════════════════
          FAVORITE SHOPS  (authenticated customers only)
         ══════════════════════════════════════════════════════ */}
      {(favLoading || favoriteShops.length > 0) && (
        <section className="py-10 bg-white border-t border-secondary-100">
          <div className="container-custom">
            <Reveal>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-600 text-xs font-semibold uppercase tracking-wider mb-2">
                    <HeartIcon className="h-3.5 w-3.5" /> Saved
                  </span>
                  <h2 className="text-2xl font-extrabold text-secondary-900">Your Favorites</h2>
                </div>
                <Link to="/favorites" className="mt-2 sm:mt-0 inline-flex items-center gap-1.5 text-rose-500 font-semibold text-sm hover:text-rose-600 group">
                  View all <ArrowRightIcon className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </Reveal>

            {favLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {favoriteShops.map((fav, idx) => {
                  const shop = fav.shop;
                  if (!shop) return null;
                  const dist = calcDist(location, shop.location?.coordinates);
                  return (
                    <Reveal key={shop._id} delay={idx * 0.06}>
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
      <section className="py-12 bg-secondary-50 border-t border-secondary-100">
        <div className="container-custom">
          <Reveal>
            <div className="text-center mb-8">
              <h2 className="text-2xl font-extrabold text-secondary-900">How it works</h2>
              <p className="text-secondary-500 mt-1.5 text-sm">Start shopping locally in 3 simple steps</p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-4xl mx-auto">
            {[
              { num: '01', color: 'bg-primary-600',  icon: FaLocationDot,  title: 'Set Your Location',  desc: "Share your location and we'll instantly surface shops right around the corner." },
              { num: '02', color: 'bg-purple-600',   icon: FaBagShopping,  title: 'Browse & Discover',  desc: 'Explore verified shops, check real-time stock, and compare local prices.' },
              { num: '03', color: 'bg-emerald-600',  icon: FaTruck,        title: 'Order & Enjoy',      desc: 'Place your order for same-day delivery or in-store pickup.' },
            ].map((step, i) => (
              <Reveal key={i} delay={i * 0.08}>
                <div className="bg-white rounded-2xl p-6 border border-secondary-100 shadow-sm text-center">
                  <div className={`w-10 h-10 rounded-xl ${step.color} text-white flex items-center justify-center text-xs font-black mx-auto mb-4`}>
                    {step.num}
                  </div>
                  <h3 className="font-bold text-secondary-900 mb-2">{step.title}</h3>
                  <p className="text-sm text-secondary-500 leading-relaxed">{step.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          CTA
         ══════════════════════════════════════════════════════ */}
      <section className="py-12 bg-white border-t border-secondary-100">
        <div className="container-custom">
          <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-5">
            <Reveal>
              <div className="relative overflow-hidden bg-gradient-to-br from-primary-600 to-primary-700 rounded-3xl p-8 text-white h-full flex flex-col">
                <div className="pointer-events-none absolute -top-8 -right-8 w-36 h-36 bg-white/10 rounded-full" />
                <div className="mb-5 w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
                  <FaBagShopping size={22} />
                </div>
                <h3 className="text-xl font-extrabold mb-2">For Customers</h3>
                <p className="text-primary-100 text-sm leading-relaxed mb-5 flex-1">
                  Discover local shops, check real-time stock, and get same-day delivery from your neighbourhood.
                </p>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-white text-primary-700 rounded-xl font-bold text-sm hover:bg-primary-50 transition-colors w-fit"
                >
                  Start Shopping <ArrowRightIcon className="h-4 w-4" />
                </Link>
              </div>
            </Reveal>

            <Reveal delay={0.06}>
              <div className="bg-secondary-900 rounded-3xl p-8 text-white h-full flex flex-col">
                <div className="mb-5 w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center">
                  <FaStore size={22} />
                </div>
                <h3 className="text-xl font-extrabold mb-2">For Shop Owners</h3>
                <p className="text-secondary-300 text-sm leading-relaxed mb-5 flex-1">
                  Put your shop on the digital map and reach customers around the corner — no tech skills needed.
                </p>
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
