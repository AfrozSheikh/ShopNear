import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import DemoBadge from '../../components/demo/DemoBadge';
import SmartImage from '../../components/ui/SmartImage';
import { StaticPageSeo } from '../../components/seo/Seo';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import {
  MapPinIcon,
  ArrowRightIcon,
  BuildingStorefrontIcon,
  CheckBadgeIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
import {
  FaCartShopping, FaMicrochip, FaShirt, FaHeartPulse, FaBaby,
  FaUtensils, FaScissors, FaBookOpen, FaHammer, FaStore,
  FaTruck, FaBagShopping, FaLocationDot,
} from 'react-icons/fa6';
import { useLocation } from '../../context/LocationContext';
import { useAuth } from '../../context/AuthContext';
import { shopsApi } from '../../api/shops';
import { BUSINESS_CATEGORIES, HOMEPAGE_CATEGORY_GROUPS } from '../../utils/constants';
import RadiusSelector from '../../components/RadiusSelector';
import { Skeleton, SkeletonScreen, CardRowSkeleton } from '../../components/ui/Skeleton';
import toast from 'react-hot-toast';

/* ─── Constants ─────────────────────────────────────────────── */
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

const CATEGORY_COLORS = {
  essentials:         'bg-emerald-50 text-emerald-600 border-emerald-100',
  electronics_mobile: 'bg-primary-50 text-primary-600 border-primary-100',
  fashion_lifestyle:  'bg-primary-50 text-primary-600 border-primary-100',
  health_wellness:    'bg-rose-50 text-rose-600 border-rose-100',
  baby_kids:          'bg-pink-50 text-pink-600 border-pink-100',
  food_drink:         'bg-orange-50 text-orange-600 border-orange-100',
  beauty_salon:       'bg-fuchsia-50 text-fuchsia-600 border-fuchsia-100',
  books_stationery:   'bg-primary-50 text-primary-600 border-primary-100',
  home_hardware:      'bg-amber-50 text-amber-600 border-amber-100',
  speciality:         'bg-teal-50 text-teal-600 border-teal-100',
};

// A real <a href> so crawlers (and middle-click) can follow cards.
const MotionLink = motion.create(Link);

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3000';
const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" fill="#e2e8f0"><rect width="800" height="600"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="28" fill="#94a3b8">No Image</text></svg>'
);

/* ─── Helpers ───────────────────────────────────────────────── */
const getImgUrl = (url) => {
  if (!url) return PLACEHOLDER;
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

const getCategoryLabel = (cat) =>
  BUSINESS_CATEGORIES.find((c) => c.value === cat)?.label || cat || '';

/* ─── Reveal ────────────────────────────────────────────────── */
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

/* ─── Banner Slider ─────────────────────────────────────────── */
const BannerSlider = ({ shops, navigate }) => {
  const [idx, setIdx]     = useState(0);
  const [paused, setPaused] = useState(false);
  const [dragX, setDragX]   = useState(null);
  const autoRef             = useRef(null);
  const count               = shops.length;

  const go = useCallback((dir) => setIdx((i) => (i + dir + count) % count), [count]);

  const kickAuto = useCallback(() => {
    clearInterval(autoRef.current);
    if (!paused && count > 1) autoRef.current = setInterval(() => go(1), 5000);
  }, [paused, count, go]);

  useEffect(() => { kickAuto(); return () => clearInterval(autoRef.current); }, [kickAuto, idx]);

  // Safe idx guard to reset if count changes/shrinks
  useEffect(() => {
    if (idx >= count) {
      setIdx(0);
    }
  }, [count, idx]);

  const onPointerDown = (e) => setDragX(e.clientX);
  const onPointerUp   = (e) => {
    if (dragX === null) return;
    const diff = dragX - e.clientX;
    if (Math.abs(diff) > 45) { go(diff > 0 ? 1 : -1); kickAuto(); }
    setDragX(null);
  };

  const offset = (i) => {
    const currentIdx = idx >= count ? 0 : idx;
    let o = i - currentIdx;
    while (o >  count / 2) o -= count;
    while (o < -count / 2) o += count;
    return o;
  };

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
  const safeIdx = idx >= count ? 0 : idx;
  const activeShop = shops[safeIdx];

  return (
    <div
      className="relative select-none"
      onMouseEnter={() => { setPaused(true); clearInterval(autoRef.current); }}
      onMouseLeave={() => { setPaused(false); kickAuto(); setDragX(null); }}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
    >
      <div className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none" aria-hidden>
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
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/40" />
      </div>

      <div className="relative h-60 sm:h-80 md:h-96 py-4" style={{ perspective: '1300px' }}>
        {shops.map((shop, i) => {
          const o = offset(i);
          if (Math.abs(o) > 2) return null;
          const isActive = o === 0;
          const props    = cardProps(o);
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
                style={{ boxShadow: isActive ? '0 32px 80px rgba(0,0,0,0.55), 0 8px 20px rgba(0,0,0,0.3)' : '0 8px 24px rgba(0,0,0,0.2)' }}
              >
                <SmartImage
                  src={getImgUrl(shop.images?.[0]?.url)}
                  alt={shop.name}
                  fallback={PLACEHOLDER}
                  fit="cover"
                  className="h-full w-full"
                  style={{ objectPosition: 'center 25%' }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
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
                        <DemoBadge item={shop} className="inline-block ml-2 mb-2 align-middle" />
                        <h2 className="text-white font-extrabold text-lg md:text-2xl leading-tight drop-shadow-sm">{shop.name}</h2>
                        <p className="text-white/70 text-xs flex items-center gap-1 mt-1.5">
                          <MapPinIcon className="h-3 w-3 flex-shrink-0" />
                          <span className="truncate">
                            {shop.address?.city}{shop.address?.state ? `, ${shop.address.state}` : ''}
                            {shop.distance != null ? ` · ${shop.distance} km` : ''}
                          </span>
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2 flex-shrink-0">
                        {shop.rating > 0 && (
                          <div className="flex items-center gap-1 bg-black/55 backdrop-blur-md px-2.5 py-1.5 rounded-full shadow">
                            <StarSolid className="h-3.5 w-3.5 text-amber-400" />
                            <span className="text-white font-bold text-sm">{shop.rating.toFixed(1)}</span>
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

      {count > 1 && (
        <>
          <button onClick={(e) => { e.stopPropagation(); go(-1); kickAuto(); }} className="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur-md border border-white/25 flex items-center justify-center transition-all shadow-lg" aria-label="Previous">
            <ChevronLeftIcon className="h-4 w-4 text-white" />
          </button>
          <button onClick={(e) => { e.stopPropagation(); go(1); kickAuto(); }} className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur-md border border-white/25 flex items-center justify-center transition-all shadow-lg" aria-label="Next">
            <ChevronRightIcon className="h-4 w-4 text-white" />
          </button>
        </>
      )}
      {count > 1 && (
        <div className="flex justify-center items-center gap-1.5 pt-3 pb-1">
          {shops.map((_, i) => (
            <button
              key={i}
              onClick={() => { setIdx(i); kickAuto(); }}
              className="h-1.5 rounded-full transition-all duration-300"
              style={{ width: i === idx ? 24 : 6, backgroundColor: i === idx ? 'var(--color-primary-600)' : '#cbd5e1' }}
            />
          ))}
        </div>
      )}
    </div>
  );
};

/* ─── Compact Shop Card ─────────────────────────────────────── */
const CompactShopCard = ({ shop }) => (
  <MotionLink
    whileHover={{ y: -5 }}
    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    className="block bg-white rounded-2xl overflow-hidden border border-secondary-100 shadow-[0_2px_12px_rgba(0,0,0,0.06)] hover:shadow-[0_10px_30px_rgba(0,0,0,0.12)] transition-shadow duration-300 cursor-pointer group"
    to={`/shops/${shop._id}`}
    style={{ width: 200 }}
  >
    <div className="relative h-36 overflow-hidden bg-secondary-100">
      <SmartImage
        src={getImgUrl(shop.images?.[0]?.url)}
        alt={shop.name}
        fallback={PLACEHOLDER}
        background="bg-secondary-100"
        className="absolute inset-0"
        imgClassName="group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
      <DemoBadge item={shop} />
      {shop.distance != null && (
        <span className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm text-secondary-700 text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5 shadow-sm">
          <MapPinIcon className="h-2.5 w-2.5 text-primary-500" />{shop.distance} km
        </span>
      )}
      {shop.rating > 0 && (
        <span className="absolute bottom-2 left-2 bg-black/50 backdrop-blur-sm px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
          <StarSolid className="h-2.5 w-2.5 text-amber-400" />
          <span className="text-white text-[10px] font-bold">{shop.rating.toFixed(1)}</span>
        </span>
      )}
      {shop.isDeliveryAvailable && (
        <span className={`absolute bottom-2 right-2 backdrop-blur-sm text-white text-[9px] font-semibold px-1.5 py-0.5 rounded-full flex items-center gap-0.5 ${
          shop.distance != null && (Number(shop.distance) > Number(shop.deliveryRadius || 25) || Number(shop.distance) > 25)
            ? 'bg-rose-600/90'
            : 'bg-emerald-500/85'
        }`}>
          <FaTruck size={7} /> {shop.distance != null && (Number(shop.distance) > Number(shop.deliveryRadius || 25) || Number(shop.distance) > 25) ? 'No Delivery' : 'Del'}
        </span>
      )}
    </div>
    <div className="p-2.5">
      <h3 className="font-bold text-[13px] text-secondary-900 truncate group-hover:text-primary-600 transition-colors leading-snug">{shop.name}</h3>
      <p className="text-secondary-400 text-[11px] mt-0.5 truncate">{getCategoryLabel(shop.businessCategory)}</p>
      {shop.address?.city && (
        <p className="text-secondary-300 text-[10px] mt-0.5 truncate flex items-center gap-0.5">
          <MapPinIcon className="h-2.5 w-2.5 flex-shrink-0" />{shop.address.city}
        </p>
      )}
    </div>
  </MotionLink>
);

/* ─── Skeleton ───────────────────────────────────────────────── */
// Mirrors CategorySection: icon + title header, "View All" link, a row of shop tiles.
const CategorySectionSkeleton = () => (
  <section aria-hidden="true" className="py-6 border-t border-secondary-100">
    <div className="container-custom">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Skeleton rounded="rounded-xl" className="w-10 h-10" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-2.5 w-20" />
          </div>
        </div>
        <Skeleton className="h-4 w-16" />
      </div>
      <CardRowSkeleton count={4} variant="shops" />
    </div>
  </section>
);

/* ─── Horizontal Shop Row ───────────────────────────────────── */
const HorizontalShopRow = ({ shops, loading = false, navigate }) => {
  const scrollRef = useRef(null);
  const scroll = (dir) => scrollRef.current?.scrollBy({ left: dir * 420, behavior: 'smooth' });

  if (loading) {
    return (
      <CardRowSkeleton count={4} variant="shops" />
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
      <button onClick={() => scroll(-1)} className="hidden md:flex absolute -left-4 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white border border-secondary-200 shadow items-center justify-center opacity-0 group-hover/row:opacity-100 transition-opacity hover:bg-secondary-50" aria-label="Scroll left">
        <ChevronLeftIcon className="h-4 w-4 text-secondary-600" />
      </button>
      <div ref={scrollRef} className="flex gap-3 overflow-x-auto pb-2" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
        {shops.map((shop) => (
          <div key={shop._id} className="flex-shrink-0">
            <CompactShopCard shop={shop} />
          </div>
        ))}
      </div>
      <button onClick={() => scroll(1)} className="hidden md:flex absolute -right-4 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white border border-secondary-200 shadow items-center justify-center opacity-0 group-hover/row:opacity-100 transition-opacity hover:bg-secondary-50" aria-label="Scroll right">
        <ChevronRightIcon className="h-4 w-4 text-secondary-600" />
      </button>
    </div>
  );
};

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
      id={`cat-${group.value}`}
    >
      <div className="container-custom">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${color}`}>
              <Icon size={17} />
            </div>
            <div>
              <h2 className="font-extrabold text-secondary-900 text-[17px] leading-tight">{group.label}</h2>
              <p className="text-[11px] text-secondary-400 mt-0.5">{shops.length} {shops.length === 1 ? 'shop' : 'shops'} nearby</p>
            </div>
          </div>
          <Link to={`/search?categoryGroup=${group.value}`} className="inline-flex items-center gap-1 text-sm text-primary-600 font-semibold hover:text-primary-700 group/link">
            View All<span className="sr-only"> {group.label} shops</span> <ArrowRightIcon className="h-3.5 w-3.5 group-hover/link:translate-x-0.5 transition-transform" />
          </Link>
        </div>
        <HorizontalShopRow shops={shops} navigate={navigate} />
      </div>
    </motion.section>
  );
};

/* ════════════════════════════════════════════════════════════════
   ALL SHOPS PAGE
   ════════════════════════════════════════════════════════════════ */
const AllShops = () => {
  // The radius is shared with the header picker and the other listing pages.
  const { location, getCurrentLocation, radius: searchRadius, setRadius: setSearchRadius } = useLocation();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [allShops, setAllShops]         = useState([]);
  const [loading, setLoading]           = useState(false);
  const [fetchError, setFetchError]     = useState(false);

  useEffect(() => {
    fetchShops();
  }, [location, searchRadius]);

  const fetchShops = async () => {
    try {
      setLoading(true);
      setFetchError(false);
      // Without a user location, list shops platform-wide from a reference point
      // (centre of India) instead of silently limiting results to one city.
      const res = await shopsApi.searchNearbyShops(
        location
          ? { lat: location.lat, lng: location.lng, radius: searchRadius, limit: 80 }
          : { lat: 22.9734, lng: 78.6569, radius: 5000, limit: 80 }
      );
      const shops = res.data.shops || [];
      // Demo samples are always appended, so only real shops decide whether to look further.
      let real = shops.filter((s) => !s.isDemo);
      const demo = shops.filter((s) => s.isDemo);
      // Fewer than 5 real shops in the current radius: auto-expand to 200 km
      if (location && real.length < 5 && searchRadius < 200) {
        try {
          const fallbackRes = await shopsApi.searchNearbyShops({
            lat: location.lat,
            lng: location.lng,
            radius: 200,
            limit: 80,
          });
          const existingIds = new Set(real.map((s) => s._id));
          const wider = (fallbackRes.data?.shops || []).filter((s) => !s.isDemo && !existingIds.has(s._id));
          real = [...real, ...wider];
        } catch {
          // ignore fallback error
        }
      }
      setAllShops([...real, ...demo]);
    } catch {
      setFetchError(true);
      toast.error('Failed to load shops. Please try again.');
      setAllShops([]);
    } finally {
      setLoading(false);
    }
  };

  /* computed */
  const bannerShops = useMemo(
    () => allShops.filter((s) => s.images?.length).slice(0, 8),
    [allShops]
  );

  const categoryGroups = useMemo(
    () => HOMEPAGE_CATEGORY_GROUPS
      .map((g) => ({ ...g, shops: allShops.filter((s) => g.categories.includes(s.businessCategory)).slice(0, 14) }))
      .filter((g) => g.shops.length >= 1),
    [allShops]
  );

  return (
    <>
    <StaticPageSeo path="/shops" />
    <h1 className="sr-only">Shops near you on Buyntra</h1>
    <div className="min-h-screen bg-white">

      {/* ══ NAV BACK ══ */}
      <div className="bg-white border-b border-secondary-100">
        <div className="container-custom">
          <div className="flex items-center gap-3 py-3">
            <Link to="/" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 transition-all">
              ← Home
            </Link>
            <Link to="/services" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-primary-50 hover:text-primary-600 transition-all">
              Services →
            </Link>
            <Link to="/locations" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-primary-50 hover:text-primary-600 transition-all">
              Shops by city →
            </Link>
          </div>
        </div>
      </div>

      {/* ══ BANNER SLIDER ══ */}
      {(bannerShops.length > 0 || loading) && (
        <section className="pt-4 pb-2">
          <div className="container-custom">
            {loading && !bannerShops.length ? (
              <Skeleton rounded="rounded-2xl" className="h-64 sm:h-80 w-full" />
            ) : (
              <div className="rounded-2xl overflow-hidden bg-secondary-900">
                <BannerSlider shops={bannerShops} navigate={navigate} />
              </div>
            )}
          </div>
        </section>
      )}

      {/* ══ LOCATION PROMPT ══ */}
      {!location && (
        <section className="py-10 sm:py-16 container-custom">
          <div className="max-w-sm mx-auto text-center">
            <div className="w-16 h-16 rounded-2xl bg-primary-50 border border-primary-100 flex items-center justify-center mx-auto mb-5">
              <MapPinIcon className="h-8 w-8 text-primary-500" />
            </div>
            <h2 className="text-xl font-extrabold text-secondary-900 mb-2">Discover shops near you</h2>
            <p className="text-secondary-500 text-sm mb-6">Enable location to see real-time shops, categories, and offers around you.</p>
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

      {/* ══ NEAR YOU — CATEGORY PILLS ══ */}
      {location && (
        <section className="py-8 pb-4">
          <div className="container-custom">
            <Reveal>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-semibold uppercase tracking-wider mb-1.5">
                    <MapPinIcon className="h-3.5 w-3.5" /> Shops
                  </span>
                  <h2 className="text-2xl font-extrabold text-secondary-900">Browse by Category</h2>
                  <p className="text-secondary-400 text-sm mt-0.5">Click a category to jump to its section</p>
                </div>
                <RadiusSelector value={searchRadius} onChange={setSearchRadius} />
              </div>
            </Reveal>

            {loading && !categoryGroups.length ? (
              <Reveal delay={0.05}>
                <div className="flex gap-2 overflow-x-hidden pb-1">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Skeleton key={i} rounded="rounded-full" className="flex-shrink-0 h-9 w-28" />
                  ))}
                </div>
              </Reveal>
            ) : categoryGroups.length > 0 ? (
              <Reveal delay={0.05}>
                <div className="flex gap-2 overflow-x-auto pb-2" style={{ scrollbarWidth: 'none' }}>
                  {categoryGroups.map((group) => {
                    const Icon = CATEGORY_ICONS[group.value] || FaStore;
                    const color = CATEGORY_COLORS[group.value] || 'bg-secondary-50 text-secondary-600 border-secondary-100';
                    return (
                      <button
                        key={group.value}
                        onClick={() => {
                          document.getElementById(`cat-${group.value}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-semibold border transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 ${color}`}
                      >
                        <Icon size={13} />
                        {group.label}
                        <span className="ml-0.5 text-[11px] font-medium opacity-60">({group.shops.length})</span>
                      </button>
                    );
                  })}
                </div>
              </Reveal>
            ) : null}
          </div>
        </section>
      )}

      {/* ══ EMPTY / ERROR STATES ══ */}
      {!loading && (fetchError || allShops.length === 0) && (
        <section className="py-10 sm:py-16 container-custom">
          <div className="max-w-sm mx-auto text-center">
            <div className="w-16 h-16 rounded-2xl bg-secondary-50 border border-secondary-100 flex items-center justify-center mx-auto mb-5">
              <BuildingStorefrontIcon className="h-8 w-8 text-secondary-300" />
            </div>
            <h2 className="text-xl font-extrabold text-secondary-900 mb-2">
              {fetchError ? 'Could not load shops' : location ? 'No shops found nearby' : 'No shops available yet'}
            </h2>
            <p className="text-secondary-500 text-sm mb-6">
              {fetchError
                ? 'There was a problem reaching the server. Check your connection and try again.'
                : location
                  ? `No approved shops found within ${searchRadius} km of your location. Try expanding the search radius.`
                  : 'There are no approved shops on Buyntra yet. Please check back soon.'}
            </p>
            <button
              onClick={fetchShops}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white rounded-xl font-semibold text-sm hover:bg-primary-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </section>
      )}

      {/* ══ CATEGORY SECTIONS ══ */}
      {loading && !categoryGroups.length && (
        <SkeletonScreen label="Loading shops">
          <CategorySectionSkeleton />
          <CategorySectionSkeleton />
        </SkeletonScreen>
      )}
      {categoryGroups.map((group) => (
        <CategorySection key={group.value} group={group} shops={group.shops} navigate={navigate} />
      ))}

      {/* ══ CTA — only shown to visitors who are not logged in ══ */}
      {!isAuthenticated && (
        <section className="py-8 sm:py-12 bg-secondary-50 border-t border-secondary-100">
          <div className="container-custom">
            <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-5">
              <Reveal>
                <div className="relative overflow-hidden bg-gradient-to-br from-primary-600 to-primary-700 rounded-2xl p-3.5 sm:p-5 sm:p-8 text-white h-full flex flex-col">
                  <div className="pointer-events-none absolute -top-8 -right-8 w-36 h-36 bg-white/10 rounded-full" />
                  <div className="mb-5 w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
                    <FaBagShopping size={22} />
                  </div>
                  <h3 className="text-xl font-extrabold mb-2">For Customers</h3>
                  <p className="text-primary-100 text-sm leading-relaxed mb-5 flex-1">
                    Discover nearby shops, check real-time stock, and get same-day delivery from your neighbourhood.
                  </p>
                  <Link to="/register" className="inline-flex items-center gap-2 px-6 py-2.5 bg-white text-primary-700 rounded-xl font-bold text-sm hover:bg-primary-50 transition-colors w-fit">
                    Start Shopping <ArrowRightIcon className="h-4 w-4" />
                  </Link>
                </div>
              </Reveal>
              <Reveal delay={0.06}>
                <div className="bg-secondary-900 rounded-2xl p-3.5 sm:p-5 sm:p-8 text-white h-full flex flex-col">
                  <div className="mb-5 w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center">
                    <FaStore size={22} />
                  </div>
                  <h3 className="text-xl font-extrabold mb-2">For Shop Owners</h3>
                  <p className="text-secondary-300 text-sm leading-relaxed mb-5 flex-1">
                    Put your shop on the digital map and reach customers around the corner — no tech skills needed.
                  </p>
                  <Link to="/register?role=shop_owner" className="inline-flex items-center gap-2 px-6 py-2.5 bg-white text-secondary-900 rounded-xl font-bold text-sm hover:bg-secondary-100 transition-colors w-fit">
                    Register Your Shop <ArrowRightIcon className="h-4 w-4" />
                  </Link>
                </div>
              </Reveal>
            </div>
          </div>
        </section>
      )}

    </div>
    </>
  );
};

export default AllShops;
