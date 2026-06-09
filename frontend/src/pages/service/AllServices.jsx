import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import {
  ArrowRightIcon,
  ClockIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  WrenchScrewdriverIcon,
  CalendarDaysIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
import {
  FaScissors, FaWrench, FaShirt, FaBolt, FaDroplet, FaBroom,
  FaBook, FaHeartPulse, FaDumbbell, FaCamera, FaScrewdriverWrench,
  FaHouse,
} from 'react-icons/fa6';
import { servicesApi } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

/* ─── Category metadata ──────────────────────────────────────── */
const CATEGORY_STYLING = {
  salon:       { Icon: FaScissors,          color: 'bg-fuchsia-50 text-fuchsia-600 border-fuchsia-100' },
  repair:      { Icon: FaWrench,            color: 'bg-amber-50 text-amber-600 border-amber-100' },
  tailoring:   { Icon: FaShirt,             color: 'bg-primary-50 text-primary-600 border-primary-100' },
  electrical:  { Icon: FaBolt,              color: 'bg-yellow-50 text-yellow-600 border-yellow-100' },
  plumbing:    { Icon: FaDroplet,           color: 'bg-primary-50 text-primary-600 border-primary-100' },
  cleaning:    { Icon: FaBroom,             color: 'bg-teal-50 text-teal-600 border-teal-100' },
  tutoring:    { Icon: FaBook,              color: 'bg-primary-50 text-primary-600 border-primary-100' },
  healthcare:  { Icon: FaHeartPulse,        color: 'bg-rose-50 text-rose-600 border-rose-100' },
  fitness:     { Icon: FaDumbbell,          color: 'bg-orange-50 text-orange-600 border-orange-100' },
  photography: { Icon: FaCamera,            color: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
  other:       { Icon: FaScrewdriverWrench, color: 'bg-secondary-50 text-secondary-600 border-secondary-100' },
};

const CATEGORY_MAP = {
  salon:       { value: 'salon',       label: 'Salon & Beauty', Icon: FaScissors,          color: 'bg-fuchsia-50 text-fuchsia-600 border-fuchsia-100' },
  repair:      { value: 'repair',      label: 'Repair',          Icon: FaWrench,            color: 'bg-amber-50 text-amber-600 border-amber-100' },
  tailoring:   { value: 'tailoring',   label: 'Tailoring',       Icon: FaShirt,             color: 'bg-primary-50 text-primary-600 border-primary-100' },
  electrical:  { value: 'electrical',  label: 'Electrical',      Icon: FaBolt,              color: 'bg-yellow-50 text-yellow-600 border-yellow-100' },
  plumbing:    { value: 'plumbing',    label: 'Plumbing',        Icon: FaDroplet,           color: 'bg-primary-50 text-primary-600 border-primary-100' },
  cleaning:    { value: 'cleaning',    label: 'Cleaning',        Icon: FaBroom,             color: 'bg-teal-50 text-teal-600 border-teal-100' },
  tutoring:    { value: 'tutoring',    label: 'Tutoring',        Icon: FaBook,              color: 'bg-primary-50 text-primary-600 border-primary-100' },
  healthcare:  { value: 'healthcare',  label: 'Healthcare',      Icon: FaHeartPulse,        color: 'bg-rose-50 text-rose-600 border-rose-100' },
  fitness:     { value: 'fitness',     label: 'Fitness',         Icon: FaDumbbell,          color: 'bg-orange-50 text-orange-600 border-orange-100' },
  photography: { value: 'photography', label: 'Photography',     Icon: FaCamera,            color: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
  other:       { value: 'other',       label: 'Other',           Icon: FaScrewdriverWrench, color: 'bg-secondary-50 text-secondary-600 border-secondary-100' },
};

const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" fill="%23e2e8f0"><rect width="800" height="600"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="28" fill="%2394a3b8">No Image</text></svg>'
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
  const [idx, setIdx]       = useState(0);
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
  const catInfo = CATEGORY_MAP[active?.category];

  return (
    <div
      className="relative select-none"
      onMouseEnter={() => { setPaused(true); clearInterval(autoRef.current); }}
      onMouseLeave={() => { setPaused(false); kickAuto(); setDragX(null); }}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
    >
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

      <div className="relative h-60 sm:h-80 md:h-96 py-4" style={{ perspective: '1300px' }}>
        {services.map((service, i) => {
          const o = offset(i);
          if (Math.abs(o) > 2) return null;
          const isActive = o === 0;
          const props    = cardProps(o);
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
                  <div className="w-full h-full bg-gradient-to-br from-primary-700 to-primary-900 flex items-center justify-center">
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
                        <div className="bg-primary-600/90 backdrop-blur-md px-3 py-1.5 rounded-full shadow">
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
      <div className="relative h-36 overflow-hidden bg-gradient-to-br from-primary-50 to-primary-100">
        {service.images?.[0]?.url ? (
          <img
            src={service.images[0].url}
            alt={service.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
            onError={(e) => { e.target.onerror = null; }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-primary-200">
            {catInfo.Icon && React.createElement(catInfo.Icon, { size: 40 })}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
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
        {service.rating > 0 && (
          <span className="absolute bottom-2 left-2 bg-black/50 backdrop-blur-sm px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
            <StarSolid className="h-2.5 w-2.5 text-amber-400" />
            <span className="text-white text-[10px] font-bold">{service.rating.toFixed(1)}</span>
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
        <p className="text-primary-600 font-extrabold text-[13px] mt-1">₹{ep?.toLocaleString('en-IN')}</p>
      </div>
    </motion.div>
  );
};

/* ─── Skeleton ───────────────────────────────────────────────── */
const SkeletonCompact = () => (
  <div className="rounded-2xl overflow-hidden border border-secondary-100 animate-pulse bg-white flex-shrink-0" style={{ width: 200 }}>
    <div className="h-36 bg-primary-50" />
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
        {[1, 2, 3, 4].map((i) => <SkeletonCompact key={i} />)}
      </div>
    );
  }

  if (!services.length) {
    return (
      <div className="py-8 text-center rounded-2xl bg-secondary-50 border border-secondary-100">
        <WrenchScrewdriverIcon className="h-8 w-8 text-secondary-300 mx-auto mb-2" />
        <p className="text-secondary-500 text-sm font-medium">No services found</p>
        <p className="text-secondary-400 text-xs mt-1">Check back soon for new services</p>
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
            <CompactServiceCard service={service} onClick={() => navigate(`/services/${service._id}`)} />
          </div>
        ))}
      </div>
      <button onClick={() => scroll(1)} className="hidden md:flex absolute -right-4 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white border border-secondary-200 shadow items-center justify-center opacity-0 group-hover/row:opacity-100 transition-opacity hover:bg-secondary-50" aria-label="Scroll right">
        <ChevronRightIcon className="h-4 w-4 text-secondary-600" />
      </button>
    </div>
  );
};

/* ─── Category Section ───────────────────────────────────────── */
const ServiceCategorySection = ({ catValue, services, navigate }) => {
  const cat    = CATEGORY_MAP[catValue] || { label: catValue, Icon: FaScrewdriverWrench, color: 'bg-secondary-50 text-secondary-600 border-secondary-100' };
  const ref    = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });

  return (
    <motion.section
      ref={ref}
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

/* ════════════════════════════════════════════════════════════════
   ALL SERVICES PAGE
   ════════════════════════════════════════════════════════════════ */
const AllServices = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [allServices, setAllServices] = useState([]);
  const [categories, setCategories]   = useState([]);
  const [loading, setLoading]         = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        setLoading(true);
        const [svcRes, catRes] = await Promise.all([
          servicesApi.getAllServices({ limit: 100, isActive: true }),
          servicesApi.getCategories()
        ]);
        const cats = catRes.data.categories || [];
        setCategories(cats);

        // Update global CATEGORY_MAP dynamically
        cats.forEach(c => {
          const style = CATEGORY_STYLING[c.icon] || CATEGORY_STYLING.other;
          CATEGORY_MAP[c.slug] = {
            value: c.slug,
            label: c.name,
            Icon: style.Icon,
            color: style.color
          };
        });

        setAllServices(svcRes.data.services || []);
      } catch {
        toast.error('Failed to load services');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  const bannerServices = useMemo(
    () => allServices.filter((s) => s.images?.length).slice(0, 8),
    [allServices]
  );

  const categoryGroups = useMemo(
    () => categories
      .map((cat) => {
        const style = CATEGORY_STYLING[cat.icon] || CATEGORY_STYLING.other;
        return {
          value: cat.slug,
          label: cat.name,
          Icon: style.Icon,
          color: style.color,
          services: allServices.filter((s) => s.category === cat.slug).slice(0, 14)
        };
      })
      .filter((cat) => cat.services.length >= 1),
    [categories, allServices]
  );

  return (
    <div className="min-h-screen bg-white">

      {/* ══ NAV BACK ══ */}
      <div className="bg-white border-b border-secondary-100">
        <div className="container-custom">
          <div className="flex items-center gap-3 py-3">
            <Link to="/" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 transition-all">
              ← Home
            </Link>
            <Link to="/shops" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 hover:text-primary-600 transition-all">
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
              <div className="h-64 sm:h-80 rounded-3xl bg-secondary-100 animate-pulse" />
            ) : (
              <div className="rounded-3xl overflow-hidden bg-secondary-900">
                <ServiceBannerSlider services={bannerServices} navigate={navigate} />
              </div>
            )}
          </div>
        </section>
      )}

      {/* ══ DISCOVER — CATEGORY PILLS ══ */}
      <section className="py-8 pb-4">
        <div className="container-custom">
          <Reveal>
            <div className="mb-5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-semibold uppercase tracking-wider mb-1.5">
                <WrenchScrewdriverIcon className="h-3.5 w-3.5" /> Services
              </span>
              <h2 className="text-2xl font-extrabold text-secondary-900">Browse by Category</h2>
              <p className="text-secondary-400 text-sm mt-0.5">Click a category to jump to its section</p>
            </div>
          </Reveal>

          {loading && !categoryGroups.length ? (
            <Reveal delay={0.05}>
              <div className="flex gap-2 overflow-x-hidden pb-1">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex-shrink-0 h-9 w-28 rounded-full bg-primary-50 animate-pulse" />
                ))}
              </div>
            </Reveal>
          ) : categoryGroups.length > 0 ? (
            <Reveal delay={0.05}>
              <div className="flex gap-2 overflow-x-auto pb-2" style={{ scrollbarWidth: 'none' }}>
                {categoryGroups.map((cat) => (
                  <button
                    key={cat.value}
                    onClick={() => {
                      document.getElementById(`cat-${cat.value}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-semibold border transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 ${cat.color}`}
                  >
                    {cat.Icon && <cat.Icon size={13} />}
                    {cat.label}
                    <span className="ml-0.5 text-[11px] font-medium opacity-60">({cat.services.length})</span>
                  </button>
                ))}
              </div>
            </Reveal>
          ) : null}
        </div>
      </section>

      {/* ══ CATEGORY SECTIONS ══ */}
      {categoryGroups.map((cat) => (
        <ServiceCategorySection
          key={cat.value}
          catValue={cat.value}
          services={cat.services}
          navigate={navigate}
        />
      ))}

      {/* Empty state */}
      {!loading && allServices.length === 0 && (
        <div className="container-custom py-24 text-center">
          <div className="inline-flex items-center justify-center w-24 h-24 bg-primary-50 rounded-full mb-6">
            <WrenchScrewdriverIcon className="h-12 w-12 text-primary-300" />
          </div>
          <h3 className="text-xl font-bold text-secondary-700 mb-2">No services yet</h3>
          <p className="text-secondary-400">Be the first to offer a service on ShopNear!</p>
        </div>
      )}

      {/* ══ CTA — only for unauthenticated visitors ══ */}
      {!isAuthenticated && (
        <section className="py-12 bg-secondary-50 border-t border-secondary-100">
          <div className="container-custom">
            <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-5">
              <Reveal>
                <div className="relative overflow-hidden bg-gradient-to-br from-primary-600 to-primary-700 rounded-3xl p-8 text-white h-full flex flex-col">
                  <div className="pointer-events-none absolute -top-8 -right-8 w-36 h-36 bg-white/10 rounded-full" />
                  <div className="mb-5 w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
                    <CalendarDaysIcon className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-extrabold mb-2">Book a Service</h3>
                  <p className="text-primary-100 text-sm leading-relaxed mb-5 flex-1">
                    Find trusted professionals nearby and book an appointment in seconds — at home or at their shop.
                  </p>
                  <Link to="/register" className="inline-flex items-center gap-2 px-6 py-2.5 bg-white text-primary-700 rounded-xl font-bold text-sm hover:bg-primary-50 transition-colors w-fit">
                    Start Booking <ArrowRightIcon className="h-4 w-4" />
                  </Link>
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
      )}

    </div>
  );
};

export default AllServices;
