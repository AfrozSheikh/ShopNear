import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  ShoppingBagIcon,
  TruckIcon,
  ShieldCheckIcon,
  MapPinIcon,
  ArrowRightIcon,
  SparklesIcon,
  UserGroupIcon,
  BuildingStorefrontIcon,
  CubeIcon,
  HeartIcon,
  CheckBadgeIcon,
  BoltIcon,
  ClockIcon,
  GlobeAltIcon,
  CurrencyRupeeIcon,
  DevicePhoneMobileIcon,
  StarIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
import { useLocation } from '../context/LocationContext';
import { shopsApi } from '../api/shops';
import { productsApi } from '../api/products';
import { BUSINESS_CATEGORIES } from '../utils/constants';
import RadiusSelector from '../components/RadiusSelector';

// ─── Scroll-reveal wrapper ────────────────────────────────────
const Reveal = ({ children, delay = 0, direction = 'up', className = '' }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-60px' });
  const dirs = { up: [40, 0], down: [-40, 0], left: [0, -40], right: [0, 40] };
  const [y, x] = dirs[direction] || [40, 0];
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y, x }} animate={isInView ? { opacity: 1, y: 0, x: 0 } : {}} transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }} className={className}>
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
  return <span ref={ref}>{count.toLocaleString()}{suffix}</span>;
};

// ─── Typing effect for hero ───────────────────────────────────
const TypingWords = ({ words, className = '' }) => {
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => setCurrent(prev => (prev + 1) % words.length), 3000);
    return () => clearInterval(interval);
  }, [words.length]);
  return (
    <AnimatePresence mode="wait">
      <motion.span key={current} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.4 }} className={className}>
        {words[current]}
      </motion.span>
    </AnimatePresence>
  );
};

// ─── Category maps ────────────────────────────────────────────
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
  const [searchRadius, setSearchRadius] = useState(10);
  const navigate = useNavigate();

  useEffect(() => { if (location) fetchNearbyData(); }, [location, searchRadius]);

  const fetchNearbyData = async () => {
    try {
      setLoading(true);
      const [shopsRes, productsRes] = await Promise.all([
        shopsApi.searchNearbyShops({ lat: location.lat, lng: location.lng, radius: searchRadius, limit: 6 }),
        productsApi.searchProducts({ lat: location.lat, lng: location.lng, radius: searchRadius, limit: 8, sortBy: 'relevance' }),
      ]);
      setNearbyShops(shopsRes.data.shops);
      setPopularProducts(productsRes.data.products);
    } catch (error) { console.error('Failed to fetch nearby data:', error); }
    finally { setLoading(false); }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
  };

  return (
    <div className="min-h-screen overflow-hidden">

      {/* ═══════════════════════════════════════════════════════════
           SECTION 1 — PREMIUM HERO
         ═══════════════════════════════════════════════════════════ */}
      <section className="relative min-h-[94vh] flex items-center hero-gradient overflow-hidden">
        {/* Ambient shapes */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-[8%] w-80 h-80 bg-primary-500/15 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-24 right-[12%] w-[28rem] h-[28rem] bg-purple-500/12 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute top-1/3 right-[8%] w-56 h-56 bg-pink-500/10 rounded-full blur-2xl animate-float-delay" />
          <div className="absolute bottom-1/3 left-[25%] w-36 h-36 bg-amber-400/8 rounded-full blur-2xl animate-float" />
          {/* Grid dots */}
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
        </div>

        <div className="container-custom relative z-10 text-center py-20">
          {/* Badge */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white/90 text-sm font-medium mb-8"
          >
            <SparklesIcon className="h-4 w-4 text-amber-400" />
            <span>India's #1 Hyper-Local Shopping Platform</span>
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </motion.div>

          {/* Headline with typing effect */}
          <motion.h1 className="text-5xl md:text-6xl lg:text-7xl font-extrabold text-white leading-tight mb-6"
            initial="hidden" animate="visible"
            variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.08 } } }}
          >
            {['Shop', 'Local,', 'Shop'].map((word, i) => (
              <motion.span key={i} className="inline-block mr-3" variants={{ hidden: { opacity: 0, y: 30 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5 } } }}>
                {word}
              </motion.span>
            ))}
            <br className="hidden md:block" />
            <TypingWords words={['Smarter 🧠', 'Faster ⚡', 'Better 🎯', 'Cheaper 💰']} className="bg-gradient-to-r from-primary-300 via-purple-300 to-pink-300 bg-clip-text text-transparent" />
          </motion.h1>

          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}
            className="text-lg md:text-xl text-white/55 max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            Discover nearby stores, check real-time stock, compare prices & get doorstep delivery — all from your phone. Support local businesses while saving time & money.
          </motion.p>

          {/* Hero search bar */}
          <motion.form onSubmit={handleSearch} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="max-w-2xl mx-auto relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-primary-500/20 via-purple-500/20 to-pink-500/20 rounded-3xl blur-xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />
            <div className="relative flex items-center">
              <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, shops, or categories..."
                className="w-full px-6 py-5 pl-14 pr-36 rounded-2xl bg-white/10 backdrop-blur-lg border border-white/20 text-white placeholder-white/35 text-lg focus:outline-none focus:ring-2 focus:ring-primary-400/50 focus:bg-white/15 transition-all duration-300"
              />
              <MagnifyingGlassIcon className="absolute left-5 h-6 w-6 text-white/40" />
              <button type="submit" className="absolute right-2.5 px-7 py-3 bg-gradient-to-r from-primary-500 to-purple-600 text-white rounded-xl font-bold text-sm hover:shadow-xl hover:shadow-primary-500/30 active:scale-95 transition-all duration-300">
                Search
              </button>
            </div>
          </motion.form>

          {/* Quick stats */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} className="flex flex-wrap justify-center gap-8 mt-12">
            {[
              { icon: CheckBadgeIcon, color: 'text-emerald-400', text: '1,200+ Verified Shops' },
              { icon: CubeIcon, color: 'text-blue-400', text: '50,000+ Products' },
              { icon: HeartIcon, color: 'text-pink-400', text: '1,00,000+ Happy Customers' },
              { icon: MapPinIcon, color: 'text-amber-400', text: '25+ Cities' },
            ].map((stat, i) => (
              <span key={i} className="flex items-center space-x-2 text-white/50 text-sm">
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
                <span>{stat.text}</span>
              </span>
            ))}
          </motion.div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-white to-transparent" />
      </section>

      {/* ═══════════════════════════════════════════════════════════
           SECTION 2 — TRUST STRIP (NEW)
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-6 bg-white border-b border-secondary-100">
        <div className="container-custom">
          <div className="flex flex-wrap items-center justify-center gap-8 md:gap-14 text-secondary-400">
            {[
              { icon: ShieldCheckIcon, text: 'Verified Shops Only' },
              { icon: CurrencyRupeeIcon, text: 'Best Prices Guaranteed' },
              { icon: TruckIcon, text: 'Same-Day Delivery' },
              { icon: ClockIcon, text: 'Real-Time Stock' },
              { icon: DevicePhoneMobileIcon, text: 'Order from Phone' },
            ].map((item, i) => (
              <div key={i} className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider">
                <item.icon className="h-4 w-4 text-primary-500" />
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
           SECTION 3 — BROWSE CATEGORIES
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-20 bg-white">
        <div className="container-custom">
          <Reveal>
            <div className="text-center mb-14">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary-50 text-primary-600 text-xs font-bold uppercase tracking-wider mb-3">
                <CubeIcon className="h-3.5 w-3.5 mr-1" /> Browse by Category
              </span>
              <h2 className="text-3xl md:text-4xl font-extrabold text-secondary-900">What are you looking for?</h2>
              <p className="text-secondary-500 mt-2 max-w-lg mx-auto">From groceries to gadgets — explore products from your favourite local shops.</p>
            </div>
          </Reveal>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {BUSINESS_CATEGORIES.map((cat, i) => (
              <Reveal key={cat.value} delay={i * 0.05}>
                <motion.div whileHover={{ y: -8, scale: 1.03 }} whileTap={{ scale: 0.97 }}
                  onClick={() => navigate(`/search?category=${cat.value}`)}
                  className="cursor-pointer p-6 text-center bg-white rounded-2xl border border-secondary-100 shadow-sm hover:shadow-xl hover:border-primary-200 transition-all duration-300 group"
                >
                  <div className={`w-14 h-14 mx-auto mb-3 rounded-2xl bg-gradient-to-br ${categoryColors[cat.value]} flex items-center justify-center text-2xl shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                    {categoryEmojis[cat.value]}
                  </div>
                  <p className="text-sm font-bold text-secondary-700 group-hover:text-primary-600 transition-colors">{cat.label}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
           SECTION 4 — WHY SHOPNEAR (BENEFITS)
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-24 bg-gradient-to-br from-secondary-50 via-primary-50/30 to-purple-50/30 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="container-custom relative z-10">
          <Reveal>
            <div className="text-center mb-16">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-xs font-bold uppercase tracking-wider mb-3">
                <BoltIcon className="h-3.5 w-3.5 mr-1" /> Why ShopNear
              </span>
              <h2 className="text-3xl md:text-4xl font-extrabold text-secondary-900">A smarter way to shop locally</h2>
              <p className="text-secondary-500 mt-2 max-w-xl mx-auto">We bring the convenience of online shopping to your neighbourhood stores.</p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: MagnifyingGlassIcon, title: 'Discover Local Shops', desc: 'Find stores you never knew existed in your area. Filter by category, distance, or ratings.', gradient: 'from-blue-500 to-indigo-600', bg: 'bg-blue-50', iconColor: 'text-blue-600' },
              { icon: ShoppingBagIcon, title: 'Real-Time Inventory', desc: "See what's in stock right now. No more wasted trips to find out something is sold out.", gradient: 'from-emerald-500 to-teal-600', bg: 'bg-emerald-50', iconColor: 'text-emerald-600' },
              { icon: TruckIcon, title: 'Rapid Delivery', desc: 'Get orders delivered from nearby shops within hours — not days. Or pick up in-store!', gradient: 'from-orange-500 to-red-600', bg: 'bg-orange-50', iconColor: 'text-orange-600' },
              { icon: ShieldCheckIcon, title: 'Verified & Trusted', desc: 'Every shop is manually verified. Real reviews, real ratings, real trust.', gradient: 'from-purple-500 to-pink-600', bg: 'bg-purple-50', iconColor: 'text-purple-600' },
            ].map((feature, i) => (
              <Reveal key={i} delay={i * 0.1}>
                <motion.div whileHover={{ y: -8 }}
                  className="bg-white rounded-2xl p-7 border border-secondary-100 shadow-sm hover:shadow-2xl transition-all duration-300 group h-full"
                >
                  <div className={`w-14 h-14 mb-5 rounded-2xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}>
                    <feature.icon className="h-7 w-7 text-white" />
                  </div>
                  <h3 className="font-bold text-lg text-secondary-900 mb-2 group-hover:text-primary-600 transition-colors">{feature.title}</h3>
                  <p className="text-sm text-secondary-500 leading-relaxed">{feature.desc}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
           SECTION 5 — NEARBY SHOPS
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-20 bg-white">
        <div className="container-custom">
          <Reveal>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-10">
              <div>
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold uppercase tracking-wider mb-3">
                  <MapPinIcon className="h-3.5 w-3.5 mr-1" /> Near You
                </span>
                <h2 className="text-3xl md:text-4xl font-extrabold text-secondary-900">Shops in Your Neighbourhood</h2>
                <p className="text-secondary-500 mt-1">Verified local stores, ready to serve you today.</p>
              </div>
              <Link to="/search?type=shops" className="mt-4 sm:mt-0 inline-flex items-center space-x-1.5 text-primary-600 hover:text-primary-700 font-bold text-sm bg-primary-50 px-4 py-2 rounded-xl hover:bg-primary-100 transition-colors group">
                <span>View All Shops</span>
                <ArrowRightIcon className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </Reveal>

          {/* Radius Selector */}
          {location && (
            <Reveal delay={0.1}>
              <div className="mb-8">
                <RadiusSelector value={searchRadius} onChange={setSearchRadius} />
              </div>
            </Reveal>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-2xl overflow-hidden animate-pulse border border-secondary-100">
                  <div className="h-52 bg-secondary-200" />
                  <div className="p-5 space-y-3"><div className="h-5 bg-secondary-200 rounded w-3/4" /><div className="h-4 bg-secondary-200 rounded w-1/2" /></div>
                </div>
              ))}
            </div>
          ) : nearbyShops.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {nearbyShops.map((shop, i) => (
                <Reveal key={shop._id} delay={i * 0.08}>
                  <motion.div whileHover={{ y: -6 }}
                    className="bg-white rounded-2xl overflow-hidden border border-secondary-100 shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer group"
                    onClick={() => navigate(`/shops/${shop._id}`)}
                  >
                    <div className="relative h-52 overflow-hidden">
                      <img src={shop.images?.[0]?.url || '/images/shop-placeholder.jpg'} alt={shop.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                      {shop.distance && (
                        <span className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-full text-xs font-bold text-secondary-700 shadow-sm flex items-center">
                          <MapPinIcon className="h-3 w-3 mr-1 text-primary-500" /> {shop.distance} km
                        </span>
                      )}
                      {shop.isDeliveryAvailable && (
                        <span className="absolute top-3 left-3 bg-emerald-500 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-sm">🚚 Delivery</span>
                      )}
                      {/* Shop name overlay on image */}
                      <div className="absolute bottom-0 left-0 right-0 p-4">
                        <h3 className="font-bold text-lg text-white drop-shadow-lg">{shop.name}</h3>
                      </div>
                    </div>
                    <div className="p-5">
                      <p className="text-secondary-500 text-sm mb-3 flex items-center space-x-1.5">
                        <MapPinIcon className="h-3.5 w-3.5 text-secondary-400" />
                        <span>{shop.address?.city}</span>
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-bold capitalize">{shop.businessCategory}</span>
                        {shop.rating > 0 && (
                          <div className="flex items-center space-x-1 bg-amber-50 px-2.5 py-1 rounded-full">
                            <StarSolid className="h-3.5 w-3.5 text-amber-400" />
                            <span className="text-xs font-bold text-amber-700">{shop.rating.toFixed(1)}</span>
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
              <div className="text-center py-16 bg-gradient-to-br from-primary-50 to-purple-50 rounded-2xl border border-primary-100">
                <div className="w-16 h-16 rounded-2xl bg-primary-100 flex items-center justify-center mx-auto mb-5">
                  <MapPinIcon className="h-8 w-8 text-primary-500" />
                </div>
                <h3 className="text-xl font-bold text-secondary-900 mb-2">Enable Location</h3>
                <p className="text-secondary-500 mb-6 text-sm max-w-sm mx-auto">Allow location access to discover amazing shops right in your neighbourhood.</p>
                <motion.button onClick={getCurrentLocation} className="px-8 py-3 bg-gradient-to-r from-primary-600 to-purple-600 text-white rounded-xl font-bold shadow-lg shadow-primary-500/30 hover:shadow-xl transition-all" whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                  📍 Set My Location
                </motion.button>
              </div>
            </Reveal>
          ) : (
            <Reveal>
              <div className="text-center py-16 bg-secondary-50 rounded-2xl border border-secondary-100">
                <div className="w-16 h-16 rounded-2xl bg-secondary-100 flex items-center justify-center mx-auto mb-4">
                  <BuildingStorefrontIcon className="h-8 w-8 text-secondary-300" />
                </div>
                <p className="text-secondary-500 font-medium mb-2">No shops found nearby</p>
                <p className="text-secondary-400 text-sm">Try expanding your search radius above.</p>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
           SECTION 6 — POPULAR PRODUCTS
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-20 bg-secondary-50">
        <div className="container-custom">
          <Reveal>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-10">
              <div>
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold uppercase tracking-wider mb-3">
                  <SparklesIcon className="h-3.5 w-3.5 mr-1" /> Trending Now
                </span>
                <h2 className="text-3xl md:text-4xl font-extrabold text-secondary-900">Popular Products Near You</h2>
                <p className="text-secondary-500 mt-1">Most searched and ordered items in your area right now.</p>
              </div>
              <Link to="/search?type=products" className="mt-4 sm:mt-0 inline-flex items-center space-x-1.5 text-primary-600 hover:text-primary-700 font-bold text-sm bg-primary-50 px-4 py-2 rounded-xl hover:bg-primary-100 transition-colors group">
                <span>View All</span>
                <ArrowRightIcon className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </Reveal>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {popularProducts.map((product, i) => (
              <Reveal key={product._id} delay={i * 0.06}>
                <motion.div whileHover={{ y: -6 }}
                  className="bg-white rounded-2xl overflow-hidden shadow-sm border border-secondary-100 hover:shadow-xl transition-all duration-300 cursor-pointer group"
                  onClick={() => navigate(`/products/${product._id}`)}
                >
                  <div className="relative h-48 overflow-hidden">
                    <img src={product.images?.[0]?.url || '/images/product-placeholder.jpg'} alt={product.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                    <span className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-bold shadow-sm ${product.isInStock ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'}`}>
                      {product.isInStock ? '✓ In Stock' : 'Out of Stock'}
                    </span>
                    {product.mrp && product.mrp > product.price && (
                      <span className="absolute top-3 left-3 bg-red-500 text-white px-2 py-0.5 rounded-full text-xs font-bold shadow-sm">
                        {Math.round(((product.mrp - product.price) / product.mrp) * 100)}% OFF
                      </span>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold text-secondary-900 truncate group-hover:text-primary-600 transition-colors">{product.name}</h3>
                    <p className="text-xs text-secondary-400 truncate mt-0.5 flex items-center">
                      <BuildingStorefrontIcon className="h-3 w-3 mr-1" />{product.shopDetails?.name}
                    </p>
                    <div className="flex justify-between items-center mt-3">
                      <div className="flex items-baseline space-x-1.5">
                        <span className="text-lg font-extrabold text-primary-600">₹{product.price}</span>
                        {product.mrp && product.mrp > product.price && (
                          <span className="text-xs text-secondary-400 line-through">₹{product.mrp}</span>
                        )}
                      </div>
                      {product.distance && (
                        <span className="text-xs text-secondary-400 flex items-center bg-secondary-50 px-2 py-0.5 rounded-full">
                          <MapPinIcon className="h-3 w-3 mr-0.5" />{product.distance} km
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

      {/* ═══════════════════════════════════════════════════════════
           SECTION 7 — HOW IT WORKS
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-24 bg-white relative">
        <div className="container-custom">
          <Reveal>
            <div className="text-center mb-16">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold uppercase tracking-wider mb-3">
                <GlobeAltIcon className="h-3.5 w-3.5 mr-1" /> How It Works
              </span>
              <h2 className="text-3xl md:text-4xl font-extrabold text-secondary-900">Three simple steps to start</h2>
              <p className="text-secondary-500 mt-2 max-w-lg mx-auto">Shopping local has never been this easy.</p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto relative">
            {/* Connector line (desktop) */}
            <div className="hidden md:block absolute top-20 left-[20%] right-[20%] h-0.5 bg-gradient-to-r from-primary-200 via-purple-200 to-emerald-200" />

            {[
              { step: '01', emoji: '📍', title: 'Set Your Location', desc: 'Share your location or enter your address. We\'ll find everything nearby.', gradient: 'from-blue-500 to-indigo-600' },
              { step: '02', emoji: '🔍', title: 'Explore & Compare', desc: 'Browse shops, compare prices, check real-time stock — all in one place.', gradient: 'from-purple-500 to-pink-600' },
              { step: '03', emoji: '🛒', title: 'Order & Enjoy', desc: 'Place your order for delivery or pickup. It arrives from down the street, not a warehouse.', gradient: 'from-emerald-500 to-teal-600' },
            ].map((item, i) => (
              <Reveal key={i} delay={i * 0.15}>
                <motion.div whileHover={{ y: -8 }} className="relative text-center bg-white rounded-2xl p-8 border border-secondary-100 shadow-sm hover:shadow-xl transition-all duration-300">
                  {/* Step badge */}
                  <div className={`absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r ${item.gradient} text-white text-xs font-extrabold shadow-lg`}>
                    STEP {item.step}
                  </div>
                  <div className="text-5xl mb-5 mt-3">{item.emoji}</div>
                  <h3 className="font-bold text-xl text-secondary-900 mb-2">{item.title}</h3>
                  <p className="text-sm text-secondary-500 leading-relaxed">{item.desc}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
           SECTION 8 — STATS / SOCIAL PROOF
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-24 hero-gradient text-white relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-10 left-[20%] w-72 h-72 bg-primary-400/10 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-10 right-[20%] w-96 h-96 bg-purple-400/10 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
        </div>
        <div className="container-custom relative z-10">
          <Reveal>
            <div className="text-center mb-14">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 text-white/80 text-xs font-bold uppercase tracking-wider mb-3 border border-white/10">
                📊 Our Impact
              </span>
              <h2 className="text-3xl md:text-4xl font-extrabold">Empowering local commerce across India</h2>
              <p className="text-white/50 mt-2 max-w-lg mx-auto">Growing every day with a mission to digitise neighbourhood shopping.</p>
            </div>
          </Reveal>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-5xl mx-auto">
            {[
              { icon: BuildingStorefrontIcon, value: 1200, suffix: '+', label: 'Verified Shops', color: 'from-blue-400 to-indigo-500' },
              { icon: CubeIcon, value: 50000, suffix: '+', label: 'Products Listed', color: 'from-emerald-400 to-teal-500' },
              { icon: UserGroupIcon, value: 100000, suffix: '+', label: 'Happy Customers', color: 'from-amber-400 to-orange-500' },
              { icon: MapPinIcon, value: 25, suffix: '+', label: 'Cities Covered', color: 'from-pink-400 to-rose-500' },
            ].map((stat, i) => (
              <Reveal key={i} delay={i * 0.1}>
                <div className="text-center bg-white/5 backdrop-blur-sm rounded-2xl p-6 border border-white/10 hover:bg-white/10 transition-colors duration-300">
                  <div className={`w-12 h-12 mx-auto mb-4 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-lg`}>
                    <stat.icon className="h-6 w-6 text-white" />
                  </div>
                  <div className="text-3xl md:text-4xl font-extrabold mb-1">
                    <Counter target={stat.value} suffix={stat.suffix} />
                  </div>
                  <p className="text-white/50 text-sm font-medium">{stat.label}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
           SECTION 9 — TESTIMONIALS
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-24 bg-white">
        <div className="container-custom">
          <Reveal>
            <div className="text-center mb-14">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-pink-50 text-pink-700 text-xs font-bold uppercase tracking-wider mb-3">
                <HeartIcon className="h-3.5 w-3.5 mr-1" /> Testimonials
              </span>
              <h2 className="text-3xl md:text-4xl font-extrabold text-secondary-900">Loved by customers & shop owners</h2>
              <p className="text-secondary-500 mt-2">Real stories from real people building with ShopNear.</p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {[
              { name: 'Priya Sharma', role: 'Customer · Bangalore', text: 'I found a local electronics shop with the exact charger I needed — in stock, 2 km away, and ₹200 cheaper than Amazon. ShopNear is a lifesaver!', rating: 5, avatar: 'from-blue-400 to-indigo-500' },
              { name: 'Rajesh Kumar', role: 'Shop Owner · Mumbai', text: 'My monthly revenue grew 40% after listing on ShopNear. The best part? Customers walk in knowing exactly what they want — conversion rates are through the roof.', rating: 5, avatar: 'from-emerald-400 to-teal-500' },
              { name: 'Kavitha Reddy', role: 'Customer · Hyderabad', text: 'Checking real-time stock before visiting saves me so much time. Plus the same-day delivery from local shops is incredible — fresh groceries at my door in 2 hours!', rating: 5, avatar: 'from-purple-400 to-pink-500' },
            ].map((review, i) => (
              <Reveal key={i} delay={i * 0.12}>
                <motion.div whileHover={{ y: -6 }}
                  className="bg-white rounded-2xl p-7 border border-secondary-100 shadow-sm hover:shadow-xl transition-all duration-300 h-full flex flex-col"
                >
                  <div className="flex items-center space-x-1 mb-4">
                    {[...Array(5)].map((_, j) => (
                      <StarSolid key={j} className={`h-4 w-4 ${j < review.rating ? 'text-amber-400' : 'text-secondary-200'}`} />
                    ))}
                  </div>
                  <p className="text-secondary-600 text-sm leading-relaxed flex-1 mb-6">"{review.text}"</p>
                  <div className="flex items-center space-x-3 pt-4 border-t border-secondary-100">
                    <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${review.avatar} flex items-center justify-center text-white text-sm font-bold shadow-md`}>
                      {review.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-secondary-900">{review.name}</p>
                      <p className="text-xs text-secondary-400">{review.role}</p>
                    </div>
                  </div>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
           SECTION 10 — DUAL CTA (NEW)
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-24 bg-gradient-to-br from-primary-600 via-primary-700 to-purple-800 text-white relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-20 -left-20 w-72 h-72 bg-white/5 rounded-full blur-3xl animate-float" />
          <div className="absolute -bottom-20 -right-20 w-96 h-96 bg-white/5 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
        </div>
        <div className="container-custom relative z-10">
          <Reveal>
            <div className="max-w-4xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* For Customers */}
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/10">
                  <span className="text-3xl mb-4 block">🛍️</span>
                  <h3 className="text-2xl font-extrabold mb-3">For Customers</h3>
                  <p className="text-white/60 text-sm leading-relaxed mb-6">Discover the best of your neighbourhood. Find products, compare prices, and get everything delivered — quickly.</p>
                  <ul className="space-y-2 mb-8">
                    {['Real-time stock visibility', 'Same-day local delivery', 'Support local businesses'].map((item, i) => (
                      <li key={i} className="flex items-center text-sm text-white/70"><CheckBadgeIcon className="h-4 w-4 text-emerald-400 mr-2 flex-shrink-0" />{item}</li>
                    ))}
                  </ul>
                  <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                    <Link to="/register" className="inline-flex items-center space-x-2 bg-white text-primary-700 px-7 py-3.5 rounded-xl font-bold shadow-xl hover:shadow-2xl transition-all duration-300">
                      <span>Start Shopping</span>
                      <ArrowRightIcon className="h-4 w-4" />
                    </Link>
                  </motion.div>
                </div>

                {/* For Shop Owners */}
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/10">
                  <span className="text-3xl mb-4 block">🏪</span>
                  <h3 className="text-2xl font-extrabold mb-3">For Shop Owners</h3>
                  <p className="text-white/60 text-sm leading-relaxed mb-6">Put your shop on the digital map. Reach thousands of nearby customers and grow your business effortlessly.</p>
                  <ul className="space-y-2 mb-8">
                    {['No monthly fees, ever', '24-48 hr onboarding', 'Easy inventory management'].map((item, i) => (
                      <li key={i} className="flex items-center text-sm text-white/70"><CheckBadgeIcon className="h-4 w-4 text-emerald-400 mr-2 flex-shrink-0" />{item}</li>
                    ))}
                  </ul>
                  <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                    <Link to="/register?role=shop_owner" className="inline-flex items-center space-x-2 bg-white text-primary-700 px-7 py-3.5 rounded-xl font-bold shadow-xl hover:shadow-2xl transition-all duration-300">
                      <span>Register Your Shop</span>
                      <ArrowRightIcon className="h-4 w-4" />
                    </Link>
                  </motion.div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
};

export default Home;