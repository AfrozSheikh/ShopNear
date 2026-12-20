import React, { Suspense } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { LockClosedIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';
import Navbar from './Navbar';
import RouteFallback from './RouteFallback';
import Footer from './Footer';
import MobileHeader from './MobileHeader';
import MobileBottomNav from './MobileBottomNav';
import MobileFooter from './MobileFooter';
import MobileCartBar from '../cart/MobileCartBar';
import CompareTray from '../compare/CompareTray';

const MOBILE_HEADER_HIDDEN_PATHS = [
  '/login', '/register', '/verify-otp', '/forgot-password', '/reset-password',
  '/cart', '/checkout', '/order-confirmation', '/orders/', '/products/', '/services/', '/shops/',
  '/book/', '/payment/callback',
];

const MOBILE_BOTTOM_NAV_HIDDEN_PATHS = [
  '/login', '/register', '/verify-otp', '/forgot-password', '/reset-password',
  '/checkout', '/order-confirmation', '/payment/callback', '/book/', '/products/', '/cart',
];

// Minimal distraction-free checkout chrome (Amazon/Flipkart best practice)
const CheckoutHeader = () => (
  <header className="sticky top-0 z-50 bg-white border-b border-secondary-200 shadow-xs">
    <div className="container-custom h-16 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <Link to="/cart" className="inline-flex items-center gap-1.5 text-sm font-semibold text-secondary-600 hover:text-primary-600 transition-colors">
          <ArrowLeftIcon className="h-4 w-4" />
          <span className="hidden sm:inline">Back to Cart</span>
        </Link>
        <span className="h-5 w-px bg-secondary-200" aria-hidden="true" />
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <img src="/buyntra-logo-96.webp" alt="" width="30" height="30" className="h-7 w-7 object-contain" />
          <span className="text-lg font-extrabold text-secondary-900 tracking-tight">
            Buy<span className="text-primary-600">ntra</span>
          </span>
        </Link>
      </div>
      <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full shrink-0">
        <LockClosedIcon className="h-3.5 w-3.5" />
        <span>Secure Checkout</span>
      </div>
    </div>
  </header>
);

const Layout = () => {
  const location = useLocation();
  const path = location.pathname;

  const isCheckout = path.startsWith('/checkout');
  const hideMobileHeader = MOBILE_HEADER_HIDDEN_PATHS.some((p) => path.startsWith(p));
  const hideMobileBottomNav = MOBILE_BOTTOM_NAV_HIDDEN_PATHS.some((p) => path.startsWith(p));
  const showMobileFooter = !hideMobileHeader;
  const mobileNavPadding = !hideMobileBottomNav ? 'pb-20 md:pb-0' : '';

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-canvas)] print-shell">
      {isCheckout ? (
        <CheckoutHeader />
      ) : (
        <>
          {/* Desktop nav + MegaMenu rail */}
          <div className="hidden md:block sticky top-0 z-50">
            <Navbar />
          </div>

          {/* Mobile-only global header */}
          {!hideMobileHeader && <MobileHeader />}
        </>
      )}

      <main className={`flex-grow ${showMobileFooter ? '' : mobileNavPadding}`}>
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </main>

      {/* Items picked for comparison */}
      {!isCheckout && <CompareTray />}

      {/* Mobile Floating Cart Bar */}
      <MobileCartBar />

      {/* Desktop footer */}
      {!isCheckout && (
        <div className="hidden md:block">
          <Footer />
        </div>
      )}

      {/* Mobile footer */}
      {showMobileFooter && <MobileFooter className={mobileNavPadding} />}

      {/* Mobile bottom nav */}
      {!hideMobileBottomNav && <MobileBottomNav />}
    </div>
  );
};

export default Layout;
