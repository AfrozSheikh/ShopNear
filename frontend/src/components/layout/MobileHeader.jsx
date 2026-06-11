import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation as useRouterLocation } from 'react-router-dom';
import {
  ShoppingCartIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
  ChevronDownIcon,
  MicrophoneIcon,
} from '@heroicons/react/24/outline';
import { useLocation } from '../../context/LocationContext';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

const MobileHeader = () => {
  const navigate = useNavigate();
  const routerLocation = useRouterLocation();
  const { user } = useAuth();
  const { location, getCurrentLocation, loading: locationLoading } = useLocation();
  const { getCartCount } = useCart();
  const cartCount = getCartCount();
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => { setSearchQuery(''); }, [routerLocation.pathname]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
    } else {
      navigate('/search');
    }
  };

  const locationLabel = location?.address
    ? location.address.length > 28 ? location.address.slice(0, 28) + '…' : location.address
    : locationLoading ? 'Detecting…' : 'Set your location';

  return (
    <div className="md:hidden sticky top-0 z-40 bg-white border-b border-secondary-100">
      <div className="px-4 pt-3 pb-2">
        <div className="flex items-center justify-between mb-2">
          <Link to="/" className="flex items-center gap-2">
            <div className="rounded-xl overflow-hidden">
              <img src="/shopnear-logo.png" alt="ShopNear" className="h-8 w-8 object-cover" />
            </div>
            <span className="text-lg font-extrabold text-secondary-900 tracking-tight">
              Shop<span className="text-primary-500">Near</span>
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate(user ? '/cart' : '/login')}
              className="relative p-2 rounded-full text-secondary-700 hover:bg-secondary-50"
              aria-label="Cart"
            >
              <ShoppingCartIcon className="h-6 w-6" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-primary-500 text-white text-[10px] font-bold rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        <button
          onClick={getCurrentLocation}
          disabled={locationLoading}
          className="flex items-center gap-1.5 text-sm text-secondary-700 font-medium"
        >
          <MapPinIcon className={`h-4 w-4 ${location ? 'text-primary-500' : 'text-secondary-400'}`} />
          <span className="truncate max-w-[220px]">{locationLabel}</span>
          <ChevronDownIcon className="h-3.5 w-3.5 text-secondary-500" />
        </button>

        <form onSubmit={handleSearch} className="mt-3">
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-secondary-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for products near you..."
              className="w-full bg-secondary-100 rounded-full pl-11 pr-12 py-3 text-sm placeholder:text-secondary-400 focus:outline-none focus:ring-2 focus:ring-primary-200 focus:bg-white border border-transparent focus:border-primary-300"
            />
            <button type="button" className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full hover:bg-secondary-200">
              <MicrophoneIcon className="h-5 w-5 text-secondary-500" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MobileHeader;
