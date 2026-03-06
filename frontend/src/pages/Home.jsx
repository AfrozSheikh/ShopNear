import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useInView, useAnimation, AnimatePresence } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  ShoppingBagIcon,
  TruckIcon,
  ShieldCheckIcon,
  MapPinIcon,
  StarIcon,
  ArrowRightIcon,
  SparklesIcon,
  UserGroupIcon,
  BuildingStorefrontIcon,
  CubeIcon,
  HeartIcon,
  ClockIcon,
  CheckBadgeIcon,
  DevicePhoneMobileIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
import { useLocation } from '../context/LocationContext';
import { shopsApi } from '../api/shops';
import { productsApi } from '../api/products';
import { BUSINESS_CATEGORIES } from '../utils/constants';

// ─── Scroll-reveal wrapper ────────────────────────────────────
const Reveal = ({ children, delay = 0, direction = 'up', className = '' }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-60px' });
  const dirs = { up: [40, 0], down: [-40, 0], left: [0, -40], right: [0, 40] };
  const [y, x] = dirs[direction] || [40, 0];

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y, x }}
      animate={isInView ? { opacity: 1, y: 0, x: 0 } : {}}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

// ─── Animated counter ─────────────────────────────────────────
const Counter = ({ target, suffix = '', duration = 2 }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    let start = 0;
    const increment = target / (duration * 60);
    const timer = setInterval(() => {
      start += increment;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, 1000 / 60);
    return () => clearInterval(timer);
  }, [isInView, target, duration]);

  return <span ref={ref} className="counter-value">{count.toLocaleString()}{suffix}</span>;
};

// ─── Category emoji map ───────────────────────────────────────
const categoryEmojis = {
  grocery: '🛒', electronics: '📱', fashion: '👗', pharmacy: '💊',
  restaurant: '🍽️', bakery: '🧁', stationery: '✏️', hardware: '🔧',
  furniture: '🪑', other: '🏷️',
};
const categoryColors = {
  grocery: 'from-green-400 to-emerald-500', electronics: 'from-blue-400 to-indigo-500',
  fashion: 'from-pink-400 to-rose-500', pharmacy: 'from-teal-400 to-cyan-500',
  restaurant: 'from-orange-400 to-red-500', bakery: 'from-amber-400 to-yellow-500',
  stationery: 'from-violet-400 to-purple-500', hardware: 'from-slate-400 to-gray-500',
  furniture: 'from-lime-400 to-green-500', other: 'from-fuchsia-400 to-pink-500',
};

const Home = () => {
  const { location, getCurrentLocation } = useLocation();
  const [nearbyShops, setNearbyShops] = useState([]);
  const [popularProducts, setPopularProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (location) fetchNearbyData();
  }, [location]);

  const fetchNearbyData = async () => {
    try {
      setLoading(true);
      const [shopsRes, productsRes] = await Promise.all([
        shopsApi.searchNearbyShops({ lat: location.lat, lng: location.lng, radius: 10, limit: 6 }),
        productsApi.searchProducts({ lat: location.lat, lng: location.lng, radius: 10, limit: 8, sortBy: 'relevance' }),
      ]);
      setNearbyShops(shopsRes.data.shops);
      setPopularProducts(productsRes.data.products);
    } catch (error) {
      console.error('Failed to fetch nearby data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
  };

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  return (
    <div className="min-h-screen overflow-hidden">

      {/* ╔══════════════════════════════════════════════════════════╗
         ║  SECTION 1 — HERO                                        ║
         ╚══════════════════════════════════════════════════════════╝ */}
      <section className="relative min-h-[92vh] flex items-center hero-gradient overflow-hidden">
        {/* Floating decorative shapes */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-[10%] w-72 h-72 bg-primary-500/10 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-20 right-[15%] w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute top-1/3 right-[10%] w-48 h-48 bg-pink-500/8 rounded-full blur-2xl animate-float-delay" />
          {/* Grid dots pattern */}
          <div className="absolute inset-0 opacity-[0.03]" style={{
            backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }} />
        </div>

        <div className="container-custom relative z-10 text-center py-20">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/10 text-white/80 text-sm mb-8"
          >
            <SparklesIcon className="h-4 w-4 text-amber-400" />
            <span>India's hyper-local shopping platform</span>
          </motion.div>

          {/* Headline — word by word reveal */}
          <motion.h1
            className="text-5xl md:text-6xl lg:text-7xl font-extrabold text-white leading-tight mb-6"
            initial="hidden"
            animate="visible"
            variants={{
              hidden: {},
              visible: { transition: { staggerChildren: 0.08 } },
            }}
          >
            {['Discover', 'Shops', '&', 'Products'].map((word, i) => (
              <motion.span
                key={i}
                className={`inline-block mr-3 ${i === 3 ? 'bg-gradient-to-r from-primary-300 via-purple-300 to-pink-300 bg-clip-text text-transparent' : ''}`}
                variants={{
                  hidden: { opacity: 0, y: 30 },
                  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
                }}
              >
                {word}
              </motion.span>
            ))}
            <br />
            {['Near', 'You'].map((word, i) => (
              <motion.span
                key={`b-${i}`}
                className="inline-block mr-3"
                variants={{
                  hidden: { opacity: 0, y: 30 },
                  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
                }}
              >
                {word}
              </motion.span>
            ))}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="text-lg md:text-xl text-white/60 max-w-2xl mx-auto mb-10"
          >
            Check real-time inventory, compare prices, and shop from verified local stores — all from your phone.
          </motion.p>

          {/* Hero search bar */}
          <motion.form
            onSubmit={handleSearch}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
            className="max-w-xl mx-auto relative"
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for products, shops, categories..."
              className="w-full px-6 py-4 pl-14 pr-32 rounded-2xl bg-white/10 backdrop-blur-lg border border-white/20 text-white placeholder-white/40 text-lg focus:outline-none focus:ring-2 focus:ring-primary-400/50 focus:bg-white/15 transition-all duration-300"
            />
            <MagnifyingGlassIcon className="absolute left-5 top-1/2 -translate-y-1/2 h-6 w-6 text-white/40" />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 px-6 py-2.5 bg-gradient-to-r from-primary-500 to-purple-600 text-white rounded-xl font-semibold text-sm hover:shadow-lg hover:shadow-primary-500/30 transition-all duration-300"
            >
              Search
            </button>
          </motion.form>

          {/* Quick stats under search */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2 }}
            className="flex flex-wrap justify-center gap-6 mt-10 text-white/50 text-sm"
          >
            <span className="flex items-center space-x-1.5"><CheckBadgeIcon className="h-4 w-4 text-emerald-400" /><span>500+ Verified Shops</span></span>
            <span className="flex items-center space-x-1.5"><CubeIcon className="h-4 w-4 text-blue-400" /><span>10,000+ Products</span></span>
            <span className="flex items-center space-x-1.5"><HeartIcon className="h-4 w-4 text-pink-400" /><span>50,000+ Happy Customers</span></span>
          </motion.div>
        </div>

        {/* Bottom gradient fade */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-white to-transparent" />
      </section>

      {/* ╔══════════════════════════════════════════════════════════╗
         ║  SECTION 2 — BROWSE CATEGORIES                          ║
         ╚══════════════════════════════════════════════════════════╝ */}
      <section className="py-20 bg-white">
        <div className="container-custom">
          <Reveal>
            <div className="text-center mb-12">
              <span className="text-sm font-semibold text-primary-600 tracking-wider uppercase">Browse by Category</span>
              <h2 className="text-3xl md:text-4xl font-extrabold mt-2 text-secondary-900">What are you looking for?</h2>
            </div>
          </Reveal>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {BUSINESS_CATEGORIES.map((cat, i) => (
              <Reveal key={cat.value} delay={i * 0.05}>
                <motion.div
                  whileHover={{ y: -6, scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => navigate(`/search?category=${cat.value}`)}
                  className="category-card cursor-pointer p-5 text-center shadow-sm hover:shadow-xl transition-shadow duration-300"
                >
                  <div className={`w-14 h-14 mx-auto mb-3 rounded-2xl bg-gradient-to-br ${categoryColors[cat.value]} flex items-center justify-center text-2xl shadow-lg`}>
                    {categoryEmojis[cat.value]}
                  </div>
                  <p className="text-sm font-semibold text-secondary-700">{cat.label}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ╔══════════════════════════════════════════════════════════╗
         ║  SECTION 3 — FEATURES STRIP                              ║
         ╚══════════════════════════════════════════════════════════╝ */}
      <section className="py-16 bg-gradient-to-r from-primary-50 via-purple-50 to-pink-50">
        <div className="container-custom">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { icon: MagnifyingGlassIcon, title: 'Discover Local', desc: 'Find shops and products near you', gradient: 'from-blue-500 to-indigo-600' },
              { icon: ShoppingBagIcon, title: 'Real-time Stock', desc: 'Check inventory before you visit', gradient: 'from-emerald-500 to-teal-600' },
              { icon: TruckIcon, title: 'Fast Delivery', desc: 'Order online or pickup in-store', gradient: 'from-orange-500 to-red-600' },
              { icon: ShieldCheckIcon, title: 'Verified Shops', desc: 'All shops are verified by us', gradient: 'from-purple-500 to-pink-600' },
            ].map((feature, i) => (
              <Reveal key={i} delay={i * 0.1}>
                <motion.div
                  whileHover={{ y: -5 }}
                  className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-xl transition-all duration-300 text-center"
                >
                  <div className={`w-14 h-14 mx-auto mb-4 rounded-2xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center shadow-lg`}>
                    <feature.icon className="h-7 w-7 text-white" />
                  </div>
                  <h3 className="font-bold text-secondary-900 mb-1">{feature.title}</h3>
                  <p className="text-sm text-secondary-500">{feature.desc}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ╔══════════════════════════════════════════════════════════╗
         ║  SECTION 4 — NEARBY SHOPS                                ║
         ╚══════════════════════════════════════════════════════════╝ */}
      <section className="py-20 bg-white">
        <div className="container-custom">
          <Reveal>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-10">
              <div>
                <span className="text-sm font-semibold text-primary-600 tracking-wider uppercase">Near You</span>
                <h2 className="text-3xl md:text-4xl font-extrabold mt-1 text-secondary-900">Shops Near You</h2>
                <p className="text-secondary-500 mt-1">Discover local shops in your area</p>
              </div>
              <Link to="/search?type=shops" className="mt-4 sm:mt-0 inline-flex items-center space-x-1 text-primary-600 hover:text-primary-700 font-semibold text-sm group">
                <span>View All</span>
                <ArrowRightIcon className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </Reveal>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-2xl overflow-hidden animate-pulse border border-secondary-100">
                  <div className="h-48 bg-secondary-200" />
                  <div className="p-5 space-y-3">
                    <div className="h-5 bg-secondary-200 rounded w-3/4" />
                    <div className="h-4 bg-secondary-200 rounded w-1/2" />
                    <div className="h-4 bg-secondary-200 rounded w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : nearbyShops.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {nearbyShops.map((shop, i) => (
                <Reveal key={shop._id} delay={i * 0.08}>
                  <motion.div
                    whileHover={{ y: -6 }}
                    className="bg-white rounded-2xl overflow-hidden border border-secondary-100 shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer group"
                    onClick={() => navigate(`/shops/${shop._id}`)}
                  >
                    <div className="relative h-48 overflow-hidden">
                      <img
                        src={shop.images?.[0]?.url || '/images/shop-placeholder.jpg'}
                        alt={shop.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                      {shop.distance && (
                        <span className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-secondary-700 shadow-sm">
                          📍 {shop.distance} km
                        </span>
                      )}
                      {shop.isDeliveryAvailable && (
                        <span className="absolute top-3 left-3 bg-emerald-500 text-white px-2.5 py-1 rounded-full text-xs font-semibold">
                          🚚 Delivery
                        </span>
                      )}
                    </div>
                    <div className="p-5">
                      <h3 className="font-bold text-lg text-secondary-900 mb-1 group-hover:text-primary-600 transition-colors">{shop.name}</h3>
                      <p className="text-secondary-500 text-sm mb-3 flex items-center space-x-1">
                        <MapPinIcon className="h-3.5 w-3.5" />
                        <span>{shop.address?.city}</span>
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-semibold capitalize">{shop.businessCategory}</span>
                        {shop.rating > 0 && (
                          <div className="flex items-center space-x-1">
                            <StarSolid className="h-4 w-4 text-amber-400" />
                            <span className="text-sm font-bold text-secondary-700">{shop.rating.toFixed(1)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                </Reveal>
              ))}
            </div>
          ) : !location ? (
            <Reveal>
              <div className="text-center py-16 bg-secondary-50 rounded-2xl">
                <MapPinIcon className="h-12 w-12 text-secondary-300 mx-auto mb-4" />
                <p className="text-secondary-600 mb-4 text-lg">Enable location to see shops near you</p>
                <motion.button
                  onClick={getCurrentLocation}
                  className="btn-primary glow-hover"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                >
                  Set My Location
                </motion.button>
              </div>
            </Reveal>
          ) : (
            <div className="text-center py-12">
              <p className="text-secondary-500">No shops found nearby. Try expanding your search radius.</p>
            </div>
          )}
        </div>
      </section>

      {/* ╔══════════════════════════════════════════════════════════╗
         ║  SECTION 5 — POPULAR PRODUCTS                            ║
         ╚══════════════════════════════════════════════════════════╝ */}
      <section className="py-20 bg-secondary-50">
        <div className="container-custom">
          <Reveal>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-10">
              <div>
                <span className="text-sm font-semibold text-primary-600 tracking-wider uppercase">Trending</span>
                <h2 className="text-3xl md:text-4xl font-extrabold mt-1 text-secondary-900">Popular Products</h2>
                <p className="text-secondary-500 mt-1">Most searched items near you</p>
              </div>
              <Link to="/search?type=products" className="mt-4 sm:mt-0 inline-flex items-center space-x-1 text-primary-600 hover:text-primary-700 font-semibold text-sm group">
                <span>View All</span>
                <ArrowRightIcon className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </Reveal>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {popularProducts.map((product, i) => (
              <Reveal key={product._id} delay={i * 0.06}>
                <motion.div
                  whileHover={{ y: -6 }}
                  className="bg-white rounded-2xl overflow-hidden shadow-sm border border-secondary-100 hover:shadow-xl transition-all duration-300 cursor-pointer group"
                  onClick={() => navigate(`/products/${product._id}`)}
                >
                  <div className="relative h-44 overflow-hidden">
                    <img
                      src={product.images?.[0]?.url || '/images/product-placeholder.jpg'}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    <span className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                      product.isInStock
                        ? 'bg-emerald-500 text-white'
                        : 'bg-red-500 text-white'
                    }`}>
                      {product.isInStock ? 'In Stock' : 'Out of Stock'}
                    </span>
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-secondary-900 truncate group-hover:text-primary-600 transition-colors">{product.name}</h3>
                    <p className="text-xs text-secondary-500 truncate mt-0.5">{product.shopDetails?.name}</p>
                    <div className="flex justify-between items-center mt-3">
                      <div>
                        <span className="text-lg font-extrabold text-primary-600">₹{product.price}</span>
                        {product.mrp && product.mrp > product.price && (
                          <span className="text-xs text-secondary-400 line-through ml-1.5">₹{product.mrp}</span>
                        )}
                      </div>
                      {product.distance && (
                        <span className="text-xs text-secondary-400 flex items-center space-x-0.5">
                          <MapPinIcon className="h-3 w-3" />
                          <span>{product.distance} km</span>
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ╔══════════════════════════════════════════════════════════╗
         ║  SECTION 6 — HOW IT WORKS                                ║
         ╚══════════════════════════════════════════════════════════╝ */}
      <section className="py-20 bg-white">
        <div className="container-custom">
          <Reveal>
            <div className="text-center mb-14">
              <span className="text-sm font-semibold text-primary-600 tracking-wider uppercase">Simple & Easy</span>
              <h2 className="text-3xl md:text-4xl font-extrabold mt-2 text-secondary-900">How ShopNear Works</h2>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {[
              { step: 1, icon: MapPinIcon, title: 'Set Your Location', desc: 'Enable location or enter your address to find nearby shops.', gradient: 'from-blue-500 to-indigo-600' },
              { step: 2, icon: MagnifyingGlassIcon, title: 'Browse & Search', desc: 'Explore shops, categories, and products near you with real-time stock.', gradient: 'from-purple-500 to-pink-600' },
              { step: 3, icon: ShoppingBagIcon, title: 'Order & Enjoy', desc: 'Place your order online and pick up or get it delivered.', gradient: 'from-emerald-500 to-teal-600' },
            ].map((item, i) => (
              <Reveal key={i} delay={i * 0.15}>
                <motion.div
                  whileHover={{ y: -5 }}
                  className="relative text-center px-6 py-8"
                >
                  {/* Step number */}
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-primary-100 text-primary-700 text-sm font-extrabold flex items-center justify-center border-2 border-primary-200">
                    {item.step}
                  </div>
                  <div className={`w-16 h-16 mx-auto mb-5 mt-2 rounded-2xl bg-gradient-to-br ${item.gradient} flex items-center justify-center shadow-lg`}>
                    <item.icon className="h-8 w-8 text-white" />
                  </div>
                  <h3 className="font-bold text-lg text-secondary-900 mb-2">{item.title}</h3>
                  <p className="text-sm text-secondary-500 leading-relaxed">{item.desc}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ╔══════════════════════════════════════════════════════════╗
         ║  SECTION 7 — STATS / SOCIAL PROOF                        ║
         ╚══════════════════════════════════════════════════════════╝ */}
      <section className="py-20 hero-gradient text-white relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-10 left-[20%] w-64 h-64 bg-primary-400/10 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-10 right-[20%] w-80 h-80 bg-purple-400/10 rounded-full blur-3xl animate-float-slow" />
        </div>
        <div className="container-custom relative z-10">
          <Reveal>
            <div className="text-center mb-12">
              <span className="text-sm font-semibold text-primary-300 tracking-wider uppercase">Trusted & Growing</span>
              <h2 className="text-3xl md:text-4xl font-extrabold mt-2">Our Impact in Numbers</h2>
            </div>
          </Reveal>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto">
            {[
              { icon: BuildingStorefrontIcon, value: 500, suffix: '+', label: 'Verified Shops' },
              { icon: CubeIcon, value: 10000, suffix: '+', label: 'Products Listed' },
              { icon: UserGroupIcon, value: 50000, suffix: '+', label: 'Happy Customers' },
              { icon: MapPinIcon, value: 25, suffix: '+', label: 'Cities Covered' },
            ].map((stat, i) => (
              <Reveal key={i} delay={i * 0.1}>
                <div className="text-center">
                  <stat.icon className="h-8 w-8 mx-auto mb-3 text-primary-300" />
                  <div className="text-3xl md:text-4xl font-extrabold mb-1">
                    <Counter target={stat.value} suffix={stat.suffix} />
                  </div>
                  <p className="text-white/60 text-sm">{stat.label}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ╔══════════════════════════════════════════════════════════╗
         ║  SECTION 8 — TESTIMONIALS                                ║
         ╚══════════════════════════════════════════════════════════╝ */}
      <section className="py-20 bg-secondary-50">
        <div className="container-custom">
          <Reveal>
            <div className="text-center mb-12">
              <span className="text-sm font-semibold text-primary-600 tracking-wider uppercase">What People Say</span>
              <h2 className="text-3xl md:text-4xl font-extrabold mt-2 text-secondary-900">Loved by Thousands</h2>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {[
              { name: 'Priya Sharma', role: 'Customer', text: 'ShopNear helped me find the exact product I needed at a local store — in stock and at a great price. No more wasted trips!', rating: 5 },
              { name: 'Rajesh Kumar', role: 'Shop Owner', text: 'Since listing on ShopNear, my customer base has grown 3x. The inventory management system is a game-changer.', rating: 5 },
              { name: 'Anita Desai', role: 'Customer', text: 'I love checking real-time stock before visiting a shop. The delivery option is also super convenient. Highly recommended!', rating: 4 },
            ].map((review, i) => (
              <Reveal key={i} delay={i * 0.12}>
                <motion.div
                  whileHover={{ y: -4 }}
                  className="bg-white rounded-2xl p-6 shadow-sm border border-secondary-100 hover:shadow-lg transition-all duration-300"
                >
                  <div className="flex items-center space-x-1 mb-4">
                    {[...Array(5)].map((_, j) => (
                      <StarSolid key={j} className={`h-4 w-4 ${j < review.rating ? 'text-amber-400' : 'text-secondary-200'}`} />
                    ))}
                  </div>
                  <p className="text-secondary-600 text-sm leading-relaxed mb-5">"{review.text}"</p>
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-purple-500 flex items-center justify-center text-white text-sm font-bold">
                      {review.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-secondary-900">{review.name}</p>
                      <p className="text-xs text-secondary-500">{review.role}</p>
                    </div>
                  </div>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ╔══════════════════════════════════════════════════════════╗
         ║  SECTION 9 — CTA                                         ║
         ╚══════════════════════════════════════════════════════════╝ */}
      <section className="py-20 bg-gradient-to-br from-primary-600 via-primary-700 to-purple-800 text-white relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-20 -left-20 w-60 h-60 bg-white/5 rounded-full blur-2xl animate-float" />
          <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-white/5 rounded-full blur-2xl animate-float-slow" />
        </div>
        <div className="container-custom text-center relative z-10">
          <Reveal>
            <h2 className="text-3xl md:text-5xl font-extrabold mb-5">
              Ready to Start Selling?
            </h2>
            <p className="text-lg md:text-xl opacity-80 max-w-2xl mx-auto mb-10">
              Join thousands of local shops already thriving on ShopNear. Register today and reach customers in your neighborhood.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Link
                  to="/register?role=shop_owner"
                  className="inline-block bg-white text-primary-700 px-8 py-4 rounded-xl font-bold text-lg shadow-2xl shadow-black/20 hover:shadow-white/20 transition-all duration-300 glow-hover"
                >
                  Register Your Shop
                </Link>
              </motion.div>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Link
                  to="/contact"
                  className="inline-block border-2 border-white/30 text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-white/10 transition-all duration-300"
                >
                  Contact Sales
                </Link>
              </motion.div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
};

export default Home;