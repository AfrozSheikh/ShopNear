import React, { useEffect, useState, Suspense } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import RouteFallback from './RouteFallback';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  BuildingStorefrontIcon,
  ClipboardDocumentListIcon,
  CreditCardIcon,
  ArrowRightOnRectangleIcon,
  Bars3Icon,
  XMarkIcon,
  CalendarDaysIcon,
  WrenchScrewdriverIcon,
  PlusCircleIcon,
  GlobeAltIcon,
  ShoppingBagIcon,
  BanknotesIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import { shopsApi } from '../../api/shops';
import { useShopPendingSummary } from '../../hooks/useShopPendingSummary';
import { useOwnerPendingBookings } from '../../hooks/useOwnerPendingBookings';
import ThemeToggleButton from './ThemeToggleButton';
import NotificationBell from '../notifications/NotificationBell';

const LAST_SHOP_KEY = 'buyntra:lastShopId';
// Every active item uses the same accent, so the sidebar reads as one system.
const ACTIVE_GRADIENT = 'from-primary-500 to-primary-700';

const readLastShopId = () => {
  try {
    return window.localStorage.getItem(LAST_SHOP_KEY);
  } catch {
    return null;
  }
};

const ShopLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const shopMatch = location.pathname.match(/\/dashboard\/shop\/([^/]+)/);
  const urlShopId = shopMatch ? shopMatch[1] : null;

  const { data: myShops = [] } = useQuery({
    queryKey: ['my-shops-nav'],
    queryFn: async () => (await shopsApi.getMyShops({ limit: 100 })).data?.shops || [],
    staleTime: 5 * 60 * 1000,
  });

  // The shop section stays in the sidebar on every page (My Shops, Bookings...),
  // pointing at the shop in the URL, else the one opened last, else the first.
  useEffect(() => {
    if (!urlShopId) return;
    try {
      window.localStorage.setItem(LAST_SHOP_KEY, urlShopId);
    } catch {
      // Storage blocked; the sidebar falls back to the first shop.
    }
  }, [urlShopId]);
  const lastShopId = readLastShopId();
  const shopId =
    urlShopId ||
    myShops.find((shop) => shop._id === lastShopId)?._id ||
    myShops[0]?._id ||
    null;
  const currentShop = myShops.find((shop) => shop._id === shopId);

  const { summary } = useShopPendingSummary(shopId);
  const { pending: pendingBookings } = useOwnerPendingBookings();
  const newOrders = shopId ? summary.newOrders : 0;

  // Like a chat app: "(2) Buyntra" in the tab while orders wait to be seen.
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\+?\)\s*/, '');
    document.title = newOrders > 0 ? `(${newOrders > 99 ? '99+' : newOrders}) ${base}` : base;
    return () => {
      document.title = document.title.replace(/^\(\d+\+?\)\s*/, '');
    };
  }, [newOrders, location.pathname]);

  // Per-shop nav: always retail (inventory, orders, credit)
  const shopNavItems = shopId ? [
    { href: `/dashboard/shop/${shopId}/inventory`, icon: ClipboardDocumentListIcon, label: 'Inventory' },
    { href: `/dashboard/shop/${shopId}/orders`, icon: ShoppingBagIcon, label: 'Orders', badgeCount: summary.newOrders, pulse: true },
    { href: `/dashboard/shop/${shopId}/credit-accounts`, icon: CreditCardIcon, label: 'Customer Credit', badgeCount: summary.customerCredit },
    { href: `/dashboard/shop/${shopId}/account`, icon: BanknotesIcon, label: 'Account' },
  ] : [];

  const NavLink = ({ href, icon: Icon, label, badgeCount, pulse = false, onClick }) => {
    const inventorySectionPrefixes = shopId ? [
      `/dashboard/shop/${shopId}/inventory`,
      `/dashboard/shop/${shopId}/create-product`,
      `/dashboard/shop/${shopId}/add-inventory`,
      `/dashboard/shop/${shopId}/update-inventory`,
      `/dashboard/shop/${shopId}/low-stock`,
      `/dashboard/shop/${shopId}/edit-product`,
      `/dashboard/shop/${shopId}/bulk-upload`,
    ] : [];
    const active = href.includes('/inventory')
      ? inventorySectionPrefixes.some((prefix) => location.pathname.startsWith(prefix))
      : location.pathname.startsWith(href);
    return (
      <Link
        to={href}
        onClick={onClick}
        className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group relative ${
          active
            ? 'bg-white/10 text-white font-semibold'
            : 'text-secondary-400 hover:bg-white/5 hover:text-white font-medium'
        }`}
      >
        {active && (
          <motion.div
            layoutId="shop-active-indicator"
            className={`absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 rounded-r-full bg-gradient-to-b ${ACTIVE_GRADIENT}`}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          />
        )}
        <div className={`p-1.5 rounded-lg transition-all duration-200 ${
          active
            ? `bg-gradient-to-br ${ACTIVE_GRADIENT} shadow-lg`
            : 'bg-white/5 group-hover:bg-white/10'
        }`}>
          <Icon className="text-white" style={{ width: '18px', height: '18px' }} />
        </div>
        <span className="text-sm flex-1">{label}</span>
        {badgeCount > 0 && (
          // One badge style everywhere; new orders also pulse to draw the eye.
          <span className="relative inline-flex">
            {pulse && (
              <span className="absolute inset-0 rounded-full bg-rose-400 opacity-75 animate-ping" aria-hidden="true" />
            )}
            <span
              className="relative inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white shadow-sm"
              aria-label={`${badgeCount} pending`}
            >
              {badgeCount > 99 ? '99+' : badgeCount}
            </span>
          </span>
        )}
      </Link>
    );
  };

  const SidebarContent = () => (
    <>
      {/* Logo */}
      <div className="h-16 flex items-center justify-between px-5 shrink-0">
        <Link to="/" className="flex items-center">
          <img src="/buyntra-logo.png" alt="Buyntra" className="h-10 w-10 object-contain" />
        </Link>
        <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-secondary-400 hover:text-white transition-colors">
          <XMarkIcon className="h-6 w-6" />
        </button>
      </div>

      {/* Seller badge */}
      <div className="px-5 mb-4">
        <div className="px-3 py-2 rounded-xl bg-primary-500/10 border border-primary-500/20">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 rounded-full bg-primary-400 animate-pulse" />
            <span className="text-xs font-bold text-primary-400 uppercase tracking-widest">Seller Portal</span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 space-y-4 sm:space-y-6">
        {/* Platform section */}
        <div>
          <h3 className="px-4 text-[10px] font-bold text-secondary-500 uppercase tracking-widest mb-2">Platform</h3>
          <div className="space-y-1">
            <NavLink
              href="/dashboard/my-shops"
              icon={BuildingStorefrontIcon}
              label="My Shops"
              onClick={() => setSidebarOpen(false)}
            />
            <NavLink
              href="/dashboard/my-services"
              icon={WrenchScrewdriverIcon}
              label="My Services"
              badgeCount={summary.services}
              onClick={() => setSidebarOpen(false)}
            />
            <NavLink
              href="/dashboard/my-appointments"
              icon={CalendarDaysIcon}
              label="Bookings"
              badgeCount={pendingBookings}
              onClick={() => setSidebarOpen(false)}
            />
          </div>
        </div>

        {/* Shop-specific navigation */}
        {shopNavItems.length > 0 && (
          <div>
            <div className="mb-2 flex items-center justify-between gap-2 px-4">
              <h3 className="min-w-0 truncate text-[10px] font-bold uppercase tracking-widest text-secondary-500">
                {currentShop?.name || 'Your shop'}
              </h3>
              {myShops.length > 1 && (
                <Link
                  to="/dashboard/my-shops"
                  onClick={() => setSidebarOpen(false)}
                  className="shrink-0 text-[10px] font-bold uppercase tracking-widest text-primary-400 hover:text-primary-300"
                >
                  Switch
                </Link>
              )}
            </div>
            <div className="space-y-1">
              {shopNavItems.map((item) => (
                <NavLink
                  key={item.href}
                  {...item}
                  onClick={() => setSidebarOpen(false)}
                />
              ))}
            </div>
          </div>
        )}
      </nav>

      {/* User Profile Footer */}
      <div className="p-4 border-t border-white/10 shrink-0">
        <div className="mb-3">
          <ThemeToggleButton variant="sidebar" />
        </div>
        <div className="flex items-center space-x-3 px-2 mb-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-400 to-primary-700 flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-primary-500/30">
            {user?.fullName?.charAt(0)?.toUpperCase() || 'S'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-white truncate">{user?.fullName}</p>
            <p className="text-xs text-secondary-400 truncate">{user?.email}</p>
          </div>
        </div>
        <div className="flex space-x-2">
          <Link
            to="/"
            className="flex-1 flex items-center justify-center space-x-1.5 px-3 py-2 text-xs font-semibold text-secondary-400 hover:text-white hover:bg-white/5 rounded-lg transition-all"
          >
            <GlobeAltIcon className="h-3.5 w-3.5" />
            <span>Main Site</span>
          </Link>
          <button
            onClick={handleLogout}
            className="flex-1 flex items-center justify-center space-x-1.5 px-3 py-2 text-xs font-semibold text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-all"
          >
            <ArrowRightOnRectangleIcon className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-secondary-50 flex">
      {/* Mobile sidebar backdrop */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-secondary-900 transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:w-72 flex flex-col ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <SidebarContent />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-secondary-200 flex items-center justify-between px-4 sm:px-6 lg:px-8 z-10 shrink-0 shadow-sm">
          <div className="flex min-w-0 flex-1 items-center">
            <button
              onClick={() => setSidebarOpen(true)}
              className="relative lg:hidden p-2 -ml-2 mr-2 text-secondary-500 hover:bg-secondary-100 rounded-xl transition-colors shrink-0"
            >
              <Bars3Icon className="h-6 w-6" />
              {newOrders > 0 && (
                <span className="absolute -top-0.5 -right-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                  {newOrders > 99 ? '99+' : newOrders}
                </span>
              )}
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-secondary-900 sm:text-lg">
                Shop Owner Portal
              </h1>
              <p className="text-xs text-secondary-400 -mt-0.5 hidden sm:block">
                Manage your shops, services and bookings
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center space-x-2 sm:space-x-3">
            <NotificationBell />
            <Link
              to="/dashboard/create-shop"
              className="inline-flex shrink-0 items-center space-x-1.5 px-3 py-2 sm:px-5 sm:py-2.5 bg-gradient-to-r from-primary-500 to-primary-700 rounded-xl text-white text-sm font-semibold shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 transition-all duration-300"
            >
              <PlusCircleIcon className="h-4.5 w-4.5" style={{ width: '18px', height: '18px' }} />
              <span className="hidden sm:inline">Add New Shop</span>
              <span className="sm:hidden">Add</span>
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto">
          <div className="px-4 py-5 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
            <Suspense fallback={<RouteFallback />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
};

export default ShopLayout;
