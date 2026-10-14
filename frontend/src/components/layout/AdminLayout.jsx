import React, { useState, Suspense } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import RouteFallback from './RouteFallback';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HomeIcon,
  UsersIcon,
  BuildingStorefrontIcon,
  ClipboardDocumentListIcon,
  ChartBarIcon,
  ArrowRightOnRectangleIcon,
  Bars3Icon,
  XMarkIcon,
  GlobeAltIcon,
  Squares2X2Icon,
  WrenchScrewdriverIcon,
  ShoppingBagIcon,
  CalendarDaysIcon,
  DocumentCheckIcon,
  ArrowTrendingUpIcon,
  PresentationChartLineIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import ThemeToggleButton from './ThemeToggleButton';

const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const navigation = [
    { name: 'Dashboard', href: '/admin/dashboard', icon: HomeIcon, color: 'from-primary-500 to-primary-700', matchPaths: ['/admin/dashboard'] },
    { name: 'All Shops', href: '/admin/shops', icon: BuildingStorefrontIcon, color: 'from-emerald-400 to-teal-500', matchPaths: ['/admin/shops'] },
    { name: 'Shop Orders', href: '/admin/orders', icon: ShoppingBagIcon, color: 'from-violet-500 to-purple-600', matchPaths: ['/admin/orders'] },
    { name: 'Service Orders', href: '/admin/service-orders', icon: CalendarDaysIcon, color: 'from-blue-500 to-indigo-600', matchPaths: ['/admin/service-orders'] },
    { name: 'Catalog', href: '/admin/catalog', icon: Squares2X2Icon, color: 'from-primary-400 to-primary-600', matchPaths: ['/admin/catalog'] },
    { name: 'Analytics', href: '/admin/analytics', icon: ChartBarIcon, color: 'from-primary-600 to-primary-800', matchPaths: ['/admin/analytics'] },
    { name: 'Users', href: '/admin/users', icon: UsersIcon, color: 'from-primary-300 to-primary-500', matchPaths: ['/admin/users'] },
    { name: 'Shop Verification', href: '/admin/shops-verification', icon: BuildingStorefrontIcon, color: 'from-emerald-500 to-teal-500', matchPaths: ['/admin/shops-verification'] },
    { name: 'Service Verification', href: '/admin/services-verification', icon: WrenchScrewdriverIcon, color: 'from-blue-500 to-indigo-500', matchPaths: ['/admin/services-verification'] },
    { name: 'Service Categories', href: '/admin/categories', icon: Squares2X2Icon, color: 'from-fuchsia-500 to-purple-500', matchPaths: ['/admin/categories'] },
    { name: 'Programmatic SEO', href: '/admin/seo', icon: GlobeAltIcon, color: 'from-emerald-500 to-sky-500', matchPaths: ['/admin/seo'] },
    { name: 'Referral Traffic', href: '/admin/referrals', icon: ArrowTrendingUpIcon, color: 'from-orange-500 to-red-500', matchPaths: ['/admin/referrals'] },
    { name: 'Research', href: '/admin/research', icon: PresentationChartLineIcon, color: 'from-indigo-500 to-blue-500', matchPaths: ['/admin/research'] },
    { name: 'AI Content', href: '/admin/ai-content', icon: SparklesIcon, color: 'from-violet-500 to-fuchsia-500', matchPaths: ['/admin/ai-content'] },
    { name: 'Content Review', href: '/admin/content', icon: DocumentCheckIcon, color: 'from-sky-500 to-cyan-500', matchPaths: ['/admin/content'] },
    { name: 'Audit Logs', href: '/admin/audit-logs', icon: ClipboardDocumentListIcon, color: 'from-amber-500 to-orange-500', matchPaths: ['/admin/audit-logs'] },
    { name: 'System Health', href: '/admin/system-health', icon: ChartBarIcon, color: 'from-rose-500 to-red-500', matchPaths: ['/admin/system-health'] },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (item) =>
    (item.matchPaths || [item.href]).some((path) =>
      location.pathname === path || location.pathname.startsWith(`${path}/`)
    );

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

      {/* Admin badge */}
      <div className="px-5 mb-4">
        <div className="px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">Admin Panel</span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 space-y-1">
        {navigation.map((item) => (
          <Link
            key={item.name}
            to={item.href}
            onClick={() => setSidebarOpen(false)}
            className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group relative ${
              isActive(item)
                ? 'bg-white/10 text-white font-semibold'
                : 'text-secondary-400 hover:bg-white/5 hover:text-white font-medium'
            }`}
          >
            {isActive(item) && (
              <motion.div
                layoutId="admin-active-indicator"
                className={`absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 rounded-r-full bg-gradient-to-b ${item.color}`}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            <div className={`p-1.5 rounded-lg transition-all duration-200 ${
              isActive(item)
                ? `bg-gradient-to-br ${item.color} shadow-lg`
                : 'bg-white/5 group-hover:bg-white/10'
            }`}>
              <item.icon className="h-4.5 w-4.5 text-white" style={{ width: '18px', height: '18px' }} />
            </div>
            <span className="text-sm">{item.name}</span>
          </Link>
        ))}
      </nav>

      {/* User Profile Footer */}
      <div className="p-4 border-t border-white/10 shrink-0">
        <div className="mb-3">
          <ThemeToggleButton variant="sidebar" />
        </div>
        <div className="flex items-center space-x-3 px-2 mb-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-amber-500/30">
            {user?.fullName?.charAt(0)?.toUpperCase() || 'A'}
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
              className="lg:hidden p-2 -ml-2 mr-2 text-secondary-500 hover:bg-secondary-100 rounded-xl transition-colors shrink-0"
            >
              <Bars3Icon className="h-6 w-6" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-secondary-900 sm:text-lg">
                {navigation.find((item) => isActive(item))?.name || 'Admin Panel'}
              </h1>
              <p className="text-xs text-secondary-400 -mt-0.5 hidden sm:block">Manage your platform</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-semibold text-emerald-700">System Online</span>
            </div>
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

export default AdminLayout;
