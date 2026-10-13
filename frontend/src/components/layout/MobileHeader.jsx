import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate, useLocation as useRouterLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  MapPinIcon,
  ChevronDownIcon,
  HeartIcon,
  ClipboardDocumentListIcon,
  Bars3Icon,
  XMarkIcon,
  ScissorsIcon,
  UserIcon,
  BuildingStorefrontIcon,
  Cog6ToothIcon,
  ArrowRightOnRectangleIcon,
  CalendarDaysIcon,
} from '@heroicons/react/24/outline';
import { useLocation } from '../../context/LocationContext';
import { useAuth } from '../../context/AuthContext';
import { USER_ROLES, ROLE_HOME_PATH } from '../../utils/constants';
import RadiusDropdown from '../location/RadiusDropdown';
import LocationPickerModal from '../location/LocationPickerModal';

const MobileHeader = () => {
  const navigate = useNavigate();
  const routerLocation = useRouterLocation();
  const { user, isAuthenticated, isCustomer, logout } = useAuth();
  const { location, loading: locationLoading } = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const closeLocationPicker = useCallback(() => setLocationPickerOpen(false), []);
  const menuRef = useRef(null);

  const showCustomerActions = !isAuthenticated || isCustomer;

  useEffect(() => {
    setSearchQuery('');
    setMenuOpen(false);
  }, [routerLocation.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
    } else {
      navigate('/search');
    }
  };

  const locationLabel = location?.address
    ? location.address.length > 32 ? location.address.slice(0, 32) + '…' : location.address
    : locationLoading ? 'Detecting…' : location?.lat ? 'Locating address…' : 'Set your location';

  const menuItems = [
    { label: 'Profile', to: '/profile', icon: UserIcon, color: 'text-primary-500' },
    ...(!user || user.role === 'customer' ? [
      { label: 'My Orders', to: '/orders', icon: ClipboardDocumentListIcon, color: 'text-emerald-500' },
      { label: 'My Bookings', to: '/my-bookings', icon: CalendarDaysIcon, color: 'text-primary-500' },
      { label: 'Favorites', to: '/favorites', icon: HeartIcon, color: 'text-rose-500' },
      { label: 'My Credit', to: '/credit-accounts', icon: BuildingStorefrontIcon, color: 'text-sky-500' },
    ] : []),
    ...(user?.role === 'shop_owner' ? [{ label: 'My Shops', to: '/dashboard/my-shops', icon: BuildingStorefrontIcon, color: 'text-primary-500' }] : []),
    ...(user?.role === 'admin' ? [{ label: 'Admin Dashboard', to: '/admin/dashboard', icon: Cog6ToothIcon, color: 'text-amber-500' }] : []),
  ];

  return (
    <div className="md:hidden sticky top-0 z-40 bg-white border-b border-secondary-100">
      <div className="px-3 sm:px-4 pt-2.5 pb-2.5">
        {/* ── Row 1: logo · location · services ── */}
        <div className="flex items-center gap-2">
          <Link to="/" className="flex items-center gap-1.5 shrink-0">
            <img src="/buyntra-logo-96.webp" alt="" width="32" height="32" className="h-7 w-7 sm:h-8 sm:w-8 object-contain" />
            <span className="text-base sm:text-lg font-extrabold text-secondary-900 tracking-tight whitespace-nowrap">
              Buy<span className="text-primary-700">ntra</span>
            </span>
          </Link>

          <button
            onClick={() => setLocationPickerOpen(true)}
            className="flex items-center gap-1 min-w-0 flex-1 text-secondary-700 font-semibold"
          >
            <MapPinIcon className={`h-4 w-4 shrink-0 ${location ? 'text-primary-500' : 'text-secondary-400'}`} />
            <span className="truncate text-xs sm:text-sm">{locationLabel}</span>
            <ChevronDownIcon className="h-3.5 w-3.5 text-secondary-400 shrink-0" />
          </button>

          <RadiusDropdown compact />

          <Link
            to="/services"
            className="flex items-center gap-1 shrink-0 bg-primary-50 border border-primary-200 text-primary-700 rounded-full pl-2 pr-2.5 py-1.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-wide hover:bg-primary-100 transition-colors"
          >
            <ScissorsIcon className="h-3.5 w-3.5" />
            Services
          </Link>
        </div>

        {/* ── Row 2: search · favorites · orders · menu ── */}
        <div className="flex items-center gap-2 mt-2.5">
          <form onSubmit={handleSearch} className="flex-1 min-w-0">
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-secondary-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, shops, categories..."
                className="w-full bg-secondary-100 rounded-full pl-10 pr-3 py-2.5 text-sm placeholder:text-secondary-400 focus:outline-none focus:ring-2 focus:ring-primary-200 focus:bg-white border border-transparent focus:border-primary-300"
              />
            </div>
          </form>

          {showCustomerActions && (
            <Link
              to={isAuthenticated ? '/favorites' : '/login'}
              className="shrink-0 p-2 rounded-full text-secondary-500 hover:text-rose-500 hover:bg-rose-50 transition-colors"
              aria-label="Favorites"
            >
              <HeartIcon className="h-6 w-6" />
            </Link>
          )}

          {showCustomerActions && (
            <Link
              to={isAuthenticated ? '/orders' : '/login'}
              className="shrink-0 p-2 rounded-full text-secondary-500 hover:text-primary-600 hover:bg-primary-50 transition-colors"
              aria-label="My orders"
            >
              <ClipboardDocumentListIcon className="h-6 w-6" />
            </Link>
          )}

          {isAuthenticated && !isCustomer && (
            <Link
              to={ROLE_HOME_PATH[user?.role] || '/'}
              className="shrink-0 p-2 rounded-full text-primary-600 bg-primary-50 border border-primary-200 hover:bg-primary-100 transition-colors"
              aria-label={user?.role === USER_ROLES.ADMIN ? 'Admin panel' : 'Seller dashboard'}
            >
              {user?.role === USER_ROLES.ADMIN
                ? <Cog6ToothIcon className="h-6 w-6" />
                : <BuildingStorefrontIcon className="h-6 w-6" />}
            </Link>
          )}

          <div className="relative shrink-0" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className={`p-2 rounded-full transition-colors ${menuOpen ? 'bg-secondary-100 text-secondary-900' : 'text-secondary-500 hover:bg-secondary-100'}`}
              aria-label="Menu"
            >
              {menuOpen ? <XMarkIcon className="h-6 w-6" /> : <Bars3Icon className="h-6 w-6" />}
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.92, y: -8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.92, y: -8 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                  className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl shadow-black/10 py-2 border border-secondary-100 overflow-hidden z-50"
                >
                  {isAuthenticated ? (
                    <>
                      <div className="px-4 py-3 border-b border-secondary-100 bg-secondary-50/50">
                        <p className="text-sm font-semibold text-secondary-900 truncate">{user?.fullName}</p>
                        <p className="text-xs text-secondary-500 truncate">{user?.email}</p>
                      </div>
                      <div className="py-1.5">
                        {menuItems.map((item) => (
                          <Link
                            key={item.to}
                            to={item.to}
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center space-x-3 px-4 py-2.5 text-sm text-secondary-700 hover:bg-secondary-50 transition-colors duration-150 group"
                          >
                            <div className={`p-1.5 rounded-lg bg-secondary-50 group-hover:bg-white transition-colors ${item.color}`}>
                              <item.icon className="h-4 w-4" />
                            </div>
                            <span className="font-medium group-hover:text-secondary-900">{item.label}</span>
                          </Link>
                        ))}
                      </div>
                      <div className="border-t border-secondary-100 pt-1.5">
                        <button
                          onClick={() => { logout(); setMenuOpen(false); }}
                          className="flex items-center space-x-3 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors duration-150 group"
                        >
                          <div className="p-1.5 rounded-lg bg-red-50 group-hover:bg-red-100 transition-colors">
                            <ArrowRightOnRectangleIcon className="h-4 w-4" />
                          </div>
                          <span className="font-medium">Logout</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="p-2 space-y-1.5">
                      <Link
                        to="/login"
                        onClick={() => setMenuOpen(false)}
                        className="block w-full px-4 py-2.5 text-center text-secondary-700 hover:bg-secondary-50 rounded-xl text-sm font-semibold border border-secondary-200"
                      >
                        Login
                      </Link>
                      <Link
                        to="/register"
                        onClick={() => setMenuOpen(false)}
                        className="block w-full px-4 py-2.5 text-center text-white bg-gradient-to-r from-primary-500 to-primary-700 rounded-xl text-sm font-semibold shadow-lg"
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
      <LocationPickerModal open={locationPickerOpen} onClose={closeLocationPicker} />
    </div>
  );
};

export default MobileHeader;
