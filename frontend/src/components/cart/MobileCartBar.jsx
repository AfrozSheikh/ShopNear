import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ShoppingBagIcon, ArrowRightIcon } from '@heroicons/react/24/solid';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { formatCurrency } from '../../utils/helpers';

// Pages where MobileCartBar should NOT be shown to avoid duplication or clutter
const HIDDEN_PATHS = [
  '/cart',
  '/checkout',
  '/order-confirmation',
  '/payment/callback',
  '/products/', // ProductDetails has its own sticky action bar
  '/login',
  '/register',
];

const MobileCartBar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, isCustomer } = useAuth();
  const { cart, getCartCount } = useCart();
  const cartCount = getCartCount();

  const isHidden = HIDDEN_PATHS.some((path) => location.pathname.startsWith(path));

  if (cartCount === 0 || isHidden || (isAuthenticated && !isCustomer)) {
    return null;
  }

  const shopName = cart?.shopName;

  return (
    <div className="md:hidden fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] inset-x-3 z-40 transition-all duration-300">
      <div className="bg-secondary-900 text-white rounded-2xl p-3.5 shadow-2xl shadow-black/30 border border-secondary-800 flex items-center justify-between gap-3 backdrop-blur-md bg-opacity-95">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="relative shrink-0 p-2.5 bg-primary-500 rounded-xl text-white shadow-md shadow-primary-500/40">
            <ShoppingBagIcon className="h-5 w-5" />
            <span className="absolute -top-1 -right-1 bg-white text-primary-600 font-extrabold text-[10px] h-4 min-w-[16px] px-1 rounded-full flex items-center justify-center border border-primary-500 shadow-sm">
              {cartCount}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-xs text-secondary-300 font-medium">
                {cartCount} {cartCount === 1 ? 'Item' : 'Items'}
              </span>
              <span className="text-sm font-extrabold text-white tracking-tight">
                {formatCurrency(cart.total)}
              </span>
            </div>
            {shopName && (
              <p className="text-[11px] text-secondary-400 truncate">From {shopName}</p>
            )}
          </div>
        </div>

        <button
          onClick={() => navigate('/cart')}
          className="shrink-0 bg-primary-500 hover:bg-primary-600 active:scale-95 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition-all shadow-lg shadow-primary-500/30"
        >
          <span>Buy / Checkout</span>
          <ArrowRightIcon className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

export default MobileCartBar;
