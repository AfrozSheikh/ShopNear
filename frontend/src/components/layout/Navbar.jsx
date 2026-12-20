import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation as useRouterLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShoppingCartIcon,
  MapPinIcon,
  UserIcon,
  BuildingStorefrontIcon,
  HeartIcon,
  Cog6ToothIcon,
  ArrowRightOnRectangleIcon,
  ClipboardDocumentListIcon,
  ChevronDownIcon,
  CalendarDaysIcon,
  CreditCardIcon,
  TrashIcon,
  ArrowRightIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useLocation } from '../../context/LocationContext';
import { USER_ROLES, ROLE_HOME_PATH } from '../../utils/constants';
import { formatCurrency } from '../../utils/helpers';
import { resolveImageUrl } from '../../utils/imageUrl';
import RadiusDropdown from '../location/RadiusDropdown';
import LocationPickerModal from '../location/LocationPickerModal';
import SearchAutocomplete from '../search/SearchAutocomplete';
import MegaMenu from './MegaMenu';
import { Spinner } from '../ui/Loader';

const Navbar = () => {
  const [accountOpen, setAccountOpen] = useState(false);
  const [cartPreviewOpen, setCartPreviewOpen] = useState(false);
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, isAuthenticated, isCustomer, logout } = useAuth();
  const { cart, getCartCount, removeFromCart } = useCart();
  const { location, loading: locationLoading } = useLocation();
  const routerLocation = useRouterLocation();
  const accountRef = useRef(null);
  const cartTimerRef = useRef(null);

  const showCustomerActions = !isAuthenticated || isCustomer;
  const cartCount = getCartCount();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setAccountOpen(false);
    setCartPreviewOpen(false);
  }, [routerLocation.pathname, routerLocation.search]);

  const closeLocationPicker = useCallback(() => setLocationPickerOpen(false), []);

  const locationShort = location?.address
    ? location.address.split(',')[0].slice(0, 22)
    : locationLoading ? 'Detecting…' : location?.lat ? 'Locating…' : 'Set location';

  const firstName = user?.fullName?.split(' ')?.[0] || 'Account';

  const accountItems = [
    { label: 'Your Profile', to: '/profile', icon: UserIcon, color: 'text-primary-600' },
    ...(showCustomerActions ? [
      { label: 'My Orders', to: '/orders', icon: ClipboardDocumentListIcon, color: 'text-emerald-600' },
      { label: 'My Bookings', to: '/my-bookings', icon: CalendarDaysIcon, color: 'text-primary-600' },
      { label: 'Saved & Favorites', to: '/favorites', icon: HeartIcon, color: 'text-rose-600' },
      { label: 'Credit / Pay Later', to: '/credit-accounts', icon: CreditCardIcon, color: 'text-sky-600' },
    ] : []),
    ...(user?.role === USER_ROLES.SHOP_OWNER
      ? [{ label: 'My Shops Dashboard', to: '/dashboard/my-shops', icon: BuildingStorefrontIcon, color: 'text-primary-600' }]
      : []),
    ...(user?.role === USER_ROLES.ADMIN
      ? [{ label: 'Admin Dashboard', to: '/admin/dashboard', icon: Cog6ToothIcon, color: 'text-amber-600' }]
      : []),
  ];

  const openCartPreview = () => {
    clearTimeout(cartTimerRef.current);
    setCartPreviewOpen(true);
  };
  const closeCartPreview = () => {
    clearTimeout(cartTimerRef.current);
    cartTimerRef.current = setTimeout(() => setCartPreviewOpen(false), 180);
  };

  return (
    <header className="w-full">
      {/* ── Primary 72px Header Bar ── */}
      <div
        className={`h-[72px] bg-white border-b border-secondary-200/80 transition-shadow duration-200 ${
          scrolled ? 'shadow-md shadow-secondary-900/5' : ''
        }`}
      >
        <div className="container-custom h-full flex items-center gap-3 lg:gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 shrink-0 group">
            <img
              src="/buyntra-logo-96.webp"
              alt=""
              width="36"
              height="36"
              className="h-9 w-9 object-contain transition-transform group-hover:scale-105"
            />
            <span className="text-xl font-extrabold text-secondary-900 tracking-tight whitespace-nowrap">
              Buy<span className="text-primary-600">ntra</span>
            </span>
          </Link>

          {/* Deliver-to Location + Radius Pill */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setLocationPickerOpen(true)}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-transparent hover:border-secondary-200 hover:bg-secondary-50 transition-colors text-left"
              title={location?.address || 'Set your delivery location'}
            >
              <span className="relative shrink-0">
                <MapPinIcon className={`h-5 w-5 ${location ? 'text-primary-600' : 'text-secondary-400'}`} />
                {location && <span className="pulse-ring" />}
              </span>
              <span className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase tracking-wide text-secondary-500 leading-none">
                  Deliver to
                </span>
                <span className="flex items-center gap-1 text-xs font-extrabold text-secondary-900 max-w-[130px] lg:max-w-[155px] truncate mt-0.5">
                  {locationLoading ? (
                    <>
                      <Spinner size="xs" />
                      <span>Detecting…</span>
                    </>
                  ) : (
                    locationShort
                  )}
                  <ChevronDownIcon className="h-3 w-3 text-secondary-400 shrink-0" />
                </span>
              </span>
            </button>
            <RadiusDropdown compact className="hidden xl:inline-flex" />
          </div>

          {/* Search Autocomplete (Center) */}
          <div className="flex-1 min-w-0 max-w-2xl mx-auto">
            <SearchAutocomplete variant="desktop" />
          </div>

          {/* Right Actions: Account · Orders · Cart */}
          <div className="flex items-center gap-1.5 lg:gap-2 shrink-0">
            {/* Account Dropdown */}
            <div className="relative" ref={accountRef}>
              <button
                type="button"
                onClick={() => setAccountOpen((v) => !v)}
                aria-expanded={accountOpen}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-transparent hover:border-secondary-200 hover:bg-secondary-50 transition-colors text-left"
              >
                {isAuthenticated ? (
                  <span className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                    {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
                  </span>
                ) : (
                  <UserIcon className="h-5 w-5 text-secondary-700 shrink-0" />
                )}
                <span className="hidden lg:block leading-tight">
                  <span className="block text-[10px] font-medium text-secondary-500">
                    {isAuthenticated ? `Hello, ${firstName}` : 'Hello, Sign in'}
                  </span>
                  <span className="flex items-center gap-0.5 text-xs font-extrabold text-secondary-900">
                    Account <ChevronDownIcon className="h-3 w-3 text-secondary-400" />
                  </span>
                </span>
              </button>

              <AnimatePresence>
                {accountOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.96 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-2xl shadow-secondary-900/15 border border-secondary-100 py-2 z-[60] overflow-hidden"
                  >
                    {isAuthenticated ? (
                      <>
                        <div className="px-4 py-3 border-b border-secondary-100 bg-slate-50/80">
                          <p className="text-sm font-bold text-secondary-900 truncate">{user?.fullName}</p>
                          <p className="text-xs text-secondary-500 truncate">{user?.email}</p>
                        </div>
                        <div className="py-1.5">
                          {accountItems.map((item) => (
                            <Link
                              key={item.to}
                              to={item.to}
                              onClick={() => setAccountOpen(false)}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-secondary-700 hover:bg-secondary-50 hover:text-secondary-900 transition-colors"
                            >
                              <item.icon className={`h-4 w-4 shrink-0 ${item.color}`} />
                              <span>{item.label}</span>
                            </Link>
                          ))}
                        </div>
                        <div className="border-t border-secondary-100 pt-1.5">
                          <button
                            type="button"
                            onClick={() => { logout(); setAccountOpen(false); }}
                            className="flex items-center gap-3 w-full px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <ArrowRightOnRectangleIcon className="h-4 w-4 shrink-0" />
                            <span>Sign out</span>
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="p-3 space-y-2">
                        <Link
                          to="/login"
                          onClick={() => setAccountOpen(false)}
                          className="block w-full py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-center text-sm font-bold shadow-sm transition-colors"
                        >
                          Sign in
                        </Link>
                        <p className="text-center text-xs text-secondary-500">
                          New to Buyntra?{' '}
                          <Link
                            to="/register"
                            onClick={() => setAccountOpen(false)}
                            className="font-bold text-primary-600 hover:underline"
                          >
                            Create account
                          </Link>
                        </p>
                        <div className="pt-2 mt-2 border-t border-secondary-100 space-y-1">
                          <Link
                            to="/register?role=shop_owner"
                            onClick={() => setAccountOpen(false)}
                            className="block px-3 py-1.5 rounded-lg text-xs font-semibold text-secondary-700 hover:bg-secondary-50"
                          >
                            Sell on Buyntra
                          </Link>
                          <Link
                            to="/favorites"
                            onClick={() => setAccountOpen(false)}
                            className="block px-3 py-1.5 rounded-lg text-xs font-semibold text-secondary-700 hover:bg-secondary-50"
                          >
                            Saved items
                          </Link>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Orders (or Seller/Admin Panel Shortcut) */}
            {showCustomerActions ? (
              <Link
                to={isAuthenticated ? '/orders' : '/login'}
                className="hidden xl:flex flex-col px-2.5 py-1.5 rounded-xl border border-transparent hover:border-secondary-200 hover:bg-secondary-50 transition-colors leading-tight"
              >
                <span className="text-[10px] font-medium text-secondary-500">Track &</span>
                <span className="text-xs font-extrabold text-secondary-900">Orders</span>
              </Link>
            ) : (
              <Link
                to={ROLE_HOME_PATH[user?.role] || '/'}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-primary-700 bg-primary-50 border border-primary-200 hover:bg-primary-100 transition-colors"
              >
                {user?.role === USER_ROLES.ADMIN ? (
                  <Cog6ToothIcon className="h-4 w-4" />
                ) : (
                  <BuildingStorefrontIcon className="h-4 w-4" />
                )}
                <span>{user?.role === USER_ROLES.ADMIN ? 'Admin' : 'Dashboard'}</span>
              </Link>
            )}

            {/* Cart Button with Live Badge + Mini-Cart Preview */}
            {showCustomerActions && (
              <div
                className="relative"
                onMouseEnter={openCartPreview}
                onMouseLeave={closeCartPreview}
              >
                <Link
                  to={isAuthenticated ? '/cart' : '/login'}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-secondary-900 hover:bg-secondary-800 text-white transition-colors shadow-sm"
                  aria-label={`Cart with ${cartCount} items`}
                >
                  <span className="relative">
                    <ShoppingCartIcon className="h-5 w-5" />
                    <span className="absolute -top-2 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary-500 text-white text-[10px] font-extrabold flex items-center justify-center price-tabular shadow-xs">
                      {cartCount}
                    </span>
                  </span>
                  <span className="hidden lg:block leading-tight pl-1">
                    <span className="block text-[10px] text-secondary-300 font-medium">Cart</span>
                    <span className="block text-xs font-extrabold price-tabular">
                      {cartCount > 0 ? formatCurrency(cart.total) : 'Empty'}
                    </span>
                  </span>
                </Link>

                <AnimatePresence>
                  {cartPreviewOpen && cartCount > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.97 }}
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl shadow-secondary-900/15 border border-secondary-100 overflow-hidden z-[60]"
                    >
                      <div className="px-4 py-3 bg-slate-50 border-b border-secondary-100 flex items-center justify-between">
                        <span className="text-xs font-extrabold text-secondary-900 truncate">
                          {cart.shopName || 'Your Cart'}
                        </span>
                        <span className="text-[11px] font-semibold text-secondary-500 price-tabular">
                          {cartCount} item{cartCount === 1 ? '' : 's'}
                        </span>
                      </div>
                      <ul className="max-h-60 overflow-y-auto divide-y divide-secondary-100">
                        {cart.items.slice(0, 4).map((item) => (
                          <li key={item.lineId} className="px-4 py-2.5 flex items-center gap-3">
                            <img
                              src={resolveImageUrl(item.image)}
                              alt={item.name}
                              className="w-11 h-11 rounded-lg object-cover border border-secondary-100 shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-secondary-900 truncate">{item.name}</p>
                              <p className="text-[11px] text-secondary-500 price-tabular">
                                {item.quantity} × {formatCurrency(item.price)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.lineId)}
                              aria-label={`Remove ${item.name}`}
                              className="p-1 text-secondary-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                            >
                              <TrashIcon className="h-3.5 w-3.5" />
                            </button>
                          </li>
                        ))}
                        {cart.items.length > 4 && (
                          <li className="px-4 py-2 text-center text-[11px] font-semibold text-secondary-500">
                            +{cart.items.length - 4} more item{cart.items.length - 4 === 1 ? '' : 's'}
                          </li>
                        )}
                      </ul>
                      <div className="p-3 bg-slate-50 border-t border-secondary-100 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-secondary-600">Subtotal</span>
                          <span className="font-extrabold text-secondary-900 price-tabular">
                            {formatCurrency(cart.total)}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <Link
                            to="/cart"
                            onClick={() => setCartPreviewOpen(false)}
                            className="py-2 rounded-xl border border-secondary-200 bg-white text-center text-xs font-bold text-secondary-800 hover:bg-secondary-50"
                          >
                            View Cart
                          </Link>
                          <Link
                            to="/checkout"
                            onClick={() => setCartPreviewOpen(false)}
                            className="py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-center text-xs font-bold inline-flex items-center justify-center gap-1"
                          >
                            Checkout <ArrowRightIcon className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── 44px Category & Mega-Menu Rail ── */}
      <MegaMenu />

      <LocationPickerModal open={locationPickerOpen} onClose={closeLocationPicker} />
    </header>
  );
};

export default Navbar;
