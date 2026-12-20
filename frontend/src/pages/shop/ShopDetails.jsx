import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { DemoNoticeBanner } from '../../components/demo/DemoBadge';
import DemoBadge from '../../components/demo/DemoBadge';
import { isDemoItem, showDemoNotice } from '../../demo/demoNotice';
import { hasProductOptions } from '../../utils/productOptions';
import Seo from '../../components/seo/Seo';
import { breadcrumbSchema, localBusinessSchema } from '../../seo/schema';
import { shopMeta } from '../../seo/metadata';
import { shopCategoryLink } from '../../seo/links';
import Breadcrumbs from '../../components/seo/Breadcrumbs';
import RelatedShops from '../../components/seo/RelatedShops';
import AiContentSection, { useAiContent } from '../../components/ai/AiContentSection';
import { useCityPage } from '../../hooks/useCityPage';
import CompareButton from '../../components/compare/CompareButton';
import { getShopImage } from '../../utils/imageUrl';
import { motion, AnimatePresence } from 'framer-motion';
import ShopBusinessCardModal from '../../components/shop/ShopBusinessCardModal';
import {
  MapPinIcon,
  PhoneIcon,
  ClockIcon,
  StarIcon,
  ChevronLeftIcon,
  ShareIcon,
  HeartIcon,
  ShoppingBagIcon,
  TruckIcon,
  CheckBadgeIcon,
  WrenchScrewdriverIcon,
  ArrowUpOnSquareIcon,
  QrCodeIcon,
  SparklesIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { recordRecentlyViewedShop } from '../../hooks/useRecentlyViewed';
import Rating from '../../components/ui/Rating';
import { HeartIcon as HeartSolid, StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { FaHouse, FaScissors, FaWrench, FaSocks, FaBolt, FaDroplet, FaBroom, FaBook, FaHeartPulse, FaCamera, FaScrewdriverWrench, FaComments, FaClipboardList } from 'react-icons/fa6';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import { shopsApi } from '../../api/shops';
import { productsApi } from '../../api/products';
import { servicesApi } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import { useCustomerAction } from '../../hooks/useCustomerAction';
import { useCart } from '../../context/CartContext';
import { useLocation } from '../../context/LocationContext';
import { formatCurrency, calculateDistance } from '../../utils/helpers';
import { customerDeliveryLabel } from '../../utils/deliveryCharge';
import { BUSINESS_CATEGORIES } from '../../utils/constants';
import ListOrderModal from '../../components/shop/ListOrderModal';
import ShopOrderingBanner from '../../components/shop/ShopOrderingBanner';
import { formatShopTime } from '../../utils/shopHours';
import SmartImage from '../../components/ui/SmartImage';
import { Skeleton, SkeletonScreen } from '../../components/ui/Skeleton';
import { Spinner } from '../../components/ui/Loader';
import toast from 'react-hot-toast';
import ItemUnavailable from '../../components/seo/ItemUnavailable';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3000';

const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" fill="#e2e8f0"><rect width="800" height="600"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="32" fill="#94a3b8">No Image</text></svg>'
);

const getImgUrl = (url) => {
  if (!url) return PLACEHOLDER;
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

const SERVICE_ICONS = {
  salon: FaScissors, repair: FaWrench, tailoring: FaSocks, electrical: FaBolt,
  plumbing: FaDroplet, cleaning: FaBroom, tutoring: FaBook, healthcare: FaHeartPulse,
  fitness: FaHeartPulse, photography: FaCamera, other: FaScrewdriverWrench,
};

const BIZ_TYPE = {
  retail_store: { label: 'Retail Store', cls: 'bg-primary-100 text-primary-700' },
  service_center: { label: 'Service Center', cls: 'bg-primary-100 text-primary-700' },
  hybrid: { label: 'Shop + Services', cls: 'bg-emerald-100 text-emerald-700' },
};

const TABS = [
  { id: 'products', label: 'Products', icon: ShoppingBagIcon },
  { id: 'services', label: 'Services', icon: WrenchScrewdriverIcon },
  { id: 'about', label: 'About', icon: CheckBadgeIcon },
  { id: 'reviews', label: 'Reviews', icon: StarIcon },
];

const PRODUCTS_PAGE_SIZE = 48;

const ShopDetails = () => {
  const { id } = useParams();
  const ai = useAiContent('shop', id);
  const navigate = useNavigate();
  const { user, isShopFavorited, toggleFavoriteShop } = useAuth();
  const { requireCustomer } = useCustomerAction();
  const { addToCart, addListToCart } = useCart();
  const { location: userLocation } = useLocation();

  const [shop, setShop] = useState(null);
  const [products, setProducts] = useState([]);
  const [productTotal, setProductTotal] = useState(0);
  const [productPage, setProductPage] = useState(1);
  const [productPages, setProductPages] = useState(1);
  const [loadingMoreProducts, setLoadingMoreProducts] = useState(false);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [activeTab, setActiveTab] = useState('products');
  const [selectedImage, setSelectedImage] = useState(0);
  const [distance, setDistance] = useState(null);
  const [showListModal, setShowListModal] = useState(false);
  const [isCardModalOpen, setIsCardModalOpen] = useState(false);
  const [shopQuery, setShopQuery] = useState('');
  const [shopCategoryFilter, setShopCategoryFilter] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [productSort, setProductSort] = useState('default');

  const shopProductCategories = useMemo(() => {
    const names = new Set();
    products.forEach((p) => {
      const cat = p.meta?.catalogCategoryName || p.category;
      if (cat) names.add(cat);
    });
    return Array.from(names).slice(0, 12);
  }, [products]);

  const filteredShopProducts = useMemo(() => {
    const q = shopQuery.trim().toLowerCase();
    let list = products.filter((p) => {
      if (inStockOnly && p.isInStock === false) return false;
      if (shopCategoryFilter) {
        const cat = p.meta?.catalogCategoryName || p.category || '';
        if (cat !== shopCategoryFilter) return false;
      }
      if (q && !p.name?.toLowerCase().includes(q) && !p.description?.toLowerCase().includes(q)) return false;
      return true;
    });
    if (productSort === 'price_asc') list = [...list].sort((a, b) => (a.price || 0) - (b.price || 0));
    else if (productSort === 'price_desc') list = [...list].sort((a, b) => (b.price || 0) - (a.price || 0));
    else if (productSort === 'discount') {
      const disc = (x) => (x.mrp > x.price ? (x.mrp - x.price) / x.mrp : 0);
      list = [...list].sort((a, b) => disc(b) - disc(a));
    }
    return list;
  }, [products, shopQuery, shopCategoryFilter, inStockOnly, productSort]);

  useEffect(() => { fetchShopDetails(); }, [id]);

  useEffect(() => {
    if (shop && userLocation) {
      const dist = calculateDistance(
        userLocation.lat, userLocation.lng,
        shop.location.coordinates[1], shop.location.coordinates[0]
      );
      setDistance(dist);
    }
  }, [shop, userLocation]);

  const fetchShopDetails = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const [shopRes, productsRes] = await Promise.all([
        shopsApi.getShopById(id),
        productsApi.getShopProducts(id, { limit: PRODUCTS_PAGE_SIZE, page: 1 }),
      ]);
      const shopData = shopRes.data.shop;
      setShop(shopData);
      recordRecentlyViewedShop(shopData);
      setProducts(productsRes.data.products);
      setProductTotal(productsRes.data.pagination?.total ?? productsRes.data.products.length);
      setProductPage(1);
      setProductPages(productsRes.data.pagination?.pages || 1);

      // Load services for every shop: owners can add services to any shop
      // (shops are created as retail_store), so the business type alone can't
      // tell us whether there is anything to show.
      try {
        const svcRes = await servicesApi.getShopServices(id, { limit: 50 });
        setServices(svcRes.data.services || []);
        if (shopData.businessType === 'service_center') setActiveTab('services');
      } catch {}
    } catch (error) {
      // Shown as "no longer available" (noindex) instead of redirecting.
      setLoadError(error);
    } finally {
      setLoading(false);
    }
  };

  const loadMoreProducts = async () => {
    try {
      setLoadingMoreProducts(true);
      const nextPage = productPage + 1;
      const res = await productsApi.getShopProducts(id, { limit: PRODUCTS_PAGE_SIZE, page: nextPage });
      setProducts((prev) => [...prev, ...(res.data.products || [])]);
      setProductPage(nextPage);
      setProductPages(res.data.pagination?.pages || nextPage);
    } catch {
      toast.error('Could not load more products. Please try again.');
    } finally {
      setLoadingMoreProducts(false);
    }
  };

  const handleWhatsApp = () => {
    const phone = shop.contactNumber?.replace(/\D/g, '');
    const msg = encodeURIComponent('Hi! I found your shop on Buyntra and would like to enquire.');
    window.open(`https://wa.me/${phone}?text=${msg}`, '_blank');
  };

  const handleWhatsAppShare = () => {
    const categoryLabel =
      BUSINESS_CATEGORIES.find((category) => category.value === shop.businessCategory)?.label || shop.businessCategory;
    const locationLabel = [shop.address?.city, shop.address?.state].filter(Boolean).join(', ');
    const shareText = [
      `Check out ${shop.name} on Buyntra.`,
      categoryLabel ? `Category: ${categoryLabel}` : null,
      locationLabel ? `Location: ${locationLabel}` : null,
      window.location.href,
    ].filter(Boolean).join('\n');
    window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener,noreferrer');
  };

  // Food and service shops stop taking orders while closed; the server refuses
  // them too, this just says so before the customer fills a cart.
  const orderingStatus = shop?.orderingStatus;
  const ordersBlocked = Boolean(orderingStatus && !orderingStatus.acceptingOrders);
  const refuseIfClosed = () => {
    if (!ordersBlocked) return false;
    toast.error(orderingStatus.message || 'This shop is not taking orders right now');
    return true;
  };

  const handleAddToCart = (product) => {
    if (isDemoItem(id)) { showDemoNotice(); return; }
    if (refuseIfClosed()) return;
    if (!requireCustomer('Please login to add items to cart')) return;
    // Size, colour etc. are chosen on the product page.
    if (hasProductOptions(product)) { navigate(`/products/${product._id}`); return; }
    addToCart(product, id, shop?.name);
  };

  const handleBuyNow = (product) => {
    if (isDemoItem(id)) { showDemoNotice(); return; }
    if (refuseIfClosed()) return;
    if (!requireCustomer('Please login to buy')) return;
    if (hasProductOptions(product)) { navigate(`/products/${product._id}`); return; }
    if (addToCart(product, id, shop?.name) === false) return;
    navigate('/cart');
  };

  const handleOpenListModal = () => {
    if (isDemoItem(id)) { showDemoNotice(); return; }
    if (refuseIfClosed()) return;
    if (!requireCustomer('Please login to create a list order')) return;
    if (products.filter(p => p.isInStock !== false).length === 0) {
      toast.error('No products available in this shop');
      return;
    }
    setShowListModal(true);
  };

  const handleListConfirm = (selectedItems) => {
    const added = addListToCart(id, shop?.name, selectedItems);
    if (added) {
      setShowListModal(false);
      navigate('/cart');
    }
  };

  const handleBookService = (serviceId) => {
    if (isDemoItem(id)) { showDemoNotice(); return; }
    if (!requireCustomer('Please login to book a service')) return;
    navigate(`/book/${shop._id}/${serviceId}`);
  };

  const handleShare = async () => {
    try {
      await navigator.share({ title: shop.name, text: `Check out ${shop.name} on Buyntra`, url: window.location.href });
    } catch {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied!');
    }
  };

  const handleFavoriteToggle = async () => {
    if (!requireCustomer('Please login to save favorite shops')) return;
    try {
      const wasFavorited = isShopFavorited(id);
      await toggleFavoriteShop(id);
      toast.success(wasFavorited ? 'Removed from favorites' : 'Added to favorites');
    } catch {
      toast.error('Failed to update favorite shop');
    }
  };

  const getDayStatus = (day) => {
    if (!shop?.businessHours || typeof day !== 'string') return null;
    const h = shop.businessHours[day.toLowerCase()];
    if (!h || h.closed) return 'Closed';
    return `${h.open} – ${h.close}`;
  };

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const today = days[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];

  // ── Loading ──────────────────────────────────────────────────
  // Link to this shop's city page, only when that page exists.
  const cityPage = useCityPage(shop?.address);

  if (loading) {
    return <ShopDetailsSkeleton onBack={() => navigate(-1)} />;
  }

  if (loadError) return <ItemUnavailable kind="shop" error={loadError} onRetry={fetchShopDetails} />;
  if (!shop) return null;

  const visibleTabs = TABS.filter(t => {
    if (t.id === 'products' && shop.businessType === 'service_center') return false;
    if (t.id === 'services' && shop.businessType === 'retail_store' && services.length === 0) return false;
    return true;
  });
  const isFavorited = isShopFavorited(id);
  const categoryLabel = BUSINESS_CATEGORIES.find(c => c.value === shop.businessCategory)?.label || shop.businessCategory;
  const city = shop.address?.city;
  // Only verified, live shops belong in search results.
  const isPublicShop = shop.status === 'approved' && shop.isActive !== false && !isDemoItem(shop);
  // One trail for the visible breadcrumbs and the structured data.
  const shopCrumbs = [
    { name: 'Home', to: '/' },
    { name: 'Shops', to: '/shops' },
    shopCategoryLink(shop),
    { name: shop.name },
  ].filter(Boolean);

  return (
    <div className="min-h-screen bg-secondary-50">
      <Seo
        {...shopMeta({ shop, indexable: isPublicShop, ai: ai.data })}
        jsonLd={isPublicShop ? [
          localBusinessSchema(shop),
          breadcrumbSchema(shopCrumbs, `/shops/${shop._id}`),
        ] : undefined}
      />
      <DemoNoticeBanner item={shop} />

      {/* ── Sticky Back Bar ── */}
      <div className="bg-white/95 backdrop-blur-md border-b sticky top-0 md:sticky-below-header z-30 shadow-xs w-full">
        <div className="container-custom py-3 flex items-center justify-between">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-secondary-600 hover:text-primary-600 font-medium text-sm transition-colors"
          >
            <ChevronLeftIcon className="h-4 w-4" />
            Back
          </button>
          <Breadcrumbs
            items={shopCrumbs}
            className="hidden sm:block flex-1 mx-4 max-w-xl"
          />
          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              className="p-2 rounded-xl bg-secondary-100 hover:bg-secondary-200 transition-colors"
              title="Share"
            >
              <ShareIcon className="h-4 w-4 text-secondary-600" />
            </button>
            <button
              onClick={handleFavoriteToggle}
              className={`p-2 rounded-xl transition-colors ${isFavorited ? 'bg-rose-50 text-rose-500' : 'bg-secondary-100 hover:bg-rose-50'}`}
              title={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
            >
              {isFavorited
                ? <HeartSolid className="h-4 w-4 text-rose-500" />
                : <HeartIcon className="h-4 w-4 text-secondary-600" />}
            </button>
          </div>
        </div>
      </div>

      {/* ── Hero Section: Image + Info ── */}
      <div className="bg-white border-b border-secondary-100">
        <div className="container-custom py-6 md:py-8">
          <div className="grid lg:grid-cols-2 gap-3 sm:gap-6 lg:gap-10">

            {/* Left: Image Gallery */}
            <div className="rounded-2xl overflow-hidden bg-secondary-900 aspect-[4/3] relative">
              <Swiper
                modules={[Navigation, Pagination]}
                navigation
                pagination={{ clickable: true }}
                className="h-full"
                onSlideChange={(swiper) => setSelectedImage(swiper.activeIndex)}
              >
                {(shop.images?.length > 0 ? shop.images : [{ url: null }]).map((image, idx) => (
                  <SwiperSlide key={idx} className="relative overflow-hidden w-full h-full bg-gray-900">
                    <SmartImage
                      src={getImgUrl(image.url)}
                      fallback={PLACEHOLDER}
                      alt={`${shop.name} ${idx + 1}`}
                      fit="contain"
                      background="bg-gray-900"
                      className="absolute inset-0"
                    />
                  </SwiperSlide>
                ))}
              </Swiper>
              {shop.status === 'approved' && (
                <div className="absolute bottom-3 left-3 bg-emerald-500/90 backdrop-blur-sm text-white px-2.5 py-1 rounded-full text-xs font-semibold z-20 flex items-center gap-1">
                  <CheckBadgeIcon className="h-3.5 w-3.5" /> Verified
                </div>
              )}
              <div className="absolute bottom-3 right-3 bg-black/50 text-white px-2.5 py-1 rounded-full text-xs z-20">
                {selectedImage + 1} / {shop.images?.length || 1}
              </div>
            </div>

            {/* Right: Shop Info */}
            <div className="flex flex-col">

              {/* Badges */}
              <div className="flex flex-wrap gap-2 mb-3">
                <span className="px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-semibold">
                  {categoryLabel}
                </span>
                {shop.businessType && BIZ_TYPE[shop.businessType] && (
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${BIZ_TYPE[shop.businessType].cls}`}>
                    {BIZ_TYPE[shop.businessType].label}
                  </span>
                )}
                {shop.isHomeServiceAvailable && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-700">
                    <FaHouse size={10} /> Home Service
                  </span>
                )}
              </div>

              {/* Name */}
              <h1 className="text-2xl md:text-2xl sm:text-3xl font-extrabold text-secondary-900 leading-tight mb-3">
                {shop.name}
              </h1>

              {/* Rating */}
              {shop.rating > 0 && (
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex items-center">
                    {[1,2,3,4,5].map(s => (
                      <StarIconSolid key={s} className={`h-4 w-4 ${s <= Math.round(shop.rating) ? 'text-amber-400' : 'text-secondary-200'}`} />
                    ))}
                  </div>
                  <span className="font-bold text-secondary-800">{shop.rating.toFixed(1)}</span>
                  <span className="text-sm text-secondary-400">({shop.totalRatings} reviews)</span>
                </div>
              )}

              {/* Quick info pills */}
              <div className="flex flex-wrap gap-2 mb-4">
                {distance && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary-50 text-primary-700 rounded-full text-sm font-semibold">
                    <MapPinIcon className="h-3.5 w-3.5" /> {distance} km away
                  </span>
                )}
                {orderingStatus?.hoursSet ? (
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${
                    orderingStatus.isOpen ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                  }`}>
                    <ClockIcon className="h-3.5 w-3.5" />
                    {orderingStatus.isOpen
                      ? `Open now${orderingStatus.closesAt ? ` · closes ${formatShopTime(orderingStatus.closesAt)}` : ''}`
                      : `Closed${orderingStatus.nextOpenLabel ? ` · opens ${orderingStatus.nextOpenLabel}` : ''}`}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-secondary-100 text-secondary-700 rounded-full text-sm">
                    <ClockIcon className="h-3.5 w-3.5" /> {getDayStatus(today) || 'Hours not set'}
                  </span>
                )}
                {distance != null && (Number(distance) > Number(shop.deliveryRadius || 25) || Number(distance) > 25) ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-full text-sm font-semibold">
                    <TruckIcon className="h-3.5 w-3.5 text-rose-500" /> Delivery Not Available for Your Location
                  </span>
                ) : shop.isDeliveryAvailable ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-sm font-medium">
                    <TruckIcon className="h-3.5 w-3.5" /> Delivery available
                  </span>
                ) : null}
              </div>

              {/* Address */}
              {(shop.address?.city || shop.address?.fullAddress) && (
                <p className="flex items-start gap-1.5 text-sm text-secondary-600 mb-4">
                  <MapPinIcon className="h-4 w-4 text-secondary-400 flex-shrink-0 mt-0.5" />
                  <span>
                    {shop.address?.fullAddress || `${shop.address?.street ? shop.address.street + ', ' : ''}${shop.address?.city}, ${shop.address?.state}`}
                    {cityPage && (
                      <>
                        {' · '}
                        <Link to={cityPage.path} className="text-primary-600 font-medium hover:underline whitespace-nowrap">
                          More in {cityPage.name}
                        </Link>
                      </>
                    )}
                  </span>
                </p>
              )}

              <ShopOrderingBanner orderingStatus={orderingStatus} className="mb-4" />

              {/* Stats row */}
              {(shop.businessType !== 'service_center' || services.length > 0) && (
                <div className="flex gap-5 mb-5 pb-5 border-b border-secondary-100">
                  {shop.businessType !== 'service_center' && (
                    <div>
                      <p className="text-xl font-extrabold text-secondary-900">{productTotal}</p>
                      <p className="text-xs text-secondary-500 mt-0.5">Products</p>
                    </div>
                  )}
                  {services.length > 0 && (
                    <div>
                      <p className="text-xl font-extrabold text-secondary-900">{services.length}</p>
                      <p className="text-xs text-secondary-500 mt-0.5">Services</p>
                    </div>
                  )}
                  {shop.totalRatings > 0 && (
                    <div>
                      <p className="text-xl font-extrabold text-secondary-900">{shop.totalRatings}</p>
                      <p className="text-xs text-secondary-500 mt-0.5">Reviews</p>
                    </div>
                  )}
                </div>
              )}

              {/* Action buttons */}
              <div className="flex flex-wrap gap-2 mt-auto">
                <button
                  type="button"
                  onClick={() => setIsCardModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-amber-300 rounded-xl font-extrabold text-sm border border-amber-400/40 hover:border-amber-400 hover:shadow-lg transition-all cursor-pointer group shadow-sm"
                >
                  <QrCodeIcon className="h-4 w-4 text-amber-400 group-hover:rotate-12 transition-transform" />
                  <span>Digital Card</span>
                  <SparklesIcon className="h-3.5 w-3.5 text-amber-400 animate-pulse" />
                </button>
                <a
                  href={`tel:${shop.contactNumber}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-xl font-semibold text-sm hover:bg-primary-700 transition-colors shadow-md shadow-primary-500/20"
                >
                  <PhoneIcon className="h-4 w-4" /> Call
                </a>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${shop.location.coordinates[1]},${shop.location.coordinates[0]}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 border-2 border-secondary-200 text-secondary-700 rounded-xl font-semibold text-sm hover:border-primary-300 hover:text-primary-600 hover:bg-primary-50 transition-all"
                >
                  <MapPinIcon className="h-4 w-4" /> Directions
                </a>
                <button
                  onClick={handleWhatsApp}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#25D366] text-white rounded-xl font-semibold text-sm hover:bg-[#1ebe5d] transition-colors"
                >
                  <FaComments size={14} /> WhatsApp
                </button>
                <button
                  onClick={handleFavoriteToggle}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition-colors ${
                    isFavorited ? 'bg-rose-50 text-rose-600 border border-rose-200' : 'border-2 border-secondary-200 text-secondary-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600'
                  }`}
                >
                  {isFavorited ? <HeartSolid className="h-4 w-4" /> : <HeartIcon className="h-4 w-4" />}
                  {isFavorited ? 'Saved' : 'Save'}
                </button>
                <button
                  onClick={handleWhatsAppShare}
                  className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#25D366] text-[#128C4A] rounded-xl font-semibold text-sm hover:bg-[#25D366]/10 transition-colors"
                >
                  <ArrowUpOnSquareIcon className="h-4 w-4" /> Share
                </button>
                {isPublicShop && (
                  <CompareButton type="shops" item={{ id: shop._id, name: shop.name, image: getShopImage(shop) }} />
                )}
                {shop.businessType !== 'service_center' && products.length > 0 && (
                  <button
                    onClick={handleOpenListModal}
                    disabled={ordersBlocked}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-primary-600 to-primary-600 text-white rounded-xl font-bold text-sm hover:opacity-90 transition-all shadow-md shadow-primary-500/20 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <FaClipboardList size={13} /> List Order
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Content Area ── */}
      <div className="container-custom py-6 space-y-4">

        {/* Owner Actions */}
        {user && user._id === shop.owner && (
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-secondary-100">
            <p className="text-xs font-bold text-secondary-500 uppercase tracking-wider mb-3">Owner Actions</p>
            <div className="flex flex-wrap gap-2">
              {[
                { to: `/dashboard/edit-shop/${shop._id}`, label: 'Edit Shop', primary: true },
                { to: `/dashboard/shop/${shop._id}/create-product`, label: 'Add Inventory' },
                { to: `/dashboard/shop/${shop._id}/inventory`, label: 'Manage Inventory' },
                { to: `/dashboard/shop/${shop._id}/orders`, label: 'View Orders' },
                { to: `/dashboard/shop/${shop._id}/services`, label: 'Manage Services' },
                { to: `/dashboard/shop/${shop._id}/appointments`, label: 'View Appointments' },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-4 py-2 text-sm font-semibold rounded-xl transition-all ${
                    item.primary
                      ? 'bg-primary-600 text-white hover:bg-primary-700 shadow-sm shadow-primary-500/20'
                      : 'border border-secondary-200 text-secondary-700 hover:border-primary-300 hover:text-primary-600 hover:bg-primary-50'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Tabs + Content */}
        <div className="bg-white rounded-2xl shadow-sm border border-secondary-100 overflow-hidden">
          {/* Tab nav */}
          <div className="flex items-center gap-2 p-4 border-b border-secondary-100 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
            {visibleTabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-shrink-0 flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                  activeTab === tab.id
                    ? 'bg-primary-600 text-white shadow-md shadow-primary-500/25'
                    : 'bg-secondary-100 text-secondary-600 hover:bg-secondary-200'
                }`}
              >
                <tab.icon className="h-4 w-4" />
                {tab.label}
                {tab.id === 'products' && productTotal > 0 && (
                  <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${activeTab === tab.id ? 'bg-white/20' : 'bg-secondary-200'}`}>
                    {productTotal}
                  </span>
                )}
                {tab.id === 'services' && services.length > 0 && (
                  <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${activeTab === tab.id ? 'bg-white/20' : 'bg-secondary-200'}`}>
                    {services.length}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="p-4 sm:p-6">
            <AnimatePresence mode="wait">

              {/* Products */}
              {activeTab === 'products' && (
                <motion.div key="products" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
                  {products.length > 0 && (
                    <div className="space-y-3 pb-3 border-b border-secondary-100">
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <div className="relative flex-1">
                          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-secondary-400" />
                          <input
                            type="text"
                            value={shopQuery}
                            onChange={(e) => setShopQuery(e.target.value)}
                            placeholder={`Search inside ${shop.name}...`}
                            className="w-full pl-9 pr-8 py-2 rounded-xl border border-secondary-200 bg-secondary-50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-400"
                          />
                          {shopQuery && (
                            <button
                              type="button"
                              onClick={() => setShopQuery('')}
                              aria-label="Clear shop search"
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-secondary-400 hover:text-secondary-700"
                            >
                              <XMarkIcon className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setInStockOnly((v) => !v)}
                            className={`px-3 py-2 rounded-xl border text-xs font-bold whitespace-nowrap transition-colors ${
                              inStockOnly
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                : 'bg-white border-secondary-200 text-secondary-700 hover:bg-secondary-50'
                            }`}
                          >
                            In Stock Only
                          </button>
                          <select
                            value={productSort}
                            onChange={(e) => setProductSort(e.target.value)}
                            aria-label="Sort shop products"
                            className="px-3 py-2 rounded-xl border border-secondary-200 bg-white text-xs font-bold text-secondary-700 focus:outline-none focus:ring-2 focus:ring-primary-500/30"
                          >
                            <option value="default">Sort: Featured</option>
                            <option value="price_asc">Price: Low to High</option>
                            <option value="price_desc">Price: High to Low</option>
                            <option value="discount">Biggest Discount</option>
                          </select>
                        </div>
                      </div>
                      {shopProductCategories.length > 1 && (
                        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
                          <button
                            type="button"
                            onClick={() => setShopCategoryFilter('')}
                            className={`px-3 py-1 rounded-full text-xs font-bold border shrink-0 transition-colors ${
                              !shopCategoryFilter
                                ? 'bg-secondary-900 text-white border-secondary-900'
                                : 'bg-white text-secondary-700 border-secondary-200 hover:border-secondary-300'
                            }`}
                          >
                            All ({products.length})
                          </button>
                          {shopProductCategories.map((cat) => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setShopCategoryFilter(shopCategoryFilter === cat ? '' : cat)}
                              className={`px-3 py-1 rounded-full text-xs font-bold border shrink-0 capitalize transition-colors ${
                                shopCategoryFilter === cat
                                  ? 'bg-primary-600 text-white border-primary-600'
                                  : 'bg-white text-secondary-700 border-secondary-200 hover:border-primary-300'
                              }`}
                            >
                              {cat}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {filteredShopProducts.length === 0 ? (
                    <div className="text-center py-10 sm:py-16 text-secondary-400">
                      <ShoppingBagIcon className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p className="font-medium text-secondary-700">
                        {products.length === 0 ? 'No products available yet' : 'No products match your filter'}
                      </p>
                      {products.length > 0 && (
                        <button
                          type="button"
                          onClick={() => { setShopQuery(''); setShopCategoryFilter(''); setInStockOnly(false); }}
                          className="mt-3 px-4 py-1.5 rounded-xl bg-primary-50 text-primary-700 text-xs font-bold hover:bg-primary-100"
                        >
                          Clear Filters
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                      {filteredShopProducts.map((product) => (
                        <motion.div
                          key={product._id}
                          whileHover={{ y: -2 }}
                          className="flex flex-col rounded-xl border border-secondary-100 hover:border-primary-200 hover:shadow-md transition-all duration-200 bg-white overflow-hidden group"
                        >
                          <Link to={`/products/${product._id}`} className="relative block">
                            <SmartImage
                              src={getImgUrl(product.images?.[0]?.url)}
                              alt={product.name}
                              fallback={PLACEHOLDER}
                              className="w-full h-32 sm:h-36"
                              imgClassName="group-hover:scale-105"
                            />
                            <DemoBadge item={product} />
                            {!product.isInStock && (
                              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                <span className="text-white text-xs font-bold px-3 py-1 bg-black/60 rounded-full">Out of Stock</span>
                              </div>
                            )}
                            {product.mrp > product.price && (
                              <span className="absolute top-2 right-2 bg-rose-500 text-white text-[10px] sm:text-xs font-bold px-1.5 sm:px-2 py-0.5 rounded-full">
                                {Math.round((1 - product.price / product.mrp) * 100)}% off
                              </span>
                            )}
                          </Link>
                          <div className="p-2.5 sm:p-3 flex flex-col flex-1">
                            <Link to={`/products/${product._id}`} className="font-semibold text-secondary-900 hover:text-primary-600 transition-colors text-sm leading-snug mb-1 line-clamp-2">
                              {product.name}
                            </Link>
                            {product.quantity && (
                              <p className="text-xs text-secondary-400 mb-2">{product.quantity} {product.unit}</p>
                            )}
                            <div className="flex items-center flex-wrap gap-x-2 mb-3 mt-auto">
                              <span className="text-primary-600 font-bold">{formatCurrency(product.price)}</span>
                              {product.mrp > product.price && (
                                <span className="text-xs text-secondary-400 line-through">{formatCurrency(product.mrp)}</span>
                              )}
                            </div>
                            <div className="flex flex-col sm:flex-row gap-1.5">
                              <button
                                onClick={() => handleAddToCart(product)}
                                disabled={!product.isInStock || ordersBlocked}
                                className="flex-1 py-1.5 border border-primary-200 text-primary-600 text-xs rounded-lg hover:bg-primary-50 font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                Add to Cart
                              </button>
                              <button
                                onClick={() => handleBuyNow(product)}
                                disabled={!product.isInStock || ordersBlocked}
                                className="flex-1 py-1.5 bg-primary-600 text-white text-xs rounded-lg hover:bg-primary-700 font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                Buy Now
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                  {productPage < productPages && (
                    <div className="mt-6 text-center">
                      <p className="text-xs text-secondary-400 mb-3">Showing {products.length} of {productTotal} products</p>
                      <button
                        onClick={loadMoreProducts}
                        disabled={loadingMoreProducts}
                        className="px-6 py-2.5 rounded-xl border border-primary-200 text-primary-600 text-sm font-semibold hover:bg-primary-50 transition-colors disabled:opacity-50"
                      >
                        {loadingMoreProducts ? <span className="inline-flex items-center gap-2"><Spinner size="sm" /> Loading…</span> : 'Load more products'}
                      </button>
                    </div>
                  )}
                </motion.div>
              )}

              {/* Services */}
              {activeTab === 'services' && (
                <motion.div key="services" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  {services.length === 0 ? (
                    <div className="text-center py-10 sm:py-16 text-secondary-400">
                      <WrenchScrewdriverIcon className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p className="font-medium">No services listed yet</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {services.map((service) => {
                        const effectivePrice = service.discountPrice && service.discountPrice < service.basePrice
                          ? service.discountPrice : service.basePrice;
                        const hasDiscount = service.discountPrice && service.discountPrice < service.basePrice;
                        return (
                          <motion.div
                            key={service._id}
                            whileHover={{ y: -2 }}
                            className="flex flex-col p-4 rounded-xl border border-primary-100 bg-gradient-to-br from-white to-primary-50 hover:shadow-md transition-all duration-200"
                          >
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex items-center gap-2 flex-1 min-w-0 pr-2">
                                {React.createElement(SERVICE_ICONS[service.categoryDetails?.icon || service.category] || FaScrewdriverWrench, { size: 18, className: 'text-primary-500 flex-shrink-0' })}
                                <div className="min-w-0">
                                  <h3 className="font-semibold text-secondary-900 leading-tight text-sm truncate">{service.name}</h3>
                                  <span className="text-xs text-primary-600">{service.categoryDetails?.name || service.category}</span>
                                </div>
                              </div>
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${
                                service.serviceType === 'home_service' ? 'bg-orange-100 text-orange-700' :
                                service.serviceType === 'both' ? 'bg-green-100 text-green-700' :
                                'bg-primary-100 text-primary-700'
                              }`}>
                                {service.serviceType === 'home_service' ? 'Home' :
                                 service.serviceType === 'both' ? 'Home+Visit' : 'Visit'}
                              </span>
                            </div>

                            {service.description && (
                              <p className="text-xs text-secondary-500 mb-2 line-clamp-2 flex-1">{service.description}</p>
                            )}

                            <div className="flex items-center gap-3 mb-3 mt-auto">
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-primary-600 font-bold">{service.items?.length > 1 && "from "}₹{effectivePrice.toLocaleString('en-IN')}</span>
                                  {hasDiscount && (
                                    <span className="text-xs text-secondary-400 line-through">₹{service.basePrice.toLocaleString('en-IN')}</span>
                                  )}
                                </div>
                                <p className="text-xs text-secondary-400 flex items-center gap-1 mt-0.5">
                                  <ClockIcon className="h-3 w-3" /> {service.durationMinutes} min
                                </p>
                              </div>
                            </div>

                            <div className="flex gap-1.5">
                              <Link
                                to={`/services/${service._id}`}
                                className="flex-1 py-1.5 border border-primary-200 text-primary-600 text-xs rounded-lg text-center hover:bg-primary-50 font-medium transition-colors"
                              >
                                Details
                              </Link>
                              <button
                                onClick={() => handleBookService(service._id)}
                                className="flex-1 py-1.5 bg-primary-600 text-white text-xs rounded-lg text-center hover:bg-primary-700 font-medium transition-colors"
                              >
                                Book Now
                              </button>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              )}

              {/* About */}
              {activeTab === 'about' && (
                <motion.div key="about" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-5">
                  {shop.description && (
                    <div className="p-4 bg-secondary-50 rounded-xl">
                      <h3 className="font-semibold text-secondary-900 mb-2">About</h3>
                      <p className="text-secondary-600 text-sm leading-relaxed">{shop.description}</p>
                    </div>
                  )}
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="p-4 bg-secondary-50 rounded-xl">
                      <h3 className="font-semibold text-secondary-900 mb-2">Location</h3>
                      <p className="text-secondary-600 text-sm">{shop.address?.fullAddress || `${shop.address?.street}, ${shop.address?.city}`}</p>
                    </div>
                    <div className="p-4 bg-secondary-50 rounded-xl">
                      <h3 className="font-semibold text-secondary-900 mb-2">Contact</h3>
                      <p className="text-secondary-600 text-sm">{shop.contactNumber}</p>
                      {shop.alternateNumber && <p className="text-secondary-600 text-sm">{shop.alternateNumber}</p>}
                      {shop.email && <p className="text-secondary-600 text-sm">{shop.email}</p>}
                    </div>
                  </div>
                  <div className="p-4 bg-secondary-50 rounded-xl">
                    <h3 className="font-semibold text-secondary-900 mb-3 flex items-center gap-2">
                      <ClockIcon className="h-4 w-4" /> Business Hours
                    </h3>
                    <div className="space-y-1.5">
                      {days.map((day) => (
                        <div key={day} className={`flex justify-between text-sm py-1.5 px-2 rounded-lg ${day === today ? 'bg-primary-50 font-semibold' : ''}`}>
                          <span className={day === today ? 'text-primary-700' : 'text-secondary-600'}>{day}</span>
                          <span className={day === today ? 'text-primary-600' : 'text-secondary-500'}>{getDayStatus(day)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  {distance != null && (Number(distance) > Number(shop.deliveryRadius || 25) || Number(distance) > 25) ? (
                    <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl">
                      <div className="flex items-center gap-2 mb-1">
                        <TruckIcon className="h-5 w-5 text-rose-600" />
                        <h3 className="font-bold text-rose-900">Delivery Not Available for Your Location</h3>
                      </div>
                      <p className="text-sm text-rose-700">
                        You are {distance} km away. {shop.name} delivers within {shop.deliveryRadius || 25} km. You can still order for store pickup or visit in person.
                      </p>
                    </div>
                  ) : shop.isDeliveryAvailable ? (
                    <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl">
                      <div className="flex items-center gap-2 mb-1">
                        <TruckIcon className="h-5 w-5 text-emerald-600" />
                        <h3 className="font-semibold text-emerald-800">Delivery Available</h3>
                      </div>
                      <p className="text-sm text-emerald-700">
                        Within {shop.deliveryRadius} km • {customerDeliveryLabel(shop, distance)}
                        {shop.minOrderAmount > 0 && ` • Min order: ${formatCurrency(shop.minOrderAmount)}`}
                      </p>
                    </div>
                  ) : null}
                  {shop.gstNumber && (
                    <p className="text-sm text-secondary-500 px-1">GST: {shop.gstNumber}</p>
                  )}
                </motion.div>
              )}

              {/* Reviews */}
              {activeTab === 'reviews' && (
                <motion.div key="reviews" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  {shop.rating > 0 ? (
                    <div className="flex flex-col sm:flex-row items-center gap-6 p-6 rounded-2xl bg-slate-50 border border-secondary-200">
                      <div className="text-center sm:pr-6 sm:border-r border-secondary-200 shrink-0">
                        <p className="text-4xl font-black text-secondary-900 price-tabular">{shop.rating.toFixed(1)}</p>
                        <Rating value={shop.rating} size="md" className="justify-center mt-1" />
                        <p className="text-xs text-secondary-500 mt-1 price-tabular">
                          {shop.totalRatings || 0} rating{shop.totalRatings === 1 ? '' : 's'}
                        </p>
                      </div>
                      <div className="text-center sm:text-left">
                        <h3 className="text-sm font-extrabold text-secondary-900">Aggregate Store Rating</h3>
                        <p className="text-xs text-secondary-600 mt-1 leading-relaxed max-w-md">
                          This rating reflects overall customer feedback collected for {shop.name}. Detailed written reviews and photo uploads will appear here in a future update.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-10 sm:py-16 text-secondary-500">
                      <StarIcon className="h-12 w-12 mx-auto mb-3 opacity-40" />
                      <p className="font-bold text-secondary-800">No written reviews yet</p>
                      <p className="text-xs mt-1">Customer reviews and rating breakdowns are planned in an upcoming update.</p>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {isPublicShop && <AiContentSection data={ai.data} title="Shop overview" className="container-custom max-w-3xl py-8" />}

        {/* Similar shops nearby — only for live shops, like the rest of the SEO */}
        {isPublicShop && <RelatedShops shop={shop} />}
      </div>

      {/* List Order Modal */}
      <ListOrderModal
        isOpen={showListModal}
        onClose={() => setShowListModal(false)}
        products={products}
        shop={shop}
        onConfirm={handleListConfirm}
      />

      {/* Digital Business Card Modal */}
      <ShopBusinessCardModal
        isOpen={isCardModalOpen}
        onClose={() => setIsCardModalOpen(false)}
        shop={shop}
      />
    </div>
  );
};

export default ShopDetails;

/* ─── Loading skeleton ─────────────────────────────────────────
   Mirrors the loaded page: sticky back bar (Back stays usable), the white
   hero with the 4:3 gallery + shop info column, then the tabs card with the
   2/3-column product grid. */
const ShopDetailsSkeleton = ({ onBack }) => (
  <SkeletonScreen label="Loading shop" className="min-h-screen bg-secondary-50">
    <div className="bg-white/95 backdrop-blur-md border-b sticky top-16 z-30 shadow-sm w-full">
      <div className="container-custom py-3 flex items-center justify-between">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-secondary-600 hover:text-primary-600 font-medium text-sm transition-colors"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Back
        </button>
        <Skeleton className="h-4 w-32 hidden sm:block" />
        <div className="flex items-center gap-2">
          <Skeleton rounded="rounded-xl" className="h-8 w-8" />
          <Skeleton rounded="rounded-xl" className="h-8 w-8" />
        </div>
      </div>
    </div>

    <div className="bg-white border-b border-secondary-100">
      <div className="container-custom py-6 md:py-8">
        <div aria-hidden="true" className="grid lg:grid-cols-2 gap-3 sm:gap-6 lg:gap-10">
          <Skeleton rounded="rounded-2xl" className="aspect-[4/3] w-full" />
          <div className="flex flex-col">
            <div className="flex flex-wrap gap-2 mb-3">
              <Skeleton rounded="rounded-full" className="h-6 w-24" />
              <Skeleton rounded="rounded-full" className="h-6 w-20" />
            </div>
            <Skeleton className="h-8 w-3/4 mb-3" />
            <Skeleton className="h-4 w-40 mb-3" />
            <div className="flex flex-wrap gap-2 mb-4">
              <Skeleton rounded="rounded-full" className="h-8 w-28" />
              <Skeleton rounded="rounded-full" className="h-8 w-36" />
              <Skeleton rounded="rounded-full" className="h-8 w-32" />
            </div>
            <Skeleton className="h-4 w-2/3 mb-4" />
            <div className="flex gap-5 mb-5 pb-5 border-b border-secondary-100">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="space-y-1.5">
                  <Skeleton className="h-6 w-10" />
                  <Skeleton className="h-3 w-14" />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 mt-auto">
              <Skeleton rounded="rounded-xl" className="h-10 w-36" />
              <Skeleton rounded="rounded-xl" className="h-10 w-28" />
              <Skeleton rounded="rounded-xl" className="h-10 w-28" />
            </div>
          </div>
        </div>
      </div>
    </div>

    <div className="container-custom py-6 space-y-4">
      <div aria-hidden="true" className="bg-white rounded-2xl shadow-sm border border-secondary-100 overflow-hidden">
        <div className="flex items-center gap-2 p-4 border-b border-secondary-100 overflow-hidden">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} rounded="rounded-xl" className="h-10 w-28 flex-shrink-0" />
          ))}
        </div>
        <div className="p-4 sm:p-6">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex flex-col rounded-xl border border-secondary-100 bg-white overflow-hidden">
                <Skeleton rounded="rounded-none" className="w-full h-32 sm:h-36" />
                <div className="p-2.5 sm:p-3 flex flex-col flex-1">
                  <Skeleton className="h-3.5 w-full mb-1.5" />
                  <Skeleton className="h-3.5 w-2/3 mb-2" />
                  <Skeleton className="h-3 w-16 mb-3" />
                  <Skeleton className="h-4 w-20 mb-3 mt-auto" />
                  <div className="flex flex-col sm:flex-row gap-1.5">
                    <Skeleton rounded="rounded-lg" className="h-7 flex-1" />
                    <Skeleton rounded="rounded-lg" className="h-7 flex-1" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </SkeletonScreen>
);
