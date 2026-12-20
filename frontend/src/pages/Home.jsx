import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPinIcon,
  ArrowRightIcon,
  BuildingStorefrontIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CheckBadgeIcon,
  MagnifyingGlassIcon,
  ScissorsIcon,
  TagIcon,
  ClockIcon,
  ScaleIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
import { useLocation } from '../context/LocationContext';
import { useAuth } from '../context/AuthContext';
import { useCustomerAction } from '../hooks/useCustomerAction';
import { shopsApi } from '../api/shops';
import { servicesApi } from '../api/services';
import { productsApi } from '../api/products';
import { useCart } from '../context/CartContext';
import { hasProductOptions } from '../utils/productOptions';
import { calculateDistance } from '../utils/helpers';
import { HOMEPAGE_CATEGORY_GROUPS } from '../utils/constants';
import { getCategoryLabel, getServiceMeta } from '../utils/catalogMeta';
import ProductCard from '../components/product/ProductCard';
import ServiceCard from '../components/product/ServiceCard';
import CategoryStrip from '../components/home/CategoryStrip';
import BentoQuadGrid from '../components/home/BentoQuadGrid';
import RecentlyViewedRow from '../components/home/RecentlyViewedRow';
import TrustBadges from '../components/ui/TrustBadges';
import DemoBadge from '../components/demo/DemoBadge';
import { Skeleton, CardRowSkeleton } from '../components/ui/Skeleton';
import Seo from '../components/seo/Seo';
import { STATIC_PAGES } from '../seo/config';
import { imageSrcSet, sizedImageUrl, resolveImageUrl, PLACEHOLDERS } from '../utils/imageUrl';
import SmartImage from '../components/ui/SmartImage';
import { takeEarlyHomeShops } from '../utils/earlyData';
import LocationPickerModal from '../components/location/LocationPickerModal';
import { getOpenStatus } from '../utils/shopHours';

/* ─── Hero Poster Slider (compact height, pause on hover, reduced-motion safe) ── */
const PosterSlider = ({ slides, navigate }) => {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStart = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!slides || slides.length < 2 || paused) return undefined;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides, paused]);

  useEffect(() => {
    if (slides?.length && active >= slides.length) setActive(0);
  }, [slides, active]);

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

  if (!slides || slides.length === 0) {
    return (
      <div className="w-full h-full rounded-2xl overflow-hidden border border-secondary-200/80 bg-white flex flex-col" role="status" aria-busy="true">
        <span className="sr-only">Loading featured banners</span>
        <Skeleton rounded="rounded-none" className="h-52 sm:h-64 md:h-72 lg:h-[310px] w-full flex-1" />
        <div className="h-8 bg-white border-t border-secondary-100 flex items-center justify-center gap-1.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} rounded="rounded-full" className="h-1.5 w-1.5" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative w-full h-full rounded-2xl overflow-hidden shadow-sm border border-secondary-200/80 bg-secondary-900 group flex flex-col"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        className="relative h-52 sm:h-64 md:h-72 lg:h-[310px] w-full overflow-hidden flex-1"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {slides.map((slide, i) => {
          const imgSrc = resolveImageUrl(slide.image, PLACEHOLDERS.shop);
          return (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-[opacity,visibility] duration-500 ease-in-out flex flex-col justify-end p-4 sm:p-6 md:p-7 ${
                i === active ? 'opacity-100 visible z-10' : 'opacity-0 invisible z-0'
              }`}
              aria-hidden={i !== active}
            >
              <div className="absolute inset-0 overflow-hidden">
                <SmartImage
                  src={sizedImageUrl(imgSrc, 400)}
                  srcSet={imageSrcSet(imgSrc, [480, 800, 1200, 1600])}
                  sizes="(min-width: 1280px) 880px, 100vw"
                  alt=""
                  fallback={PLACEHOLDERS.shop}
                  fit="cover"
                  background="bg-secondary-900"
                  className="absolute inset-0"
                  style={{ objectPosition: 'center 30%' }}
                  loading={i === 0 ? 'eager' : 'lazy'}
                  fetchpriority={i === 0 ? 'high' : 'auto'}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15" />
              </div>

              {i === active && (
                <div className="relative z-20 max-w-lg text-white">
                  <span
                    className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider mb-2"
                    style={{ backgroundColor: `${slide.color}30`, border: `1px solid ${slide.color}`, color: '#fff' }}
                  >
                    {slide.tag}
                  </span>
                  <h2 className="text-lg sm:text-2xl font-black text-white tracking-tight leading-tight mb-1 truncate">
                    {slide.title}
                  </h2>
                  <p className="text-secondary-200 text-xs sm:text-sm leading-snug mb-3 font-medium line-clamp-2">
                    {slide.subtitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate(slide.link)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white shadow-md hover:brightness-110 transition-all"
                    style={{ backgroundColor: slide.ctaColor }}
                  >
                    {slide.cta} <ArrowRightIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}

        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setActive((prev) => (prev - 1 + slides.length) % slides.length)}
              aria-label="Previous slide"
              className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-secondary-900 shadow-md flex items-center justify-center opacity-80 md:opacity-0 md:group-hover:opacity-100 transition-opacity"
            >
              <ChevronLeftIcon className="h-4.5 w-4.5" />
            </button>
            <button
              type="button"
              onClick={() => setActive((prev) => (prev + 1) % slides.length)}
              aria-label="Next slide"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-secondary-900 shadow-md flex items-center justify-center opacity-80 md:opacity-0 md:group-hover:opacity-100 transition-opacity"
            >
              <ChevronRightIcon className="h-4.5 w-4.5" />
            </button>
          </>
        )}
      </div>

      <div className="flex justify-center items-center h-8 bg-white border-t border-secondary-100">
        {slides.length > 1 && slides.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setActive(i)}
            className="group/dot h-6 min-w-6 px-0.5 flex items-center justify-center"
            aria-label={`Go to slide ${i + 1}`}
            aria-current={i === active ? 'true' : undefined}
          >
            <span
              className={`block h-1.5 rounded-full transition-all duration-300 ${
                i === active ? 'w-5 bg-primary-600' : 'w-1.5 bg-secondary-300 group-hover/dot:bg-secondary-400'
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
};

/* ─── Horizontal Scroll Row ────────────────────────────────────── */
const HScroll = ({ children, loading, skeletonCount = 6, skeletonVariant = 'products', emptyMsg, error, onRetry }) => {
  const ref = useRef(null);
  const scroll = (d) => ref.current?.scrollBy({ left: d * 440, behavior: 'smooth' });
  if (loading) return <CardRowSkeleton count={skeletonCount} variant={skeletonVariant} />;
  if (error) return (
    <div className="py-10 text-center rounded-2xl bg-secondary-50 border border-secondary-100">
      <p className="text-secondary-600 text-sm font-medium">{error}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="mt-3 px-4 py-2 rounded-xl bg-primary-600 text-white text-xs font-bold hover:bg-primary-700 transition-colors">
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
      <button
        type="button"
        onClick={() => scroll(-1)}
        aria-label="Scroll left"
        className="hidden md:flex absolute -left-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white border border-secondary-200 shadow-lg items-center justify-center opacity-0 group-hover/row:opacity-100 transition-opacity hover:bg-secondary-50"
      >
        <ChevronLeftIcon className="h-5 w-5 text-secondary-700" />
      </button>
      <div ref={ref} className="flex gap-3 overflow-x-auto pb-2 snap-x scrollbar-hide">
        {items}
      </div>
      <button
        type="button"
        onClick={() => scroll(1)}
        aria-label="Scroll right"
        className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white border border-secondary-200 shadow-lg items-center justify-center opacity-0 group-hover/row:opacity-100 transition-opacity hover:bg-secondary-50"
      >
        <ChevronRightIcon className="h-5 w-5 text-secondary-700" />
      </button>
    </div>
  );
};

/* ─── Shop Mini Card ───────────────────────────────────────────── */
const ShopTile = ({ shop, showDistance }) => {
  const hasImage = Boolean(shop.images?.[0]?.url);
  const openStatus = getOpenStatus(shop.businessHours);
  const outOfRange =
    shop.distance != null &&
    (Number(shop.distance) > Number(shop.deliveryRadius || 25) || Number(shop.distance) > 25);

  return (
    <Link
      to={`/shops/${shop._id}`}
      className="flex-shrink-0 w-48 sm:w-56 snap-start bg-white rounded-2xl overflow-hidden border border-secondary-200/80 shadow-xs hover:shadow-lg hover:border-primary-200 hover:-translate-y-0.5 transition-all duration-200 group flex flex-col select-none"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-secondary-100 flex-shrink-0">
        {hasImage ? (
          <>
            <SmartImage
              src={sizedImageUrl(resolveImageUrl(shop.images[0].url, PLACEHOLDERS.shop), 260)}
              alt={shop.name}
              loading="lazy"
              fallback={PLACEHOLDERS.shop}
              fit="cover"
              className="absolute inset-0"
              imgClassName="group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-secondary-300">
            <BuildingStorefrontIcon className="h-10 w-10" />
          </div>
        )}

        <DemoBadge item={shop} />

        {shop.rating > 0 && (
          <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-emerald-700 text-white inline-flex items-center gap-0.5 text-[10px] font-bold price-tabular">
            {shop.rating.toFixed(1)}
            <StarSolid className="h-2.5 w-2.5" />
          </span>
        )}

        {showDistance && shop.distance != null && (
          <span className="absolute top-2 right-2 bg-white/95 text-secondary-800 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5 shadow-xs">
            <MapPinIcon className="h-2.5 w-2.5 text-primary-600" />
            {shop.distance} km
          </span>
        )}
      </div>

      <div className="p-3 flex flex-col flex-1 gap-1">
        <span className="text-[11px] font-bold text-primary-700 truncate">
          {getCategoryLabel(shop.businessCategory)}
        </span>
        <h3 className="font-bold text-secondary-900 text-sm truncate group-hover:text-primary-700 transition-colors flex items-center gap-1">
          <span className="truncate">{shop.name}</span>
          <CheckBadgeIcon className="h-3.5 w-3.5 text-emerald-600 flex-shrink-0" />
        </h3>
        <div className="flex items-center justify-between pt-1 mt-auto text-[11px]">
          <span className={`font-semibold ${shop.isDeliveryAvailable && !outOfRange ? 'text-emerald-700' : 'text-secondary-500'}`}>
            {shop.isDeliveryAvailable
              ? (showDistance && outOfRange ? 'Pickup only' : 'Delivery')
              : 'Pickup'}
          </span>
          {openStatus !== null && (
            <span className={`font-bold px-1.5 py-0.5 rounded ${openStatus ? 'text-emerald-800 bg-emerald-50' : 'text-secondary-600 bg-secondary-100'}`}>
              {openStatus ? 'Open' : 'Closed'}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
};

/* ════════════════════════════════════════════════════════════════
   HOME PAGE
   ════════════════════════════════════════════════════════════════ */
const DISCOVERY_TABS = [
  { id: 'trending', label: 'Trending' },
  { id: 'discounts', label: 'Best Discounts' },
  { id: 'budget', label: 'Under ₹499' },
  { id: 'instock', label: 'In Stock Now' },
];

export default function Home() {
  const { location, radius, loading: locationLoading } = useLocation();
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const closeLocationPicker = useCallback(() => setLocationPickerOpen(false), []);
  const { user } = useAuth();
  const { requireCustomer } = useCustomerAction();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const [popularProducts, setPopularProducts] = useState([]);
  const [allShops, setAllShops] = useState([]);
  const [services, setServices] = useState([]);
  const [popularProductsL, setPopularProductsL] = useState(true);
  const [allShopsL, setAllShopsL] = useState(true);
  const [svcsL, setSvcsL] = useState(true);
  const [popularError, setPopularError] = useState(null);
  const [shopsError, setShopsError] = useState(null);
  const [svcsError, setSvcsError] = useState(null);
  const [discoveryTab, setDiscoveryTab] = useState('trending');
  const [reloadKey, setReloadKey] = useState(0);
  const retry = () => setReloadKey((k) => k + 1);

  const sliderSlides = useMemo(() => {
    const slides = [];
    allShops.slice(0, 3).forEach((shop) => {
      slides.push({
        id: `shop_${shop._id}`,
        title: shop.name,
        subtitle: shop.description || 'Explore quality products and check live stock nearby.',
        tag: getCategoryLabel(shop.businessCategory) || 'Partner Shop',
        cta: 'Visit Shop',
        link: `/shops/${shop._id}`,
        image: shop.images?.[0]?.url || '',
        color: '#f97316',
        ctaColor: '#c2410c',
      });
    });
    services.slice(0, 3).forEach((service) => {
      const meta = getServiceMeta(service);
      slides.push({
        id: `service_${service._id}`,
        title: service.name,
        subtitle: service.description || `Book a slot starting at ₹${service.basePrice}.`,
        tag: meta.label || 'Local Service',
        cta: 'Book Now',
        link: `/services/${service._id}`,
        image: service.images?.[0]?.url || '',
        color: '#3b82f6',
        ctaColor: '#1d4ed8',
      });
    });
    return slides;
  }, [allShops, services]);

  const shopCounts = useMemo(() => {
    const counts = {};
    HOMEPAGE_CATEGORY_GROUPS.forEach((group) => {
      counts[group.value] = allShops.filter((s) => group.categories.includes(s.businessCategory)).length;
    });
    return counts;
  }, [allShops]);

  const openShops = useMemo(
    () => allShops.filter((s) => getOpenStatus(s.businessHours) === true),
    [allShops]
  );

  const filteredDiscoveryProducts = useMemo(() => {
    if (discoveryTab === 'discounts') {
      const discounted = popularProducts
        .filter((p) => Number(p.mrp) > Number(p.price))
        .sort((a, b) => ((b.mrp - b.price) / b.mrp) - ((a.mrp - a.price) / a.mrp));
      return discounted.length ? discounted : popularProducts;
    }
    if (discoveryTab === 'budget') {
      const under = popularProducts.filter((p) => Number(p.price) > 0 && Number(p.price) <= 499);
      return under.length ? under : [...popularProducts].sort((a, b) => (a.price || 0) - (b.price || 0));
    }
    if (discoveryTab === 'instock') {
      return popularProducts.filter((p) => p.isInStock !== false);
    }
    return popularProducts;
  }, [popularProducts, discoveryTab]);

  const handleAddToCart = (product) => {
    if (!requireCustomer('Please login to add items to your cart')) return;
    if (hasProductOptions(product)) { navigate(`/products/${product._id}`); return; }
    addToCart(product, product.shop?._id || product.shop);
  };

  useEffect(() => {
    const params = location
      ? { lat: location.lat, lng: location.lng, radius }
      : { lat: 22.9734, lng: 78.6569, radius: 5000 };

    setPopularProductsL(true);
    setPopularError(null);
    productsApi.getTrending({ ...params, limit: 16 })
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
    const prefetched = !location && reloadKey === 0 ? takeEarlyHomeShops() : null;
    shopsApi.searchNearbyShops({ ...params, sortBy: location ? 'distance' : 'rating', limit: 12 }, { prefetched })
      .then(async (r) => {
        const shops = r.data?.shops || [];
        let real = shops.filter((s) => !s.isDemo);
        const demo = shops.filter((s) => s.isDemo);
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
              return calculateDistance(location.lat, location.lng, coords.lat, coords.lng) <= radius;
            }
            return true;
          });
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
                return calculateDistance(location.lat, location.lng, coords.lat, coords.lng) <= 200;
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
    <div className="min-h-screen pb-12">
      <Seo
        title={STATIC_PAGES['/'].title}
        description={STATIC_PAGES['/'].description}
        path="/"
      />

      <div className="container-custom pt-4 sm:pt-5 space-y-5 sm:space-y-6">
        {/* Show slim location prompt ONLY when location is unset */}
        {!location && !locationLoading && (
          <button
            type="button"
            onClick={() => setLocationPickerOpen(true)}
            className="w-full flex items-center gap-2.5 rounded-xl border border-primary-200 bg-primary-50 px-3.5 py-2.5 text-left hover:bg-primary-100/70 transition-colors"
          >
            <MapPinIcon className="h-5 w-5 text-primary-600 shrink-0" />
            <span className="flex-1 text-xs sm:text-sm font-semibold text-primary-900">
              Set your location to unlock nearby shops, live distances, and local delivery estimates
            </span>
            <span className="shrink-0 text-xs font-extrabold uppercase tracking-wide text-primary-700">
              Set Now →
            </span>
          </button>
        )}
        <LocationPickerModal open={locationPickerOpen} onClose={closeLocationPicker} />

        {/* 1. Flipkart-style Department Category Strip */}
        <CategoryStrip shopCounts={shopCounts} />

        {/* 2. Compact Hero Carousel + Right-side Hyperlocal Snapshot Panel */}
        <section className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-4 items-stretch">
          <PosterSlider slides={sliderSlides} navigate={navigate} />

          {/* Compact Brand + Quick Actions Card */}
          <div className="rounded-2xl overflow-hidden bg-gradient-to-br from-primary-600 via-primary-600 to-primary-800 text-white p-5 flex flex-col justify-between shadow-sm">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-block px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-bold uppercase tracking-wider mb-2">
                    Hyperlocal Marketplace
                  </span>
                  <h1 className="text-xl sm:text-2xl font-black tracking-tight leading-tight text-white">
                    Everything Near You.
                  </h1>
                  <p className="text-white/90 text-xs sm:text-sm font-medium mt-1">
                    Compare prices, check live stock, order or pick up.
                  </p>
                </div>
                <img
                  src="/everything-near-you.webp"
                  alt=""
                  width="64"
                  height="64"
                  decoding="async"
                  className="w-14 h-14 rounded-xl object-contain shrink-0 lg:hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 mt-4">
                <Link
                  to="/search"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold transition-colors"
                >
                  <MagnifyingGlassIcon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Find Items</span>
                </Link>
                <Link
                  to="/shops"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold transition-colors"
                >
                  <BuildingStorefrontIcon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Local Shops</span>
                </Link>
                <Link
                  to="/services"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold transition-colors"
                >
                  <ScissorsIcon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Services</span>
                </Link>
                <Link
                  to="/compare"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold transition-colors"
                >
                  <ScaleIcon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Compare</span>
                </Link>
              </div>
            </div>

            <Link
              to="/products"
              className="mt-4 w-full py-2.5 px-4 rounded-xl bg-white text-secondary-900 hover:bg-primary-50 text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
            >
              <TagIcon className="h-4 w-4 text-primary-600" />
              Browse All Products
            </Link>
          </div>
        </section>

        {/* 3. Amazon-style 4-Card Bento Mosaic Grid */}
        <BentoQuadGrid
          products={popularProducts}
          shops={allShops}
          services={services}
          loading={popularProductsL && allShopsL}
        />

        {/* 4. Tabbed Product Discovery Strip */}
        <section className="bg-white rounded-2xl border border-secondary-200/80 shadow-xs p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div className="flex items-center gap-3 overflow-x-auto scrollbar-hide">
              <h2 className="text-lg sm:text-xl font-extrabold text-secondary-900 shrink-0">
                Discover Products
              </h2>
              <div className="flex items-center gap-1.5 shrink-0">
                {DISCOVERY_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDiscoveryTab(tab.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
                      discoveryTab === tab.id
                        ? 'bg-secondary-900 text-white'
                        : 'bg-secondary-100 text-secondary-700 hover:bg-secondary-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
            <Link
              to="/products"
              className="inline-flex items-center gap-0.5 text-xs font-extrabold text-primary-700 hover:text-primary-800 uppercase tracking-wider shrink-0"
            >
              See All <ChevronRightIcon className="h-3.5 w-3.5" />
            </Link>
          </div>

          <HScroll
            loading={popularProductsL}
            skeletonCount={6}
            emptyMsg={location ? 'No products available near you yet.' : 'No products available yet.'}
            error={popularError}
            onRetry={retry}
          >
            {filteredDiscoveryProducts.map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                size="compact"
                onAddToCart={handleAddToCart}
                deliveryText={location && product.distance != null ? `${product.distance} km away` : undefined}
              />
            ))}
          </HScroll>
        </section>

        {/* 5. Open Right Now (real businessHours check) */}
        {openShops.length > 0 && (
          <section className="bg-white rounded-2xl border border-secondary-200/80 shadow-xs p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-secondary-900 flex items-center gap-2">
                  <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  Open Right Now
                </h2>
                <p className="text-secondary-500 text-xs mt-0.5">
                  Stores currently accepting customers{location ? ` within ${radius} km` : ''}
                </p>
              </div>
              <Link to="/shops" className="inline-flex items-center gap-0.5 text-xs font-extrabold text-primary-700 hover:text-primary-800 uppercase tracking-wider">
                All Open <ChevronRightIcon className="h-3.5 w-3.5" />
              </Link>
            </div>
            <HScroll loading={false} skeletonVariant="services">
              {openShops.map((shop) => (
                <ShopTile key={shop._id} shop={shop} showDistance={Boolean(location)} />
              ))}
            </HScroll>
          </section>
        )}

        {/* 6. Partner Shops */}
        <section className="bg-white rounded-2xl border border-secondary-200/80 shadow-xs p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-secondary-900">
                Partner Shops
              </h2>
              <p className="text-secondary-500 text-xs mt-0.5">Top-rated neighborhood stores verified on Buyntra</p>
            </div>
            <Link to="/shops" className="inline-flex items-center gap-0.5 text-xs font-extrabold text-primary-700 hover:text-primary-800 uppercase tracking-wider">
              See All <ChevronRightIcon className="h-3.5 w-3.5" />
            </Link>
          </div>

          <HScroll
            loading={allShopsL}
            skeletonCount={5}
            skeletonVariant="services"
            emptyMsg={location ? 'No shops near you yet.' : 'No shops available yet.'}
            error={shopsError}
            onRetry={retry}
          >
            {allShops.map((shop) => (
              <ShopTile key={shop._id} shop={shop} showDistance={Boolean(location)} />
            ))}
          </HScroll>
        </section>

        {/* 7. Professional Services */}
        <section className="bg-white rounded-2xl border border-secondary-200/80 shadow-xs p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-secondary-900">
                Professional Services
              </h2>
              <p className="text-secondary-500 text-xs mt-0.5">Book trusted local salons, repairs, tutoring & home services</p>
            </div>
            <Link to="/services" className="inline-flex items-center gap-0.5 text-xs font-extrabold text-primary-700 hover:text-primary-800 uppercase tracking-wider">
              See All <ChevronRightIcon className="h-3.5 w-3.5" />
            </Link>
          </div>

          <HScroll
            loading={svcsL}
            skeletonCount={5}
            skeletonVariant="services"
            emptyMsg="No services available yet."
            error={svcsError}
            onRetry={retry}
          >
            {services.map((service) => (
              <ServiceCard key={service._id} service={service} meta={getServiceMeta(service)} size="compact" />
            ))}
          </HScroll>
        </section>

        {/* 8. Recently Viewed (localStorage) */}
        <RecentlyViewedRow />

        {/* 9. Trust & How It Works Strip */}
        <section className="bg-white rounded-2xl border border-secondary-200/80 shadow-xs p-4 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 mb-5 border-b border-secondary-100">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-secondary-900">Why shop on Buyntra?</h2>
              <p className="text-xs text-secondary-500 mt-0.5">Local trust meets online convenience</p>
            </div>
            <TrustBadges layout="row" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { n: '01', Icon: MapPinIcon, title: 'Share Your Location', desc: 'See real shops and live stock inside your chosen radius.' },
              { n: '02', Icon: MagnifyingGlassIcon, title: 'Search & Compare', desc: 'Filter by price, category, or store and compare side by side.' },
              { n: '03', Icon: ClockIcon, title: 'Deliver or Pick Up', desc: 'Pay via UPI, cards, COD, or store credit — track live.' },
            ].map(({ n, Icon, title, desc }) => (
              <div key={n} className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-secondary-100">
                <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-700 flex items-center justify-center shrink-0">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold text-primary-600 uppercase tracking-wider">Step {n}</p>
                  <h3 className="text-sm font-bold text-secondary-900">{title}</h3>
                  <p className="text-xs text-secondary-500 mt-0.5 leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 10. Business Owner CTA */}
        {user?.role !== 'customer' && (
          <section className="relative overflow-hidden rounded-2xl p-6 sm:p-8 text-white shadow-sm bg-gradient-to-br from-secondary-900 to-secondary-800">
            <div className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full opacity-30 bg-[radial-gradient(circle,#f97316_0%,transparent_70%)]" />
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="max-w-xl">
                <h2 className="text-xl sm:text-2xl font-black text-white">Own a local shop or service?</h2>
                <p className="text-secondary-300 text-xs sm:text-sm mt-1 leading-relaxed">
                  Reach customers nearby with live inventory, online orders, Khata accounts, and service bookings.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 shrink-0">
                <Link
                  to={user?.role === 'shop_owner' ? '/dashboard/my-shops' : '/register?role=shop_owner'}
                  className="px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold shadow-md transition-colors"
                >
                  List Your Shop
                </Link>
                <Link
                  to={user?.role === 'shop_owner' ? '/dashboard/create-service' : '/register?role=shop_owner'}
                  className="px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold border border-white/15 transition-colors"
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
