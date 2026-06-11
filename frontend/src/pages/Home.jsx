import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import {
  MapPinIcon, ArrowRightIcon, BuildingStorefrontIcon,
  MagnifyingGlassIcon, WrenchScrewdriverIcon, ClockIcon,
  ChevronLeftIcon, ChevronRightIcon, CheckBadgeIcon,
  ShoppingCartIcon, CubeTransparentIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
import {
  FaCartShopping, FaMicrochip, FaShirt, FaHeartPulse, FaBaby,
  FaUtensils, FaScissors, FaBookOpen, FaHammer, FaStore,
  FaLocationDot, FaTruck, FaBagShopping,
  FaWrench, FaBolt, FaDroplet, FaBroom, FaBook, FaDumbbell,
  FaCamera, FaScrewdriverWrench,
} from 'react-icons/fa6';
import { useLocation } from '../context/LocationContext';
import { useAuth } from '../context/AuthContext';
import { shopsApi } from '../api/shops';
import { servicesApi } from '../api/services';
import { productsApi } from '../api/products';
import { useCart } from '../context/CartContext';
import toast from 'react-hot-toast';
import { BUSINESS_CATEGORIES, HOMEPAGE_CATEGORY_GROUPS } from '../utils/constants';
import { publicCatalogApi } from '../api/publicCatalog';

/* ─── Helpers ───────────────────────────────────────────────────── */
const API_BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3000';
const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" fill="%23e2e8f0"><rect width="800" height="600"/></svg>'
);
const getImgUrl = (url) => {
  if (!url) return PLACEHOLDER;
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};
const getCategoryLabel = (cat) =>
  BUSINESS_CATEGORIES.find((c) => c.value === cat)?.label || cat || '';

/* ─── Hero slide data ───────────────────────────────────────────── */
const HERO_SLIDES = [
  {
    id: 'shops',
    badge: 'Partner Shops',
    titleLine1: 'Everything You Need,',
    titleLine2: 'Near You',
    subtitle: 'Groceries, electronics, fashion and more — from shops right around the corner.',
    cta: 'Explore All Shops',
    link: '/shops',
    stats: ['500+ Shops', '10 Categories', 'Same-day Delivery'],
    bg1: '#1e1e1e',
    bg2: '#2e2e2e',
    glow1: '#f97316',
    glow2: '#ea580c',
    accent: '#f97316',
    btnFrom: '#f97316',
    btnTo: '#c2410c',
    icons: [
      { Icon: FaCartShopping, color: '#34d399', label: 'Essentials' },
      { Icon: FaMicrochip,    color: '#60a5fa', label: 'Electronics' },
      { Icon: FaShirt,        color: '#c084fc', label: 'Fashion' },
      { Icon: FaUtensils,     color: '#fb923c', label: 'Food' },
      { Icon: FaHeartPulse,   color: '#f87171', label: 'Health' },
      { Icon: FaBaby,         color: '#fbbf24', label: 'Baby & Kids' },
      { Icon: FaScissors,     color: '#e879f9', label: 'Beauty' },
      { Icon: FaHammer,       color: '#94a3b8', label: 'Hardware' },
      { Icon: FaBookOpen,     color: '#818cf8', label: 'Books' },
    ],
  },
  {
    id: 'services',
    badge: 'Professional Services',
    titleLine1: 'Trusted Pros,',
    titleLine2: 'Ready to Book',
    subtitle: 'Salon, repairs, plumbing, tutoring and more — book skilled professionals instantly.',
    cta: 'Explore All Services',
    link: '/services',
    stats: ['50+ Service Types', '100+ Providers', 'Instant Booking'],
    bg1: '#1a1a1a',
    bg2: '#252525',
    glow1: '#fb923c',
    glow2: '#f97316',
    accent: '#fb923c',
    btnFrom: '#f97316',
    btnTo: '#c2410c',
    icons: [
      { Icon: FaScissors,         color: '#e879f9', label: 'Salon' },
      { Icon: FaWrench,           color: '#fbbf24', label: 'Repair' },
      { Icon: FaShirt,            color: '#c084fc', label: 'Tailoring' },
      { Icon: FaBolt,             color: '#facc15', label: 'Electrical' },
      { Icon: FaDroplet,          color: '#60a5fa', label: 'Plumbing' },
      { Icon: FaBroom,            color: '#34d399', label: 'Cleaning' },
      { Icon: FaBook,             color: '#818cf8', label: 'Tutoring' },
      { Icon: FaHeartPulse,       color: '#f87171', label: 'Healthcare' },
      { Icon: FaDumbbell,         color: '#fb923c', label: 'Fitness' },
    ],
  },
];

/* ─── Category gradient map (inline styles) ─────────────────────── */
const CAT_GRADIENTS = {
  essentials:         ['#34d399', '#059669'],
  electronics_mobile: ['#38bdf8', '#2563eb'],
  fashion_lifestyle:  ['#f472b6', '#db2777'],
  health_wellness:    ['#2dd4bf', '#0891b2'],
  baby_kids:          ['#fbbf24', '#f97316'],
  food_drink:         ['#fb923c', '#ef4444'],
  beauty_salon:       ['#e879f9', '#9333ea'],
  books_stationery:   ['#818cf8', '#7c3aed'],
  home_hardware:      ['#94a3b8', '#475569'],
  speciality:         ['#a3e635', '#16a34a'],
};
const CAT_ICONS = {
  essentials: FaCartShopping, electronics_mobile: FaMicrochip,
  fashion_lifestyle: FaShirt, health_wellness: FaHeartPulse,
  baby_kids: FaBaby, food_drink: FaUtensils, beauty_salon: FaScissors,
  books_stationery: FaBookOpen, home_hardware: FaHammer, speciality: FaStore,
};

/* ─── Service meta ──────────────────────────────────────────────── */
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

/* ─── Product Category List ─────────────────────────────────────── */
const PRODUCT_CAT_LIST = [
  { value: 'grocery', label: 'Grocery', Icon: FaCartShopping, color: 'text-emerald-500 bg-emerald-50 border-emerald-100 hover:bg-emerald-100' },
  { value: 'electronics', label: 'Electronics', Icon: FaMicrochip, color: 'text-blue-500 bg-blue-50 border-blue-100 hover:bg-blue-100' },
  { value: 'fashion', label: 'Fashion', Icon: FaShirt, color: 'text-purple-500 bg-purple-50 border-purple-100 hover:bg-purple-100' },
  { value: 'pharmacy', label: 'Pharmacy', Icon: FaHeartPulse, color: 'text-rose-500 bg-rose-50 border-rose-100 hover:bg-rose-100' },
  { value: 'restaurant', label: 'Food', Icon: FaUtensils, color: 'text-orange-500 bg-orange-50 border-orange-100 hover:bg-orange-100' },
  { value: 'bakery', label: 'Bakery', Icon: FaBaby, color: 'text-pink-500 bg-pink-50 border-pink-100 hover:bg-pink-100' },
  { value: 'hardware', label: 'Hardware', Icon: FaHammer, color: 'text-slate-500 bg-slate-50 border-slate-100 hover:bg-slate-100' },
  { value: 'stationery', label: 'Stationery', Icon: FaBookOpen, color: 'text-indigo-500 bg-indigo-50 border-indigo-100 hover:bg-indigo-100' },
];

const getCategoryStyles = (name = '') => {
  const lowerName = name.toLowerCase();
  
  if (lowerName.includes('groc') || lowerName.includes('kirana') || lowerName.includes('food') || lowerName.includes('dairy') || lowerName.includes('vegetable') || lowerName.includes('fruit') || lowerName.includes('meat') || lowerName.includes('seafood')) {
    return {
      Icon: FaCartShopping,
      color: 'text-emerald-500 bg-emerald-50 border-emerald-100 hover:bg-emerald-100'
    };
  }
  if (lowerName.includes('elect') || lowerName.includes('mobile') || lowerName.includes('access') || lowerName.includes('phone') || lowerName.includes('computer')) {
    return {
      Icon: FaMicrochip,
      color: 'text-blue-500 bg-blue-50 border-blue-100 hover:bg-blue-100'
    };
  }
  if (lowerName.includes('fashion') || lowerName.includes('cloth') || lowerName.includes('wear') || lowerName.includes('textile') || lowerName.includes('shoe') || lowerName.includes('footwear') || lowerName.includes('jewel')) {
    return {
      Icon: FaShirt,
      color: 'text-purple-500 bg-purple-50 border-purple-100 hover:bg-purple-100'
    };
  }
  if (lowerName.includes('pharm') || lowerName.includes('med') || lowerName.includes('health') || lowerName.includes('wellness') || lowerName.includes('ayur')) {
    return {
      Icon: FaHeartPulse,
      color: 'text-rose-500 bg-rose-50 border-rose-100 hover:bg-rose-100'
    };
  }
  if (lowerName.includes('rest') || lowerName.includes('bakery') || lowerName.includes('sweet') || lowerName.includes('dhaba') || lowerName.includes('cafe')) {
    return {
      Icon: FaUtensils,
      color: 'text-orange-500 bg-orange-50 border-orange-100 hover:bg-orange-100'
    };
  }
  if (lowerName.includes('station') || lowerName.includes('book') || lowerName.includes('study') || lowerName.includes('paper')) {
    return {
      Icon: FaBookOpen,
      color: 'text-indigo-500 bg-indigo-50 border-indigo-100 hover:bg-indigo-100'
    };
  }
  if (lowerName.includes('hard') || lowerName.includes('tool') || lowerName.includes('furn') || lowerName.includes('home') || lowerName.includes('build')) {
    return {
      Icon: FaHammer,
      color: 'text-slate-500 bg-slate-50 border-slate-100 hover:bg-slate-100'
    };
  }
  if (lowerName.includes('baby') || lowerName.includes('kid') || lowerName.includes('toy')) {
    return {
      Icon: FaBaby,
      color: 'text-pink-500 bg-pink-50 border-pink-100 hover:bg-pink-100'
    };
  }
  if (lowerName.includes('salon') || lowerName.includes('beauty') || lowerName.includes('groom')) {
    return {
      Icon: FaScissors,
      color: 'text-fuchsia-500 bg-fuchsia-50 border-fuchsia-100 hover:bg-fuchsia-100'
    };
  }
  return {
    Icon: FaBagShopping,
    color: 'text-secondary-500 bg-secondary-50 border-secondary-100 hover:bg-secondary-100'
  };
};

const CountdownTimer = () => {
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      const midnight = new Date();
      midnight.setHours(24, 0, 0, 0);
      const diff = midnight - now;

      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / 1000 / 60) % 60);
      const seconds = Math.floor((diff / 1000) % 60);

      setTimeLeft({ hours, minutes, seconds });
    };

    calculateTimeLeft();
    const interval = setInterval(calculateTimeLeft, 1000);
    return () => clearInterval(interval);
  }, []);

  const format = (num) => String(num).padStart(2, '0');

  return (
    <div className="flex items-center gap-1.5 font-mono text-sm font-bold">
      <span className="bg-rose-500 text-white px-2.5 py-1 rounded-lg shadow-sm">{format(timeLeft.hours)}</span>
      <span className="text-rose-500 font-extrabold">:</span>
      <span className="bg-rose-500 text-white px-2.5 py-1 rounded-lg shadow-sm">{format(timeLeft.minutes)}</span>
      <span className="text-rose-500 font-extrabold">:</span>
      <span className="bg-rose-500 text-white px-2.5 py-1 rounded-lg shadow-sm">{format(timeLeft.seconds)}</span>
    </div>
  );
};

/* ─── Reveal ────────────────────────────────────────────────────── */
const Reveal = ({ children, delay = 0, className = '' }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 24 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}>
      {children}
    </motion.div>
  );
};

/* ─── Hero slider ───────────────────────────────────────────────── */
const HeroSlider = ({ navigate, location, getCurrentLocation }) => {
  const [active, setActive] = useState(0);
  const [dir, setDir]       = useState(1);
  const [paused, setPaused] = useState(false);
  const autoRef = useRef(null);
  const dragX   = useRef(null);

  const goTo = useCallback((i, d) => {
    setDir(d ?? (i > active ? 1 : -1));
    setActive(i);
  }, [active]);

  const next = useCallback(() => goTo((active + 1) % HERO_SLIDES.length, 1),  [active, goTo]);
  const prev = useCallback(() => goTo((active - 1 + HERO_SLIDES.length) % HERO_SLIDES.length, -1), [active, goTo]);

  useEffect(() => {
    clearInterval(autoRef.current);
    if (!paused) autoRef.current = setInterval(next, 5500);
    return () => clearInterval(autoRef.current);
  }, [paused, next]);

  const slide = HERO_SLIDES[active];

  return (
    <div
      className="relative overflow-hidden select-none"
      style={{ minHeight: 580 }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onPointerDown={(e) => { dragX.current = e.clientX; }}
      onPointerUp={(e) => {
        if (dragX.current === null) return;
        const diff = dragX.current - e.clientX;
        if (Math.abs(diff) > 50) diff > 0 ? next() : prev();
        dragX.current = null;
      }}
    >
      {/* ── Slides ─────────────────────────────────────────────── */}
      <AnimatePresence initial={false} custom={dir} mode="popLayout">
        <motion.div
          key={active}
          custom={dir}
          variants={{
            enter: (d) => ({ x: `${d * 100}%` }),
            center: { x: 0 },
            exit: (d) => ({ x: `${-d * 100}%` }),
          }}
          initial="enter" animate="center" exit="exit"
          transition={{ type: 'tween', ease: [0.4, 0, 0.2, 1], duration: 0.52 }}
          className="absolute inset-0"
          style={{ background: `linear-gradient(150deg, ${slide.bg1} 0%, ${slide.bg2} 100%)` }}
        >
          {/* Ambient glow */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute -top-40 -right-40 w-[700px] h-[700px] rounded-full opacity-20"
              style={{ background: `radial-gradient(circle, ${slide.glow1} 0%, transparent 65%)` }} />
            <div className="absolute -bottom-40 -left-20 w-[500px] h-[500px] rounded-full opacity-15"
              style={{ background: `radial-gradient(circle, ${slide.glow2} 0%, transparent 65%)` }} />
            {/* Subtle grid pattern */}
            <div className="absolute inset-0 opacity-[0.04]"
              style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
          </div>

          {/* ── Main content ──────────────────────────────────── */}
          <div className="container-custom relative z-10 h-full flex items-center py-14 md:py-0" style={{ minHeight: 580 }}>
            <div className="flex items-center justify-between w-full gap-8">

              {/* Left: text */}
              <div className="flex-1 max-w-xl">
                <motion.div
                  initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15, duration: 0.4 }}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-5"
                  style={{ backgroundColor: `${slide.accent}18`, border: `1px solid ${slide.accent}35`, color: slide.accent }}
                >
                  <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: slide.accent }} />
                  {slide.badge}
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, duration: 0.45 }}
                  className="text-4xl sm:text-5xl md:text-6xl font-extrabold leading-[1.1] tracking-tight text-white mb-4"
                >
                  {slide.titleLine1}
                  <br />
                  <span style={{ color: slide.accent }}>{slide.titleLine2}</span>
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.26, duration: 0.4 }}
                  className="text-white/60 text-lg leading-relaxed mb-6"
                >
                  {slide.subtitle}
                </motion.p>

                {/* Stat pills */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.32, duration: 0.38 }}
                  className="flex flex-wrap gap-2 mb-8"
                >
                  {slide.stats.map((s) => (
                    <span key={s} className="px-3 py-1 rounded-full text-xs font-semibold text-white/70 bg-white/10 border border-white/15 backdrop-blur-sm">
                      {s}
                    </span>
                  ))}
                </motion.div>

                {/* CTA */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.38, duration: 0.35 }}
                  className="flex flex-wrap items-center gap-3"
                >
                  <button
                    onClick={() => navigate(slide.link)}
                    className="group inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl font-bold text-white text-base shadow-xl transition-all duration-200 hover:gap-3 hover:shadow-2xl"
                    style={{ background: `linear-gradient(135deg, ${slide.btnFrom}, ${slide.btnTo})`, boxShadow: `0 16px 40px ${slide.btnFrom}55` }}
                  >
                    {slide.cta}
                    <ArrowRightIcon className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
                  </button>

                  {/* Location shortcut */}
                  {!location && (
                    <button
                      onClick={getCurrentLocation}
                      className="inline-flex items-center gap-2 px-4 py-3.5 rounded-2xl font-semibold text-sm text-white/70 border border-white/15 bg-white/8 hover:bg-white/15 transition-all"
                    >
                      <FaLocationDot size={13} /> Enable Location
                    </button>
                  )}
                  {location && (
                    <span className="inline-flex items-center gap-1.5 text-sm text-white/50 font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Location active
                    </span>
                  )}
                </motion.div>
              </div>

              {/* Right: icon mosaic — desktop only */}
              <div className="hidden lg:grid grid-cols-3 gap-3 flex-shrink-0">
                {slide.icons.map(({ Icon, color, label }, i) => (
                  <motion.div
                    key={`${active}-${i}`}
                    initial={{ opacity: 0, y: 20, scale: 0.82 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ delay: 0.18 + i * 0.055, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    className="flex flex-col items-center gap-1.5 px-4 py-4 rounded-2xl backdrop-blur-sm cursor-pointer hover:scale-105 transition-transform duration-200"
                    style={{ backgroundColor: `${color}12`, border: `1px solid ${color}25` }}
                    onClick={() => navigate(slide.link)}
                  >
                    <Icon size={24} style={{ color }} />
                    <span className="text-[10px] font-semibold text-white/55 whitespace-nowrap">{label}</span>
                  </motion.div>
                ))}
              </div>

            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* ── Arrow nav ─────────────────────────────────────────── */}
      <button onClick={prev} aria-label="Previous"
        className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 flex items-center justify-center transition-all duration-200 shadow-lg">
        <ChevronLeftIcon className="h-5 w-5 text-white" />
      </button>
      <button onClick={next} aria-label="Next"
        className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 flex items-center justify-center transition-all duration-200 shadow-lg">
        <ChevronRightIcon className="h-5 w-5 text-white" />
      </button>

      {/* ── Slide dots ────────────────────────────────────────── */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
        {HERO_SLIDES.map((s, i) => (
          <button key={i} onClick={() => goTo(i)}
            className="rounded-full transition-all duration-350"
            style={{
              height: 6,
              width: i === active ? 28 : 6,
              backgroundColor: i === active ? HERO_SLIDES[active].accent : 'rgba(255,255,255,0.3)',
            }}
          />
        ))}
      </div>

      {/* ── Slide labels (top-right corner) ───────────────────── */}
      <div className="absolute top-5 right-5 z-20 flex gap-1.5">
        {HERO_SLIDES.map((s, i) => (
          <button key={i} onClick={() => goTo(i)}
            className="px-3 py-1 rounded-full text-[11px] font-bold transition-all duration-200"
            style={i === active
              ? { backgroundColor: HERO_SLIDES[active].accent, color: '#000', opacity: 1 }
              : { backgroundColor: 'rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.55)', border: '1px solid rgba(255,255,255,0.15)' }
            }>
            {s.badge.split(' ')[0]}
          </button>
        ))}
      </div>
    </div>
  );
};

/* ─── HScroll (horizontal scroll row) ──────────────────────────── */
const HScroll = ({ children, loading, skeletonCount = 6, emptyMsg }) => {
  const ref = useRef(null);
  const scroll = (d) => ref.current?.scrollBy({ left: d * 420, behavior: 'smooth' });
  if (loading) return (
    <div className="flex gap-3 overflow-x-hidden pb-1">
      {Array.from({ length: skeletonCount }).map((_, i) => (
        <div key={i} className="flex-shrink-0 w-44 h-48 rounded-2xl animate-pulse bg-secondary-100 border border-secondary-100" />
      ))}
    </div>
  );
  const items = React.Children.toArray(children).filter(Boolean);
  if (!items.length) return (
    <div className="py-10 text-center rounded-2xl bg-secondary-50 border border-secondary-100">
      <p className="text-secondary-400 text-sm font-medium">{emptyMsg || 'Nothing here yet'}</p>
    </div>
  );
  return (
    <div className="relative group/row">
      <button onClick={() => scroll(-1)} aria-label="Scroll left" className="hidden md:flex absolute -left-4 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white border border-secondary-200 shadow items-center justify-center opacity-0 group-hover/row:opacity-100 transition-opacity hover:bg-secondary-50">
        <ChevronLeftIcon className="h-4 w-4 text-secondary-600" />
      </button>
      <div ref={ref} className="flex gap-3 overflow-x-auto pb-2" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
        {items}
      </div>
      <button onClick={() => scroll(1)} aria-label="Scroll right" className="hidden md:flex absolute -right-4 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white border border-secondary-200 shadow items-center justify-center opacity-0 group-hover/row:opacity-100 transition-opacity hover:bg-secondary-50">
        <ChevronRightIcon className="h-4 w-4 text-secondary-600" />
      </button>
    </div>
  );
};

/* ─── Shop card ─────────────────────────────────────────────────── */
const ShopCard = ({ shop, navigate }) => (
  <motion.div whileHover={{ y: -5 }} transition={{ duration: 0.22 }}
    className="flex-shrink-0 w-44 bg-white rounded-2xl overflow-hidden border border-secondary-100 shadow-[0_2px_12px_rgba(0,0,0,0.06)] hover:shadow-[0_12px_32px_rgba(0,0,0,0.12)] transition-shadow duration-300 cursor-pointer group"
    onClick={() => navigate(`/shops/${shop._id}`)}>
    <div className="relative h-28 overflow-hidden bg-secondary-100">
      <img src={getImgUrl(shop.images?.[0]?.url)} alt={shop.name}
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }} />
      <div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent" />
      {shop.distance != null && (
        <span className="absolute top-2 right-2 bg-white/90 text-secondary-700 text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5 shadow-sm">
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
        <span className="absolute bottom-2 right-2 bg-emerald-500/85 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
          <FaTruck size={7} /> Del
        </span>
      )}
    </div>
    <div className="p-2.5">
      <h3 className="font-bold text-[13px] text-secondary-900 truncate group-hover:text-primary-600 transition-colors">{shop.name}</h3>
      <p className="text-secondary-400 text-[11px] mt-0.5 truncate">{getCategoryLabel(shop.businessCategory)}</p>
    </div>
  </motion.div>
);

const SvcCard = ({ service, navigate }) => {
  const meta = SVC_META[service.categoryDetails?.icon || service.category] || SVC_META.other;
  const ep = service.discountPrice && service.discountPrice < service.basePrice
    ? service.discountPrice : service.basePrice;
  return (
    <motion.div whileHover={{ y: -5 }} transition={{ duration: 0.22 }}
      className="flex-shrink-0 w-44 bg-white rounded-2xl overflow-hidden border border-secondary-100 shadow-[0_2px_12px_rgba(0,0,0,0.06)] hover:shadow-[0_12px_32px_rgba(0,0,0,0.12)] transition-shadow duration-300 cursor-pointer group"
      onClick={() => navigate(`/services/${service._id}`)}>
      <div className="relative h-28 overflow-hidden" style={{ backgroundColor: meta.bg }}>
        {service.images?.[0]?.url ? (
          <img src={service.images[0].url} alt={service.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={(e) => { e.target.onerror = null; }} />
        ) : (
          <div className="w-full h-full flex items-center justify-center" style={{ color: meta.text, opacity: 0.3 }}>
            <meta.Icon size={44} />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
        {service.rating > 0 && (
          <span className="absolute bottom-2 left-2 bg-black/50 backdrop-blur-sm px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
            <StarSolid className="h-2.5 w-2.5 text-amber-400" />
            <span className="text-white text-[10px] font-bold">{service.rating.toFixed(1)}</span>
          </span>
        )}
        {service.discountPrice && service.discountPrice < service.basePrice && (
          <span className="absolute top-2 right-2 bg-green-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
            {Math.round(((service.basePrice - service.discountPrice) / service.basePrice) * 100)}% OFF
          </span>
        )}
      </div>
      <div className="p-2.5">
        <h3 className="font-bold text-[13px] text-secondary-900 truncate group-hover:text-primary-600 transition-colors">{service.name}</h3>
        <div className="flex items-center justify-between mt-0.5">
          <span className="text-secondary-400 text-[11px] flex items-center gap-0.5">
            <ClockIcon className="h-3 w-3" />{service.durationMinutes}m
          </span>
          <span className="text-primary-600 font-extrabold text-[12px]">₹{ep?.toLocaleString('en-IN')}</span>
        </div>
      </div>
    </motion.div>
  );
};

/* ════════════════════════════════════════════════════════════════
   MOBILE HOME — clean layout for small screens
   ════════════════════════════════════════════════════════════════ */
const MobileHomeContent = ({
  navigate,
  categories,
  categoriesLoading,
  shops,
  shopsLoading,
  services,
  servicesLoading,
  featuredProducts,
  productsLoading,
  dealProducts,
  handleAddToCart,
}) => {
  const trending = (featuredProducts || []).slice(0, 8);
  const topShops = (shops || []).slice(0, 8);
  const topServices = (services || []).slice(0, 6);

  return (
    <div className="md:hidden bg-white">
      {/* Hero promo banner */}
      <section className="px-4 pt-3">
        <Link
          to="/products"
          className="block relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary-500 to-primary-600 p-5 shadow-lg shadow-primary-500/20"
        >
          <div className="relative z-10 max-w-[58%]">
            <h2 className="text-white text-xl font-extrabold leading-tight">
              Everything<br />Near You.
            </h2>
            <p className="text-white/90 text-xs mt-1.5">Find. Compare. Buy.</p>
            <span className="inline-flex items-center gap-1 mt-3 bg-white text-primary-600 font-bold text-xs px-4 py-2 rounded-full">
              Shop Now
            </span>
          </div>
          <div className="absolute right-0 top-1/2 -translate-y-1/2 w-32 h-32 opacity-90 flex items-center justify-center">
            <FaCartShopping className="text-white/30" size={110} />
            <FaLocationDot className="absolute -right-1 bottom-2 text-white" size={28} />
          </div>
          <div className="absolute -right-12 -bottom-12 w-40 h-40 rounded-full bg-white/10" />
        </Link>
      </section>

      {/* Categories grid */}
      <section className="px-4 pt-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-extrabold text-secondary-900">Categories</h3>
          <Link to="/products" className="text-xs font-bold text-primary-500">See All</Link>
        </div>
        {categoriesLoading ? (
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex flex-col items-center gap-1.5">
                <div className="w-14 h-14 rounded-2xl bg-secondary-100 animate-pulse" />
                <div className="h-2.5 w-12 bg-secondary-100 rounded animate-pulse" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-y-4 gap-x-2">
            {categories.slice(0, 7).map((cat) => {
              const isObjId = /^[0-9a-fA-F]{24}$/.test(cat.value);
              const searchParam = isObjId ? `categoryId=${cat.value}` : `q=${cat.label}`;
              return (
                <Link
                  key={cat.value}
                  to={`/products?${searchParam}`}
                  className="flex flex-col items-center gap-1.5"
                >
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border ${cat.color}`}>
                    <cat.Icon size={22} />
                  </div>
                  <span className="text-[11px] font-semibold text-secondary-700 text-center truncate w-full">
                    {cat.label}
                  </span>
                </Link>
              );
            })}
            <Link to="/products" className="flex flex-col items-center gap-1.5">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-secondary-50 border border-secondary-100">
                <span className="text-secondary-500 font-bold tracking-widest">…</span>
              </div>
              <span className="text-[11px] font-semibold text-secondary-700">More</span>
            </Link>
          </div>
        )}
      </section>

      {/* Trending products */}
      <section className="pt-6">
        <div className="flex items-center justify-between px-4 mb-3">
          <h3 className="text-sm font-extrabold text-secondary-900">Trending Near You</h3>
          <Link to="/products" className="text-xs font-bold text-primary-500">See All</Link>
        </div>
        {productsLoading ? (
          <div className="flex gap-3 overflow-x-auto px-4 pb-1 scrollbar-hide">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="w-32 flex-shrink-0">
                <div className="h-32 w-32 rounded-2xl bg-secondary-100 animate-pulse" />
                <div className="h-3 mt-2 bg-secondary-100 rounded animate-pulse" />
                <div className="h-3 mt-1 bg-secondary-100 rounded w-2/3 animate-pulse" />
              </div>
            ))}
          </div>
        ) : trending.length === 0 ? (
          <div className="mx-4 p-6 text-center bg-secondary-50 rounded-2xl text-sm text-secondary-500">
            No trending items yet.
          </div>
        ) : (
          <div className="flex gap-3 overflow-x-auto px-4 pb-2 scrollbar-hide">
            {trending.map((p) => (
              <Link
                key={p._id}
                to={`/products/${p._id}`}
                className="w-32 flex-shrink-0"
              >
                <div className="h-32 w-32 rounded-2xl bg-secondary-50 border border-secondary-100 overflow-hidden flex items-center justify-center">
                  <img
                    src={getImgUrl(p.images?.[0]?.url)}
                    alt={p.name}
                    className="w-full h-full object-cover"
                    onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }}
                  />
                </div>
                <p className="mt-2 text-xs font-bold text-secondary-900 truncate">{p.name}</p>
                <p className="text-[11px] text-secondary-500">From ₹{p.price?.toLocaleString?.() ?? p.price}</p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Shops near you */}
      <section className="pt-6">
        <div className="flex items-center justify-between px-4 mb-3">
          <h3 className="text-sm font-extrabold text-secondary-900">Shops Near You</h3>
          <Link to="/shops" className="text-xs font-bold text-primary-500">See All</Link>
        </div>
        {shopsLoading ? (
          <div className="flex gap-3 overflow-x-auto px-4 pb-1 scrollbar-hide">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="w-44 flex-shrink-0 h-40 rounded-2xl bg-secondary-100 animate-pulse" />
            ))}
          </div>
        ) : topShops.length === 0 ? (
          <div className="mx-4 p-6 text-center bg-secondary-50 rounded-2xl text-sm text-secondary-500">
            Enable location to see nearby shops.
          </div>
        ) : (
          <div className="flex gap-3 overflow-x-auto px-4 pb-2 scrollbar-hide">
            {topShops.map((shop) => (
              <Link
                key={shop._id}
                to={`/shops/${shop._id}`}
                className="w-48 flex-shrink-0 bg-white rounded-2xl border border-secondary-100 overflow-hidden shadow-sm"
              >
                <div className="h-24 bg-secondary-100">
                  <img
                    src={getImgUrl(shop.images?.[0]?.url)}
                    alt={shop.name}
                    className="w-full h-full object-cover"
                    onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }}
                  />
                </div>
                <div className="p-2.5">
                  <p className="text-xs font-extrabold text-secondary-900 truncate">{shop.name}</p>
                  <p className="text-[11px] text-secondary-500 truncate">{getCategoryLabel(shop.category)}</p>
                  {shop.rating > 0 && (
                    <p className="text-[11px] text-amber-600 font-bold mt-0.5 flex items-center gap-1">
                      <StarSolid className="h-3 w-3" /> {shop.rating.toFixed(1)}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Services near you */}
      <section className="pt-6 pb-6">
        <div className="flex items-center justify-between px-4 mb-3">
          <h3 className="text-sm font-extrabold text-secondary-900">Book a Service</h3>
          <Link to="/services" className="text-xs font-bold text-primary-500">See All</Link>
        </div>
        {servicesLoading ? (
          <div className="flex gap-3 overflow-x-auto px-4 pb-1 scrollbar-hide">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="w-40 flex-shrink-0 h-32 rounded-2xl bg-secondary-100 animate-pulse" />
            ))}
          </div>
        ) : topServices.length === 0 ? (
          <div className="mx-4 p-6 text-center bg-secondary-50 rounded-2xl text-sm text-secondary-500">
            No services available yet.
          </div>
        ) : (
          <div className="flex gap-3 overflow-x-auto px-4 pb-2 scrollbar-hide">
            {topServices.map((s) => (
              <Link
                key={s._id}
                to={`/services/${s._id}`}
                className="w-44 flex-shrink-0 bg-white rounded-2xl border border-secondary-100 overflow-hidden shadow-sm"
              >
                <div className="h-20 bg-primary-50 flex items-center justify-center">
                  <FaWrench size={26} className="text-primary-500" />
                </div>
                <div className="p-2.5">
                  <p className="text-xs font-extrabold text-secondary-900 truncate">{s.name}</p>
                  <p className="text-[11px] text-secondary-500 mt-0.5">From ₹{s.price?.toLocaleString?.() ?? s.price}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

/* ════════════════════════════════════════════════════════════════
   HOME PAGE
   ════════════════════════════════════════════════════════════════ */
export default function Home() {
  const { location, getCurrentLocation } = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [shops, setShops]         = useState([]);
  const [services, setServices]   = useState([]);
  const [serviceCategories, setServiceCategories] = useState([]);
  const [shopsL, setShopsL]       = useState(false);
  const [svcsL, setSvcsL]         = useState(true);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [dealProducts, setDealProducts] = useState([]);

  useEffect(() => {
    setCategoriesLoading(true);
    Promise.all([
      publicCatalogApi.getCategories({ isActive: true }).catch(() => ({ data: { categories: [] } })),
      productsApi.getAllProducts({ limit: 250 }).catch(() => ({ data: { products: [] } }))
    ]).then(([catRes, prodRes]) => {
      const allCats = catRes.data?.categories || [];
      const products = prodRes.data?.products || [];
      
      const activeIdsOrNames = new Set();
      products.forEach(p => {
        if (p.meta?.catalogCategoryId) {
          const catId = typeof p.meta.catalogCategoryId === 'object'
            ? p.meta.catalogCategoryId._id
            : p.meta.catalogCategoryId;
          if (catId) activeIdsOrNames.add(String(catId));
        }
        if (p.category) {
          activeIdsOrNames.add(p.category.toLowerCase());
        }
      });
      
      const filtered = allCats.filter(cat => {
        const matchesId = activeIdsOrNames.has(String(cat._id));
        const matchesName = activeIdsOrNames.has(cat.name.toLowerCase()) || 
                            activeIdsOrNames.has(cat.slug?.toLowerCase());
        return matchesId || matchesName;
      });
      
      const mapped = filtered.map(cat => {
        const styles = getCategoryStyles(cat.name);
        return {
          id: cat._id,
          value: cat._id,
          label: cat.name,
          Icon: styles.Icon,
          color: styles.color
        };
      });
      
      if (mapped.length === 0) {
        const staticMapped = PRODUCT_CAT_LIST.filter(staticCat => {
          return activeIdsOrNames.has(staticCat.value.toLowerCase());
        });
        setCategories(staticMapped.length > 0 ? staticMapped : PRODUCT_CAT_LIST);
      } else {
        setCategories(mapped);
      }
    }).catch(err => {
      console.error("Failed to load dynamic categories", err);
      setCategories(PRODUCT_CAT_LIST);
    }).finally(() => {
      setCategoriesLoading(false);
    });
  }, []);

  useEffect(() => {
    const discounted = featuredProducts.filter(p => p.mrp > p.price);
    if (discounted.length === 0) {
      setDealProducts(featuredProducts.slice(0, 4));
    } else {
      setDealProducts(discounted.slice(0, 5));
    }
  }, [featuredProducts]);

  const handleAddToCart = (e, product) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      toast.error('Please login to add items to your cart');
      navigate('/login');
      return;
    }
    addToCart(product, product.shop?._id || product.shop);
    toast.success(`${product.name} added to cart!`);
  };

  useEffect(() => {
    if (!location) return;
    setShopsL(true);
    shopsApi.searchNearbyShops({ lat: location.lat, lng: location.lng, radius: 10, limit: 12 })
      .then((r) => setShops(r.data?.shops || []))
      .catch(() => {})
      .finally(() => setShopsL(false));
  }, [location]);

  useEffect(() => {
    Promise.all([
      servicesApi.getAllServices({ limit: 12, isActive: true }).catch(() => ({ data: { services: [] } })),
      servicesApi.getCategories().catch(() => ({ data: { categories: [] } }))
    ])
      .then(([svcRes, catRes]) => {
        setServices(svcRes.data?.services || []);
        setServiceCategories(catRes.data?.categories || []);
      })
      .catch(() => {})
      .finally(() => setSvcsL(false));
  }, []);

  useEffect(() => {
    setProductsLoading(true);
    const apiCall = location ? productsApi.searchProducts : productsApi.getAllProducts;
    const params = location
      ? { lat: location.lat, lng: location.lng, radius: 10, limit: 10 }
      : { limit: 10 };

    apiCall(params)
      .then((res) => {
        setFeaturedProducts(res.data?.products || []);
      })
      .catch((err) => {
        console.error('Failed to fetch featured products', err);
      })
      .finally(() => {
        setProductsLoading(false);
      });
  }, [location]);  return (
    <>
      {/* ═══════════════════════════════════════════════════════════
          MOBILE HOME — clean layout matching the design language
          ═══════════════════════════════════════════════════════════ */}
      <MobileHomeContent
        navigate={navigate}
        categories={categories}
        categoriesLoading={categoriesLoading}
        shops={shops}
        shopsLoading={shopsL}
        services={services}
        servicesLoading={svcsL}
        featuredProducts={featuredProducts}
        productsLoading={productsLoading}
        dealProducts={dealProducts}
        handleAddToCart={handleAddToCart}
      />

      {/* ═══════════════════════════════════════════════════════════
          DESKTOP HOME (original)
          ═══════════════════════════════════════════════════════════ */}
    <div className="hidden md:block min-h-screen bg-white">

      {/* ═══════════════════════════════════════════════════════════
          HERO SLIDER
          ═══════════════════════════════════════════════════════════ */}
      <HeroSlider navigate={navigate} location={location} getCurrentLocation={getCurrentLocation} />

      {/* ═══════════════════════════════════════════════════════════
          SHOPPING TRUST BADGES
          ═══════════════════════════════════════════════════════════ */}
      <section className="py-5 bg-secondary-50 border-b border-secondary-100">
        <div className="container-custom">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { Icon: FaTruck, title: 'Express Delivery', desc: 'Arrives within 4 hours', color: 'text-emerald-500 bg-emerald-50' },
              { Icon: FaBagShopping, title: 'Free Shipping', desc: 'On orders above ₹499', color: 'text-blue-500 bg-blue-50' },
              { Icon: FaCartShopping, title: 'Secure Payment', desc: '100% safe SSL checkout', color: 'text-purple-500 bg-purple-50' },
              { Icon: BuildingStorefrontIcon, title: 'Verified Shops', desc: 'Neighbourhood partner stores', color: 'text-amber-500 bg-amber-50' },
            ].map(({ Icon, title, desc, color }, i) => (
              <Reveal key={title} delay={i * 0.05} className="flex items-center gap-3 p-3.5 bg-white rounded-2xl border border-secondary-100 shadow-sm hover:shadow-md transition-all duration-300">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-extrabold text-secondary-900 text-xs sm:text-sm">{title}</h4>
                  <p className="text-secondary-400 text-[10px] sm:text-xs mt-0.5">{desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          SHOP BY CATEGORY
          ═══════════════════════════════════════════════════════════ */}
      <section className="py-8 bg-white border-b border-secondary-100">
        <div className="container-custom">
          <Reveal className="mb-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-semibold uppercase tracking-wider mb-1.5">
              <FaBagShopping size={11} /> Departments
            </span>
            <h2 className="text-2xl font-extrabold text-secondary-900 tracking-tight">Shop by Category</h2>
          </Reveal>
          
          {categoriesLoading ? (
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex flex-col items-center gap-2 animate-pulse">
                  <div className="w-14 h-14 rounded-full bg-secondary-100" />
                  <div className="h-3 bg-secondary-100 rounded w-16" />
                </div>
              ))}
            </div>
          ) : (
            <Reveal delay={0.05} className="grid grid-cols-4 sm:grid-cols-8 gap-4">
              {categories.map((cat) => {
                const isObjId = /^[0-9a-fA-F]{24}$/.test(cat.value);
                const searchParam = isObjId ? `categoryId=${cat.value}` : `q=${cat.label}`;
                return (
                  <Link
                    key={cat.value}
                    to={`/products?${searchParam}`}
                    className="flex flex-col items-center group cursor-pointer"
                  >
                    <div className={`w-14 h-14 rounded-full flex items-center justify-center border transition-all duration-300 shadow-sm group-hover:scale-110 group-hover:shadow-md ${cat.color}`}>
                      <cat.Icon size={20} />
                    </div>
                    <span className="mt-2 text-xs font-bold text-secondary-700 group-hover:text-primary-600 transition-colors text-center truncate w-full">
                      {cat.label}
                    </span>
                  </Link>
                );
              })}
            </Reveal>
          )}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          DEALS OF THE DAY / FLASH SALE
          ═══════════════════════════════════════════════════════════ */}
      {dealProducts.length > 0 && (
        <section className="py-10 bg-secondary-50 border-b border-secondary-100">
          <div className="container-custom">
            <Reveal className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-semibold uppercase tracking-wider mb-1.5">
                  <FaBolt size={10} className="animate-bounce" /> Hot Offer
                </span>
                <h2 className="text-2xl font-extrabold text-secondary-900 tracking-tight">Deals of the Day</h2>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-secondary-500 uppercase tracking-wider">Ends In:</span>
                <CountdownTimer />
              </div>
            </Reveal>

            <Reveal delay={0.05} className="grid grid-cols-2 sm:grid-cols-4 gap-5">
              {dealProducts.map((product) => {
                const discount = product.mrp > product.price 
                  ? Math.round(((product.mrp - product.price) / product.mrp) * 100) 
                  : 15;
                const mrp = product.mrp > product.price ? product.mrp : product.price * 1.15;
                const stockLeft = product.availableQuantity || Math.floor(Math.random() * 8) + 2;
                const stockPercentage = Math.max(15, Math.min(85, (stockLeft / 12) * 100));

                return (
                  <motion.div
                    key={product._id}
                    whileHover={{ y: -5 }}
                    className="bg-white rounded-2xl border border-secondary-100 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col group cursor-pointer"
                    onClick={() => navigate(`/products/${product._id}`)}
                  >
                    <div className="relative h-40 bg-secondary-50 overflow-hidden">
                      <img src={product.images?.[0]?.url || PLACEHOLDER} alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        onError={(e) => { e.target.src = PLACEHOLDER; }} />
                      <span className="absolute top-2.5 left-2.5 bg-gradient-to-r from-rose-500 to-orange-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-md">
                        {discount}% OFF
                      </span>
                    </div>

                    <div className="p-3.5 flex flex-col flex-1">
                      {product.shop?.name && (
                        <span className="text-[10px] text-primary-600 font-semibold mb-1 truncate block hover:underline" onClick={(e) => { e.stopPropagation(); navigate(`/shops/${product.shop._id}`); }}>
                          {product.shop.name}
                        </span>
                      )}
                      <h3 className="font-extrabold text-secondary-900 text-xs sm:text-sm leading-snug mb-2 line-clamp-2 flex-1 group-hover:text-primary-600 transition-colors">
                        {product.name}
                      </h3>

                      <div className="flex items-baseline gap-2 mb-2">
                        <span className="text-rose-600 font-black text-base">₹{product.price.toLocaleString('en-IN')}</span>
                        <span className="text-secondary-400 text-xs line-through">₹{Math.round(mrp).toLocaleString('en-IN')}</span>
                      </div>

                      <div className="space-y-1 mb-3.5">
                        <div className="flex justify-between text-[10px] font-bold text-secondary-500">
                          <span>Only {stockLeft} left</span>
                          <span className="text-rose-500">Almost Sold Out</span>
                        </div>
                        <div className="w-full h-1.5 bg-secondary-100 rounded-full overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-rose-500 to-orange-500 rounded-full" style={{ width: `${stockPercentage}%` }} />
                        </div>
                      </div>

                      <button
                        onClick={(e) => handleAddToCart(e, product)}
                        disabled={!product.isInStock}
                        className={`w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all ${
                          product.isInStock
                            ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-md hover:shadow-lg'
                            : 'bg-secondary-100 text-secondary-400 cursor-not-allowed'
                        }`}
                      >
                        <ShoppingCartIcon className="h-4 w-4" />
                        {product.isInStock ? 'Claim Deal' : 'Out of Stock'}
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </Reveal>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════════════════════
          GATEWAY — two premium destination cards
          ═══════════════════════════════════════════════════════════ */}
      <div className="bg-secondary-50 px-4 sm:px-6 md:px-10 py-6 md:py-8 border-b border-secondary-100">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-5 max-w-6xl mx-auto">
        {/* Shops */}
        <Link to="/shops" className="group relative overflow-hidden flex flex-col justify-between p-8 md:p-10 rounded-3xl min-h-[220px] md:min-h-[260px] shadow-xl shadow-black/20 hover:shadow-2xl hover:shadow-black/30 hover:-translate-y-1 transition-all duration-300"
          style={{ background: 'linear-gradient(150deg, #1e1e1e 0%, #2e2e2e 100%)' }}>
          {/* Glow */}
          <div className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full opacity-30"
            style={{ background: 'radial-gradient(circle, #f97316 0%, transparent 70%)' }} />
          {/* Floating icons */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {[
              { Icon: FaCartShopping, color: '#34d399', top: '12%', left: '62%' },
              { Icon: FaMicrochip,    color: '#60a5fa', top: '55%', left: '72%' },
              { Icon: FaShirt,        color: '#c084fc', top: '20%', left: '82%' },
              { Icon: FaUtensils,     color: '#fb923c', top: '65%', left: '58%' },
            ].map(({ Icon, color, top, left }, i) => (
              <div key={i} className="absolute opacity-15" style={{ top, left, color }}>
                <Icon size={28} />
              </div>
            ))}
          </div>

          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest mb-4"
              style={{ backgroundColor: '#f9731625', border: '1px solid #f9731650', color: '#f97316' }}>
              <span className="w-1.5 h-1.5 rounded-full bg-[#f97316] animate-pulse" />
              Partner Shops
            </span>
            <h2 className="text-2xl md:text-3xl font-extrabold text-white leading-tight mb-2">
              Browse All Shops
            </h2>
            <p className="text-white/50 text-sm leading-relaxed">
              Groceries, electronics, fashion and more — 500+ shops near you.
            </p>
          </div>

          <div className="relative z-10 flex items-center justify-between mt-6">
            <div className="flex gap-2">
              {[FaCartShopping, FaMicrochip, FaShirt, FaUtensils].map((Icon, i) => (
                <div key={i} className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center border border-white/10">
                  <Icon size={13} className="text-white/60" />
                </div>
              ))}
            </div>
            <span className="inline-flex items-center gap-1.5 text-[#f97316] font-bold text-sm group-hover:gap-2.5 transition-all duration-200">
              Explore <ArrowRightIcon className="h-4 w-4" />
            </span>
          </div>
        </Link>

        {/* Services */}
        <Link to="/services" className="group relative overflow-hidden flex flex-col justify-between p-8 md:p-10 rounded-3xl min-h-[220px] md:min-h-[260px] shadow-xl shadow-black/20 hover:shadow-2xl hover:shadow-black/30 hover:-translate-y-1 transition-all duration-300"
          style={{ background: 'linear-gradient(150deg, #1a1a1a 0%, #2a2a2a 100%)' }}>
          {/* Glow */}
          <div className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full opacity-30"
            style={{ background: 'radial-gradient(circle, #fb923c 0%, transparent 70%)' }} />
          {/* Floating icons */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {[
              { Icon: FaScissors, color: '#e879f9', top: '12%', left: '62%' },
              { Icon: FaWrench,   color: '#fbbf24', top: '55%', left: '72%' },
              { Icon: FaBolt,     color: '#facc15', top: '20%', left: '82%' },
              { Icon: FaDroplet,  color: '#60a5fa', top: '65%', left: '58%' },
            ].map(({ Icon, color, top, left }, i) => (
              <div key={i} className="absolute opacity-15" style={{ top, left, color }}>
                <Icon size={28} />
              </div>
            ))}
          </div>

          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest mb-4"
              style={{ backgroundColor: '#fb923c25', border: '1px solid #fb923c50', color: '#fb923c' }}>
              <span className="w-1.5 h-1.5 rounded-full bg-[#fb923c] animate-pulse" />
              Professional Services
            </span>
            <h2 className="text-2xl md:text-3xl font-extrabold text-white leading-tight mb-2">
              Book a Service
            </h2>
            <p className="text-white/50 text-sm leading-relaxed">
              Salon, repairs, plumbing, tutoring and more — book instantly.
            </p>
          </div>

          <div className="relative z-10 flex items-center justify-between mt-6">
            <div className="flex gap-2">
              {[FaScissors, FaWrench, FaBolt, FaDroplet].map((Icon, i) => (
                <div key={i} className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center border border-white/10">
                  <Icon size={13} className="text-white/60" />
                </div>
              ))}
            </div>
            <span className="inline-flex items-center gap-1.5 text-[#fb923c] font-bold text-sm group-hover:gap-2.5 transition-all duration-200">
              Explore <ArrowRightIcon className="h-4 w-4" />
            </span>
          </div>
        </Link>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════
          NEARBY SHOPS ROW
          ═══════════════════════════════════════════════════════════ */}
      <section className="py-10 bg-white border-b border-secondary-100">
        <div className="container-custom">
          <Reveal className="flex items-center justify-between mb-5">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-semibold uppercase tracking-wider mb-1.5">
                <MapPinIcon className="h-3.5 w-3.5" /> Shops
              </span>
              <h2 className="text-xl font-extrabold text-secondary-900">
                {location ? 'Shops Near You' : 'Explore Partner Shops'}
              </h2>
            </div>
            <Link to="/shops" className="inline-flex items-center gap-1 text-sm text-primary-600 font-semibold hover:text-primary-700 group/l">
              See all <ArrowRightIcon className="h-3.5 w-3.5 group-hover/l:translate-x-0.5 transition-transform" />
            </Link>
          </Reveal>

          {!location ? (
            <Reveal>
              <div className="flex flex-col sm:flex-row items-center gap-4 p-5 bg-primary-50 border border-primary-100 rounded-2xl">
                <div className="w-12 h-12 rounded-2xl bg-primary-100 flex items-center justify-center flex-shrink-0">
                  <FaLocationDot size={22} className="text-primary-600" />
                </div>
                <div className="text-center sm:text-left flex-1">
                  <h3 className="font-bold text-secondary-900 mb-0.5">Enable location to see nearby shops</h3>
                  <p className="text-secondary-500 text-sm">We'll show real-time shops within your area.</p>
                </div>
                <button onClick={getCurrentLocation}
                  className="flex-shrink-0 px-5 py-2.5 bg-primary-600 text-white rounded-xl font-semibold text-sm hover:bg-primary-700 transition-colors shadow-sm">
                  Enable Location
                </button>
              </div>
            </Reveal>
          ) : (
            <Reveal delay={0.05}>
              <HScroll loading={shopsL} emptyMsg="No shops found nearby — try a larger radius on the shops page">
                {shops.map((s) => <ShopCard key={s._id} shop={s} navigate={navigate} />)}
              </HScroll>
            </Reveal>
          )}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          FEATURED PRODUCTS SHOWCASE
          ═══════════════════════════════════════════════════════════ */}
      <section className="py-12 bg-secondary-50 border-b border-secondary-100">
        <div className="container-custom">
          <Reveal className="flex items-center justify-between mb-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold uppercase tracking-wider mb-1.5">
                <FaBagShopping size={11} /> Trending
              </span>
              <h2 className="text-2xl font-extrabold text-secondary-900">Featured Products</h2>
              <p className="text-secondary-400 text-sm mt-0.5">Top picks and trending items available for same-day delivery</p>
            </div>
            <Link to="/products" className="inline-flex items-center gap-1 text-sm text-primary-600 font-semibold hover:text-primary-700 group/l">
              See all products <ArrowRightIcon className="h-3.5 w-3.5 group-hover/l:translate-x-0.5 transition-transform" />
            </Link>
          </Reveal>

          {productsLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="animate-pulse bg-white rounded-2xl overflow-hidden border border-secondary-100 p-3 space-y-3">
                  <div className="h-36 bg-secondary-200 rounded-xl" />
                  <div className="h-4 bg-secondary-200 rounded w-3/4" />
                  <div className="h-3 bg-secondary-200 rounded w-1/2" />
                  <div className="h-8 bg-secondary-200 rounded-xl w-full" />
                </div>
              ))}
            </div>
          ) : featuredProducts.length === 0 ? (
            <div className="py-12 text-center rounded-2xl bg-white border border-secondary-100">
              <CubeTransparentIcon className="h-10 w-10 text-secondary-300 mx-auto mb-2" />
              <p className="text-secondary-500 text-sm font-medium">No products found nearby</p>
              <Link to="/products" className="mt-3 inline-flex text-primary-600 font-bold hover:underline">Browse All Products</Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
              {featuredProducts.map((product) => (
                <motion.div
                  key={product._id}
                  whileHover={{ y: -5 }}
                  className="bg-white rounded-2xl border border-secondary-100 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col group cursor-pointer"
                  onClick={() => navigate(`/products/${product._id}`)}
                >
                  {/* Image */}
                  <div className="relative h-36 overflow-hidden bg-secondary-50">
                    <img
                      src={product.images?.[0]?.url || PLACEHOLDER}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={(e) => { e.target.src = PLACEHOLDER; }}
                    />
                    {product.mrp > product.price && (
                      <span className="absolute top-2 left-2 bg-green-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {Math.round(((product.mrp - product.price) / product.mrp) * 100)}% OFF
                      </span>
                    )}
                    {!product.isInStock && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                        <span className="bg-white text-secondary-700 text-[10px] font-bold px-2.5 py-0.5 rounded-full">Out of Stock</span>
                      </div>
                    )}
                  </div>

                  {/* Body */}
                  <div className="p-3.5 flex flex-col flex-1">
                    {product.shop?.name && (
                      <span className="text-[10px] text-primary-600 font-semibold mb-1 truncate block hover:underline" onClick={(e) => { e.stopPropagation(); navigate(`/shops/${product.shop._id}`); }}>
                        {product.shop.name}
                      </span>
                    )}
                    <h3 className="font-bold text-secondary-900 text-xs leading-snug mb-2 line-clamp-2 flex-1 group-hover:text-primary-600 transition-colors">
                      {product.name}
                    </h3>
                    <div className="flex items-baseline gap-1.5 mb-3">
                      <span className="text-secondary-900 font-extrabold text-sm">₹{product.price.toLocaleString('en-IN')}</span>
                      {product.mrp > product.price && (
                        <span className="text-secondary-400 text-[10px] line-through">₹{product.mrp.toLocaleString('en-IN')}</span>
                      )}
                    </div>

                    <button
                      onClick={(e) => handleAddToCart(e, product)}
                      disabled={!product.isInStock}
                      className={`w-full flex items-center justify-center gap-1 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        product.isInStock
                          ? 'bg-primary-600 text-white hover:bg-primary-700 shadow-sm hover:shadow-md'
                          : 'bg-secondary-100 text-secondary-400 cursor-not-allowed'
                      }`}
                    >
                      <ShoppingCartIcon className="h-3.5 w-3.5" />
                      {product.isInStock ? 'Add to Cart' : 'Out of Stock'}
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          SERVICES ROW
          ═══════════════════════════════════════════════════════════ */}
      <section className="py-10 border-b border-secondary-100" style={{ background: 'linear-gradient(160deg,#fff7ed 0%,#fff 45%,#fff7ed 100%)' }}>
        <div className="container-custom">
          <Reveal className="flex items-center justify-between mb-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-semibold uppercase tracking-wider mb-1.5">
                <WrenchScrewdriverIcon className="h-3.5 w-3.5" /> Services
              </span>
              <h2 className="text-xl font-extrabold text-secondary-900">Book a Service</h2>
            </div>
            <Link to="/services" className="inline-flex items-center gap-1 text-sm text-primary-600 font-semibold hover:text-primary-700 group/l">
              See all <ArrowRightIcon className="h-3.5 w-3.5 group-hover/l:translate-x-0.5 transition-transform" />
            </Link>
          </Reveal>

          {/* Service category quick-pills */}
          <Reveal delay={0.04} className="flex flex-wrap gap-2 mb-5">
            {serviceCategories.slice(0, 9).map((cat) => {
              const meta = SVC_META[cat.icon] || SVC_META.other;
              return (
                <Link key={cat.slug} to={`/services#cat-${cat.slug}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all hover:shadow-sm hover:scale-105"
                  style={{ backgroundColor: meta.bg, color: meta.text }}>
                  {meta.Icon && <meta.Icon size={11} />}{cat.name}
                </Link>
              );
            })}
          </Reveal>

          <Reveal delay={0.08}>
            <HScroll loading={svcsL} emptyMsg="Services coming soon — check back!">
              {services.map((s) => <SvcCard key={s._id} service={s} navigate={navigate} />)}
            </HScroll>
          </Reveal>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          HOW IT WORKS
          ═══════════════════════════════════════════════════════════ */}
      <section className="py-14 bg-white border-b border-secondary-100">
        <div className="container-custom">
          <Reveal className="text-center max-w-md mx-auto mb-10">
            <h2 className="text-2xl font-extrabold text-secondary-900 mb-2">How ShopNear Works</h2>
            <p className="text-secondary-400 text-sm leading-relaxed">From discovery to your door in three simple steps</p>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 max-w-3xl mx-auto">
            {[
              { n: '01', bg: '#fff7ed', ic: '#ea580c', Icon: MapPinIcon,           title: 'Share Location',     desc: 'Allow access or enter your address to see shops and services nearby.' },
              { n: '02', bg: '#fff7ed', ic: '#f97316', Icon: MagnifyingGlassIcon,  title: 'Browse & Discover',  desc: 'Explore categories, check live stock, and find trusted professionals.' },
              { n: '03', bg: '#ecfdf5', ic: '#059669', Icon: CheckBadgeIcon,        title: 'Order or Book',      desc: 'Place an order for delivery/pick-up, or book a service in seconds.' },
            ].map(({ n, bg, ic, Icon, title, desc }, i) => (
              <Reveal key={n} delay={i * 0.1}>
                <div className="relative flex flex-col items-center text-center p-6 rounded-2xl border border-secondary-100 bg-white hover:shadow-xl hover:shadow-secondary-50 transition-all duration-300 group">
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-white px-2 text-[11px] font-black text-secondary-300">{n}</span>
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-105 transition-transform"
                    style={{ backgroundColor: bg }}>
                    <Icon className="h-7 w-7" style={{ color: ic }} />
                  </div>
                  <h3 className="font-extrabold text-secondary-900 mb-1.5">{title}</h3>
                  <p className="text-secondary-400 text-sm leading-relaxed">{desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          TRUST NUMBERS
          ═══════════════════════════════════════════════════════════ */}
      <section className="py-8 bg-secondary-50 border-b border-secondary-100">
        <div className="container-custom">
          <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-secondary-200">
            {[
              { value: '500+',  label: 'Partner Shops',         Icon: BuildingStorefrontIcon },
              { value: '50+',   label: 'Service Types',       Icon: WrenchScrewdriverIcon },
              { value: '10+',   label: 'Cities Covered',      Icon: MapPinIcon },
              { value: '100%',  label: 'Verified Businesses', Icon: CheckBadgeIcon },
            ].map(({ value, label, Icon }, i) => (
              <Reveal key={label} delay={i * 0.05} className="flex flex-col items-center gap-1.5 py-4 px-6 text-center">
                <Icon className="h-5 w-5 text-primary-500 mb-0.5" />
                <span className="text-2xl font-extrabold text-secondary-900">{value}</span>
                <span className="text-secondary-400 text-xs font-medium">{label}</span>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          PROVIDER CTA — hidden from logged-in customers
          ═══════════════════════════════════════════════════════════ */}
      {user?.role !== 'customer' && <section className="py-14" style={{ background: 'linear-gradient(135deg, #1e1e1e 0%, #2e2e2e 100%)' }}>
        <div className="container-custom max-w-4xl">
          <Reveal className="text-center mb-8">
            <h2 className="text-2xl md:text-3xl font-extrabold text-white mb-2">Are You a Business Owner?</h2>
            <p className="text-white/40 text-base">Join shops and service providers already growing with ShopNear</p>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Reveal delay={0.06}>
              <div className="relative overflow-hidden rounded-2xl p-7 text-white h-full flex flex-col"
                style={{ background: 'linear-gradient(135deg, #f97316, #ea580c)', boxShadow: '0 20px 60px rgba(249,115,22,0.25)' }}>
                <div className="pointer-events-none absolute -top-8 -right-8 w-36 h-36 rounded-full" style={{ background: 'rgba(255,255,255,0.08)' }} />
                <div className="mb-4 w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                  <BuildingStorefrontIcon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-extrabold mb-1.5">List Your Shop</h3>
                <p className="text-white/65 text-sm leading-relaxed mb-5 flex-1">
                  Put your shop on the map — reach customers around the corner with real-time inventory and delivery.
                </p>
                <Link
                  to={user?.role === 'shop_owner' ? '/dashboard/my-shops' : '/register?role=shop_owner'}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-primary-700 rounded-xl font-bold text-sm hover:bg-primary-50 transition-colors w-fit">
                  {user?.role === 'shop_owner' ? 'Go to My Shops' : 'Register Your Shop'} <ArrowRightIcon className="h-4 w-4" />
                </Link>
              </div>
            </Reveal>

            <Reveal delay={0.12}>
              <div className="relative overflow-hidden rounded-2xl p-7 text-white h-full flex flex-col"
                style={{ background: 'linear-gradient(135deg, #ea580c, #c2410c)', boxShadow: '0 20px 60px rgba(234,88,12,0.25)' }}>
                <div className="pointer-events-none absolute -top-8 -right-8 w-36 h-36 rounded-full" style={{ background: 'rgba(255,255,255,0.08)' }} />
                <div className="mb-4 w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                  <WrenchScrewdriverIcon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-extrabold mb-1.5">Offer a Service</h3>
                <p className="text-white/65 text-sm leading-relaxed mb-5 flex-1">
                  List your skills — haircuts, repairs, tutoring and more — and get bookings from people near you.
                </p>
                <Link
                  to={user?.role === 'shop_owner' ? '/dashboard/create-service' : '/register?role=shop_owner'}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-primary-700 rounded-xl font-bold text-sm hover:bg-primary-50 transition-colors w-fit">
                  {user?.role === 'shop_owner' ? 'Create a Service' : 'Start Offering'} <ArrowRightIcon className="h-4 w-4" />
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>}

    </div>
    </>
  );
}
