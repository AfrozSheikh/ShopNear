import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  HomeIcon,
  Squares2X2Icon,
  MagnifyingGlassIcon,
  ShoppingCartIcon,
  UserIcon,
  BuildingStorefrontIcon,
  Cog6ToothIcon,
} from '@heroicons/react/24/outline';
import {
  HomeIcon as HomeSolid,
  Squares2X2Icon as SquaresSolid,
  MagnifyingGlassIcon as SearchSolid,
  ShoppingCartIcon as CartSolid,
  UserIcon as UserSolid,
  BuildingStorefrontIcon as StoreSolid,
  Cog6ToothIcon as CogSolid,
} from '@heroicons/react/24/solid';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { USER_ROLES } from '../../utils/constants';
import CategoryDrawer from './CategoryDrawer';

const items = [
  { key: 'home', to: '/', label: 'Home', Icon: HomeIcon, ActiveIcon: HomeSolid, match: (p) => p === '/' },
  { key: 'categories', isAction: true, label: 'Categories', Icon: Squares2X2Icon, ActiveIcon: SquaresSolid, match: () => false },
  { key: 'search', to: '/search', label: 'Search', Icon: MagnifyingGlassIcon, ActiveIcon: SearchSolid, match: (p) => p.startsWith('/search') },
  { key: 'cart', to: '/cart', label: 'Cart', Icon: ShoppingCartIcon, ActiveIcon: CartSolid, match: (p) => p.startsWith('/cart'), isCart: true, customerOnly: true },
  { key: 'shops-dash', to: '/dashboard/my-shops', label: 'My Shops', Icon: BuildingStorefrontIcon, ActiveIcon: StoreSolid, match: (p) => p.startsWith('/dashboard'), roles: [USER_ROLES.SHOP_OWNER] },
  { key: 'admin-dash', to: '/admin/dashboard', label: 'Admin', Icon: Cog6ToothIcon, ActiveIcon: CogSolid, match: (p) => p.startsWith('/admin'), roles: [USER_ROLES.ADMIN] },
  { key: 'account', to: '/profile', label: 'Account', Icon: UserIcon, ActiveIcon: UserSolid, match: (p) => p.startsWith('/profile') || p.startsWith('/orders') || p.startsWith('/my-bookings') || p.startsWith('/favorites') || p.startsWith('/credit-accounts') },
];

const MobileBottomNav = () => {
  const { pathname } = useLocation();
  const { role } = useAuth();
  const { getCartCount } = useCart();
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const cartCount = getCartCount();

  const isCustomerOrGuest = !role || role === USER_ROLES.CUSTOMER;
  const visibleItems = items.filter((item) => {
    if (item.customerOnly) return isCustomerOrGuest;
    if (item.roles) return item.roles.includes(role);
    return true;
  });

  return (
    <>
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-secondary-200 shadow-[0_-4px_20px_-6px_rgba(15,23,42,0.08)]"
      >
        <ul className="flex items-center justify-around px-1 pt-1 pb-[max(0.45rem,env(safe-area-inset-bottom))]">
          {visibleItems.map((item) => {
            const active = item.key === 'categories' ? categoriesOpen : item.match(pathname);
            const Glyph = active ? item.ActiveIcon : item.Icon;

            const inner = (
              <>
                {active && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-primary-600" />
                )}
                <span className="relative">
                  <Glyph
                    className={`h-5.5 w-5.5 transition-colors ${
                      active ? 'text-primary-600' : 'text-secondary-500 group-hover:text-secondary-700'
                    }`}
                  />
                  {item.isCart && cartCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 bg-primary-600 text-white text-[10px] font-extrabold rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center price-tabular shadow-xs">
                      {cartCount}
                    </span>
                  )}
                </span>
                <span className={`text-[11px] font-semibold leading-tight ${active ? 'text-primary-700' : 'text-secondary-600'}`}>
                  {item.label}
                </span>
              </>
            );

            return (
              <li key={item.key} className="flex-1">
                {item.isAction ? (
                  <button
                    type="button"
                    onClick={() => setCategoriesOpen(true)}
                    className="relative w-full flex flex-col items-center justify-center gap-0.5 py-1.5 group"
                  >
                    {inner}
                  </button>
                ) : (
                  <Link
                    to={item.to}
                    className="relative flex flex-col items-center justify-center gap-0.5 py-1.5 group"
                  >
                    {inner}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <CategoryDrawer open={categoriesOpen} onClose={() => setCategoriesOpen(false)} />
    </>
  );
};

export default MobileBottomNav;
