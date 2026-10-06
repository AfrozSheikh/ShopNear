import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import {
  MapPinIcon, ArrowRightIcon, BuildingStorefrontIcon,
  MagnifyingGlassIcon, ClockIcon,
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
import { useCustomerAction } from '../hooks/useCustomerAction';
import { shopsApi } from '../api/shops';
import { servicesApi } from '../api/services';
import { productsApi } from '../api/products';
import { useCart } from '../context/CartContext';
import { hasProductOptions } from '../utils/productOptions';
import { calculateDistance } from '../utils/helpers';
import { BUSINESS_CATEGORIES, HOMEPAGE_CATEGORY_GROUPS } from '../utils/constants';
import ProductCard from '../components/product/ProductCard';
import ServiceCard from '../components/product/ServiceCard';
import DemoBadge from '../components/demo/DemoBadge';
import { Skeleton, CardRowSkeleton } from '../components/ui/Skeleton';
import Seo from '../components/seo/Seo';
import { STATIC_PAGES } from '../seo/config';
import { organizationSchema, websiteSchema } from '../seo/schema';
import { imageSrcSet, sizedImageUrl } from '../utils/imageUrl';
import SmartImage from '../components/ui/SmartImage';
import { takeEarlyHomeShops } from '../utils/earlyData';
import LocationPickerModal from '../components/location/LocationPickerModal';

// A real <a href> so crawlers can follow cards to shop pages.
const MotionLink = motion.create(Link);

/* ─── Helpers ───────────────────────────────────────────────────── */
const API_BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3000';
const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" fill="#e2e8f0"><rect width="800" height="600"/></svg>'
);
const getImgUrl = (url) => {
  if (!url) return PLACEHOLDER;
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};
// Open/closed from the shop's real business hours; null when hours are unknown.
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const getOpenStatus = (businessHours) => {
  const now = new Date();
  const today = businessHours?.[DAYS[now.getDay()]];
  if (!today) return null;
  if (today.closed) return false;
  if (!today.open || !today.close) return null;
  const minutes = now.getHours() * 60 + now.getMinutes();
  const toMinutes = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0); };
  return minutes >= toMinutes(today.open) && minutes < toMinutes(today.close);
};
const getCategoryLabel = (cat) =>
  BUSINESS_CATEGORIES.find((c) => c.value === cat)?.label || cat || '';

/* ─── Category icons ─────────────────────────────────────────────── */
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
  plumbing:    { Icon: FaDroplet,          bg: '#fff7ed', text: '#c2410c', label: 'Plumbing' },
  cleaning:    { Icon: FaBroom,            bg: '#f0fdfa', text: '#0f766e', label: 'Cleaning' },
  tutoring:    { Icon: FaBook,             bg: '#fff7ed', text: '#c2410c', label: 'Tutoring' },
  healthcare:  { Icon: FaHeartPulse,       bg: '#fff1f2', text: '#be123c', label: 'Healthcare' },
  fitness:     { Icon: FaDumbbell,         bg: '#fff7ed', text: '#c2410c', label: 'Fitness' },
  photography: { Icon: FaCamera,           bg: '#ecfdf5', text: '#047857', label: 'Photography' },
  other:       { Icon: FaScrewdriverWrench, bg: '#f8fafc', text: '#475569', label: 'Other' },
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
  const touchStart = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!slides || slides.length === 0) return;
    setActive((prev) => (prev >= slides.length ? 0 : prev));

    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [slides]);

  const handleTouchStart = (e) => {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const handleTouchEnd = (e) => {
    if (!slides || slides.length < 2) return;
    const dx = e.changedTouches[0].clientX - touchStart.current.x;
    const dy = e.changedTouches[0].clientY - touchStart.current.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      setActive((prev) => (dx < 0 ? (prev + 1) % slides.length : (prev - 1 + slides.length) % slides.length));
    }
  };

  // The placeholder matches the loaded slider's height (slide area + dots bar),
  // so the page below does not jump when the banners arrive.
  if (!slides || slides.length === 0) {
    return (
      <div className="w-full rounded-2xl overflow-hidden border border-secondary-100" role="status" aria-busy="true">
        <span className="sr-only">Loading featured banners</span>
        <Skeleton rounded="rounded-none" className="h-80 sm:h-96 md:h-[28rem] lg:h-[32rem] w-full" />
        <div className="h-10 bg-white border-t border-secondary-50 flex items-center justify-center gap-1.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} rounded="rounded-full" className="h-1.5 w-1.5" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full rounded-2xl overflow-hidden shadow-lg border border-secondary-100 bg-secondary-900 group">
      <div
        className="relative h-80 sm:h-96 md:h-[28rem] lg:h-[32rem] w-full overflow-hidden"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {slides.map((slide, i) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-[opacity,visibility] duration-700 ease-in-out flex flex-col justify-end p-4 sm:p-6 md:p-8 ${
              i === active ? 'opacity-100 visible z-10' : 'opacity-0 invisible z-0'
            }`}
            aria-hidden={i !== active}
          >
            {/* Background Image. Only the images cross-fade; the text below is
                rendered for the active slide alone, so a half-faded slide never
                exposes an unreadable or focusable button. */}
            <div className="absolute inset-0 overflow-hidden">
              {/* A full-width poster: always fill it edge to edge (cropping
                  if needed), favouring the upper part where faces/shopfronts are. */}
              <SmartImage
                src={sizedImageUrl(getImgUrl(slide.image), 400)}
                srcSet={imageSrcSet(getImgUrl(slide.image), [480, 800, 1200, 1600, 2400])}
                sizes="(min-width: 1280px) 1200px, 100vw"
                alt=""
                fallback={PLACEHOLDER}
                fit="cover"
                background="bg-secondary-900"
                className="absolute inset-0"
                style={{
                  objectPosition: 'center 30%',
                  transform: i === active ? 'scale(1.05)' : 'scale(1.0)',
                  transition: 'opacity 500ms, transform 4500ms',
                }}
                loading={i === 0 ? 'eager' : 'lazy'}
                fetchpriority={i === 0 ? 'high' : 'auto'}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/50 to-black/25" />
            </div>

            {/* Poster Details */}
            {i === active && (
              <div className="relative z-20 max-w-xl text-white">
                <span
                  className="inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider mb-2.5 shadow-sm"
                  style={{ backgroundColor: `${slide.color}25`, border: `1px solid ${slide.color}`, color: slide.color }}
                >
                  {slide.tag}
                </span>
                <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-white tracking-tight leading-tight mb-2 truncate">
                  {slide.title}
                </h2>
                <p className="text-secondary-200 text-xs sm:text-sm leading-relaxed mb-4 font-medium max-w-lg line-clamp-2">
                  {slide.subtitle}
                </p>
                <button
                  onClick={() => navigate(slide.link)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold text-white shadow-md hover:scale-105 transition-all duration-200"
                  style={{ backgroundColor: slide.ctaColor }}
                >
                  {slide.cta} <ArrowRightIcon className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        ))}

        {/* Swipe arrow controls */}
        {slides.length > 1 && (
          <>
            <button
              onClick={() => setActive((prev) => (prev - 1 + slides.length) % slides.length)}
              aria-label="Previous slide"
              className="absolute left-3 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md text-white opacity-70 md:opacity-0 md:group-hover:opacity-100 transition-opacity"
            >
              <ChevronLeftIcon className="h-5 w-5" />
            </button>
            <button
              onClick={() => setActive((prev) => (prev + 1) % slides.length)}
              aria-label="Next slide"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md text-white opacity-70 md:opacity-0 md:group-hover:opacity-100 transition-opacity"
            >
              <ChevronRightIcon className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Slide Indicators: dots below. The bar is always rendered so the slider
          keeps the placeholder's height even with a single slide. */}
      <div className="flex justify-center items-center h-10 bg-white border-t border-secondary-50">
        {/* Each dot sits in a 24px hit area so it is easy to tap. */}
        {slides.length > 1 && slides.map((_, i) => (
          <button
            key={i}
            onClick={() => setActive(i)}
            className="group/dot h-[24px] min-w-[24px] px-[2px] flex items-center justify-center"
            aria-label={`Go to slide ${i + 1}`}
            aria-current={i === active ? 'true' : undefined}
          >
            <span
              className={`block h-2.5 rounded-full transition-all duration-300 ${
                i === active ? 'w-6 bg-primary-500' : 'w-2.5 bg-secondary-200 group-hover/dot:bg-secondary-300'
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
};

/* ─── HScroll (horizontal scroll row) ──────────────────────────── */
const HScroll = ({ children, loading, skeletonCount = 6, skeletonVariant = 'products', emptyMsg, error, onRetry }) => {
  const ref = useRef(null);
  const scroll = (d) => ref.current?.scrollBy({ left: d * 420, behavior: 'smooth' });
  if (loading) return <CardRowSkeleton count={skeletonCount} variant={skeletonVariant} />;
  if (error) return (
    <div className="py-10 text-center rounded-2xl bg-secondary-50 border border-secondary-100">
      <p className="text-secondary-500 text-sm font-medium">{error}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-3 px-4 py-2 rounded-xl bg-primary-600 text-white text-xs font-bold hover:bg-primary-700 transition-colors">
          Try again
        </button>
      )}
    </div>
  );
  const items = React.Children.toArray(children).filter(Boolean);
  if (!items.length) return (
    <div className="py-10 text-center rounded-2xl bg-secondary-50 border border-secondary-100">
      <p className="text-secondary-500 text-sm font-medium">{emptyMsg || 'Nothing here yet'}</p>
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


/* ════════════════════════════════════════════════════════════════
   HOME PAGE
   ════════════════════════════════════════════════════════════════ */
export default function Home() {
  const { location, radius, loading: locationLoading } = useLocation();
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const closeLocationPicker = useCallback(() => setLocationPickerOpen(false), []);
  const { user } = useAuth();
  const { requireCustomer } = useCustomerAction();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [popularProducts, setPopularProducts] = useState([]);
  const [allShops, setAllShops]         = useState([]);
  const [services, setServices]   = useState([]);
  const [popularProductsL, setPopularProductsL] = useState(true);
  const [allShopsL, setAllShopsL]       = useState(true);
  const [svcsL, setSvcsL]         = useState(true);
  const [popularError, setPopularError] = useState(null);
  const [shopsError, setShopsError] = useState(null);
  const [svcsError, setSvcsError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const retry = () => setReloadKey((k) => k + 1);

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
        color: '#f97316', // Buyntra branding orange color
        ctaColor: '#c2410c', // darker orange so white button text stays readable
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
        ctaColor: '#1d4ed8', // darker blue so white button text stays readable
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

  const handleAddToCart = (product) => {
    if (!requireCustomer('Please login to add items to your cart')) return;
    // Size, colour etc. are chosen on the product page.
    if (hasProductOptions(product)) { navigate(`/products/${product._id}`); return; }
    addToCart(product, product.shop?._id || product.shop);
  };

  // Everything below can include labelled sample data when demo mode is enabled.
  // The shop search API requires coordinates, so without a user location we query
  // from a reference point with a radius covering the whole country (platform-wide
  // results; distances are not shown in that case).
  useEffect(() => {
    const params = location
      ? { lat: location.lat, lng: location.lng, radius }
      : { lat: 22.9734, lng: 78.6569, radius: 5000 };

    setPopularProductsL(true);
    setPopularError(null);
    productsApi.getTrending({ ...params, limit: 12 })
      .then((r) => {
        const trendingItems = (location && r.data?.area?.length > 0)
          ? r.data.area
          : (r.data?.platform || []);
        setPopularProducts(trendingItems || []);
      })
      .catch(() => {
        setPopularProducts([]);
        setPopularError('Could not load popular products.');
      })
      .finally(() => setPopularProductsL(false));

    setAllShopsL(true);
    setShopsError(null);
    // First visit without a location: index.html has already started this
    // exact request (same default parameters), so use its response.
    const prefetched = !location && reloadKey === 0 ? takeEarlyHomeShops() : null;
    // Nearest first when we know where the visitor is; top-rated platform-wide otherwise.
    shopsApi.searchNearbyShops({ ...params, sortBy: location ? 'distance' : 'rating', limit: 12 }, { prefetched })
      .then(async (r) => {
        const shops = r.data?.shops || [];
        // Demo samples are always appended, so only real shops decide whether to look further.
        let real = shops.filter((s) => !s.isDemo);
        const demo = shops.filter((s) => s.isDemo);
        // Fewer than 5 real shops within the chosen radius: widen to 200 km.
        if (location && real.length < 5 && radius < 200) {
          try {
            const fallbackRes = await shopsApi.searchNearbyShops({
              lat: location.lat,
              lng: location.lng,
              radius: 200,
              sortBy: 'distance',
              limit: 12,
            });
            const existingIds = new Set(real.map((s) => s._id));
            const wider = (fallbackRes.data?.shops || []).filter((s) => !s.isDemo && !existingIds.has(s._id));
            real = [...real, ...wider];
          } catch {
            // fallback error ignored
          }
        }
        setAllShops([...real, ...demo]);
      })
      .catch(() => {
        setAllShops([]);
        setShopsError('Could not load shops.');
      })
      .finally(() => setAllShopsL(false));
  }, [location, radius, reloadKey]);

  useEffect(() => {
    setSvcsL(true);
    setSvcsError(null);
    servicesApi.getAllServices({ limit: 40, isActive: true })
      .then((r) => {
        let list = r.data?.services || [];
        if (location) {
          const withinRadius = list.filter((service) => {
            const coords = service.location?.coordinates?.length === 2
              ? { lng: service.location.coordinates[0], lat: service.location.coordinates[1] }
              : (service.shop?.location?.coordinates?.length === 2
                  ? { lng: service.shop.location.coordinates[0], lat: service.shop.location.coordinates[1] }
                  : null);
            if (coords) {
              const d = calculateDistance(location.lat, location.lng, coords.lat, coords.lng);
              return d <= radius;
            }
            return true;
          });

          // If less than 5 services found within the radius, expand to 200 km
          if (withinRadius.length >= 5) {
            list = withinRadius;
          } else {
            list = list.filter((service) => {
              const coords = service.location?.coordinates?.length === 2
                ? { lng: service.location.coordinates[0], lat: service.location.coordinates[1] }
                : (service.shop?.location?.coordinates?.length === 2
                    ? { lng: service.shop.location.coordinates[0], lat: service.shop.location.coordinates[1] }
                    : null);
              if (coords) {
                const d = calculateDistance(location.lat, location.lng, coords.lat, coords.lng);
                return d <= 200;
              }
              return true;
            });
          }
        }
        setServices(list.slice(0, 12));
      })
      .catch(() => {
        setServices([]);
        setSvcsError('Could not load services.');
      })
      .finally(() => setSvcsL(false));
  }, [location, radius, reloadKey]);


  return (
    <div className="min-h-screen bg-slate-50/50 pb-12">
      <Seo
        title={STATIC_PAGES['/'].title}
        description={STATIC_PAGES['/'].description}
        jsonLd={[organizationSchema(), websiteSchema()]}
      />
      {/* ─── HOME PAGE MAIN SECTIONS (Layout already provides <main>) ── */}
      <div className="container-custom mt-6 space-y-5 sm:space-y-8">

        {/* ─── LOCATION BAR: where results are measured from ───────── */}
        <button
          type="button"
          onClick={() => setLocationPickerOpen(true)}
          className="w-full flex items-center gap-2.5 rounded-xl border border-secondary-200 bg-white px-3.5 py-2.5 text-left shadow-xs hover:border-primary-300 transition-colors"
        >
          <MapPinIcon className={`h-5 w-5 shrink-0 ${location ? 'text-primary-500' : 'text-secondary-400'}`} />
          <span className="min-w-0 flex-1">
            {location ? (
              <>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-secondary-500">
                  Showing shops within {radius} km of
                </span>
                <span className="block truncate text-sm font-semibold text-secondary-800">
                  {location.address || 'Your current location'}
                </span>
              </>
            ) : (
              <span className="block text-sm font-semibold text-secondary-700">
                {locationLoading ? 'Detecting your location…' : 'Set your location to see shops near you'}
              </span>
            )}
          </span>
          <span className="shrink-0 text-xs font-extrabold uppercase tracking-wider text-primary-700">
            {location ? 'Change' : 'Set'}
          </span>
        </button>
        <LocationPickerModal open={locationPickerOpen} onClose={closeLocationPicker} />

        {/* ─── SECTION 1: CATEGORIES ROW ───────────────────────────── */}
        <section>
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="text-[13px] font-black text-secondary-900 tracking-tight uppercase flex items-center gap-1.5">
              <span className="w-1.5 h-4 bg-primary-500 rounded-full" />
              Categories
            </h2>
          </div>

          {allShopsL ? (
            <div className="flex gap-3 sm:gap-4 overflow-x-auto pb-2 scrollbar-hide">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} aria-hidden="true" className="flex-shrink-0 flex flex-col items-center gap-2 w-14 sm:w-16">
                  <Skeleton rounded="rounded-2xl" className="w-11 h-11 sm:w-14 sm:h-14" />
                  <Skeleton className="h-3 w-12" />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex gap-3 sm:gap-4 overflow-x-auto pb-2 scrollbar-hide" style={{ scrollSnapType: 'x mandatory' }}>
              {categories.map((cat) => {
                return (
                  <Link
                    key={cat.value}
                    to={`/search?categoryGroup=${cat.value}`}
                    className="flex flex-col items-center group cursor-pointer flex-shrink-0 w-14 sm:w-16 select-none scroll-snap-align-start"
                  >
                    <div className={`w-11 h-11 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center border transition-all duration-300 shadow-xs group-hover:scale-110 group-hover:-translate-y-1 group-hover:shadow-md ${cat.color}`}>
                      <span className="scale-[0.82] sm:scale-100 flex items-center justify-center">
                        <cat.Icon size={22} />
                      </span>
                    </div>
                    <span className="mt-1.5 sm:mt-2 text-[9px] sm:text-[10px] font-black text-secondary-700 group-hover:text-primary-600 transition-colors text-center truncate w-full tracking-tight">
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
          className="relative overflow-hidden rounded-2xl text-white shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-between gap-3 bg-gradient-to-br from-primary-500 to-primary-700"
        >
          {/* Subtle light glow effect */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-white/20 via-transparent to-transparent pointer-events-none" />

          {/* Left Text Content */}
          <div className="relative z-10 p-4 sm:p-5 md:p-6 md:pl-8 text-left flex-1 min-w-0">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight text-white leading-tight">
              Everything<br />Near You.
              <span className="sr-only"> Shops, products and services from stores around you on Buyntra</span>
            </h1>
            <p className="text-white/90 font-semibold mt-1 text-xs sm:text-sm md:text-base tracking-wide">
              Find. Compare. Buy.
            </p>
            <Link
              to="/search"
              className="mt-3 px-4 py-2 sm:px-5 bg-white text-black font-extrabold rounded-lg text-xs sm:text-sm hover:bg-neutral-100 active:scale-95 transition-all shadow-md inline-flex items-center"
            >
              Shop Now
            </Link>
          </div>

          {/* Right Image Content */}
          <div className="relative z-10 shrink-0 flex items-center pr-4 sm:pr-5 md:pr-8 py-3">
            <img
              src="/everything-near-you.webp"
              alt="Illustration of local shops and products near you"
              width="144"
              height="144"
              decoding="async"
              className="w-20 h-20 sm:w-28 sm:h-28 md:w-36 md:h-36 rounded-xl object-contain hover:scale-105 transition-transform duration-500"
            />
          </div>
        </section>

        {/* ─── SECTION 2: POSTERS CAROUSEL ─────────────────────────── */}
        {(allShopsL || svcsL || sliderSlides.length > 0) && (
          <section>
            <PosterSlider slides={sliderSlides} navigate={navigate} />
          </section>
        )}

        {/* ─── SECTION 3: POPULAR (FAMOUS NEARBY) ────────────────────── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-secondary-900 tracking-tight flex items-center gap-2">
                <span className="w-1 h-5 bg-primary-500 rounded-full" />
                Popular Products
              </h2>
              <p className="text-secondary-500 text-xs mt-1 font-medium">Trending items and top products near you</p>
            </div>
            <Link to="/products" aria-label="See all products" className="inline-flex items-center gap-0.5 text-xs font-extrabold text-primary-700 hover:text-primary-800 transition-colors uppercase tracking-wider">
              See All <ChevronRightIcon className="h-3 w-3" />
            </Link>
          </div>

          <HScroll loading={popularProductsL} skeletonCount={5} emptyMsg={location ? "No products available near you yet." : "No products available yet."} error={popularError} onRetry={retry}>
            {popularProducts.map((product) => (
              <motion.div key={product._id} whileHover={{ y: -6 }} transition={{ duration: 0.2 }}>
                <ProductCard
                  product={product}
                  size="compact"
                  onAddToCart={handleAddToCart}
                  deliveryText={location && product.distance != null ? `${product.distance} km away` : undefined}
                />
              </motion.div>
            ))}
          </HScroll>
        </section>

        {/* ─── SECTION 4: SHOPS (PARTNERS LIST) ────────────────────── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-secondary-900 tracking-tight flex items-center gap-2">
                <span className="w-1 h-5 bg-primary-500 rounded-full" />
                Partner Shops
              </h2>
              <p className="text-secondary-500 text-xs mt-1 font-medium">Explore top-rated neighborhood stores</p>
            </div>
            <Link to="/shops" aria-label="See all shops" className="inline-flex items-center gap-0.5 text-xs font-extrabold text-primary-700 hover:text-primary-800 transition-colors uppercase tracking-wider">
              See All <ChevronRightIcon className="h-3 w-3" />
            </Link>
          </div>

          <HScroll loading={allShopsL} skeletonCount={5} skeletonVariant="services" emptyMsg={location ? "No shops near you yet." : "No shops available yet."} error={shopsError} onRetry={retry}>
            {allShops.map((shop) => {
              const hasImage = Boolean(shop.images?.[0]?.url);
              return (
                <MotionLink
                  key={shop._id}
                  to={`/shops/${shop._id}`}
                  whileHover={{ y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="flex-shrink-0 w-40 sm:w-48 bg-white rounded-2xl overflow-hidden border border-secondary-150 shadow-sm hover:shadow-[0_12px_32px_rgba(249,115,22,0.08)] hover:border-primary-100 transition-all duration-300 cursor-pointer group flex flex-col select-none"
                >
                  {/* Shop Image Banner */}
                  <div className="relative aspect-square sm:aspect-[4/3] overflow-hidden bg-secondary-50 flex-shrink-0">
                    {hasImage ? (
                      <>
                        <SmartImage
                          src={sizedImageUrl(getImgUrl(shop.images[0].url), 240)}
                          alt={shop.name}
                          loading="lazy"
                          fallback={PLACEHOLDER}
                          // Shopfronts are mostly portrait phone photos; fill the
                          // banner instead of letterboxing them on a blur.
                          fit="cover"
                          className="absolute inset-0"
                          imgClassName="group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                      </>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-secondary-300">
                        <BuildingStorefrontIcon className="h-10 w-10" />
                      </div>
                    )}

                    <DemoBadge item={shop} />

                    {/* Rating Badge */}
                    {shop.rating > 0 && (
                      <span className={`absolute bottom-2 left-2.5 px-2 py-0.5 rounded-lg flex items-center gap-0.5 border text-[10px] font-black ${
                        hasImage ? 'bg-black/55 backdrop-blur-xs border-white/10 text-white' : 'bg-white border-secondary-100 text-secondary-700 shadow-sm'
                      }`}>
                        <StarSolid className="h-2.5 w-2.5 text-amber-400" />
                        {shop.rating.toFixed(1)}
                      </span>
                    )}

                    {/* Distance & Delivery */}
                    {location && shop.distance != null && (
                      <span className="absolute top-2 right-2.5 bg-white/95 text-secondary-800 text-[9px] font-black px-2 py-0.5 rounded-full flex items-center gap-0.5 shadow-sm border border-secondary-100">
                        <MapPinIcon className="h-2.5 w-2.5 text-primary-500" />{shop.distance} km
                      </span>
                    )}
                    {location && shop.isDeliveryAvailable && (
                      <span className={`absolute bottom-2 right-2.5 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md backdrop-blur-xs shadow-xs ${
                        shop.distance != null && (Number(shop.distance) > Number(shop.deliveryRadius || 25) || Number(shop.distance) > 25)
                          ? 'bg-rose-600/90'
                          : 'bg-emerald-600/90'
                      }`}>
                        {shop.distance != null && (Number(shop.distance) > Number(shop.deliveryRadius || 25) || Number(shop.distance) > 25)
                          ? 'Delivery Not Available'
                          : 'Delivery'}
                      </span>
                    )}
                  </div>

                  {/* Card Details */}
                  <div className="p-3 flex flex-col flex-1 gap-1">
                    <span className="text-[9px] font-black text-primary-700 uppercase tracking-wider truncate">
                      {getCategoryLabel(shop.businessCategory)}
                    </span>
                    <h3 className="font-extrabold text-secondary-900 text-xs truncate group-hover:text-primary-600 transition-colors flex items-center gap-1">
                      {shop.name}
                      <CheckBadgeIcon className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />
                    </h3>
                    <div className="flex items-center justify-between pt-1 mt-auto">
                      <span className="text-[9px] font-bold text-secondary-500">
                        {shop.isDeliveryAvailable ? 'Delivery' : 'Pickup'}
                      </span>
                      {(() => {
                        const open = getOpenStatus(shop.businessHours);
                        if (open === null) return null;
                        return (
                          <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${open ? "text-emerald-700 bg-emerald-50" : "text-secondary-600 bg-secondary-100"}`}>
                            {open ? "Open" : "Closed"}
                          </span>
                        );
                      })()}
                    </div>
                  </div>
                </MotionLink>
              );
            })}
          </HScroll>
        </section>

        {/* ─── SECTION 5: SERVICES ROW ─────────────────────────────── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-secondary-900 tracking-tight flex items-center gap-2">
                <span className="w-1 h-5 bg-primary-500 rounded-full" />
                Professional Services
              </h2>
              <p className="text-secondary-500 text-xs mt-1 font-medium">Book top-rated home and local services instantly</p>
            </div>
            <Link to="/services" aria-label="See all services" className="inline-flex items-center gap-0.5 text-xs font-extrabold text-primary-700 hover:text-primary-800 transition-colors uppercase tracking-wider">
              See All <ChevronRightIcon className="h-3 w-3" />
            </Link>
          </div>

          <HScroll loading={svcsL} skeletonCount={5} skeletonVariant="services" emptyMsg="No services available yet." error={svcsError} onRetry={retry}>
            {services.map((service) => {
              const meta = SVC_META[service.categoryDetails?.icon || service.category] || SVC_META.other;
              return (
                <motion.div key={service._id} whileHover={{ y: -6 }} transition={{ duration: 0.2 }}>
                  <ServiceCard service={service} meta={meta} size="compact" />
                </motion.div>
              );
            })}
          </HScroll>
        </section>

        {/* ─── SECTION 6: HOW IT WORKS ─────────────────────────────── */}
        <section>
          <div className="text-center max-w-md mx-auto mb-6">
            <h2 className="text-base font-black text-secondary-900 tracking-tight uppercase">How Buyntra Works</h2>
            <p className="text-secondary-500 text-[10px] mt-1 font-medium">From neighborhood discovery to your doorstep in three steps</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-5 max-w-3xl mx-auto">
            {[
              { n: '01', bg: '#fff7ed', ic: '#ea580c', Icon: MapPinIcon, title: 'Share Location', desc: 'Allow access or type your address to view local stores.' },
              { n: '02', bg: '#fff7ed', ic: '#f97316', Icon: MagnifyingGlassIcon, title: 'Browse Products', desc: 'Browse categories and check live stock in shops.' },
              { n: '03', bg: '#ecfdf5', ic: '#059669', Icon: CheckBadgeIcon, title: 'Order or Book', desc: 'Securely buy product items or schedule service appointments.' },
            ].map(({ n, bg, ic, Icon, title, desc }, i) => (
              <div key={n} className="relative flex flex-col items-center text-center p-3.5 sm:p-5 rounded-2xl border border-secondary-100 bg-white hover:shadow-md transition-shadow group">
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-white px-2.5 text-[10px] font-black text-secondary-500">{n}</span>
                <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-3 group-hover:scale-105 transition-transform" style={{ backgroundColor: bg }}>
                  <Icon className="h-6 w-6" style={{ color: ic }} />
                </div>
                <h3 className="font-extrabold text-secondary-900 text-xs mb-1">{title}</h3>
                <p className="text-secondary-500 text-[11px] leading-relaxed font-medium">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ─── SECTION 8: PROVIDER CTA ─────────────────────────────── */}
        {user?.role !== 'customer' && (
          <section className="relative overflow-hidden rounded-2xl p-3.5 sm:p-5 sm:p-8 md:p-10 text-white shadow-xl" style={{ background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)' }}>
            <div className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full opacity-35" style={{ background: 'radial-gradient(circle, #f97316 0%, transparent 70%)' }} />
            <div className="relative z-10 max-w-2xl">
              <h2 className="text-xl md:text-2xl font-black mb-2">Are you a Business Owner?</h2>
              <p className="text-secondary-300 text-xs leading-relaxed mb-6 font-medium">
                Put your local shop on the map or start booking client appointments directly through our automated calendar console.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  to={user?.role === 'shop_owner' ? '/dashboard/my-shops' : '/register?role=shop_owner'}
                  className="px-5 py-2.5 bg-primary-700 hover:bg-primary-800 text-white rounded-xl text-xs font-bold shadow-md shadow-primary-500/10 active:scale-98 transition-all"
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

      </div>
    </div>
  );
}
