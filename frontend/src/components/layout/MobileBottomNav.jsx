import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  HomeIcon,
  MagnifyingGlassIcon,
  ClipboardDocumentListIcon,
  ShoppingCartIcon,
  UserIcon,
} from '@heroicons/react/24/outline';
import {
  HomeIcon as HomeSolid,
  MagnifyingGlassIcon as SearchSolid,
  ClipboardDocumentListIcon as OrdersSolid,
  ShoppingCartIcon as CartSolid,
  UserIcon as UserSolid,
} from '@heroicons/react/24/solid';
import { useCart } from '../../context/CartContext';

const items = [
  { to: '/', label: 'Home', Icon: HomeIcon, ActiveIcon: HomeSolid, match: (p) => p === '/' },
  { to: '/search', label: 'Search', Icon: MagnifyingGlassIcon, ActiveIcon: SearchSolid, match: (p) => p.startsWith('/search') },
  { to: '/orders', label: 'Orders', Icon: ClipboardDocumentListIcon, ActiveIcon: OrdersSolid, match: (p) => p.startsWith('/orders') || p.startsWith('/my-bookings') },
  { to: '/cart', label: 'Cart', Icon: ShoppingCartIcon, ActiveIcon: CartSolid, match: (p) => p.startsWith('/cart'), isCart: true },
  { to: '/profile', label: 'Profile', Icon: UserIcon, ActiveIcon: UserSolid, match: (p) => p.startsWith('/profile') || p.startsWith('/favorites') || p.startsWith('/credit-accounts') },
];

const MobileBottomNav = () => {
  const { pathname } = useLocation();
  const { getCartCount } = useCart();
  const cartCount = getCartCount();

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-secondary-100 shadow-[0_-4px_20px_-4px_rgba(0,0,0,0.06)]">
      <ul className="flex items-center justify-around px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {items.map((item) => {
          const active = item.match(pathname);
          const Glyph = active ? item.ActiveIcon : item.Icon;
          return (
            <li key={item.to} className="flex-1">
              <Link
                to={item.to}
                className="flex flex-col items-center justify-center gap-0.5 py-1 group"
              >
                <span className="relative">
                  <Glyph className={`h-6 w-6 transition-colors ${active ? 'text-primary-500' : 'text-secondary-400 group-hover:text-secondary-600'}`} />
                  {item.isCart && cartCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 bg-primary-500 text-white text-[10px] font-extrabold rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center shadow-sm">
                      {cartCount}
                    </span>
                  )}
                </span>
                <span className={`text-[10px] font-semibold ${active ? 'text-primary-500' : 'text-secondary-500'}`}>
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export default MobileBottomNav;
