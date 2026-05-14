import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation as useRouterLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  ShoppingCartIcon,
  Bars3Icon,
  XMarkIcon,
  MapPinIcon,
  UserIcon,
  ShoppingBagIcon,
  BuildingStorefrontIcon,
  HeartIcon,
  Cog6ToothIcon,
  ArrowRightOnRectangleIcon,
  ClipboardDocumentListIcon,
  ChevronDownIcon,
  XCircleIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useLocation } from '../../context/LocationContext';
import ThemeToggleButton from './ThemeToggleButton';

const CATEGORIES = [
  { label: 'Grocery', value: 'grocery', emoji: '🛒' },
  { label: 'Electronics', value: 'electronics', emoji: '📱' },
  { label: 'Fashion', value: 'fashion', emoji: '👗' },
  { label: 'Pharmacy', value: 'pharmacy', emoji: '💊' },
  { label: 'Restaurant', value: 'restaurant', emoji: '🍽️' },
  { label: 'Bakery', value: 'bakery', emoji: '🧁' },
  { label: 'Hardware', value: 'hardware', emoji: '🔧' },
  { label: 'Stationery', value: 'stationery', emoji: '✏️' },
];

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [announcementVisible, setAnnouncementVisible] = useState(true);
  const { user, isAuthenticated, logout } = useAuth();
  const { getCartCount } = useCart();
  const { location, getCurrentLocation, loading: locationLoading } = useLocation();
  const navigate = useNavigate();
  const routerLocation = useRouterLocation();
  const profileRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setIsOpen(false);
    setProfileOpen(false);
    setSearchFocused(false);
  }, [routerLocation.pathname, routerLocation.search]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
      setIsOpen(false);
      setSearchFocused(false);
    }
  };

  const handleLocationClick = () => {
    getCurrentLocation();
  };

  const getMenuItems = () => {
    const items = [
      { label: 'Profile', to: '/profile', icon: UserIcon, color: 'text-blue-500' },
    ];
    if (!user || user.role === 'customer') {
      items.push({ label: 'My Orders', to: '/orders', icon: ClipboardDocumentListIcon, color: 'text-emerald-500' });
      items.push({ label: 'Favorites', to: '/favorites', icon: HeartIcon, color: 'text-rose-500' });
      items.push({ label: 'My Credit', to: '/credit-accounts', icon: BuildingStorefrontIcon, color: 'text-sky-500' });
    }
    if (user?.role === 'shop_owner') {
      items.push({ label: 'My Shops', to: '/dashboard/my-shops', icon: BuildingStorefrontIcon, color: 'text-purple-500' });
    }
    if (user?.role === 'admin') {
      items.push({ label: 'Admin Dashboard', to: '/admin/dashboard', icon: Cog6ToothIcon, color: 'text-amber-500' });
    }
    return items;
  };

  const dropdownVariants = {
    hidden: { opacity: 0, scale: 0.92, y: -8 },
    visible: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 400, damping: 25, staggerChildren: 0.04 } },
    exit: { opacity: 0, scale: 0.92, y: -8, transition: { duration: 0.15 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, x: -12 },
    visible: { opacity: 1, x: 0 },
  };

  return (
    <div className="sticky top-0 z-50">
      {/* ── Announcement Bar ── */}
      <AnimatePresence>
        {announcementVisible && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="bg-gradient-to-r from-primary-700 via-primary-600 to-purple-700 text-white overflow-hidden"
          >
            <div className="container-custom flex items-center justify-between py-2 text-xs sm:text-sm">
              <div className="flex-1 text-center font-medium tracking-wide">
                🎉 ShopNear is live in <span className="font-bold underline underline-offset-2">Bangalore, Mumbai & Pune</span> — More cities coming soon!
              </div>
              <button
                onClick={() => setAnnouncementVisible(false)}
                className="ml-4 shrink-0 text-white/70 hover:text-white transition-colors"
                aria-label="Dismiss"
              >
                <XCircleIcon className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Main Navbar ── */}
      <motion.nav
        className={`transition-all duration-500 ${
          scrolled ? 'navbar-glass shadow-lg shadow-black/5' : 'bg-white/95 backdrop-blur-sm'
        }`}
        initial={{ y: -80 }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        <div className="container-custom">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center space-x-2 group shrink-0">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }} className="flex items-center space-x-2">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center shadow-lg shadow-primary-500/30">
                  <ShoppingBagIcon className="h-5 w-5 text-white" />
                </div>
                <span className="text-xl font-extrabold tracking-tight">
                  <span className="gradient-text">Shop</span>
                  <span className="text-secondary-800">Near</span>
                </span>
              </motion.div>
            </Link>

            {/* Location Button */}
            <motion.button
              onClick={handleLocationClick}
              disabled={locationLoading}
              className={`hidden md:flex items-center space-x-2 px-3.5 py-2 rounded-full text-sm font-medium transition-all duration-300 border ${
                location
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                  : 'bg-secondary-50 border-secondary-200 text-secondary-600 hover:bg-secondary-100 hover:border-primary-300'
              }`}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
            >
              <div className="relative">
                <MapPinIcon className={`h-4 w-4 ${location ? 'text-emerald-500' : 'text-secondary-400'}`} />
                {location && <span className="pulse-ring" />}
              </div>
              <span className="max-w-[120px] truncate">
                {locationLoading ? (
                  <span className="flex items-center space-x-1">
                    <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    <span>Detecting…</span>
                  </span>
                ) : location ? 'Update Location' : 'Set location'}
              </span>
              {!location && <ChevronDownIcon className="h-3.5 w-3.5 text-secondary-400" />}
            </motion.button>

            {/* Search Bar */}
            <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-lg mx-6">
              <motion.div
                className="relative w-full"
                animate={{ scale: searchFocused ? 1.02 : 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              >
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                  placeholder="Search products, shops, categories..."
                  className={`w-full px-4 py-2.5 pl-11 pr-4 rounded-xl border-2 transition-all duration-300 text-sm bg-secondary-50/70 ${
                    searchFocused
                      ? 'border-primary-400 ring-4 ring-primary-100 bg-white shadow-lg shadow-primary-500/10'
                      : 'border-secondary-200 hover:border-secondary-300'
                  } focus:outline-none`}
                />
                <MagnifyingGlassIcon
                  className={`absolute left-3.5 top-3 h-5 w-5 transition-colors duration-300 ${
                    searchFocused ? 'text-primary-500' : 'text-secondary-400'
                  }`}
                />
              </motion.div>
            </form>

            {/* Right nav links + auth */}
            <div className="hidden md:flex items-center space-x-1">
              {/* Nav links */}
              <Link
                to="/shops"
                className="px-3 py-2 text-sm font-medium text-secondary-600 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-all duration-200"
              >
                Shops
              </Link>
              <Link
                to="/products"
                className="px-3 py-2 text-sm font-medium text-secondary-600 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-all duration-200"
              >
                Products
              </Link>
              <Link
                to="/services"
                className="px-3 py-2 text-sm font-medium text-secondary-600 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-all duration-200"
              >
                Services
              </Link>
              <Link
                to="/sell"
                className="px-3 py-2 text-sm font-medium text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-all duration-200"
              >
                Sell
              </Link>

              <ThemeToggleButton variant="topbar" />

              <div className="w-px h-6 bg-secondary-200 mx-1" />

              {isAuthenticated ? (
                <>
                  {/* Cart (Hidden for Admin & Shop Owner) */}
                  {(!user || user.role === 'customer') && (
                  <motion.div whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }}>
                    <Link
                      to="/cart"
                      className="relative flex items-center justify-center p-2 rounded-xl text-secondary-500 hover:text-primary-600 hover:bg-primary-50 transition-all duration-200"
                    >
                      <ShoppingCartIcon className="h-6 w-6" />
                      <AnimatePresence>
                        {getCartCount() > 0 && (
                          <motion.span
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0 }}
                            className="absolute top-0 right-0 translate-x-1/4 -translate-y-1/4 bg-gradient-to-r from-primary-500 to-purple-600 text-white text-[10px] font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-sm"
                          >
                            {getCartCount()}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </Link>
                  </motion.div>
                  )}

                  {/* Profile Dropdown */}
                  <div className="relative" ref={profileRef}>
                    <motion.button
                      onClick={() => setProfileOpen(!profileOpen)}
                      className={`flex items-center space-x-2 px-3 py-2 rounded-xl transition-all duration-200 ${
                        profileOpen ? 'bg-primary-50 text-primary-700' : 'text-secondary-600 hover:bg-secondary-100'
                      }`}
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                    >
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-purple-500 flex items-center justify-center text-white text-xs font-bold shadow-md shadow-primary-500/30">
                        {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
                      </div>
                      <span className="text-sm font-semibold hidden lg:block">{user?.fullName?.split(' ')[0]}</span>
                      <motion.div animate={{ rotate: profileOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
                        <ChevronDownIcon className="h-3.5 w-3.5" />
                      </motion.div>
                    </motion.button>

                    <AnimatePresence>
                      {profileOpen && (
                        <motion.div
                          variants={dropdownVariants}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                          className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl shadow-black/10 py-2 border border-secondary-100 overflow-hidden z-50"
                        >
                          <div className="px-4 py-3 border-b border-secondary-100 bg-secondary-50/50">
                            <p className="text-sm font-semibold text-secondary-900 truncate">{user?.fullName}</p>
                            <p className="text-xs text-secondary-500 truncate">{user?.email}</p>
                          </div>
                          <div className="py-1.5">
                            {getMenuItems().map((item) => (
                              <motion.div key={item.to} variants={itemVariants}>
                                <Link
                                  to={item.to}
                                  onClick={() => setProfileOpen(false)}
                                  className="flex items-center space-x-3 px-4 py-2.5 text-sm text-secondary-700 hover:bg-secondary-50 transition-colors duration-150 group"
                                >
                                  <div className={`p-1.5 rounded-lg bg-secondary-50 group-hover:bg-white transition-colors ${item.color}`}>
                                    <item.icon className="h-4 w-4" />
                                  </div>
                                  <span className="font-medium group-hover:text-secondary-900">{item.label}</span>
                                </Link>
                              </motion.div>
                            ))}
                          </div>
                          <div className="border-t border-secondary-100 pt-1.5">
                            <motion.div variants={itemVariants}>
                              <button
                                onClick={() => { logout(); setProfileOpen(false); }}
                                className="flex items-center space-x-3 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors duration-150 group"
                              >
                                <div className="p-1.5 rounded-lg bg-red-50 group-hover:bg-red-100 transition-colors">
                                  <ArrowRightOnRectangleIcon className="h-4 w-4" />
                                </div>
                                <span className="font-medium">Logout</span>
                              </button>
                            </motion.div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </>
              ) : (
                <div className="flex items-center space-x-2">
                  <Link
                    to="/login"
                    className="px-5 py-2 text-sm font-semibold text-secondary-700 hover:text-primary-600 hover:bg-secondary-50 rounded-xl transition-all duration-200"
                  >
                    Login
                  </Link>
                  <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                    <Link
                      to="/register"
                      className="px-5 py-2 text-sm font-semibold text-white bg-gradient-to-r from-primary-500 to-purple-600 rounded-xl shadow-lg shadow-primary-500/30 hover:shadow-primary-500/50 transition-all duration-300"
                    >
                      Get Started
                    </Link>
                  </motion.div>
                </div>
              )}
            </div>

            {/* Mobile menu button */}
            <motion.button
              onClick={() => setIsOpen(!isOpen)}
              className="md:hidden p-2 rounded-xl text-secondary-500 hover:bg-secondary-100 transition-colors"
              whileTap={{ scale: 0.9 }}
            >
              <AnimatePresence mode="wait">
                {isOpen ? (
                  <motion.div key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.15 }}>
                    <XMarkIcon className="h-6 w-6" />
                  </motion.div>
                ) : (
                  <motion.div key="menu" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.15 }}>
                    <Bars3Icon className="h-6 w-6" />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </div>

        {/* ── Category Bar (Desktop) ── */}
        <div className="hidden md:block border-t border-secondary-100 bg-white">
          <div className="container-custom">
            <div className="flex items-center space-x-1 py-1.5 overflow-x-auto scrollbar-hide">
              {CATEGORIES.map((cat, i) => (
                <motion.button
                  key={cat.value}
                  onClick={() => navigate(`/search?category=${cat.value}`)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-secondary-600 hover:text-primary-700 hover:bg-primary-50 border border-transparent hover:border-primary-200 transition-all duration-200 shrink-0"
                >
                  <span>{cat.emoji}</span>
                  <span>{cat.label}</span>
                </motion.button>
              ))}
              <div className="shrink-0 ml-auto">
                <Link
                  to="/search"
                  className="flex items-center space-x-1 px-3.5 py-1.5 rounded-full text-xs font-semibold text-primary-600 hover:bg-primary-50 border border-primary-200 transition-all duration-200"
                >
                  <span>All Categories →</span>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* ── Mobile Menu ── */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className="md:hidden overflow-hidden bg-white border-t border-secondary-100"
            >
              <div className="max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain pb-5">
                {/* Mobile search */}
                <form onSubmit={handleSearch} className="px-4 mt-4">
                  <div className="relative">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search products, shops..."
                      className="w-full px-4 py-3 pl-11 border-2 border-secondary-200 rounded-xl bg-secondary-50 focus:border-primary-400 focus:ring-4 focus:ring-primary-100 focus:outline-none text-sm"
                    />
                    <MagnifyingGlassIcon className="absolute left-3.5 top-3.5 h-5 w-5 text-secondary-400" />
                  </div>
                </form>

                {/* Mobile location */}
                <div className="px-4 mt-3">
                  <motion.button
                    onClick={handleLocationClick}
                    disabled={locationLoading}
                    className={`flex items-center space-x-2 w-full px-4 py-3 rounded-xl text-sm font-medium border ${
                      location ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-secondary-50 border-secondary-200 text-secondary-600'
                    }`}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 }}
                  >
                    <div className="relative">
                      <MapPinIcon className={`h-5 w-5 ${location ? 'text-emerald-500' : 'text-secondary-400'}`} />
                      {location && <span className="pulse-ring" />}
                    </div>
                    <span>{locationLoading ? 'Detecting…' : location ? 'Update Location' : 'Set location'}</span>
                  </motion.button>
                </div>

                {/* Mobile category pills */}
                <div className="px-4 mt-4">
                  <p className="text-xs font-semibold text-secondary-400 uppercase tracking-wider mb-2">Browse Categories</p>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat.value}
                        onClick={() => { navigate(`/search?category=${cat.value}`); setIsOpen(false); }}
                        className="flex items-center space-x-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-secondary-100 text-secondary-700 hover:bg-primary-50 hover:text-primary-700 border border-secondary-200 hover:border-primary-200 transition-all"
                      >
                        <span>{cat.emoji}</span>
                        <span>{cat.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Mobile nav items */}
                <div className="px-4 mt-4 space-y-1">
                  {[
                    { to: '/shops', label: 'Shops', emoji: '🏪' },
                    { to: '/products', label: 'All Products', emoji: '🛍️' },
                    { to: '/services', label: 'All Services', emoji: '🧑‍🔧' },
                    { to: '/sell', label: 'Sell on ShopNear', emoji: '💼' },
                  ].map((item, i) => (
                    <motion.div key={item.to} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.05 }}>
                      <Link
                        to={item.to}
                        onClick={() => setIsOpen(false)}
                        className="flex items-center space-x-3 px-4 py-3 text-secondary-700 hover:bg-secondary-50 rounded-xl text-sm font-medium"
                      >
                        <span>{item.emoji}</span>
                        <span>{item.label}</span>
                      </Link>
                    </motion.div>
                  ))}
                </div>

                <div className="px-4 mt-4">
                  <p className="text-xs font-semibold text-secondary-400 uppercase tracking-wider mb-2">Appearance</p>
                  <ThemeToggleButton variant="panel" />
                </div>

                <div className="px-4 mt-3 border-t border-secondary-100 pt-3 space-y-1">
                  {isAuthenticated ? (
                    <>
                      {/* User info */}
                      <div className="px-4 py-3 flex items-center space-x-3 bg-secondary-50 rounded-xl mb-2">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-purple-500 flex items-center justify-center text-white font-bold shadow-md">
                          {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-secondary-900">{user?.fullName}</p>
                          <p className="text-xs text-secondary-500">{user?.email}</p>
                        </div>
                      </div>

                      {[
                        ...(!user || user.role === 'customer' ? [{ to: '/cart', label: 'Cart', icon: ShoppingCartIcon, badge: getCartCount() }] : []),
                        { to: '/profile', label: 'Profile', icon: UserIcon },
                        ...(!user || user.role === 'customer' ? [{ to: '/orders', label: 'My Orders', icon: ClipboardDocumentListIcon }] : []),
                        ...(!user || user.role === 'customer' ? [{ to: '/favorites', label: 'Favorites', icon: HeartIcon }] : []),
                        ...(!user || user.role === 'customer' ? [{ to: '/credit-accounts', label: 'My Credit', icon: BuildingStorefrontIcon }] : []),
                        ...(user?.role === 'shop_owner' ? [{ to: '/dashboard/my-shops', label: 'My Shops', icon: BuildingStorefrontIcon }] : []),
                        ...(user?.role === 'admin' ? [{ to: '/admin/dashboard', label: 'Admin Dashboard', icon: Cog6ToothIcon }] : []),
                      ].map((item, index) => (
                        <motion.div key={item.to} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * (index + 1) }}>
                          <Link
                            to={item.to}
                            className="flex items-center justify-between w-full px-4 py-3 text-secondary-700 hover:bg-secondary-50 rounded-xl transition-colors text-sm font-medium"
                            onClick={() => setIsOpen(false)}
                          >
                            <div className="flex items-center space-x-3">
                              <item.icon className="h-5 w-5 text-secondary-400" />
                              <span>{item.label}</span>
                            </div>
                            {item.badge > 0 && (
                              <span className="bg-primary-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                                {item.badge}
                              </span>
                            )}
                          </Link>
                        </motion.div>
                      ))}

                      <motion.button
                        onClick={() => { logout(); setIsOpen(false); }}
                        className="flex items-center space-x-3 w-full px-4 py-3 text-red-600 hover:bg-red-50 rounded-xl transition-colors text-sm font-medium mt-2 border-t border-secondary-100 pt-3"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.3 }}
                      >
                        <ArrowRightOnRectangleIcon className="h-5 w-5" />
                        <span>Logout</span>
                      </motion.button>
                    </>
                  ) : (
                    <div className="space-y-2">
                      <Link
                        to="/login"
                        className="block w-full px-4 py-3 text-center text-secondary-700 hover:bg-secondary-50 rounded-xl text-sm font-semibold border border-secondary-200"
                        onClick={() => setIsOpen(false)}
                      >
                        Login
                      </Link>
                      <Link
                        to="/register"
                        className="block w-full px-4 py-3 text-center text-white bg-gradient-to-r from-primary-500 to-purple-600 rounded-xl text-sm font-semibold shadow-lg"
                        onClick={() => setIsOpen(false)}
                      >
                        Get Started
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>
    </div>
  );
};

export default Navbar;
