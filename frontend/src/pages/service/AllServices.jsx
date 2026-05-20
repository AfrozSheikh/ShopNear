import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  ArrowRightIcon,
  ClockIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  WrenchScrewdriverIcon,
  CalendarDaysIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
import {
  FaScissors, FaWrench, FaShirt, FaBolt, FaDroplet, FaBroom,
  FaBook, FaHeartPulse, FaDumbbell, FaCamera, FaScrewdriverWrench,
  FaLayerGroup, FaHouse,
} from 'react-icons/fa6';
import { servicesApi } from '../../api/services';
import toast from 'react-hot-toast';

/* ─── Category metadata ──────────────────────────────────────── */
const SERVICE_CATEGORIES = [
  { value: 'salon',       label: 'Salon & Beauty', Icon: FaScissors,          color: 'bg-fuchsia-50 text-fuchsia-600 border-fuchsia-100' },
  { value: 'repair',      label: 'Repair',          Icon: FaWrench,            color: 'bg-amber-50 text-amber-600 border-amber-100' },
  { value: 'tailoring',   label: 'Tailoring',       Icon: FaShirt,             color: 'bg-purple-50 text-purple-600 border-purple-100' },
  { value: 'electrical',  label: 'Electrical',      Icon: FaBolt,              color: 'bg-yellow-50 text-yellow-600 border-yellow-100' },
  { value: 'plumbing',    label: 'Plumbing',        Icon: FaDroplet,           color: 'bg-blue-50 text-blue-600 border-blue-100' },
  { value: 'cleaning',    label: 'Cleaning',        Icon: FaBroom,             color: 'bg-teal-50 text-teal-600 border-teal-100' },
  { value: 'tutoring',    label: 'Tutoring',        Icon: FaBook,              color: 'bg-indigo-50 text-indigo-600 border-indigo-100' },
  { value: 'healthcare',  label: 'Healthcare',      Icon: FaHeartPulse,        color: 'bg-rose-50 text-rose-600 border-rose-100' },
  { value: 'fitness',     label: 'Fitness',         Icon: FaDumbbell,          color: 'bg-orange-50 text-orange-600 border-orange-100' },
  { value: 'photography', label: 'Photography',     Icon: FaCamera,            color: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
  { value: 'other',       label: 'Other',           Icon: FaScrewdriverWrench, color: 'bg-secondary-50 text-secondary-600 border-secondary-100' },
];

const CATEGORY_MAP = Object.fromEntries(SERVICE_CATEGORIES.map((c) => [c.value, c]));

const TABS = [
  { id: 'all',         label: 'Featured' },
  { id: 'home_service', label: 'Home Service' },
  { id: 'visit_shop',  label: 'Visit Shop' },
  { id: 'top_rated',   label: 'Top Rated' },
  { id: 'newest',      label: 'Newest' },
];

const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" fill="%23f5f3ff"><rect width="400" height="300"/></svg>'
);

/* ─── Reveal wrapper ─────────────────────────────────────────── */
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

/* ─── Service Banner Slider ──────────────────────────────────── */
const ServiceBannerSlider = ({ services, navigate }) => {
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

  const onPointerDown = (e) => setDragX(e.clientX);
  const onPointerUp   = (e) => {
    if (dragX === null) return;
    const diff = dragX - e.clientX;
    if (Math.abs(diff) > 45) { go(diff > 0 ? 1 : -1); kickAuto(); }
    setDragX(null);
  };

  const offset = (i) => {
    let o = i - idx;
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
  const active = services[idx];

  return (
    <div
      className="relative select-none"
      onMouseEnter={() => { setPaused(true); clearInterval(autoRef.current); }}
      onMouseLeave={() => { setPaused(false); kickAuto(); setDragX(null); }}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
    >
      {/* Ambient backdrop */}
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
              backgroundImage: `url(${active?.images?.[0]?.url || PLACEHOLDER})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center 25%',
              filter: 'blur(28px) brightness(0.45) saturate(1.4)',
            }}
          />
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/40" />
      </div>

      {/* Card stage */}
      <div className="relative h-60 sm:h-80 md:h-96 py-4" style={{ perspective: '1300px' }}>
        {services.map((service, i) => {
          const o = offset(i);
          if (Math.abs(o) > 2) return null;
          const isActive = o === 0;
          const props    = cardProps(o);
          const catInfo  = CATEGORY_MAP[service.category];
          const ep = service.discountPrice && service.discountPrice < service.basePrice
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
                className="w-full h-full rounded-2xl md:rounded-3xl overflow-hidden"
                style={{
                  boxShadow: isActive
                    ? '0 32px 80px rgba(0,0,0,0.55), 0 8px 20px rgba(0,0,0,0.3)'
                    : '0 8px 24px rgba(0,0,0,0.2)',
                }}
              >
                {service.images?.[0]?.url ? (
                  <img
                    src={service.images[0].url}
                    alt={service.name}
                    className="w-full h-full object-cover"
                    style={{ objectPosition: 'center 25%' }}
                    onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }}
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-violet-700 to-purple-900 flex items-center justify-center">
                    {catInfo?.Icon && React.createElement(catInfo.Icon, { size: 72, className: 'text-white/20' })}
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
                        <span className="inline-block bg-white/15 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full mb-2 border border-white/20 uppercase tracking-wide capitalize">
                          {service.category}
                        </span>
                        <h2 className="text-white font-extrabold text-lg md:text-2xl leading-tight drop-shadow-sm">
                          {service.name}
                        </h2>
                        <p className="text-white/70 text-xs flex items-center gap-1 mt-1.5">
                          <ClockIcon className="h-3 w-3 flex-shrink-0" />
                          <span>{service.durationMinutes} min</span>
                          {service.shop?.name && (
                            <><span className="mx-1">·</span><span className="truncate">{service.shop.name}</span></>
                          )}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2 flex-shrink-0">
                        {service.rating > 0 && (
                          <div className="flex items-center gap-1 bg-black/55 backdrop-blur-md px-2.5 py-1.5 rounded-full shadow">
                            <StarSolid className="h-3.5 w-3.5 text-amber-400" />
                            <span className="text-white font-bold text-sm">{service.rating.toFixed(1)}</span>
                          </div>
                        )}
                        <div className="bg-violet-600/90 backdrop-blur-md px-3 py-1.5 rounded-full shadow">
                          <span className="text-white font-bold text-sm">₹{ep?.toLocaleString('en-IN')}</span>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Nav arrows */}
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

      {/* Progress pills */}
      {count > 1 && (
        <div className="flex justify-center items-center gap-1.5 pt-3 pb-1">
          {services.map((_, i) => (
            <button
              key={i}
              onClick={() => { setIdx(i); kickAuto(); }}
              className="h-1.5 rounded-full transition-all duration-300"
              style={{ width: i === idx ? 24 : 6, backgroundColor: i === idx ? '#7c3aed' : '#cbd5e1' }}
            />
          ))}
        </div>
      )}
    </div>
  );
};

/* ─── Compact Service Card ───────────────────────────────────── */
const CompactServiceCard = ({ service, onClick }) => {
  const catInfo = CATEGORY_MAP[service.category] || {};
  const ep = service.discountPrice && service.discountPrice < service.basePrice
    ? service.discountPrice : service.basePrice;

  return (
    <motion.div
      whileHover={{ y: -5 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="bg-white rounded-2xl overflow-hidden border border-secondary-100 shadow-[0_2px_12px_rgba(0,0,0,0.06)] hover:shadow-[0_10px_30px_rgba(0,0,0,0.12)] transition-shadow duration-300 cursor-pointer group"
      onClick={onClick}
      style={{ width: 200 }}
    >
      <div className="relative h-36 overflow-hidden bg-gradient-to-br from-violet-50 to-purple-100">
        {service.images?.[0]?.url ? (
          <img
            src={service.images[0].url}
            alt={service.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
            onError={(e) => { e.target.onerror = null; }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-purple-200">
            {catInfo.Icon && React.createElement(catInfo.Icon, { size: 40 })}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />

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
        {service.serviceType === 'home_service' && (
          <span className="absolute top-2 left-2 bg-orange-500/90 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
            <FaHouse size={8} /> Home
          </span>
        )}
      </div>
      <div className="p-2.5">
        <h3 className="font-bold text-[13px] text-secondary-900 truncate group-hover:text-primary-600 transition-colors leading-snug">
          {service.name}
        </h3>
        <div className="flex items-center gap-1 text-[11px] text-secondary-400 mt-0.5">
          <ClockIcon className="h-3 w-3 flex-shrink-0" />
          <span>{service.durationMinutes} min</span>
        </div>
        <p className="text-violet-600 font-extrabold text-[13px] mt-1">₹{ep?.toLocaleString('en-IN')}</p>
      </div>
    </motion.div>
  );
};

/* ─── Skeleton ───────────────────────────────────────────────── */
const SkeletonCompact = () => (
  <div className="rounded-2xl overflow-hidden border border-secondary-100 animate-pulse bg-white flex-shrink-0" style={{ width: 200 }}>
    <div className="h-36 bg-violet-50" />
    <div className="p-2.5 space-y-1.5">
      <div className="h-3 bg-secondary-100 rounded-lg w-4/5" />
      <div className="h-2.5 bg-secondary-100 rounded-lg w-3/5" />
      <div className="h-2.5 bg-secondary-100 rounded-lg w-2/5" />
    </div>
  </div>
);

/* ─── Horizontal Service Row ─────────────────────────────────── */
const HorizontalServiceRow = ({ services, loading = false, navigate }) => {
  const scrollRef = useRef(null);
  const scroll = (dir) => scrollRef.current?.scrollBy({ left: dir * 420, behavior: 'smooth' });

  if (loading) {
    return (
      <div className="flex gap-3 overflow-x-hidden pb-1">
        {[1, 2, 3, 4, 5].map((i) => <SkeletonCompact key={i} />)}
      </div>
    );
  }

  if (!services.length) {
    return (
      <div className="py-8 text-center rounded-2xl bg-secondary-50 border border-secondary-100">
        <WrenchScrewdriverIcon className="h-8 w-8 text-secondary-300 mx-auto mb-2" />
        <p className="text-secondary-500 text-sm font-medium">No services yet</p>
      </div>
    );
  }

  return (
    <div className="relative group/row">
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
        {services.map((service) => (
          <div key={service._id} className="flex-shrink-0">
            <CompactServiceCard service={service} onClick={() => navigate(`/services/${service._id}`)} />
          </div>
        ))}
      </div>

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

/* ─── Category Section ───────────────────────────────────────── */
const ServiceCategorySection = ({ catValue, services, navigate, sectionRef }) => {
  const cat    = CATEGORY_MAP[catValue] || { label: catValue, Icon: FaScrewdriverWrench, color: 'bg-secondary-50 text-secondary-600 border-secondary-100' };
  const ref    = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });

  return (
    <motion.section
      ref={(node) => { ref.current = node; if (sectionRef) sectionRef.current = node; }}
      initial={{ opacity: 0, y: 28 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="py-6 border-t border-secondary-100"
      id={`cat-${catValue}`}
    >
      <div className="container-custom">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${cat.color}`}>
              {cat.Icon && <cat.Icon size={17} />}
            </div>
            <div>
              <h2 className="font-extrabold text-secondary-900 text-[17px] leading-tight">{cat.label}</h2>
              <p className="text-[11px] text-secondary-400 mt-0.5">
                {services.length} {services.length === 1 ? 'service' : 'services'}
              </p>
            </div>
          </div>
          <Link
            to={`/services?category=${catValue}`}
            className="inline-flex items-center gap-1 text-sm text-primary-600 font-semibold hover:text-primary-700 group/link"
          >
            View All <ArrowRightIcon className="h-3.5 w-3.5 group-hover/link:translate-x-0.5 transition-transform" />
          </Link>
        </div>
        <HorizontalServiceRow services={services} navigate={navigate} />
      </div>
    </motion.section>
  );
};

/* ─── Search Result Grid Card ────────────────────────────────── */
const SearchCard = ({ service, navigate }) => {
  const catInfo = CATEGORY_MAP[service.category] || {};
  const ep = service.discountPrice && service.discountPrice < service.basePrice
    ? service.discountPrice : service.basePrice;
  return (
    <motion.div
      whileHover={{ y: -4 }}
      onClick={() => navigate(`/services/${service._id}`)}
      className="bg-white rounded-2xl border border-secondary-100 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden group cursor-pointer"
    >
      <div className="relative h-40 bg-gradient-to-br from-violet-50 to-purple-100 overflow-hidden">
        {service.images?.[0]?.url ? (
          <img src={service.images[0].url} alt={service.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" onError={(e) => { e.target.style.display = 'none'; }} />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-purple-200">
            {catInfo.Icon && React.createElement(catInfo.Icon, { size: 48 })}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        {service.discountPrice && service.discountPrice < service.basePrice && (
          <span className="absolute top-2 right-2 bg-green-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
            {Math.round(((service.basePrice - service.discountPrice) / service.basePrice) * 100)}% OFF
          </span>
        )}
      </div>
      <div className="p-3">
        <p className="text-[10px] font-bold text-violet-600 uppercase tracking-wider mb-1 capitalize">{service.category}</p>
        <h3 className="font-bold text-[13px] text-secondary-900 group-hover:text-primary-600 leading-snug line-clamp-2 mb-1.5">{service.name}</h3>
        <div className="flex items-center justify-between">
          <span className="text-violet-600 font-extrabold text-sm">₹{ep?.toLocaleString('en-IN')}</span>
          <span className="text-secondary-400 text-[11px] flex items-center gap-0.5"><ClockIcon className="h-3 w-3" />{service.durationMinutes}m</span>
        </div>
      </div>
    </motion.div>
  );
};

/* ════════════════════════════════════════════════════════════════
   MAIN PAGE
   ════════════════════════════════════════════════════════════════ */
const AllServices = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [allServices, setAllServices] = useState([]);
  const [loading, setLoading]         = useState(true);
  const [activeTab, setActiveTab]     = useState('all');
  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [activeSearch, setActiveSearch] = useState(searchParams.get('q') || '');
  const [activeCategory, setActiveCategory] = useState(searchParams.get('category') || '');

  const categoryRefs = useRef({});

  useEffect(() => {
    const fetchAll = async () => {
      try {
        setLoading(true);
        const res = await servicesApi.getAllServices({ limit: 100, isActive: true });
        setAllServices(res.data.services || []);
      } catch {
        toast.error('Failed to load services');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  /* when URL has ?category=X, scroll to that section after load */
  useEffect(() => {
    const cat = searchParams.get('category');
    if (cat && !loading) {
      setActiveCategory(cat);
      setTimeout(() => {
        document.getElementById(`cat-${cat}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 400);
    }
  }, [loading, searchParams]);

  /* derived data */
  const bannerServices = useMemo(
    () => allServices.filter((s) => s.images?.length).slice(0, 8),
    [allServices]
  );

  const tabServices = useMemo(() => ({
    all:         [...allServices].sort((a, b) => (b.totalBookings || 0) - (a.totalBookings || 0)).slice(0, 20),
    home_service: allServices.filter((s) => s.serviceType === 'home_service' || s.serviceType === 'both').slice(0, 20),
    visit_shop:  allServices.filter((s) => s.serviceType === 'visit_shop' || s.serviceType === 'both').slice(0, 20),
    top_rated:   [...allServices].filter((s) => s.rating > 0).sort((a, b) => b.rating - a.rating).slice(0, 20),
    newest:      [...allServices].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 20),
  }), [allServices]);

  const categoryGroups = useMemo(
    () => SERVICE_CATEGORIES
      .map((cat) => ({ ...cat, services: allServices.filter((s) => s.category === cat.value).slice(0, 14) }))
      .filter((cat) => cat.services.length >= 1),
    [allServices]
  );

  const searchResults = useMemo(() => {
    if (!activeSearch && !activeCategory) return [];
    return allServices.filter((s) => {
      const matchSearch = !activeSearch || s.name.toLowerCase().includes(activeSearch.toLowerCase()) || s.category.toLowerCase().includes(activeSearch.toLowerCase()) || s.description?.toLowerCase().includes(activeSearch.toLowerCase());
      const matchCat    = !activeCategory || s.category === activeCategory;
      return matchSearch && matchCat;
    });
  }, [allServices, activeSearch, activeCategory]);

  const isFiltering = !!(activeSearch || activeCategory);

  const handleSearch = (e) => {
    e.preventDefault();
    setActiveSearch(searchInput.trim());
    setActiveCategory('');
  };

  const clearSearch = () => {
    setSearchInput('');
    setActiveSearch('');
    setActiveCategory('');
  };

  const scrollToCategory = (catValue) => {
    document.getElementById(`cat-${catValue}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-white">

      {/* ══ HERO ══════════════════════════════════════════════════ */}
      <div className="bg-gradient-to-br from-violet-700 via-purple-800 to-fuchsia-900 text-white">
        <div className="container-custom pt-10 pb-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center max-w-2xl mx-auto mb-8"
          >
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-1.5 rounded-full text-sm font-medium mb-4">
              <FaScrewdriverWrench size={14} />
              <span>{!loading && allServices.length > 0 ? `${allServices.length}+ services available` : 'Find local professionals'}</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold mb-3 leading-tight">
              Book Local Services
            </h1>
            <p className="text-purple-100 text-lg mb-6">
              Trusted professionals for any service — at home or at their shop
            </p>

            {/* Search bar */}
            <form onSubmit={handleSearch} className="relative max-w-xl mx-auto mb-5">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search services, e.g. haircut, plumbing..."
                className="w-full px-5 py-4 pl-12 pr-32 rounded-2xl text-secondary-900 text-base font-medium shadow-2xl focus:outline-none focus:ring-4 focus:ring-white/30"
              />
              <MagnifyingGlassIcon className="absolute left-4 top-4 h-5 w-5 text-secondary-400" />
              {searchInput && (
                <button type="button" onClick={() => { setSearchInput(''); setActiveSearch(''); }} className="absolute right-[88px] top-4 text-secondary-400 hover:text-secondary-600">
                  <XMarkIcon className="h-5 w-5" />
                </button>
              )}
              <button type="submit" className="absolute right-2 top-2 px-5 py-2 bg-violet-600 text-white rounded-xl font-semibold hover:bg-violet-700 transition-colors">
                Search
              </button>
            </form>

            {/* Category quick pills */}
            <div className="flex flex-wrap justify-center gap-2">
              {SERVICE_CATEGORIES.slice(0, 7).map((cat) => (
                <button
                  key={cat.value}
                  onClick={() => scrollToCategory(cat.value)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-sm font-medium transition-all"
                >
                  {cat.Icon && <cat.Icon size={11} />}
                  {cat.label.split(' ')[0]}
                </button>
              ))}
            </div>
          </motion.div>

          {/* Banner slider */}
          {(bannerServices.length > 0 || loading) && (
            <div className="rounded-3xl overflow-hidden bg-black/20">
              {loading && !bannerServices.length ? (
                <div className="h-64 sm:h-80 animate-pulse bg-white/10 rounded-3xl" />
              ) : bannerServices.length > 0 ? (
                <ServiceBannerSlider services={bannerServices} navigate={navigate} />
              ) : null}
            </div>
          )}
        </div>
      </div>

      {/* ══ STICKY CATEGORY NAV ═══════════════════════════════════ */}
      <div className="bg-white border-b border-secondary-100 sticky top-0 z-30 shadow-sm">
        <div className="container-custom">
          <div className="flex items-center gap-1 py-2.5 overflow-x-auto" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
            <button
              onClick={clearSearch}
              className="flex-shrink-0 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:text-violet-600 hover:bg-violet-50 transition-all"
            >
              <FaLayerGroup size={13} /> All
            </button>
            <div className="w-px h-5 bg-secondary-200 mx-1 flex-shrink-0" />
            {SERVICE_CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                onClick={() => scrollToCategory(cat.value)}
                className="flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:text-violet-600 hover:bg-violet-50 transition-all"
              >
                {cat.Icon && <cat.Icon size={12} />}
                <span>{cat.label.split(' ')[0]}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ══ SEARCH RESULTS ════════════════════════════════════════ */}
      {isFiltering && (
        <section className="py-8 bg-violet-50 border-b border-violet-100">
          <div className="container-custom">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-extrabold text-secondary-900">
                  {searchResults.length > 0 ? `${searchResults.length} results` : 'No results'}
                  {activeSearch && <span className="text-violet-600"> for "{activeSearch}"</span>}
                  {activeCategory && <span className="text-violet-600"> in {CATEGORY_MAP[activeCategory]?.label}</span>}
                </h2>
              </div>
              <button onClick={clearSearch} className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white border border-secondary-200 text-sm font-medium text-secondary-600 hover:text-red-600 hover:border-red-200 transition-all">
                <XMarkIcon className="h-4 w-4" /> Clear
              </button>
            </div>
            {searchResults.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {searchResults.map((service, i) => (
                  <motion.div
                    key={service._id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.03, 0.3) }}
                  >
                    <SearchCard service={service} navigate={navigate} />
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <WrenchScrewdriverIcon className="h-12 w-12 text-secondary-300 mx-auto mb-3" />
                <p className="text-secondary-500 font-medium">No services match your search</p>
                <button onClick={clearSearch} className="mt-4 px-6 py-2 bg-violet-600 text-white rounded-xl font-semibold hover:bg-violet-700 transition-colors text-sm">
                  Browse All Services
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ══ DISCOVER / TABS ═══════════════════════════════════════ */}
      {!isFiltering && (
        <section className="py-8">
          <div className="container-custom">
            <Reveal>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 text-violet-700 text-xs font-semibold uppercase tracking-wider mb-1.5">
                    <WrenchScrewdriverIcon className="h-3.5 w-3.5" /> Services
                  </span>
                  <h2 className="text-2xl font-extrabold text-secondary-900">Discover Services</h2>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.05}>
              <div className="flex gap-2 mb-5 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-shrink-0 px-4 py-1.5 rounded-full text-[13px] font-semibold transition-all duration-200 ${
                      activeTab === tab.id
                        ? 'bg-violet-600 text-white shadow-sm shadow-violet-200'
                        : 'bg-secondary-100 text-secondary-600 hover:bg-secondary-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </Reveal>

            <Reveal delay={0.08}>
              <HorizontalServiceRow
                services={tabServices[activeTab] || []}
                loading={loading}
                navigate={navigate}
              />
            </Reveal>
          </div>
        </section>
      )}

      {/* ══ CATEGORY SECTIONS ═════════════════════════════════════ */}
      {!isFiltering && categoryGroups.map((cat) => (
        <ServiceCategorySection
          key={cat.value}
          catValue={cat.value}
          services={cat.services}
          navigate={navigate}
        />
      ))}

      {/* Empty state (no services at all) */}
      {!loading && allServices.length === 0 && (
        <div className="container-custom py-24 text-center">
          <div className="inline-flex items-center justify-center w-24 h-24 bg-violet-50 rounded-full mb-6">
            <WrenchScrewdriverIcon className="h-12 w-12 text-violet-300" />
          </div>
          <h3 className="text-xl font-bold text-secondary-700 mb-2">No services yet</h3>
          <p className="text-secondary-400">Be the first to offer a service on ShopNear!</p>
        </div>
      )}

      {/* ══ CTA ═══════════════════════════════════════════════════ */}
      <section className="py-12 bg-secondary-50 border-t border-secondary-100">
        <div className="container-custom">
          <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-5">
            <Reveal>
              <div className="relative overflow-hidden bg-gradient-to-br from-violet-600 to-purple-700 rounded-3xl p-8 text-white h-full flex flex-col">
                <div className="pointer-events-none absolute -top-8 -right-8 w-36 h-36 bg-white/10 rounded-full" />
                <div className="mb-5 w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
                  <CalendarDaysIcon className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-extrabold mb-2">Book a Service</h3>
                <p className="text-purple-100 text-sm leading-relaxed mb-5 flex-1">
                  Find trusted professionals nearby and book an appointment in seconds — at home or at their shop.
                </p>
                <button
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-white text-purple-700 rounded-xl font-bold text-sm hover:bg-purple-50 transition-colors w-fit"
                >
                  Search Services <ArrowRightIcon className="h-4 w-4" />
                </button>
              </div>
            </Reveal>
            <Reveal delay={0.06}>
              <div className="bg-secondary-900 rounded-3xl p-8 text-white h-full flex flex-col">
                <div className="mb-5 w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center">
                  <FaScrewdriverWrench size={22} />
                </div>
                <h3 className="text-xl font-extrabold mb-2">Offer Your Services</h3>
                <p className="text-secondary-300 text-sm leading-relaxed mb-5 flex-1">
                  List your professional services on ShopNear and reach customers in your area — no shop required.
                </p>
                <Link
                  to="/register?role=shop_owner"
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-white text-secondary-900 rounded-xl font-bold text-sm hover:bg-secondary-100 transition-colors w-fit"
                >
                  Register as Provider <ArrowRightIcon className="h-4 w-4" />
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

    </div>
  );
};

export default AllServices;
