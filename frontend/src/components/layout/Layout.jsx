import React, { Suspense } from 'react';
import Navbar from './Navbar';
import RouteFallback from './RouteFallback';
import Footer from './Footer';
import MobileHeader from './MobileHeader';
import MobileBottomNav from './MobileBottomNav';
import MobileFooter from './MobileFooter';
import MobileCartBar from '../cart/MobileCartBar';
import CompareTray from '../compare/CompareTray';
import { Outlet, useLocation } from 'react-router-dom';

// Routes where the mobile bottom nav and global mobile header should be hidden
// (auth pages, checkout flow, detail pages with their own headers, etc.)
const MOBILE_HEADER_HIDDEN_PATHS = [
  '/login', '/register', '/verify-otp', '/forgot-password', '/reset-password',
  '/cart', '/checkout', '/order-confirmation', '/orders/', '/products/', '/services/', '/shops/',
  '/book/', '/payment/callback',
];

const MOBILE_BOTTOM_NAV_HIDDEN_PATHS = [
  '/login', '/register', '/verify-otp', '/forgot-password', '/reset-password',
  '/checkout', '/order-confirmation', '/payment/callback', '/book/', '/products/', '/cart',
];

const Layout = () => {
  const location = useLocation();

  const path = location.pathname;
  const hideMobileHeader = MOBILE_HEADER_HIDDEN_PATHS.some(p => path.startsWith(p));
  const hideMobileBottomNav = MOBILE_BOTTOM_NAV_HIDDEN_PATHS.some(p => path.startsWith(p));
  // Pages with their own mobile chrome (detail pages, checkout, auth) skip the
  // mobile footer too; elsewhere it takes over the space kept for the bottom nav.
  const showMobileFooter = !hideMobileHeader;
  const mobileNavPadding = !hideMobileBottomNav ? 'pb-20 md:pb-0' : '';

  return (
    <div className="min-h-screen flex flex-col bg-white print-shell">
      {/* Desktop nav (hidden on mobile) */}
      <div className="hidden md:block sticky top-0 z-50">
        <Navbar />
      </div>

      {/* Mobile-only global header (only on pages without their own header) */}
      {!hideMobileHeader && <MobileHeader />}

      <main className={`flex-grow ${showMobileFooter ? '' : mobileNavPadding}`}>
        {/* Pages load on demand; keep the header and footer on screen meanwhile. */}
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </main>

      {/* Items picked for comparison */}
      <CompareTray />

      {/* Mobile Floating Cart Bar */}
      <MobileCartBar />

      {/* Desktop footer */}
      <div className="hidden md:block">
        <Footer />
      </div>

      {/* Mobile footer */}
      {showMobileFooter && <MobileFooter className={mobileNavPadding} />}

      {/* Mobile bottom nav */}
      {!hideMobileBottomNav && <MobileBottomNav />}
    </div>
  );
};

export default Layout;
