import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation as useRouterLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  ShoppingCartIcon,
  Bars3Icon,
  XMarkIcon,
  MapPinIcon,
  UserIcon,
  BuildingStorefrontIcon,
  HeartIcon,
  Cog6ToothIcon,
  ArrowRightOnRectangleIcon,
  ClipboardDocumentListIcon,
  ChevronDownIcon,
  CalendarDaysIcon,
  ScissorsIcon,
  ShoppingBagIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useLocation } from '../../context/LocationContext';
import { USER_ROLES, ROLE_HOME_PATH } from '../../utils/constants';
import LocationPickerModal from '../location/LocationPickerModal';

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const { user, isAuthenticated, isCustomer, logout } = useAuth();
  const { getCartCount } = useCart();
  const { location, loading: locationLoading } = useLocation();
  const navigate = useNavigate();
  const routerLocation = useRouterLocation();
  const menuRef = useRef(null);

  // Guests still see the customer actions (they get sent to login); sellers and
  // admins get a shortcut into their own dashboard instead.
  const showCustomerActions = !isAuthenticated || isCustomer;

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setSearchFocused(false);
  }, [routerLocation.pathname, routerLocation.search]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
      setSearchFocused(false);
    }
  };

  const handleLocationClick = () => setLocationPickerOpen(true);
  const closeLocationPicker = useCallback(() => setLocationPickerOpen(false), []);

  const locationLabel = location?.address
    ? location.address.length > 40 ? location.address.slice(0, 40) + '…' : location.address
    : locationLoading ? 'Detecting…' : location?.lat ? 'Locating address…' : 'Set your location';

  const getMenuItems = () => {
    const items = [
      { label: 'Profile', to: '/profile', icon: UserIcon, color: 'text-primary-500' },
    ];
    if (!user || user.role === 'customer') {
      items.push({ label: 'Cart', to: '/cart', icon: ShoppingCartIcon, color: 'text-primary-500', badge: getCartCount() });
      items.push({ label: 'My Orders', to: '/orders', icon: ClipboardDocumentListIcon, color: 'text-emerald-500' });
      items.push({ label: 'My Bookings', to: '/my-bookings', icon: CalendarDaysIcon, color: 'text-primary-500' });
      items.push({ label: 'Favorites', to: '/favorites', icon: HeartIcon, color: 'text-rose-500' });
      items.push({ label: 'My Credit', to: '/credit-accounts', icon: BuildingStorefrontIcon, color: 'text-sky-500' });
    }
    if (user?.role === 'shop_owner') {
      items.push({ label: 'My Shops', to: '/dashboard/my-shops', icon: BuildingStorefrontIcon, color: 'text-primary-500' });
    }
    if (user?.role === 'admin') {
      items.push({ label: 'Admin Dashboard', to: '/admin/dashboard', icon: Cog6ToothIcon, color: 'text-amber-500' });
    }
    return items;
  };

  const dropdownVariants = {
    hidden: { opacity: 0, scale: 0.92, y: -8 },
    visible: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring' as const, stiffness: 400, damping: 25, staggerChildren: 0.04 } },
    exit: { opacity: 0, scale: 0.92, y: -8, transition: { duration: 0.15 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, x: -12 },
    visible: { opacity: 1, x: 0 },
  };

  return (
    <div className="sticky top-0 z-50">
      <motion.nav
        className={`transition-all duration-500 ${
          scrolled ? 'navbar-glass shadow-lg shadow-black/5' : 'bg-white/95 backdrop-blur-sm'
        }`}
        initial={{ y: -80 }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        <div className="container-custom">
          {/* ── Row 1: logo · location · services ── */}
          <div className="flex items-center gap-4 h-16">
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}>
                <img src="/buyntra-logo-96.webp" alt="" width="40" height="40" className="h-10 w-10 object-contain" />
              </motion.div>
              <span className="text-xl font-extrabold text-secondary-900 tracking-tight whitespace-nowrap">
                Buy<span className="text-primary-600">ntra</span>
              </span>
            </Link>

            <motion.button
              onClick={handleLocationClick}
              disabled={locationLoading}
              className={`flex items-center space-x-2 px-3.5 py-2 rounded-full text-sm font-medium transition-all duration-300 border ${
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
              <span className="max-w-[220px] truncate">
                {locationLoading ? (
                  <span className="flex items-center space-x-1">
                    <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    <span>Detecting…</span>
                  </span>
                ) : locationLabel}
              </span>
              <ChevronDownIcon className={`h-3.5 w-3.5 ${location ? 'text-emerald-500' : 'text-secondary-400'}`} />
            </motion.button>

            <div className="flex-1" />

            {/* Main catalogue sections, so every listing page is one click from anywhere. */}
            <nav aria-label="Browse" className="flex items-center gap-1">
              <Link
                to="/shops"
                className="flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-extrabold uppercase tracking-wide text-secondary-600 hover:bg-secondary-100 hover:text-primary-700 transition-colors"
              >
                <BuildingStorefrontIcon className="h-4 w-4" />
                Shops
              </Link>
              <Link
                to="/products"
                className="flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-extrabold uppercase tracking-wide text-secondary-600 hover:bg-secondary-100 hover:text-primary-700 transition-colors"
              >
                <ShoppingBagIcon className="h-4 w-4" />
                Products
              </Link>
            </nav>

            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
              <Link
                to="/services"
                className="flex items-center gap-1.5 shrink-0 bg-primary-50 border border-primary-200 text-primary-700 rounded-full pl-3 pr-3.5 py-2 text-xs font-extrabold uppercase tracking-wide hover:bg-primary-100 transition-colors"
              >
                <ScissorsIcon className="h-4 w-4" />
                Services
              </Link>
            </motion.div>
          </div>

          {/* ── Row 2: search · favorites · orders · menu ── */}
          <div className="flex items-center gap-3 pb-4">
            <form onSubmit={handleSearch} className="flex-1">
              <motion.div
                className="relative w-full"
                animate={{ scale: searchFocused ? 1.01 : 1 }}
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

            {showCustomerActions && (
              <motion.div whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }}>
                <Link
                  to={isAuthenticated ? '/favorites' : '/login'}
                  className="flex items-center justify-center p-2.5 rounded-xl text-secondary-500 hover:text-rose-500 hover:bg-rose-50 transition-all duration-200"
                >
                  <HeartIcon className="h-6 w-6" />
                </Link>
              </motion.div>
            )}

            {showCustomerActions && (
              <motion.div whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }}>
                <Link
                  to={isAuthenticated ? '/orders' : '/login'}
                  className="flex items-center justify-center p-2.5 rounded-xl text-secondary-500 hover:text-primary-600 hover:bg-primary-50 transition-all duration-200"
                >
                  <ClipboardDocumentListIcon className="h-6 w-6" />
                </Link>
              </motion.div>
            )}

            {isAuthenticated && !isCustomer && (
              <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                <Link
                  to={ROLE_HOME_PATH[user?.role] || '/'}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold text-primary-600 bg-primary-50 border border-primary-200 hover:bg-primary-100 transition-colors"
                >
                  {user?.role === USER_ROLES.ADMIN
                    ? <Cog6ToothIcon className="h-5 w-5" />
                    : <BuildingStorefrontIcon className="h-5 w-5" />}
                  <span className="hidden lg:inline">
                    {user?.role === USER_ROLES.ADMIN ? 'Admin Panel' : 'Dashboard'}
                  </span>
                </Link>
              </motion.div>
            )}

            <div className="relative" ref={menuRef}>
              <motion.button
                onClick={() => setMenuOpen((v) => !v)}
                className={`flex items-center justify-center p-2.5 rounded-xl transition-all duration-200 ${
                  menuOpen ? 'bg-secondary-100 text-secondary-900' : 'text-secondary-500 hover:bg-secondary-100'
                }`}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                aria-label="Menu"
              >
                {menuOpen ? <XMarkIcon className="h-6 w-6" /> : <Bars3Icon className="h-6 w-6" />}
              </motion.button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    variants={dropdownVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-2xl shadow-black/10 py-2 border border-secondary-100 overflow-hidden z-50"
                  >
                    {isAuthenticated ? (
                      <>
                        <div className="px-4 py-3 border-b border-secondary-100 bg-secondary-50/50 flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-400 to-primary-700 flex items-center justify-center text-white text-sm font-bold shadow-md shadow-primary-500/30 shrink-0">
                            {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-secondary-900 truncate">{user?.fullName}</p>
                            <p className="text-xs text-secondary-500 truncate">{user?.email}</p>
                          </div>
                        </div>
                        <div className="py-1.5">
                          {getMenuItems().map((item) => (
                            <motion.div key={item.to} variants={itemVariants}>
                              <Link
                                to={item.to}
                                onClick={() => setMenuOpen(false)}
                                className="flex items-center justify-between px-4 py-2.5 text-sm text-secondary-700 hover:bg-secondary-50 transition-colors duration-150 group"
                              >
                                <span className="flex items-center space-x-3">
                                  <span className={`p-1.5 rounded-lg bg-secondary-50 group-hover:bg-white transition-colors ${item.color}`}>
                                    <item.icon className="h-4 w-4" />
                                  </span>
                                  <span className="font-medium group-hover:text-secondary-900">{item.label}</span>
                                </span>
                                {item.badge > 0 && (
                                  <span className="bg-primary-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                                    {item.badge}
                                  </span>
                                )}
                              </Link>
                            </motion.div>
                          ))}
                        </div>
                        <div className="border-t border-secondary-100 pt-1.5">
                          <motion.div variants={itemVariants}>
                            <button
                              onClick={() => { logout(); setMenuOpen(false); }}
                              className="flex items-center space-x-3 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors duration-150 group"
                            >
                              <div className="p-1.5 rounded-lg bg-red-50 group-hover:bg-red-100 transition-colors">
                                <ArrowRightOnRectangleIcon className="h-4 w-4" />
                              </div>
                              <span className="font-medium">Logout</span>
                            </button>
                          </motion.div>
                        </div>
                      </>
                    ) : (
                      <div className="p-2 space-y-1.5">
                        <Link
                          to="/login"
                          onClick={() => setMenuOpen(false)}
                          className="block w-full px-4 py-2.5 text-center text-secondary-700 hover:bg-secondary-50 rounded-xl text-sm font-semibold border border-secondary-200 transition-colors duration-150"
                        >
                          Login
                        </Link>
                        <Link
                          to="/register"
                          onClick={() => setMenuOpen(false)}
                          className="block w-full px-4 py-2.5 text-center text-white bg-gradient-to-r from-primary-500 to-primary-700 rounded-xl text-sm font-semibold shadow-lg shadow-primary-500/30"
                        >
                          Get Started
                        </Link>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </motion.nav>
      <LocationPickerModal open={locationPickerOpen} onClose={closeLocationPicker} />
    </div>
  );
};

export default Navbar;

