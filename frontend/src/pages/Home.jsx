import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import {
  MapPinIcon, ArrowRightIcon, BuildingStorefrontIcon,
  MagnifyingGlassIcon, WrenchScrewdriverIcon, ClockIcon,
  ChevronLeftIcon, ChevronRightIcon, CheckBadgeIcon,
  ShoppingCartIcon, CubeTransparentIcon,
  HeartIcon, ClipboardDocumentListIcon, Bars3Icon, XMarkIcon,
  UserIcon, Cog6ToothIcon, ArrowRightOnRectangleIcon, CalendarDaysIcon,
  ChevronDownIcon,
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
import { getDummyShopsWithLocation, getDummyServicesWithLocation, DUMMY_PRODUCTS } from '../utils/dummyData';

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

/* ─── Posters Slider ────────────────────────────────────────────── */
const PosterSlider = ({ slides, navigate }) => {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!slides || slides.length === 0) return;
    setActive((prev) => (prev >= slides.length ? 0 : prev));

    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [slides]);

  if (!slides || slides.length === 0) {
    return (
      <div className="w-full h-48 sm:h-56 md:h-64 rounded-2xl animate-pulse bg-secondary-100 border border-secondary-100 flex items-center justify-center">
        <span className="text-secondary-400 text-xs font-semibold">Loading featured banners...</span>
      </div>
    );
  }

  return (
    <div className="relative w-full rounded-2xl overflow-hidden shadow-lg border border-secondary-100 bg-secondary-900 group">
      <div className="relative h-64 sm:h-72 md:h-80 w-full overflow-hidden">
        {slides.map((slide, i) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out flex flex-col justify-end p-6 md:p-8 ${
              i === active ? 'opacity-100 z-10' : 'opacity-0 z-0'
            }`}
          >
            {/* Background Image */}
            <div className="absolute inset-0 bg-cover bg-center transition-transform duration-[4500ms]" style={{ backgroundImage: `url(${getImgUrl(slide.image)})`, transform: i === active ? 'scale(1.05)' : 'scale(1.0)' }}>
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/50 to-black/25" />
            </div>

            {/* Poster Details */}
            <div className="relative z-20 max-w-xl text-white">
              <span
                className="inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider mb-2.5 shadow-sm"
                style={{ backgroundColor: `${slide.color}25`, border: `1px solid ${slide.color}`, color: slide.color }}
              >
                {slide.tag}
              </span>
              <h3 className="text-xl sm:text-2xl md:text-3xl font-black text-white tracking-tight leading-tight mb-2 truncate">
                {slide.title}
              </h3>
              <p className="text-secondary-200 text-xs sm:text-sm leading-relaxed mb-4 font-medium max-w-lg line-clamp-2">
                {slide.subtitle}
              </p>
              <button
                onClick={() => navigate(slide.link)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold text-white shadow-md hover:scale-105 transition-all duration-200"
                style={{ backgroundColor: slide.color }}
              >
                {slide.cta} <ArrowRightIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}

        {/* Swipe arrow controls */}
        {slides.length > 1 && (
          <>
            <button
              onClick={() => setActive((prev) => (prev - 1 + slides.length) % slides.length)}
              className="absolute left-3 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md text-white opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <ChevronLeftIcon className="h-5 w-5" />
            </button>
            <button
              onClick={() => setActive((prev) => (prev + 1) % slides.length)}
              className="absolute right-3 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md text-white opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <ChevronRightIcon className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Slide Indicators: dots below */}
      {slides.length > 1 && (
        <div className="flex justify-center items-center gap-2 py-3.5 bg-white border-t border-secondary-50">
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              className={`h-2.5 rounded-full transition-all duration-300 ${
                i === active ? 'w-6 bg-primary-500' : 'w-2.5 bg-secondary-200 hover:bg-secondary-300'
              }`}
              aria-label={`Go to slide ${i + 1}`}
            />
          ))}
        </div>
      )}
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
   HOME PAGE
   ════════════════════════════════════════════════════════════════ */
export default function Home() {
  const { location, getCurrentLocation, loading: locationLoading } = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [popularProducts, setPopularProducts] = useState([]);
  const [allShops, setAllShops]         = useState([]);
  const [services, setServices]   = useState([]);
  const [serviceCategories, setServiceCategories] = useState([]);
  const [popularProductsL, setPopularProductsL] = useState(false);
  const [allShopsL, setAllShopsL]       = useState(true);
  const [svcsL, setSvcsL]         = useState(true);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [dealProducts, setDealProducts] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { logout } = useAuth();
  const { getCartCount } = useCart();
  const cartCount = getCartCount();

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
    } else {
      navigate('/search');
    }
  };

  const locationLabel = location?.address
    ? location.address
    : location ? `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`
    : 'Set your location';

  // Dynamic slides for the posters slider from the database shops and services
  const sliderSlides = React.useMemo(() => {
    const slides = [];

    // Add first 3 shops if available
    allShops.slice(0, 3).forEach((shop) => {
      const catLabel = getCategoryLabel(shop.businessCategory);
      slides.push({
        id: `shop_${shop._id}`,
        title: shop.name,
        subtitle: shop.description || `Explore quality products and check live stock nearby.`,
        tag: catLabel || 'Partner Shop',
        cta: 'Visit Shop',
        link: `/shops/${shop._id}`,
        image: shop.images?.[0]?.url || '',
        color: '#f97316', // Shop Near branding orange color
      });
    });

    // Add first 3 services if available
    services.slice(0, 3).forEach((service) => {
      const meta = SVC_META[service.categoryDetails?.icon || service.category] || SVC_META.other;
      slides.push({
        id: `service_${service._id}`,
        title: service.name,
        subtitle: service.description || `Book a slot for ${service.name}. Base price at only ₹${service.basePrice}.`,
        tag: meta.label || 'Professional Service',
        cta: 'Book Now',
        link: `/services/${service._id}`,
        image: service.images?.[0]?.url || '',
        color: '#3b82f6', // Service blue color
      });
    });

    return slides;
  }, [allShops, services]);

  // Group database shops dynamically into homepage category groups (without hardcoding anything)
  const categories = React.useMemo(() => {
    return HOMEPAGE_CATEGORY_GROUPS
      .map((group) => {
        // Filter shops belonging to this category group
        const matchingShops = allShops.filter((s) => group.categories.includes(s.businessCategory));
        const Icon = CAT_ICONS[group.value] || FaStore;
        
        // Define style matching group value
        let color = 'text-secondary-500 bg-secondary-50 border-secondary-100 hover:bg-secondary-100';
        if (group.value === 'essentials') color = 'text-emerald-500 bg-emerald-50 border-emerald-100 hover:bg-emerald-100';
        else if (group.value === 'electronics_mobile') color = 'text-blue-500 bg-blue-50 border-blue-100 hover:bg-blue-100';
        else if (group.value === 'fashion_lifestyle') color = 'text-purple-500 bg-purple-50 border-purple-100 hover:bg-purple-100';
        else if (group.value === 'health_wellness') color = 'text-rose-500 bg-rose-50 border-rose-100 hover:bg-rose-100';
        else if (group.value === 'baby_kids') color = 'text-pink-500 bg-pink-50 border-pink-100 hover:bg-pink-100';
        else if (group.value === 'food_drink') color = 'text-orange-500 bg-orange-50 border-orange-100 hover:bg-orange-100';
        else if (group.value === 'beauty_salon') color = 'text-fuchsia-500 bg-fuchsia-50 border-fuchsia-100 hover:bg-fuchsia-100';
        else if (group.value === 'books_stationery') color = 'text-indigo-500 bg-indigo-50 border-indigo-100 hover:bg-indigo-100';
        else if (group.value === 'home_hardware') color = 'text-slate-500 bg-slate-50 border-slate-100 hover:bg-slate-100';
        else if (group.value === 'speciality') color = 'text-lime-500 bg-lime-50 border-lime-100 hover:bg-lime-100';

        return {
          value: group.value,
          label: group.label,
          Icon,
          color,
          count: matchingShops.length
        };
      })
      .filter((g) => g.count >= 1);
  }, [allShops]);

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
    const queryCoords = location || { lat: 28.6139, lng: 77.2090 };
    const radius = location ? 15 : 10000;

    // Fetch popular products
    setPopularProductsL(true);
    productsApi.getTrending({ lat: queryCoords.lat, lng: queryCoords.lng, radius, limit: 12 })
      .then((r) => {
        const trendingItems = (location && r.data?.area?.length > 0)
          ? r.data.area
          : (r.data?.platform || []);
        setPopularProducts([...trendingItems, ...DUMMY_PRODUCTS]);
      })
      .catch(() => {
        setPopularProducts(DUMMY_PRODUCTS);
      })
      .finally(() => setPopularProductsL(false));

    // Fetch general shops/partners sorted by rating
    setAllShopsL(true);
    const dummyShopsList = getDummyShopsWithLocation(location || { lat: 28.6139, lng: 77.2090 });
    shopsApi.searchNearbyShops({ lat: queryCoords.lat, lng: queryCoords.lng, radius, sortBy: 'rating', limit: 12 })
      .then((r) => setAllShops([...(r.data?.shops || []), ...dummyShopsList]))
      .catch(() => {
        setAllShops(dummyShopsList);
      })
      .finally(() => setAllShopsL(false));
  }, [location]);

  useEffect(() => {
    const dummySvcList = getDummyServicesWithLocation(location || { lat: 28.6139, lng: 77.2090 });
    Promise.all([
      servicesApi.getAllServices({ limit: 12, isActive: true }).catch(() => ({ data: { services: [] } })),
      servicesApi.getCategories().catch(() => ({ data: { categories: [] } }))
    ])
      .then(([svcRes, catRes]) => {
        setServices([...(svcRes.data?.services || []), ...dummySvcList]);
        setServiceCategories(catRes.data?.categories || []);
      })
      .catch(() => {
        setServices(dummySvcList);
      })
      .finally(() => setSvcsL(false));
  }, [location]);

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
  }, [location]);

  // Cleaned up shoes products effect as the Shoes row section is removed

  return (
    <div className="min-h-screen bg-slate-50/50 pb-12">
      {/* ─── STICKY HEADER MATCHING SKETCH ─────────────────────────── */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-secondary-100 shadow-xs transition-all duration-300">
        <div className="container-custom py-3 flex flex-col gap-3">
          {/* Row 1: Logo, Name & Location button (Left) + Services Switch (Right) */}
          <div className="flex justify-between items-center gap-2">
            <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
              <Link to="/" className="flex items-center gap-1.5 select-none group shrink-0">
                <div className="rounded-xl overflow-hidden shadow-xs border border-secondary-150">
                  <img src="/shopnear-logo.png" alt="ShopNear Logo" className="h-7 w-7 object-cover group-hover:scale-105 transition-transform" />
                </div>
                <span className="text-base sm:text-lg font-black text-secondary-900 tracking-tight">
                  Shop<span className="text-primary-500">Near</span>
                </span>
              </Link>

              {/* Location button next to the logo & name */}
              <button
                onClick={getCurrentLocation}
                disabled={locationLoading}
                className="flex items-center gap-1 text-[10px] sm:text-xs text-secondary-600 font-bold select-none bg-secondary-100 hover:bg-secondary-200 border border-secondary-200 px-2.5 py-1 rounded-full transition-all cursor-pointer truncate max-w-[150px] sm:max-w-[300px]"
              >
                <MapPinIcon className={`h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 ${location ? 'text-primary-500' : 'text-secondary-400'}`} />
                <span className="truncate">
                  {locationLoading ? 'Detecting…' : locationLabel}
                </span>
                <ChevronDownIcon className="h-2.5 w-2.5 text-secondary-500 shrink-0" />
              </button>
            </div>

            {/* "Services" pill switch */}
            <Link
              to="/services"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider text-primary-700 bg-primary-50 hover:bg-primary-100 border border-primary-200 shadow-xs active:scale-95 transition-all shrink-0"
            >
              <WrenchScrewdriverIcon className="h-3 w-3" />
              Services
            </Link>
          </div>

          {/* Row 2: Search Box & 3 Right Icons */}
          <div className="flex items-center gap-3">
            {/* Search Input Box */}
            <form onSubmit={handleSearch} className="flex-1 relative">
              <input
                type="text"
                placeholder="Search products, shops, categories..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-secondary-50 border border-secondary-200 rounded-2xl pl-11 pr-4 py-2.5 text-sm placeholder:text-secondary-400 focus:outline-none focus:ring-2 focus:ring-primary-400 focus:bg-white transition-all shadow-inner"
              />
              <MagnifyingGlassIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-secondary-400" />
            </form>

            {/* Icons list: Heart, Checklist, Hamburger Menu */}
            <div className="flex items-center gap-1.5">
              {/* Favorites (Heart) */}
              <button
                onClick={() => navigate(isAuthenticated ? '/favorites' : '/login')}
                className="p-2 rounded-xl text-secondary-600 hover:text-rose-500 hover:bg-rose-50 transition-colors"
                aria-label="Favorites"
              >
                <HeartIcon className="h-6 w-6" />
              </button>

              {/* Orders/Checklist */}
              <button
                onClick={() => navigate(isAuthenticated ? '/orders' : '/login')}
                className="p-2 rounded-xl text-secondary-600 hover:text-emerald-600 hover:bg-emerald-50 transition-colors"
                aria-label="My Orders"
              >
                <ClipboardDocumentListIcon className="h-6 w-6" />
              </button>

              {/* Hamburger Menu (Menu) */}
              <button
                onClick={() => setDrawerOpen(true)}
                className="p-2 rounded-xl text-secondary-600 hover:text-primary-600 hover:bg-primary-50 transition-colors"
                aria-label="Menu"
              >
                <Bars3Icon className="h-6 w-6" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ─── NAVIGATION DRAWER ──────────────────────────────────────── */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 overflow-hidden">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="absolute inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            />

            {/* Sliding Panel */}
            <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 220 }}
                className="w-screen max-w-md bg-white shadow-2xl flex flex-col h-full overflow-y-auto"
              >
                {/* Drawer Header */}
                <div className="px-6 py-5 border-b border-secondary-100 flex items-center justify-between bg-secondary-50/50">
                  <div className="flex items-center gap-2">
                    <img src="/shopnear-logo.png" alt="ShopNear Logo" className="h-7 w-7 object-cover" />
                    <span className="text-lg font-black text-secondary-900 tracking-tight">ShopNear Menu</span>
                  </div>
                  <button
                    onClick={() => setDrawerOpen(false)}
                    className="p-2 rounded-xl text-secondary-500 hover:text-secondary-700 hover:bg-secondary-100 transition-colors"
                  >
                    <XMarkIcon className="h-5 w-5" />
                  </button>
                </div>

                {/* Drawer Content */}
                <div className="flex-1 py-6 px-6 space-y-6">
                  {isAuthenticated ? (
                    <>
                      {/* Authenticated User Block */}
                      <div className="p-4 bg-gradient-to-br from-primary-500/10 to-primary-600/5 border border-primary-100 rounded-2xl flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-base font-black shadow-md">
                          {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-secondary-900 truncate">{user?.fullName}</p>
                          <p className="text-xs text-secondary-500 truncate">{user?.email}</p>
                          <span className="inline-block mt-1 px-2 py-0.5 rounded bg-primary-100 text-primary-800 text-[9px] font-black uppercase tracking-wider">
                            {user?.role}
                          </span>
                        </div>
                      </div>

                      {/* General Menu Items */}
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-wider px-3 mb-2">Account Options</p>
                        {[
                          { to: '/profile', label: 'My Profile', icon: UserIcon, color: 'text-primary-500 hover:bg-primary-50/55' },
                          { to: '/cart', label: `My Cart (${cartCount})`, icon: ShoppingCartIcon, color: 'text-sky-500 hover:bg-sky-50/55' },
                          { to: '/orders', label: 'Order History', icon: ClipboardDocumentListIcon, color: 'text-emerald-500 hover:bg-emerald-50/55' },
                          { to: '/my-bookings', label: 'My Bookings', icon: CalendarDaysIcon, color: 'text-purple-500 hover:bg-purple-50/55' },
                          { to: '/favorites', label: 'Favorite Shops', icon: HeartIcon, color: 'text-rose-500 hover:bg-rose-50/55' },
                          { to: '/credit-accounts', label: 'My Credit Line', icon: BuildingStorefrontIcon, color: 'text-amber-500 hover:bg-amber-50/55' },
                        ].map((item) => (
                          <Link
                            key={item.to}
                            to={item.to}
                            onClick={() => setDrawerOpen(false)}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-secondary-700 transition-colors ${item.color}`}
                          >
                            <item.icon className="h-5 w-5" />
                            <span>{item.label}</span>
                          </Link>
                        ))}
                      </div>

                      {/* Business Owner/Admin links */}
                      {user?.role === 'shop_owner' && (
                        <div className="pt-4 border-t border-secondary-100">
                          <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-wider px-3 mb-2">Shop Console</p>
                          <Link
                            to="/dashboard/my-shops"
                            onClick={() => setDrawerOpen(false)}
                            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-primary-600 bg-primary-50 hover:bg-primary-100 transition-colors"
                          >
                            <BuildingStorefrontIcon className="h-5 w-5" />
                            <span>Manage My Shops</span>
                          </Link>
                        </div>
                      )}

                      {user?.role === 'admin' && (
                        <div className="pt-4 border-t border-secondary-100">
                          <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-wider px-3 mb-2">Admin Console</p>
                          <Link
                            to="/admin/dashboard"
                            onClick={() => setDrawerOpen(false)}
                            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-amber-600 bg-amber-50 hover:bg-amber-100 transition-colors"
                          >
                            <Cog6ToothIcon className="h-5 w-5" />
                            <span>Admin Dashboard</span>
                          </Link>
                        </div>
                      )}

                      {/* Logout */}
                      <div className="pt-6 border-t border-secondary-100">
                        <button
                          onClick={() => { logout(); setDrawerOpen(false); }}
                          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <ArrowRightOnRectangleIcon className="h-5 w-5" />
                          <span>Logout</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* Guest User Block */}
                      <div className="p-5 text-center bg-secondary-50 border border-secondary-100 rounded-2xl space-y-3">
                        <h4 className="text-base font-extrabold text-secondary-900">Welcome to ShopNear</h4>
                        <p className="text-xs text-secondary-500 leading-relaxed font-medium">Login to track orders, manage bookings, save favorite shops, and get credit access.</p>
                      </div>
                      <div className="space-y-3 pt-2">
                        <Link
                          to="/login"
                          onClick={() => setDrawerOpen(false)}
                          className="block w-full py-3 text-center bg-primary-600 text-white rounded-xl text-sm font-bold hover:bg-primary-700 shadow-md shadow-primary-500/10 active:scale-98 transition-all"
                        >
                          Login to Account
                        </Link>
                        <Link
                          to="/register"
                          onClick={() => setDrawerOpen(false)}
                          className="block w-full py-3 text-center bg-secondary-100 text-secondary-800 border border-secondary-200 rounded-xl text-sm font-bold hover:bg-secondary-200 active:scale-98 transition-all"
                        >
                          Create New Account
                        </Link>
                      </div>
                    </>
                  )}
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* ─── HOME PAGE MAIN SECTIONS ───────────────────────────────── */}
      <main className="container-custom mt-6 space-y-8">

        {/* ─── SECTION 1: CATEGORIES ROW ───────────────────────────── */}
        <section className="bg-white p-5 rounded-2xl border border-secondary-100 shadow-xs">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-[13px] font-black text-secondary-900 tracking-tight uppercase flex items-center gap-1.5">
              <span className="w-1.5 h-4 bg-primary-500 rounded-full" />
              Categories
            </h2>
          </div>

          {allShopsL ? (
            <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex-shrink-0 flex flex-col items-center gap-2 animate-pulse w-16">
                  <div className="w-14 h-14 rounded-2xl bg-secondary-100" />
                  <div className="h-3 bg-secondary-100 rounded w-12" />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide" style={{ scrollSnapType: 'x mandatory' }}>
              {categories.map((cat) => {
                return (
                  <Link
                    key={cat.value}
                    to={`/search?categoryGroup=${cat.value}`}
                    className="flex flex-col items-center group cursor-pointer flex-shrink-0 w-16 select-none scroll-snap-align-start"
                  >
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border transition-all duration-300 shadow-xs group-hover:scale-110 group-hover:-translate-y-1 group-hover:shadow-md ${cat.color}`}>
                      <cat.Icon size={22} />
                    </div>
                    <span className="mt-2 text-[10px] font-black text-secondary-700 group-hover:text-primary-600 transition-colors text-center truncate w-full tracking-tight">
                      {cat.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* ─── STATIC BANNER: EVERYTHING NEAR YOU ───────────────────── */}
        <section 
          className="relative overflow-hidden rounded-3xl text-white shadow-lg hover:shadow-xl transition-all duration-300 flex flex-col md:flex-row items-center justify-between" 
          style={{ backgroundColor: '#ee8026' }}
        >
          {/* Subtle light glow effect */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-white/10 via-transparent to-transparent pointer-events-none" />

          {/* Left Text Content */}
          <div className="relative z-10 p-8 sm:p-10 md:p-12 text-left flex-1">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-white leading-tight">
              Everything<br />Near You.
            </h2>
            <p className="text-white/90 font-semibold mt-3 text-sm sm:text-base md:text-lg tracking-wide">
              Find. Compare. Buy.
            </p>
            <button
              onClick={() => navigate('/search')}
              className="mt-6 px-7 py-3 bg-white text-black font-extrabold rounded-xl text-sm sm:text-base hover:bg-neutral-100 active:scale-95 transition-all shadow-md inline-flex items-center"
            >
              Shop Now
            </button>
          </div>

          {/* Right Image Content */}
          <div className="relative z-10 w-full md:w-1/2 flex justify-center md:justify-end items-center px-6 md:px-12 pb-8 md:pb-0">
            <img 
              src="/everything-near-you.png" 
              alt="Everything Near You illustration" 
              className="w-48 h-48 sm:w-64 sm:h-64 md:w-80 md:h-80 object-contain hover:scale-105 transition-transform duration-500"
            />
          </div>
        </section>

        {/* ─── SECTION 2: POSTERS CAROUSEL ─────────────────────────── */}
        <section>
          <PosterSlider slides={sliderSlides} navigate={navigate} />
        </section>

        {/* ─── SECTION 3: POPULAR (FAMOUS NEARBY) ────────────────────── */}
        <section className="bg-white p-6 rounded-3xl border border-secondary-100 shadow-xs">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-secondary-900 tracking-tight flex items-center gap-2">
                <span className="w-1 h-5 bg-primary-500 rounded-full" />
                Popular Products
              </h2>
              <p className="text-secondary-500 text-xs mt-1 font-medium">Trending items and top products near you</p>
            </div>
            <Link to="/products" className="inline-flex items-center gap-0.5 text-xs font-extrabold text-primary-600 hover:text-primary-700 transition-colors uppercase tracking-wider">
              See All <ChevronRightIcon className="h-3 w-3" />
            </Link>
          </div>

          <HScroll loading={popularProductsL} skeletonCount={5} emptyMsg="No popular products found nearby.">
            {popularProducts.map((product) => {
              const discount = product.mrp > product.price 
                ? Math.round(((product.mrp - product.price) / product.mrp) * 100) 
                : 0;
              return (
                <motion.div
                  key={product._id}
                  whileHover={{ y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="flex-shrink-0 w-44 bg-white rounded-2xl overflow-hidden border border-secondary-150 shadow-sm hover:shadow-[0_12px_32px_rgba(249,115,22,0.08)] hover:border-primary-100 transition-all duration-300 cursor-pointer group flex flex-col select-none"
                  onClick={() => navigate(`/products/${product._id}`)}
                >
                  {/* Product Image Banner */}
                  <div className="relative h-28 overflow-hidden bg-secondary-100 flex-shrink-0">
                    <img
                      src={getImgUrl(product.images?.[0]?.url)}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    
                    {/* Discount Badge */}
                    {discount > 0 && (
                      <span className="absolute top-2 left-2 bg-green-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full shadow-sm">
                        {discount}% OFF
                      </span>
                    )}

                    {/* Out of Stock overlay */}
                    {!product.isInStock && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                        <span className="bg-white text-secondary-700 text-[10px] font-bold px-2 py-0.5 rounded-full">Out of Stock</span>
                      </div>
                    )}
                    
                    {/* Distance */}
                    {location && product.distance != null && (
                      <span className="absolute top-2 right-2 bg-white/95 text-secondary-800 text-[9px] font-black px-2 py-0.5 rounded-full flex items-center gap-0.5 shadow-sm border border-secondary-100">
                        <MapPinIcon className="h-2.5 w-2.5 text-primary-500" />{product.distance} km
                      </span>
                    )}
                  </div>

                  {/* Card Details */}
                  <div className="p-3 flex flex-col flex-1 gap-1">
                    {product.shopName && (
                      <span className="text-[9px] font-black text-primary-600 uppercase tracking-wider truncate">
                        {product.shopName}
                      </span>
                    )}
                    <h3 className="font-extrabold text-secondary-900 text-xs truncate group-hover:text-primary-600 transition-colors leading-snug">
                      {product.name}
                    </h3>
                    
                    {/* Price and Add to Cart */}
                    <div className="flex items-baseline gap-1 mt-0.5">
                      <span className="text-secondary-950 font-black text-xs">₹{product.price?.toLocaleString('en-IN')}</span>
                      {discount > 0 && (
                        <span className="text-secondary-400 text-[10px] line-through">₹{product.mrp?.toLocaleString('en-IN')}</span>
                      )}
                    </div>
                    
                    <button
                      onClick={(e) => handleAddToCart(e, product)}
                      disabled={!product.isInStock}
                      className={`w-full mt-2.5 py-1.5 flex items-center justify-center gap-1 rounded-xl text-[10px] font-black transition-all ${
                        product.isInStock
                          ? 'bg-primary-600 text-white hover:bg-primary-700 shadow-sm shadow-primary-600/20'
                          : 'bg-secondary-100 text-secondary-400 cursor-not-allowed'
                      }`}
                    >
                      <ShoppingCartIcon className="h-3 w-3" />
                      {product.isInStock ? 'Add to Cart' : 'Out of Stock'}
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </HScroll>
        </section>

        {/* ─── SECTION 4: SHOPS (PARTNERS LIST) ────────────────────── */}
        <section className="bg-white p-6 rounded-3xl border border-secondary-100 shadow-xs">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-secondary-900 tracking-tight flex items-center gap-2">
                <span className="w-1 h-5 bg-primary-500 rounded-full" />
                Partner Shops
              </h2>
              <p className="text-secondary-500 text-xs mt-1 font-medium">Explore top-rated neighborhood stores</p>
            </div>
            <Link to="/shops" className="inline-flex items-center gap-0.5 text-xs font-extrabold text-primary-600 hover:text-primary-700 transition-colors uppercase tracking-wider">
              See All <ChevronRightIcon className="h-3 w-3" />
            </Link>
          </div>

          <HScroll loading={allShopsL} skeletonCount={5} emptyMsg="No partner shops found.">
            {allShops.map((shop) => (
              <motion.div
                key={shop._id}
                whileHover={{ y: -6 }}
                transition={{ duration: 0.2 }}
                onClick={() => navigate(`/shops/${shop._id}`)}
                className="flex-shrink-0 w-44 bg-white rounded-2xl overflow-hidden border border-secondary-150 shadow-sm hover:shadow-[0_12px_32px_rgba(249,115,22,0.08)] hover:border-primary-100 transition-all duration-300 cursor-pointer group flex flex-col select-none"
              >
                {/* Shop Image Banner */}
                <div className="relative h-28 overflow-hidden bg-secondary-100 flex-shrink-0">
                  <img
                    src={getImgUrl(shop.images?.[0]?.url)}
                    alt={shop.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  
                  {/* Rating Badge */}
                  {shop.rating > 0 && (
                    <span className="absolute bottom-2 left-2.5 bg-black/55 backdrop-blur-xs px-2 py-0.5 rounded-lg flex items-center gap-0.5 border border-white/10 text-white text-[10px] font-black">
                      <StarSolid className="h-2.5 w-2.5 text-amber-400" />
                      {shop.rating.toFixed(1)}
                    </span>
                  )}
                  
                  {/* Distance */}
                  {location && shop.distance != null && (
                    <span className="absolute top-2 right-2.5 bg-white/95 text-secondary-800 text-[9px] font-black px-2 py-0.5 rounded-full flex items-center gap-0.5 shadow-sm border border-secondary-100">
                      <MapPinIcon className="h-2.5 w-2.5 text-primary-500" />{shop.distance} km
                    </span>
                  )}
                </div>

                {/* Card Details */}
                <div className="p-3 flex flex-col flex-1 gap-1">
                  <span className="text-[9px] font-black text-primary-600 uppercase tracking-wider">
                    {getCategoryLabel(shop.businessCategory)}
                  </span>
                  <h3 className="font-extrabold text-secondary-900 text-xs truncate group-hover:text-primary-600 transition-colors flex items-center gap-1">
                    {shop.name}
                    <CheckBadgeIcon className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />
                  </h3>
                  <div className="flex items-center justify-between pt-1 mt-auto">
                    <span className="text-[9px] font-bold text-secondary-400">
                      {shop.isDeliveryAvailable ? 'Delivery' : 'Pickup'}
                    </span>
                    <span className="text-[9px] font-black text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-md">
                      Open
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </HScroll>
        </section>

        {/* ─── SECTION 5: SERVICES ROW ─────────────────────────────── */}
        <section className="bg-white p-6 rounded-3xl border border-secondary-100 shadow-xs">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-secondary-900 tracking-tight flex items-center gap-2">
                <span className="w-1 h-5 bg-primary-500 rounded-full" />
                Professional Services
              </h2>
              <p className="text-secondary-500 text-xs mt-1 font-medium">Book top-rated home and local services instantly</p>
            </div>
            <Link to="/services" className="inline-flex items-center gap-0.5 text-xs font-extrabold text-primary-600 hover:text-primary-700 transition-colors uppercase tracking-wider">
              See All <ChevronRightIcon className="h-3 w-3" />
            </Link>
          </div>

          <HScroll loading={svcsL} skeletonCount={5} emptyMsg="Services list is loading or empty.">
            {services.map((service) => {
              const meta = SVC_META[service.categoryDetails?.icon || service.category] || SVC_META.other;
              return (
                <motion.div
                  key={service._id}
                  whileHover={{ y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="flex-shrink-0 w-44 bg-white rounded-2xl overflow-hidden border border-secondary-150 shadow-sm hover:shadow-[0_12px_32px_rgba(59,130,246,0.08)] hover:border-blue-100 transition-all duration-300 cursor-pointer group flex flex-col select-none"
                  onClick={() => navigate(`/services/${service._id}`)}
                >
                  <div className="relative h-28 overflow-hidden bg-secondary-50 flex-shrink-0" style={{ backgroundColor: meta.bg }}>
                    {service.images?.[0]?.url ? (
                      <img
                        src={getImgUrl(service.images[0].url)}
                        alt={service.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        onError={(e) => { e.target.onerror = null; }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center" style={{ color: meta.text, opacity: 0.35 }}>
                        <meta.Icon size={40} />
                      </div>
                    )}
                    
                    {service.rating > 0 && (
                      <span className="absolute bottom-2 left-2.5 bg-black/55 backdrop-blur-xs px-2 py-0.5 rounded-lg flex items-center gap-0.5 border border-white/10 text-white text-[10px] font-black">
                        <StarSolid className="h-2.5 w-2.5 text-amber-400" />
                        {service.rating.toFixed(1)}
                      </span>
                    )}
                  </div>

                  <div className="p-3 flex flex-col flex-1 gap-1">
                    <span className="inline-block text-[9px] font-black uppercase tracking-wider" style={{ color: meta.text }}>
                      {meta.label}
                    </span>
                    <h3 className="font-extrabold text-secondary-900 text-xs line-clamp-1 group-hover:text-primary-600 transition-colors">
                      {service.name}
                    </h3>
                    
                    <div className="flex items-center justify-between pt-1 mt-auto">
                      <span className="text-secondary-400 text-[10px] font-bold flex items-center gap-0.5">
                        <ClockIcon className="h-3 w-3" />{service.durationMinutes}m
                      </span>
                      <span className="text-primary-600 font-extrabold text-xs">₹{service.basePrice?.toLocaleString('en-IN')}</span>
                    </div>

                    <button
                      onClick={(e) => { e.stopPropagation(); navigate(`/services/${service._id}`); }}
                      className="w-full mt-2.5 py-1.5 bg-secondary-900 text-white hover:bg-primary-600 rounded-xl text-[10px] font-bold transition-colors text-center shadow-xs"
                    >
                      Book Now
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </HScroll>
        </section>

        {/* ─── SECTION 6: HOW IT WORKS ─────────────────────────────── */}
        <section className="bg-white p-6 rounded-2xl border border-secondary-100 shadow-xs">
          <div className="text-center max-w-md mx-auto mb-8">
            <h2 className="text-base font-black text-secondary-900 tracking-tight uppercase">How ShopNear Works</h2>
            <p className="text-secondary-400 text-[10px] mt-1 font-medium">From neighborhood discovery to your doorstep in three steps</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 max-w-3xl mx-auto">
            {[
              { n: '01', bg: '#fff7ed', ic: '#ea580c', Icon: MapPinIcon, title: 'Share Location', desc: 'Allow access or type your address to view local stores.' },
              { n: '02', bg: '#fff7ed', ic: '#f97316', Icon: MagnifyingGlassIcon, title: 'Browse Products', desc: 'Browse categories and check live stock in shops.' },
              { n: '03', bg: '#ecfdf5', ic: '#059669', Icon: CheckBadgeIcon, title: 'Order or Book', desc: 'Securely buy product items or schedule service appointments.' },
            ].map(({ n, bg, ic, Icon, title, desc }, i) => (
              <div key={n} className="relative flex flex-col items-center text-center p-5 rounded-2xl border border-secondary-100 bg-white hover:shadow-md transition-shadow group">
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-white px-2.5 text-[10px] font-black text-secondary-300">{n}</span>
                <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-3 group-hover:scale-105 transition-transform" style={{ backgroundColor: bg }}>
                  <Icon className="h-6 w-6" style={{ color: ic }} />
                </div>
                <h3 className="font-extrabold text-secondary-900 text-xs mb-1">{title}</h3>
                <p className="text-secondary-400 text-[11px] leading-relaxed font-medium">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ─── SECTION 7: TRUST NUMBERS ────────────────────────────── */}
        <section className="bg-white p-5 rounded-2xl border border-secondary-100 shadow-xs">
          <div className="grid grid-cols-2 md:grid-cols-4 divide-y divide-secondary-100 md:divide-y-0 md:divide-x divide-secondary-100">
            {[
              { value: '500+', label: 'Partner Shops', Icon: BuildingStorefrontIcon },
              { value: '50+', label: 'Service Categories', Icon: WrenchScrewdriverIcon },
              { value: '10+', label: 'Cities Covered', Icon: MapPinIcon },
              { value: '100%', label: 'Verified Partners', Icon: CheckBadgeIcon },
            ].map(({ value, label, Icon }, i) => (
              <div key={label} className="flex flex-col items-center gap-1 py-4 px-6 text-center">
                <Icon className="h-5 w-5 text-primary-500 mb-0.5" />
                <span className="text-xl font-black text-secondary-900">{value}</span>
                <span className="text-secondary-400 text-[9px] font-black uppercase tracking-wider">{label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ─── SECTION 8: PROVIDER CTA ─────────────────────────────── */}
        {user?.role !== 'customer' && (
          <section className="relative overflow-hidden rounded-3xl p-8 md:p-10 text-white shadow-xl" style={{ background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)' }}>
            <div className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full opacity-35" style={{ background: 'radial-gradient(circle, #f97316 0%, transparent 70%)' }} />
            <div className="relative z-10 max-w-2xl">
              <h2 className="text-xl md:text-2xl font-black mb-2">Are you a Business Owner?</h2>
              <p className="text-secondary-300 text-xs leading-relaxed mb-6 font-medium">
                Put your local shop on the map or start booking client appointments directly through our automated calendar console.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  to={user?.role === 'shop_owner' ? '/dashboard/my-shops' : '/register?role=shop_owner'}
                  className="px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold shadow-md shadow-primary-500/10 active:scale-98 transition-all"
                >
                  List Your Shop
                </Link>
                <Link
                  to={user?.role === 'shop_owner' ? '/dashboard/my-shops' : '/register?role=shop_owner'}
                  className="px-5 py-2.5 bg-white/10 hover:bg-white/15 text-white rounded-xl text-xs font-bold border border-white/10 active:scale-98 transition-all"
                >
                  Offer a Service
                </Link>
              </div>
            </div>
          </section>
        )}

      </main>
    </div>
  );
}
