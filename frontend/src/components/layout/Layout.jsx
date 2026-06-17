import React from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import MobileHeader from './MobileHeader';
import MobileBottomNav from './MobileBottomNav';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

// Routes where the mobile bottom nav and global mobile header should be hidden
// (auth pages, checkout flow, detail pages with their own headers, etc.)
const MOBILE_HEADER_HIDDEN_PATHS = [
  '/login', '/register', '/verify-otp', '/forgot-password', '/reset-password',
  '/cart', '/checkout', '/order-confirmation', '/orders/', '/products/', '/services/', '/shops/',
  '/book/', '/payment/callback',
];

const MOBILE_BOTTOM_NAV_HIDDEN_PATHS = [
  '/login', '/register', '/verify-otp', '/forgot-password', '/reset-password',
  '/checkout', '/order-confirmation', '/payment/callback', '/book/',
];

const Layout = () => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (!loading && user && (user.role === 'admin' || user.role === 'shop_owner')) {
    const allowedSharedPaths = ['/profile', '/change-password', '/401', '/404'];
    const isAllowed = allowedSharedPaths.some(path => location.pathname.startsWith(path));

    if (!isAllowed) {
      if (user.role === 'admin') {
        return <Navigate to="/admin/dashboard" replace />;
      } else if (user.role === 'shop_owner') {
        return <Navigate to="/dashboard/my-shops" replace />;
      }
    }
  }

  const path = location.pathname;
  const hideMobileHeader = path === '/' || MOBILE_HEADER_HIDDEN_PATHS.some(p => path.startsWith(p));
  const hideMobileBottomNav = MOBILE_BOTTOM_NAV_HIDDEN_PATHS.some(p => path.startsWith(p));

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Desktop nav (hidden on mobile) */}
      {path !== '/' && (
        <div className="hidden md:block sticky top-0 z-50">
          <Navbar />
        </div>
      )}

      {/* Mobile-only global header (only on pages without their own header) */}
      {!hideMobileHeader && <MobileHeader />}

      <main className={`flex-grow ${!hideMobileBottomNav ? 'pb-20 md:pb-0' : ''}`}>
        <Outlet />
      </main>

      {/* Desktop footer */}
      <div className="hidden md:block">
        <Footer />
      </div>

      {/* Mobile bottom nav */}
      {!hideMobileBottomNav && <MobileBottomNav />}
    </div>
  );
};

export default Layout;
