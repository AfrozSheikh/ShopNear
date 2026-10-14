import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import DemoBadge from '../../components/demo/DemoBadge';
import SmartImage from '../../components/ui/SmartImage';
import { StaticPageSeo } from '../../components/seo/Seo';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import {
  MapPinIcon,
  ArrowRightIcon,
  WrenchScrewdriverIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  MagnifyingGlassIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
import {
  FaScissors, FaWrench, FaShirt, FaBolt, FaDroplet, FaBroom,
  FaBook, FaHeartPulse, FaDumbbell, FaCamera, FaScrewdriverWrench,
  FaTruck, FaStore, FaBagShopping, FaLocationDot
} from 'react-icons/fa6';
import { useLocation } from '../../context/LocationContext';
import { useAuth } from '../../context/AuthContext';
import { servicesApi } from '../../api/services';
import { shopsApi } from '../../api/shops';
import RadiusSelector from '../../components/RadiusSelector';
import { Skeleton, SkeletonScreen, CardRowSkeleton } from '../../components/ui/Skeleton';
import toast from 'react-hot-toast';

/* ─── Constants ─────────────────────────────────────────────── */
// A real <a href> so crawlers (and middle-click) can follow cards.
const MotionLink = motion.create(Link);

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3000';
const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" fill="#e2e8f0"><rect width="800" height="600"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="28" fill="#94a3b8">No Image</text></svg>'
);

const SVC_META = {
  salon:       { Icon: FaScissors,         bg: '#fdf4ff', text: '#a21caf', label: 'Salon', bgBadge: 'bg-fuchsia-50 text-fuchsia-600 border-fuchsia-100' },
  repair:      { Icon: FaWrench,           bg: '#fffbeb', text: '#b45309', label: 'Repair', bgBadge: 'bg-amber-50 text-amber-600 border-amber-100' },
  tailoring:   { Icon: FaShirt,            bg: '#faf5ff', text: '#7e22ce', label: 'Tailoring', bgBadge: 'bg-purple-50 text-purple-600 border-purple-100' },
  electrical:  { Icon: FaBolt,             bg: '#fefce8', text: '#854d0e', label: 'Electrical', bgBadge: 'bg-yellow-50 text-yellow-600 border-yellow-100' },
  plumbing:    { Icon: FaDroplet,          bg: '#fff7ed', text: '#c2410c', label: 'Plumbing', bgBadge: 'bg-orange-50 text-orange-600 border-orange-100' },
  cleaning:    { Icon: FaBroom,            bg: '#f0fdfa', text: '#0f766e', label: 'Cleaning', bgBadge: 'bg-teal-50 text-teal-600 border-teal-100' },
  tutoring:    { Icon: FaBook,             bg: '#fff7ed', text: '#c2410c', label: 'Tutoring', bgBadge: 'bg-indigo-50 text-indigo-600 border-indigo-100' },
  healthcare:  { Icon: FaHeartPulse,       bg: '#fff1f2', text: '#be123c', label: 'Healthcare', bgBadge: 'bg-rose-50 text-rose-600 border-rose-100' },
  fitness:     { Icon: FaDumbbell,         bg: '#fff7ed', text: '#c2410c', label: 'Fitness', bgBadge: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
  photography: { Icon: FaCamera,           bg: '#ecfdf5', text: '#047857', label: 'Photography', bgBadge: 'bg-teal-50 text-teal-600 border-teal-100' },
  other:       { Icon: FaScrewdriverWrench, bg: '#f8fafc', text: '#475569', label: 'Other', bgBadge: 'bg-secondary-50 text-secondary-600 border-secondary-100' },
};

const CAT_PILLS = [
  { value: 'salon', label: 'Salon', Icon: FaScissors, bg: 'bg-fuchsia-50 text-fuchsia-600 border-fuchsia-100', text: '#a21caf' },
  { value: 'repair', label: 'Repairs', Icon: FaWrench, bg: 'bg-amber-50 text-amber-600 border-amber-100', text: '#b45309' },
  { value: 'tailoring', label: 'Tailoring', Icon: FaShirt, bg: 'bg-purple-50 text-purple-600 border-purple-100', text: '#7e22ce' },
  { value: 'electrical', label: 'Electrical', Icon: FaBolt, bg: 'bg-yellow-50 text-yellow-600 border-yellow-100', text: '#854d0e' },
  { value: 'plumbing', label: 'Plumbing', Icon: FaDroplet, bg: 'bg-orange-50 text-orange-600 border-orange-100', text: '#ea580c' },
  { value: 'cleaning', label: 'Cleaning', Icon: FaBroom, bg: 'bg-teal-50 text-teal-600 border-teal-100', text: '#0f766e' },
  { value: 'tutoring', label: 'Tutoring', Icon: FaBook, bg: 'bg-indigo-50 text-indigo-600 border-indigo-100', text: '#c2410c' },
  { value: 'healthcare', label: 'Healthcare', Icon: FaHeartPulse, bg: 'bg-rose-50 text-rose-600 border-rose-100', text: '#be123c' },
  { value: 'fitness', label: 'Fitness', Icon: FaDumbbell, bg: 'bg-emerald-50 text-emerald-600 border-emerald-100', text: '#c2410c' },
];

/* ─── Helpers ───────────────────────────────────────────────── */
const getImgUrl = (url) => {
  if (!url) return PLACEHOLDER;
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

const haversine = (lat1, lng1, lat2, lng2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
};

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
const BannerSlider = ({ services, navigate }) => {
  const [idx, setIdx]     = useState(0);
  const [paused, setPaused] = useState(false);
  const [dragX, setDragX]   = useState(null);
  const autoRef             = useRef(null);
  const count               = services.length;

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
  const activeService = services[safeIdx];
  const meta = SVC_META[activeService.categoryDetails?.icon || activeService.category] || SVC_META.other;
  const ep = activeService.discountPrice && activeService.discountPrice < activeService.basePrice
    ? activeService.discountPrice : activeService.basePrice;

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
            key={safeIdx}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="absolute inset-0 scale-110"
            style={{
              backgroundImage: `url(${getImgUrl(activeService?.images?.[0]?.url)})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center 25%',
              filter: 'blur(28px) brightness(0.45) saturate(1.4)',
            }}
          />
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/40" />
      </div>

      <div className="relative h-60 sm:h-80 md:h-96 py-4" style={{ perspective: '1300px' }}>
        {services.map((service, i) => {
          const o = offset(i);
          if (Math.abs(o) > 2) return null;
          const isActive = o === 0;
          const props    = cardProps(o);
          const sMeta = SVC_META[service.categoryDetails?.icon || service.category] || SVC_META.other;
          const sEp = service.discountPrice && service.discountPrice < service.basePrice
            ? service.discountPrice : service.basePrice;
          
          return (
            <motion.div
              key={service._id}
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
                if (isActive) navigate(`/services/${service._id}`);
                else { go(o > 0 ? 1 : -1); kickAuto(); }
              }}
            >
              <div
                className="w-full h-full rounded-2xl md:rounded-3xl overflow-hidden bg-secondary-900"
                style={{ boxShadow: isActive ? '0 32px 80px rgba(0,0,0,0.55), 0 8px 20px rgba(0,0,0,0.3)' : '0 8px 24px rgba(0,0,0,0.2)' }}
              >
                {service.images?.[0]?.url ? (
                  <SmartImage
                    src={getImgUrl(service.images[0].url)}
                    alt={service.name}
                    fallback={PLACEHOLDER}
                    background="bg-secondary-900"
                    fit="cover"
                    className="h-full w-full"
                    style={{ objectPosition: 'center 25%' }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-secondary-950" style={{ color: sMeta.text }}>
                    <sMeta.Icon size={70} style={{ opacity: 0.3 }} />
                  </div>
                )}
                
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                <AnimatePresence>
                  {isActive && (
                    <motion.div
                      key={`info-${service._id}`}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      transition={{ duration: 0.35, delay: 0.12 }}
                      className="absolute inset-x-0 bottom-0 p-4 md:p-6 flex items-end justify-between gap-3"
                    >
                      <div className="flex-1 min-w-0">
                        <span className="inline-block bg-white/15 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full mb-2 border border-white/20 uppercase tracking-wide">
                          {sMeta.label}
                        </span>
                        <DemoBadge item={service} className="inline-block ml-2 mb-2 align-middle" />
                        <h2 className="text-white font-extrabold text-lg md:text-2xl leading-tight drop-shadow-sm truncate">{service.name}</h2>
                        <p className="text-white/70 text-xs flex items-center gap-1 mt-1.5">
                          <MapPinIcon className="h-3 w-3 flex-shrink-0" />
                          <span className="truncate">
                            {service.shop?.name || service.shop?.address?.city || 'Local Area'}
                            {service.distance != null ? ` · ${service.distance} km` : ''}
                          </span>
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2 flex-shrink-0">
                        <span className="text-white font-black text-base md:text-xl">{service.items?.length > 1 && <span className="text-xs font-semibold">from </span>}₹{sEp?.toLocaleString('en-IN')}</span>
                        {service.rating > 0 && (
                          <div className="flex items-center gap-1 bg-black/55 backdrop-blur-md px-2.5 py-1.5 rounded-full shadow">
                            <StarSolid className="h-3.5 w-3.5 text-amber-400" />
                            <span className="text-white font-bold text-sm">{service.rating.toFixed(1)}</span>
                          </div>
                        )}
                        <span className="flex items-center gap-1 bg-primary-500/85 backdrop-blur-md text-white text-[10px] font-semibold px-2 py-1 rounded-full">
                          <ClockIcon size={10} /> {service.durationMinutes}m
                        </span>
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
          {services.map((_, i) => (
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

/* ─── Compact Service Card ──────────────────────────────────── */
const CompactServiceCard = ({ service }) => {
  const meta = SVC_META[service.categoryDetails?.icon || service.category] || SVC_META.other;
  const ep = service.discountPrice && service.discountPrice < service.basePrice
    ? service.discountPrice : service.basePrice;
  const discount = service.discountPrice && service.discountPrice < service.basePrice
    ? Math.round(((service.basePrice - service.discountPrice) / service.basePrice) * 100) : 0;

  return (
    <MotionLink
      whileHover={{ y: -5 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="bg-white rounded-2xl overflow-hidden border border-secondary-100 shadow-[0_2px_12px_rgba(0,0,0,0.06)] hover:shadow-[0_10px_30px_rgba(0,0,0,0.12)] transition-shadow duration-300 cursor-pointer group flex flex-col"
      to={`/services/${service._id}`}
      style={{ width: 200 }}
    >
      <div className="relative h-36 overflow-hidden bg-secondary-50 flex-shrink-0" style={{ backgroundColor: meta.bg }}>
        {service.images?.[0]?.url ? (
          <SmartImage
            src={getImgUrl(service.images[0].url)}
            alt={service.name}
            fallback={PLACEHOLDER}
            background="bg-transparent"
            className="absolute inset-0"
            imgClassName="group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center" style={{ color: meta.text, opacity: 0.35 }}>
            <meta.Icon size={44} />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        
        <DemoBadge item={service} className="absolute top-2 left-2" />
        {/* Distance */}
        {service.distance != null && (
          <span className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm text-secondary-700 text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5 shadow-sm">
            <MapPinIcon className="h-2.5 w-2.5 text-primary-500" />{service.distance} km
          </span>
        )}

        {/* Rating */}
        {service.rating > 0 && (
          <span className="absolute bottom-2 left-2 bg-black/50 backdrop-blur-sm px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
            <StarSolid className="h-2.5 w-2.5 text-amber-400" />
            <span className="text-white text-[10px] font-bold">{service.rating.toFixed(1)}</span>
          </span>
        )}

        {/* Duration */}
        <span className="absolute bottom-2 right-2 bg-black/55 backdrop-blur-sm text-white text-[9px] font-semibold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
          <ClockIcon className="h-3 w-3 text-primary-400" /> {service.durationMinutes}m
        </span>
      </div>

      <div className="p-2.5 flex flex-col flex-1 gap-1">
        <span className="text-[9px] font-black uppercase tracking-wider block" style={{ color: meta.text }}>
          {meta.label}
        </span>
        <h3 className="font-bold text-[13px] text-secondary-900 truncate group-hover:text-primary-600 transition-colors leading-snug">
          {service.name}
        </h3>
        
        {service.shop?.name ? (
          <p className="text-secondary-400 text-[10.5px] truncate flex items-center gap-0.5 font-semibold">
            {service.shop.name}
          </p>
        ) : service.owner?.fullName ? (
          <p className="text-secondary-400 text-[10.5px] truncate flex items-center gap-0.5 font-semibold">
            {service.owner.fullName}
          </p>
        ) : null}

        <div className="flex items-baseline gap-1 mt-auto pt-1.5 border-t border-secondary-50">
          <span className="text-secondary-950 font-black text-xs">{service.items?.length > 1 && "from "}₹{ep?.toLocaleString('en-IN')}</span>
          {discount > 0 && (
            <span className="text-secondary-400 text-[10px] line-through">₹{service.basePrice?.toLocaleString('en-IN')}</span>
          )}
        </div>
      </div>
    </MotionLink>
  );
};

/* ─── Skeleton ──────────────────────────────────────────────── */
// The compact service tiles share the 200px shop-tile shape, so the shop tile
// skeleton is reused for the row. Mirrors CategorySection below.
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

/* ─── Horizontal Service Row ────────────────────────────────── */
const HorizontalServiceRow = ({ services, loading = false, navigate }) => {
  const scrollRef = useRef(null);
  const scroll = (dir) => scrollRef.current?.scrollBy({ left: dir * 420, behavior: 'smooth' });

  if (loading) {
    return (
      <CardRowSkeleton count={4} variant="shops" />
    );
  }

  if (!services.length) {
    return (
      <div className="py-8 text-center rounded-2xl bg-secondary-50 border border-secondary-100">
        <WrenchScrewdriverIcon className="h-8 w-8 text-secondary-300 mx-auto mb-2" />
        <p className="text-secondary-500 text-sm font-medium">No services found nearby</p>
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
        {services.map((service) => (
          <div key={service._id} className="flex-shrink-0">
            <CompactServiceCard service={service} />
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
const CategorySection = ({ group, services, navigate, showViewAll = true }) => {
  const Icon   = group.Icon;
  const color  = group.bg;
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
              <p className="text-[11px] text-secondary-400 mt-0.5">{services.length} {services.length === 1 ? 'service' : 'services'} nearby</p>
            </div>
          </div>
          {showViewAll && (
            <Link to={`/services?category=${encodeURIComponent(group.value)}`} className="inline-flex items-center gap-1 text-sm text-primary-600 font-semibold hover:text-primary-700 group/link">
              View All<span className="sr-only"> {group.label} services</span> <ArrowRightIcon className="h-3.5 w-3.5 group-hover/link:translate-x-0.5 transition-transform" />
            </Link>
          )}
        </div>
        <HorizontalServiceRow services={services} navigate={navigate} />
      </div>
    </motion.section>
  );
};

/* ════════════════════════════════════════════════════════════════
   ALL SERVICES PAGE
   ════════════════════════════════════════════════════════════════ */
const AllServices = () => {
  // The radius is shared with the header picker and the other listing pages.
  const { location, getCurrentLocation, radius: searchRadius, setRadius: setSearchRadius } = useLocation();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  // The chosen category lives in the URL (?category=salon) so it can be linked.
  const activeCategory = searchParams.get('category') || '';

  const selectCategory = (value) => {
    const next = new URLSearchParams(searchParams);
    if (value && value !== activeCategory) next.set('category', value);
    else next.delete('category');
    setSearchParams(next, { replace: true });
  };

  const [allServices, setAllServices] = useState([]);
  const [nearbyShops, setNearbyShops] = useState([]);
  const [loading, setLoading]         = useState(false);
  const [fetchError, setFetchError]   = useState(false);
  const [search, setSearch]           = useState('');
  const [searchInput, setSearchInput] = useState('');

  const fetchServices = async () => {
    try {
      setLoading(true);
      setFetchError(false);
      const res = await servicesApi.getAllServices({
        limit: 100,
        isActive: true,
      });
      setAllServices(res.data?.services || []);
    } catch {
      setFetchError(true);
      toast.error('Failed to load services. Please try again.');
      setAllServices([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, [location]);

  // Fetch nearby shops coordinates when user sets location/radius
  useEffect(() => {
    if (location) {
      shopsApi.searchNearbyShops({
        lat: location.lat,
        lng: location.lng,
        radius: searchRadius,
        limit: 100,
      })
      .then((res) => {
        setNearbyShops(res.data?.shops || []);
      })
      .catch(() => {});
    }
  }, [location, searchRadius]);

  const handleSearch = (e) => {
    e.preventDefault();
    setSearch(searchInput);
  };

  // Construct coordinates lookup map
  const shopLocationMap = useMemo(() => {
    const map = new Map();
    nearbyShops.forEach((shop) => {
      if (shop.location?.coordinates?.length === 2) {
        map.set(shop._id, { lng: shop.location.coordinates[0], lat: shop.location.coordinates[1] });
      }
    });
    return map;
  }, [nearbyShops]);

  const getServiceCoordinates = useCallback((s) => {
    if (s.location?.coordinates?.length === 2) {
      return { lng: s.location.coordinates[0], lat: s.location.coordinates[1] };
    }
    const shopId = s.shop?._id || s.shop;
    if (shopId && shopLocationMap.has(shopId)) {
      return shopLocationMap.get(shopId);
    }
    return null;
  }, [shopLocationMap]);

  /* client-side distance calculations and filtering */
  const servicesWithDistance = useMemo(() => {
    if (!location) return allServices;
    return allServices.map((s) => {
      const coords = getServiceCoordinates(s);
      if (!coords) return { ...s, distance: null };
      const dist = haversine(location.lat, location.lng, coords.lat, coords.lng);
      return { ...s, distance: dist };
    });
  }, [allServices, location, getServiceCoordinates]);

  const searchedServices = useMemo(() => {
    if (!search.trim()) return servicesWithDistance;
    const q = search.toLowerCase();
    return servicesWithDistance.filter(
      (s) =>
        (s.name?.toLowerCase() || '').includes(q) ||
        (s.description?.toLowerCase() || '').includes(q) ||
        (s.category?.toLowerCase() || '').includes(q)
    );
  }, [servicesWithDistance, search]);

  const filteredServices = useMemo(() => {
    if (!location) return searchedServices;
    const local = searchedServices.filter((s) => {
      if (s.distance != null) {
        return s.distance <= searchRadius;
      }
      return true;
    });
    // If fewer than 5 services found in current radius, auto-expand up to 200 km
    if (local.length < 5 && searchRadius < 200) {
      return searchedServices.filter((s) => {
        if (s.distance != null) {
          return s.distance <= 200;
        }
        return true;
      });
    }
    return local;
  }, [searchedServices, location, searchRadius]);

  const categoryGroups = useMemo(() => {
    const inPill = (s, value) => s.category === value || s.categoryDetails?.slug === value;
    const groups = CAT_PILLS.map((pill) => ({
      ...pill,
      services: filteredServices.filter((s) => inPill(s, pill.value)),
    }));
    // Real services whose category isn't one of the styled pills still get listed.
    const ungrouped = filteredServices.filter((s) => !CAT_PILLS.some((p) => inPill(s, p.value)));
    if (ungrouped.length) {
      const other = SVC_META.other;
      groups.push({
        value: 'other',
        label: 'Other Services',
        Icon: other.Icon,
        bg: other.bgBadge,
        text: other.text,
        services: ungrouped,
      });
    }
    return groups.filter((g) => g.services.length >= 1);
  }, [filteredServices]);

  // With a category chosen, only that category is shown, in full.
  const visibleGroups = useMemo(
    () => (activeCategory
      ? categoryGroups.filter((g) => g.value === activeCategory)
      : categoryGroups.map((g) => ({ ...g, services: g.services.slice(0, 14) }))),
    [categoryGroups, activeCategory]
  );

  const bannerServices = useMemo(
    () => visibleGroups.flatMap((g) => g.services).filter((s) => s.images?.length > 0).slice(0, 8),
    [visibleGroups]
  );
  const activeCategoryLabel = CAT_PILLS.find((p) => p.value === activeCategory)?.label
    || (activeCategory === 'other' ? 'Other Services' : activeCategory.replace(/[_-]+/g, ' '));

  return (
    <>
    <StaticPageSeo path="/services" />
    <h1 className="sr-only">Local services near you on Buyntra</h1>
    <div className="min-h-screen bg-white">
      
      {/* ══ NAV BACK ══ */}
      <div className="bg-white border-b border-secondary-100">
        <div className="container-custom">
          <div className="flex items-center gap-3 py-3">
            <Link to="/" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 transition-all">
              ← Home
            </Link>
            <Link to="/shops" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-primary-50 hover:text-primary-600 transition-all">
              Shops →
            </Link>
          </div>
        </div>
      </div>

      {/* ══ BANNER SLIDER ══ */}
      {(bannerServices.length > 0 || loading) && (
        <section className="pt-4 pb-2">
          <div className="container-custom">
            {loading && !bannerServices.length ? (
              <Skeleton rounded="rounded-2xl" className="h-64 sm:h-80 w-full" />
            ) : (
              <div className="rounded-2xl overflow-hidden bg-secondary-900">
                <BannerSlider services={bannerServices} navigate={navigate} />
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
            <h2 className="text-xl font-extrabold text-secondary-900 mb-2">Discover services near you</h2>
            <p className="text-secondary-500 text-sm mb-6">Enable location to see professional service providers, categories, and slots around you.</p>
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

      {/* ══ NEAR YOU — CATEGORY PILLS & SEARCH ══ */}
      {location && (
        <section className="py-8 pb-4">
          <div className="container-custom">
            <Reveal>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-semibold uppercase tracking-wider mb-1.5">
                    <WrenchScrewdriverIcon className="h-3.5 w-3.5" /> Services
                  </span>
                  <h2 className="text-2xl font-extrabold text-secondary-900">Browse Services by Category</h2>
                  <p className="text-secondary-400 text-sm mt-0.5">Pick a category to see only its services, or search for specific items</p>
                </div>
                
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  {/* Local Search Input */}
                  <form onSubmit={handleSearch} className="relative">
                    <input
                      type="text"
                      placeholder="Search services..."
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      className="w-full sm:w-60 bg-secondary-50 border border-secondary-200 rounded-xl pl-9 pr-4 py-2 text-sm placeholder:text-secondary-450 focus:outline-none focus:ring-2 focus:ring-primary-400 focus:bg-white transition-all shadow-inner"
                    />
                    <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-secondary-400" />
                  </form>
                  <RadiusSelector value={searchRadius} onChange={setSearchRadius} />
                </div>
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
                  <button
                    onClick={() => selectCategory('')}
                    aria-pressed={!activeCategory}
                    className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-semibold border transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 ${
                      !activeCategory ? 'bg-secondary-900 text-white border-secondary-900' : 'bg-white text-secondary-700 border-secondary-200'
                    }`}
                  >
                    All
                  </button>
                  {categoryGroups.map((group) => {
                    const Icon = group.Icon;
                    const color = group.bg;
                    const isActive = group.value === activeCategory;
                    return (
                      <button
                        key={group.value}
                        onClick={() => selectCategory(group.value)}
                        aria-pressed={isActive}
                        className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-semibold border transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 ${color} ${
                          isActive ? 'ring-2 ring-offset-1 ring-primary-500' : ''
                        }`}
                      >
                        <Icon size={13} />
                        {group.label}
                        <span className="ml-0.5 text-[11px] font-medium opacity-60">({group.services.length})</span>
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
      {!loading && (fetchError || filteredServices.length === 0) && (
        <section className="py-10 sm:py-16 container-custom">
          <div className="max-w-sm mx-auto text-center">
            <div className="w-16 h-16 rounded-2xl bg-secondary-50 border border-secondary-100 flex items-center justify-center mx-auto mb-5">
              <WrenchScrewdriverIcon className="h-8 w-8 text-secondary-300" />
            </div>
            <h2 className="text-xl font-extrabold text-secondary-900 mb-2">
              {fetchError ? 'Could not load services' : location ? 'No services found nearby' : 'No services available yet'}
            </h2>
            <p className="text-secondary-500 text-sm mb-6">
              {fetchError
                ? 'There was a problem reaching the server. Check your connection and try again.'
                : location
                  ? `No services found within ${searchRadius} km of your location. Try expanding the search radius or clearing search.`
                  : 'No services match right now. Please check back soon.'}
            </p>
            {search && (
              <button
                onClick={() => { setSearch(''); setSearchInput(''); }}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-secondary-900 text-white rounded-xl font-semibold text-sm hover:bg-secondary-800 transition-colors mr-3"
              >
                Clear Search
              </button>
            )}
            <button
              onClick={fetchServices}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white rounded-xl font-semibold text-sm hover:bg-primary-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </section>
      )}

      {/* ══ CATEGORY SECTIONS ══ */}
      {!loading && activeCategory && filteredServices.length > 0 && visibleGroups.length === 0 && (
        <section className="py-10 container-custom">
          <div className="max-w-sm mx-auto text-center">
            <h2 className="text-xl font-extrabold text-secondary-900 mb-2">No {activeCategoryLabel} services found</h2>
            <p className="text-secondary-500 text-sm mb-6">
              {location ? `Nothing in this category within ${searchRadius} km.` : 'Nothing in this category right now.'}
            </p>
            <button
              onClick={() => selectCategory('')}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white rounded-xl font-semibold text-sm hover:bg-primary-700 transition-colors"
            >
              Show all categories
            </button>
          </div>
        </section>
      )}
      <div className="pb-16">
        {loading && !categoryGroups.length && (
          <SkeletonScreen label="Loading services">
            <CategorySectionSkeleton />
            <CategorySectionSkeleton />
          </SkeletonScreen>
        )}
        {visibleGroups.map((group) => (
          <CategorySection
            key={group.value}
            group={group}
            services={group.services}
            navigate={navigate}
            showViewAll={!activeCategory}
          />
        ))}
      </div>

      {/* ══ CTA ══ */}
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
                    Book nearby professional salons, plumbing, cleaning, or electrical services and choose convenient time slots.
                  </p>
                  <Link to="/register" className="inline-flex items-center gap-2 px-6 py-2.5 bg-white text-primary-700 rounded-xl font-bold text-sm hover:bg-primary-50 transition-colors w-fit">
                    Start Booking <ArrowRightIcon className="h-4 w-4" />
                  </Link>
                </div>
              </Reveal>
              <Reveal delay={0.06}>
                <div className="bg-secondary-900 rounded-2xl p-3.5 sm:p-5 sm:p-8 text-white h-full flex flex-col">
                  <div className="pointer-events-none absolute -top-8 -right-8 w-36 h-36 bg-white/5 rounded-full" />
                  <div className="mb-5 w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center">
                    <FaStore size={22} />
                  </div>
                  <h3 className="text-xl font-extrabold mb-2">For Service Providers</h3>
                  <p className="text-secondary-300 text-sm leading-relaxed mb-5 flex-1">
                    Offer salon, repair, tutoring, or other services and automate your appointment schedule directly through our calendar panel.
                  </p>
                  <Link to="/register?role=shop_owner" className="inline-flex items-center gap-2 px-6 py-2.5 bg-white text-secondary-900 rounded-xl font-bold text-sm hover:bg-secondary-100 transition-colors w-fit">
                    Register as Partner <ArrowRightIcon className="h-4 w-4" />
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

export default AllServices;
