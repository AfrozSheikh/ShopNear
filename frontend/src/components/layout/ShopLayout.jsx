import React, { useState } from 'react';
import { Link, useLocation, useNavigate, Outlet, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HomeIcon,
  BuildingStorefrontIcon,
  ShoppingBagIcon,
  CubeIcon,
  ClipboardDocumentListIcon,
  BellIcon,
  ArrowRightOnRectangleIcon,
  Bars3Icon,
  XMarkIcon,
  ChevronDownIcon,
  CalendarDaysIcon,
  WrenchScrewdriverIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';

const ShopLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Shop Owner Navigation
  const navigation = [
    { name: 'My Shops', href: '/dashboard/my-shops', icon: BuildingStorefrontIcon },
    { name: 'Create Shop', href: '/dashboard/create-shop', icon: HomeIcon, hidden: true }, // Add hidden true logic or distinct button later
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname.startsWith(path);

  return (
    <div className="min-h-screen bg-secondary-50 flex">
      {/* Mobile sidebar backdrop */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-secondary-900/80 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-secondary-200 transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:w-72 flex flex-col ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-6 border-b border-secondary-100 shrink-0">
          <Link to="/" className="flex items-center space-x-2 group">
             <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center shadow-lg shadow-primary-500/30">
               <ShoppingBagIcon className="h-5 w-5 text-white" />
             </div>
             <span className="text-xl font-extrabold tracking-tight">
               <span className="gradient-text">Shop</span>
               <span className="text-secondary-800">Near</span>
             </span>
             <span className="text-xs font-bold bg-purple-100 text-purple-800 px-2 py-0.5 rounded-md ml-1">SELLER</span>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-secondary-500 hover:text-secondary-700">
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-6 px-4 space-y-6">

          {/* Main Navigation */}
          <div>
            <h3 className="px-3 text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-2">Platform</h3>
            <div className="space-y-1">
              <Link
                to="/dashboard/my-shops"
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                  location.pathname === '/dashboard/my-shops'
                    ? 'bg-primary-50 text-primary-700 font-semibold'
                    : 'text-secondary-600 hover:bg-secondary-50 hover:text-secondary-900 font-medium'
                }`}
              >
                <BuildingStorefrontIcon className={`h-5 w-5 transition-colors duration-200 ${
                    location.pathname === '/dashboard/my-shops' ? 'text-primary-600' : 'text-secondary-400 group-hover:text-secondary-600'
                  }`} />
                <span>My Shops</span>
              </Link>
            </div>
          </div>

          {/* Shop-specific navigation — shown when inside a shop route */}
          {(() => {
            const shopMatch = location.pathname.match(/\/dashboard\/shop\/([^/]+)/);
            if (!shopMatch) return null;
            const shopId = shopMatch[1];
            const shopNavItems = [
              { href: `/dashboard/shop/${shopId}/products`, icon: CubeIcon, label: 'Products' },
              { href: `/dashboard/shop/${shopId}/inventory`, icon: ClipboardDocumentListIcon, label: 'Inventory' },
              { href: `/dashboard/shop/${shopId}/orders`, icon: ShoppingBagIcon, label: 'Orders' },
              { href: `/dashboard/shop/${shopId}/services`, icon: WrenchScrewdriverIcon, label: 'Services' },
              { href: `/dashboard/shop/${shopId}/appointments`, icon: CalendarDaysIcon, label: 'Appointments' },
            ];
            return (
              <div>
                <h3 className="px-3 text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-2">This Shop</h3>
                <div className="space-y-1">
                  {shopNavItems.map(({ href, icon: Icon, label }) => {
                    const active = location.pathname.startsWith(href);
                    return (
                      <Link
                        key={href}
                        to={href}
                        className={`flex items-center space-x-3 px-4 py-2.5 rounded-xl transition-all duration-200 group ${
                          active ? 'bg-primary-50 text-primary-700 font-semibold' : 'text-secondary-600 hover:bg-secondary-50 hover:text-secondary-900 font-medium'
                        }`}
                      >
                        <Icon className={`h-5 w-5 ${active ? 'text-primary-600' : 'text-secondary-400 group-hover:text-secondary-600'}`} />
                        <span>{label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })()}

        </div>

        <div className="p-4 border-t border-secondary-100 bg-secondary-50/50 shrink-0">
          <div className="flex items-center space-x-3 mb-4 px-2">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center text-white font-bold shadow-md">
               {user?.fullName?.charAt(0)?.toUpperCase() || 'S'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-secondary-900 truncate">{user?.fullName}</p>
              <p className="text-xs text-secondary-500 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center justify-center w-full space-x-2 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 rounded-xl transition-colors duration-200"
          >
            <ArrowRightOnRectangleIcon className="h-5 w-5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-secondary-200 flex items-center justify-between px-4 sm:px-6 lg:px-8 z-10 shrink-0 shadow-sm shadow-secondary-100/50">
          <div className="flex items-center">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 mr-2 text-secondary-500 hover:bg-secondary-100 rounded-lg transition-colors"
            >
              <Bars3Icon className="h-6 w-6" />
            </button>
            <h1 className="text-lg font-semibold text-secondary-900">
               Shop Owner Portal
            </h1>
          </div>
          
          <div className="flex items-center space-x-4">
            <Link to="/dashboard/create-shop" className="hidden sm:inline-flex items-center px-4 py-2 bg-gradient-to-r from-primary-500 to-purple-600 rounded-lg text-white text-sm font-medium shadow-sm hover:shadow-md transition-shadow">
               Add New Shop
            </Link>
            <Link to="/" className="text-sm font-medium text-secondary-500 hover:text-primary-600 transition-colors hidden sm:block">
               View Main Site &rarr;
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto">
          <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default ShopLayout;
