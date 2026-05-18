import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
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
  CalendarDaysIcon,
  WrenchScrewdriverIcon,
  ArrowUpOnSquareIcon,
} from '@heroicons/react/24/outline';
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
import { useCart } from '../../context/CartContext';
import { useLocation } from '../../context/LocationContext';
import { formatCurrency, calculateDistance } from '../../utils/helpers';
import { BUSINESS_CATEGORIES } from '../../utils/constants';
import ListOrderModal from '../../components/shop/ListOrderModal';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3000';

const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" fill="%23e2e8f0"><rect width="800" height="600"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="32" fill="%2394a3b8">No Image</text></svg>'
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
  retail_store: { label: 'Retail Store', cls: 'bg-blue-100 text-blue-700' },
  service_center: { label: 'Service Center', cls: 'bg-purple-100 text-purple-700' },
  hybrid: { label: 'Shop + Services', cls: 'bg-emerald-100 text-emerald-700' },
};

const TABS = [
  { id: 'products', label: 'Products', icon: ShoppingBagIcon },
  { id: 'services', label: 'Services', icon: WrenchScrewdriverIcon },
  { id: 'about', label: 'About', icon: CheckBadgeIcon },
  { id: 'reviews', label: 'Reviews', icon: StarIcon },
];

const ShopDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isShopFavorited, toggleFavoriteShop } = useAuth();
  const { addToCart, addListToCart } = useCart();
  const { location: userLocation } = useLocation();

  const [shop, setShop] = useState(null);
  const [products, setProducts] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('products');
  const [selectedImage, setSelectedImage] = useState(0);
  const [distance, setDistance] = useState(null);
  const [showListModal, setShowListModal] = useState(false);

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
      const [shopRes, productsRes] = await Promise.all([
        shopsApi.getShopById(id),
        productsApi.getShopProducts(id, { limit: 50 }),
      ]);
      const shopData = shopRes.data.shop;
      setShop(shopData);
      setProducts(productsRes.data.products);

      if (shopData.businessType === 'service_center' || shopData.businessType === 'hybrid') {
        try {
          const svcRes = await servicesApi.getShopServices(id, { limit: 50 });
          setServices(svcRes.data.services || []);
          if (shopData.businessType === 'service_center') setActiveTab('services');
        } catch {}
      }
    } catch {
      toast.error('Failed to load shop details');
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const handleWhatsApp = () => {
    const phone = shop.contactNumber?.replace(/\D/g, '');
    const msg = encodeURIComponent('Hi! I found your shop on ShopNear and would like to enquire.');
    window.open(`https://wa.me/${phone}?text=${msg}`, '_blank');
  };

  const handleWhatsAppShare = () => {
    const categoryLabel =
      BUSINESS_CATEGORIES.find((category) => category.value === shop.businessCategory)?.label || shop.businessCategory;
    const locationLabel = [shop.address?.city, shop.address?.state].filter(Boolean).join(', ');
    const shareText = [
      `Check out ${shop.name} on ShopNear.`,
      categoryLabel ? `Category: ${categoryLabel}` : null,
      locationLabel ? `Location: ${locationLabel}` : null,
      window.location.href,
    ]
      .filter(Boolean)
      .join('\n');

    window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener,noreferrer');
  };

  const handleAddToCart = (product) => {
    if (!isAuthenticated) {
      toast.error('Please login to add items to cart');
      navigate('/login', { state: { from: `/shops/${id}` } });
      return;
    }
    addToCart(product, id, shop?.name);
    toast.success('Added to cart!');
  };

  const handleOpenListModal = () => {
    if (!isAuthenticated) {
      toast.error('Please login to create a list order');
      navigate('/login', { state: { from: `/shops/${id}` } });
      return;
    }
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

  const handleShare = async () => {
    try {
      await navigator.share({ title: shop.name, text: `Check out ${shop.name} on ShopNear`, url: window.location.href });
    } catch {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied!');
    }
  };

  const handleFavoriteToggle = async () => {
    if (!isAuthenticated) {
      toast.error('Please login to save favorite shops');
      navigate('/login', { state: { from: `/shops/${id}` } });
      return;
    }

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

  // ── Loading ───────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50">
        <div className="h-80 bg-secondary-200 animate-pulse" />
        <div className="container-custom py-8">
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              <div className="h-10 bg-secondary-200 rounded-2xl animate-pulse w-2/3" />
              <div className="h-6 bg-secondary-200 rounded-2xl animate-pulse w-1/2" />
              <div className="h-40 bg-secondary-200 rounded-2xl animate-pulse" />
            </div>
            <div className="h-60 bg-secondary-200 rounded-2xl animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!shop) return null;

  const visibleTabs = TABS.filter(t => {
    if (t.id === 'products' && shop.businessType === 'service_center') return false;
    if (t.id === 'services' && shop.businessType === 'retail_store') return false;
    return true;
  });
  const isFavorited = isShopFavorited(id);

  return (
    <div className="min-h-screen bg-secondary-50">
      {/* Back bar */}
      <div className="bg-white border-b sticky top-16 z-30 shadow-sm">
        <div className="container-custom py-3 flex items-center justify-between">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-secondary-600 hover:text-primary-600 font-medium text-sm transition-colors"
          >
            <ChevronLeftIcon className="h-4 w-4" />
            Back to Shops
          </button>
          <div className="flex items-center gap-2">
            <button onClick={handleShare} className="p-2 rounded-xl bg-secondary-100 hover:bg-secondary-200 transition-colors">
              <ShareIcon className="h-4 w-4 text-secondary-600" />
            </button>
            <button
              onClick={handleFavoriteToggle}
              className={`p-2 rounded-xl transition-colors ${
                isFavorited ? 'bg-rose-50 text-rose-500' : 'bg-secondary-100 hover:bg-rose-50'
              }`}
            >
              {isFavorited ? (
                <HeartSolid className="h-4 w-4" />
              ) : (
                <HeartIcon className="h-4 w-4 text-secondary-600 hover:text-red-500" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Image gallery */}
      <div className="relative h-80 md:h-96 bg-black">
        <Swiper
          modules={[Navigation, Pagination]}
          navigation
          pagination={{ clickable: true }}
          className="h-full"
          onSlideChange={(swiper) => setSelectedImage(swiper.activeIndex)}
        >
          {(shop.images?.length > 0 ? shop.images : [{ url: null }]).map((image, idx) => (
            <SwiperSlide key={idx} className="relative overflow-hidden w-full h-full bg-gray-900">
              <div
                className="absolute inset-0 bg-cover bg-center blur-2xl scale-125 opacity-50"
                style={{ backgroundImage: `url(${getImgUrl(image.url)})` }}
              />
              <div className="absolute inset-0 bg-black/30" />
              <img
                src={getImgUrl(image.url)}
                onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }}
                alt={`${shop.name} ${idx + 1}`}
                className="relative w-full h-full object-contain z-10 drop-shadow-2xl"
              />
            </SwiperSlide>
          ))}
        </Swiper>
        {shop.status === 'approved' && (
          <div className="absolute bottom-4 left-4 bg-emerald-500/90 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-sm font-semibold z-10 flex items-center gap-1.5">
            <CheckBadgeIcon className="h-4 w-4" /> Verified Shop
          </div>
        )}
        <div className="absolute bottom-4 right-4 bg-black/50 text-white px-3 py-1 rounded-full text-xs z-10">
          {selectedImage + 1} / {shop.images?.length || 1}
        </div>
      </div>

      {/* Content */}
      <div className="container-custom py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main */}
          <div className="lg:col-span-2 space-y-6">
            {/* Shop header card */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-secondary-100">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h1 className="text-2xl md:text-3xl font-extrabold text-secondary-900 mb-2">{shop.name}</h1>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-sm font-semibold">
                      {BUSINESS_CATEGORIES.find(c => c.value === shop.businessCategory)?.label || shop.businessCategory}
                    </span>
                    {shop.businessType && BIZ_TYPE[shop.businessType] && (
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${BIZ_TYPE[shop.businessType].cls}`}>
                        {BIZ_TYPE[shop.businessType].label}
                      </span>
                    )}
                    {shop.isHomeServiceAvailable && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-700">
                        <FaHouse size={11} /> Home Service
                      </span>
                    )}
                  </div>
                </div>
                {distance && (
                  <div className="text-right flex-shrink-0">
                    <p className="text-2xl font-extrabold text-primary-600">{distance} km</p>
                    <p className="text-xs text-secondary-400">from you</p>
                  </div>
                )}
              </div>

              {shop.rating > 0 && (
                <div className="flex items-center gap-2 mb-4">
                  <div className="flex items-center">
                    {[1,2,3,4,5].map(s => (
                      <StarIconSolid key={s} className={`h-4 w-4 ${s <= Math.round(shop.rating) ? 'text-amber-400' : 'text-secondary-200'}`} />
                    ))}
                  </div>
                  <span className="font-bold text-secondary-800">{shop.rating.toFixed(1)}</span>
                  <span className="text-sm text-secondary-400">({shop.totalRatings} reviews)</span>
                </div>
              )}

              {/* Action buttons */}
              <div className="flex flex-wrap gap-3">
                <a
                  href={`tel:${shop.contactNumber}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl font-semibold text-sm hover:bg-primary-700 transition-colors shadow-md shadow-primary-500/20"
                >
                  <PhoneIcon className="h-4 w-4" />
                  Call Shop
                </a>
                <a
                  href={`https://maps.google.com/?q=${shop.location.coordinates[1]},${shop.location.coordinates[0]}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 border-2 border-primary-200 text-primary-600 rounded-xl font-semibold text-sm hover:border-primary-400 hover:bg-primary-50 transition-all"
                >
                  <MapPinIcon className="h-4 w-4" />
                  Get Directions
                </a>
                <button
                  onClick={handleFavoriteToggle}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-colors ${
                    isFavorited
                      ? 'bg-rose-50 text-rose-600 border border-rose-200'
                      : 'border-2 border-rose-200 text-rose-600 hover:bg-rose-50'
                  }`}
                >
                  {isFavorited ? <HeartSolid className="h-4 w-4" /> : <HeartIcon className="h-4 w-4" />}
                  {isFavorited ? 'Saved to Favorites' : 'Save Shop'}
                </button>
                <button
                  onClick={handleWhatsAppShare}
                  className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#25D366] text-[#128C4A] rounded-xl font-semibold text-sm hover:bg-[#25D366]/10 transition-colors"
                >
                  <ArrowUpOnSquareIcon className="h-4 w-4" />
                  Share via WhatsApp
                </button>
                <button
                  onClick={handleWhatsApp}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#25D366] text-white rounded-xl font-semibold text-sm hover:bg-[#1ebe5d] transition-colors"
                >
                  <FaComments size={15} />
                  Chat on WhatsApp
                </button>
                {/* Create List Order button — only for shops with products */}
                {shop.businessType !== 'service_center' && products.length > 0 && (
                  <button
                    onClick={handleOpenListModal}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-purple-600 to-primary-600 text-white rounded-xl font-bold text-sm hover:opacity-90 transition-all shadow-md shadow-purple-500/20"
                  >
                    <FaClipboardList size={14} />
                    Create List Order
                  </button>
                )}
              </div>
            </div>

            {/* Tabs */}
            <div className="bg-white rounded-2xl shadow-sm border border-secondary-100 overflow-hidden">
              {/* Tab nav — pills */}
              <div className="flex items-center gap-2 p-4 border-b border-secondary-100 overflow-x-auto scrollbar-hide">
                {visibleTabs.map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-shrink-0 flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                      activeTab === tab.id
                        ? 'bg-primary-600 text-white shadow-md shadow-primary-500/30'
                        : 'bg-secondary-100 text-secondary-600 hover:bg-secondary-200'
                    }`}
                  >
                    <tab.icon className="h-4 w-4" />
                    {tab.label}
                    {tab.id === 'products' && products.length > 0 && (
                      <span className={`ml-1 text-xs px-1.5 py-0.5 rounded-full font-bold ${activeTab === tab.id ? 'bg-white/20' : 'bg-secondary-200'}`}>
                        {products.length}
                      </span>
                    )}
                    {tab.id === 'services' && services.length > 0 && (
                      <span className={`ml-1 text-xs px-1.5 py-0.5 rounded-full font-bold ${activeTab === tab.id ? 'bg-white/20' : 'bg-secondary-200'}`}>
                        {services.length}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <div className="p-6">
                <AnimatePresence mode="wait">
                  {/* Products */}
                  {activeTab === 'products' && (
                    <motion.div key="products" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                      {products.length === 0 ? (
                        <div className="text-center py-12 text-secondary-400">
                          <ShoppingBagIcon className="h-12 w-12 mx-auto mb-3 opacity-50" />
                          <p>No products available yet</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {products.map((product) => (
                            <motion.div
                              key={product._id}
                              whileHover={{ y: -2 }}
                              className="flex space-x-3 p-4 rounded-xl border border-secondary-100 hover:border-primary-200 hover:shadow-md transition-all duration-200 bg-white group"
                            >
                              <div className="relative flex-shrink-0">
                                <img
                                  src={getImgUrl(product.images?.[0]?.url)}
                                  alt={product.name}
                                  className="w-20 h-20 object-cover rounded-xl"
                                  onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }}
                                />
                                {!product.isInStock && (
                                  <div className="absolute inset-0 bg-black/50 rounded-xl flex items-center justify-center">
                                    <span className="text-white text-xs font-bold">Out of Stock</span>
                                  </div>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <Link to={`/products/${product._id}`} className="font-semibold text-secondary-900 hover:text-primary-600 transition-colors block truncate">
                                  {product.name}
                                </Link>
                                {product.quantity && (
                                  <p className="text-xs text-secondary-400 mt-0.5">{product.quantity} {product.unit}</p>
                                )}
                                <div className="flex items-center gap-2 mt-1.5">
                                  <span className="text-primary-600 font-bold">{formatCurrency(product.price)}</span>
                                  {product.mrp > product.price && (
                                    <span className="text-xs text-secondary-400 line-through">{formatCurrency(product.mrp)}</span>
                                  )}
                                </div>
                                <div className="flex gap-2 mt-2.5">
                                  <Link
                                    to={`/products/${product._id}`}
                                    className="flex-1 px-2 py-1.5 border border-primary-200 text-primary-600 text-xs rounded-lg text-center hover:bg-primary-50 font-medium transition-colors"
                                  >
                                    Details
                                  </Link>
                                  <button
                                    onClick={() => handleAddToCart(product)}
                                    disabled={!product.isInStock}
                                    className="flex-1 px-2 py-1.5 bg-primary-600 text-white text-xs rounded-lg hover:bg-primary-700 font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                  >
                                    Add to Cart
                                  </button>
                                </div>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  )}

                  {/* Services */}
                  {activeTab === 'services' && (
                    <motion.div key="services" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                      {services.length === 0 ? (
                        <div className="text-center py-12 text-secondary-400">
                          <WrenchScrewdriverIcon className="h-12 w-12 mx-auto mb-3 opacity-50" />
                          <p>No services listed yet</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {services.map((service) => {
                            const effectivePrice = service.discountPrice && service.discountPrice < service.basePrice
                              ? service.discountPrice : service.basePrice;
                            const hasDiscount = service.discountPrice && service.discountPrice < service.basePrice;
                            return (
                              <motion.div
                                key={service._id}
                                whileHover={{ y: -2 }}
                                className="p-4 rounded-xl border border-purple-100 bg-gradient-to-br from-white to-purple-50 hover:shadow-md transition-all duration-200"
                              >
                                <div className="flex items-start justify-between mb-2">
                                  <div className="flex items-center gap-2">
                                    {React.createElement(SERVICE_ICONS[service.category] || FaScrewdriverWrench, { size: 20, className: 'text-purple-500' })}
                                    <div>
                                      <h3 className="font-semibold text-secondary-900 leading-tight">{service.name}</h3>
                                      <span className="text-xs text-purple-600 capitalize">{service.category}</span>
                                    </div>
                                  </div>
                                  <span className={`text-xs px-2 py-1 rounded-full font-medium flex-shrink-0 ${
                                    service.serviceType === 'home_service' ? 'bg-orange-100 text-orange-700' :
                                    service.serviceType === 'both' ? 'bg-green-100 text-green-700' :
                                    'bg-blue-100 text-blue-700'
                                  }`}>
                                    {service.serviceType === 'home_service' ? 'Home' :
                                     service.serviceType === 'both' ? 'Home+Visit' : 'Visit'}
                                  </span>
                                </div>
                                {service.description && (
                                  <p className="text-xs text-secondary-500 mb-3 line-clamp-2">{service.description}</p>
                                )}
                                <div className="flex items-center justify-between">
                                  <div>
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-primary-600 font-bold text-lg">₹{effectivePrice.toLocaleString('en-IN')}</span>
                                      {hasDiscount && (
                                        <span className="text-xs text-secondary-400 line-through">₹{service.basePrice.toLocaleString('en-IN')}</span>
                                      )}
                                    </div>
                                    <p className="text-xs text-secondary-400 flex items-center gap-1 mt-0.5">
                                      <ClockIcon className="h-3 w-3" /> {service.durationMinutes} min
                                    </p>
                                  </div>
                                  <div className="flex flex-col gap-1.5 items-end">
                                    <Link
                                      to={`/services/${service._id}`}
                                      className="px-4 py-1.5 border border-primary-200 text-primary-600 text-xs rounded-lg hover:bg-primary-50 font-medium"
                                    >
                                      Details
                                    </Link>
                                    <Link
                                      to={`/book/${shop._id}/${service._id}`}
                                      className="px-4 py-1.5 bg-primary-600 text-white text-xs rounded-lg hover:bg-primary-700 font-medium"
                                    >
                                      Book Now
                                    </Link>
                                  </div>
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
                    <motion.div key="about" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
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
                        <div className="space-y-2">
                          {days.map((day) => (
                            <div key={day} className={`flex justify-between text-sm py-1.5 px-2 rounded-lg ${day === today ? 'bg-primary-50 font-semibold' : ''}`}>
                              <span className={day === today ? 'text-primary-700' : 'text-secondary-600'}>{day}</span>
                              <span className={day === today ? 'text-primary-600' : 'text-secondary-500'}>{getDayStatus(day)}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {shop.isDeliveryAvailable && (
                        <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl">
                          <div className="flex items-center gap-2 mb-1">
                            <TruckIcon className="h-5 w-5 text-emerald-600" />
                            <h3 className="font-semibold text-emerald-800">Delivery Available</h3>
                          </div>
                          <p className="text-sm text-emerald-700">
                            Within {shop.deliveryRadius} km
                            {shop.minOrderAmount > 0 && ` • Min order: ${formatCurrency(shop.minOrderAmount)}`}
                          </p>
                        </div>
                      )}

                      {shop.gstNumber && (
                        <p className="text-sm text-secondary-500">GST: {shop.gstNumber}</p>
                      )}
                    </motion.div>
                  )}

                  {/* Reviews */}
                  {activeTab === 'reviews' && (
                    <motion.div key="reviews" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                      <div className="text-center py-12 text-secondary-400">
                        <StarIcon className="h-12 w-12 mx-auto mb-3 opacity-50" />
                        <p className="font-medium">Reviews coming soon</p>
                        <p className="text-sm mt-1">Be the first to rate this shop!</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-4">
            {/* Owner actions */}
            {user && user._id === shop.owner && (
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-secondary-100">
                <h3 className="font-bold text-secondary-900 mb-4 text-sm uppercase tracking-wider">Owner Actions</h3>
                <div className="space-y-2">
                  {[
                    { to: `/dashboard/edit-shop/${shop._id}`, label: 'Edit Shop', primary: true },
                    { to: `/dashboard/shop/${shop._id}/create-product`, label: 'Add Inventory' },
                    { to: `/dashboard/shop/${shop._id}/inventory`, label: 'Manage Inventory' },
                    { to: `/dashboard/shop/${shop._id}/orders`, label: 'View Orders' },
                    { to: `/dashboard/shop/${shop._id}/services`, label: 'Manage Services' },
                  ].map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={`block w-full px-4 py-2.5 text-center rounded-xl text-sm font-semibold transition-all ${
                        item.primary
                          ? 'bg-primary-600 text-white hover:bg-primary-700'
                          : 'border border-secondary-200 text-secondary-700 hover:border-primary-300 hover:text-primary-600 hover:bg-primary-50'
                      }`}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Quick info */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-secondary-100">
              <h3 className="font-bold text-secondary-900 mb-4 text-sm uppercase tracking-wider">Quick Info</h3>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary-50 flex items-center justify-center flex-shrink-0">
                    <MapPinIcon className="h-5 w-5 text-primary-600" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-secondary-500 uppercase tracking-wider">Location</p>
                    <p className="text-sm text-secondary-700 mt-0.5">{shop.address?.city}, {shop.address?.state}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center flex-shrink-0">
                    <ClockIcon className="h-5 w-5 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-secondary-500 uppercase tracking-wider">Today</p>
                    <p className="text-sm text-secondary-700 mt-0.5">{getDayStatus(today) || 'Hours not set'}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
                    <ShoppingBagIcon className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-secondary-500 uppercase tracking-wider">Products</p>
                    <p className="text-sm text-secondary-700 mt-0.5">{products.length} items available</p>
                  </div>
                </div>
                {services.length > 0 && (
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-purple-50 flex items-center justify-center flex-shrink-0">
                      <WrenchScrewdriverIcon className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-secondary-500 uppercase tracking-wider">Services</p>
                      <p className="text-sm text-secondary-700 mt-0.5">{services.length} services listed</p>
                    </div>
                  </div>
                )}
                {shop.isDeliveryAvailable && (
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center flex-shrink-0">
                      <TruckIcon className="h-5 w-5 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-secondary-500 uppercase tracking-wider">Delivery</p>
                      <p className="text-sm text-secondary-700 mt-0.5">Within {shop.deliveryRadius} km</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* List Order Modal */}
      <ListOrderModal
        isOpen={showListModal}
        onClose={() => setShowListModal(false)}
        products={products}
        shop={shop}
        onConfirm={handleListConfirm}
      />
    </div>
  );
};

export default ShopDetails;
