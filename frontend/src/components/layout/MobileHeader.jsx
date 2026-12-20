import React, { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  MagnifyingGlassIcon,
  MapPinIcon,
  ChevronDownIcon,
  HeartIcon,
  ScissorsIcon,
} from '@heroicons/react/24/outline';
import { useLocation } from '../../context/LocationContext';
import { useAuth } from '../../context/AuthContext';
import { useWishlist } from '../../hooks/useWishlist';
import RadiusDropdown from '../location/RadiusDropdown';
import LocationPickerModal from '../location/LocationPickerModal';
import SearchAutocomplete from '../search/SearchAutocomplete';

const MobileHeader = () => {
  const { isAuthenticated, isCustomer } = useAuth();
  const { location, loading: locationLoading } = useLocation();
  const { count: wishlistCount } = useWishlist();
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const closeLocationPicker = useCallback(() => setLocationPickerOpen(false), []);

  const showCustomerActions = !isAuthenticated || isCustomer;

  const locationLabel = location?.address
    ? location.address.split(',')[0].slice(0, 20)
    : locationLoading ? 'Detecting…' : location?.lat ? 'Locating…' : 'Set location';

  return (
    <>
      <header className="md:hidden sticky top-0 z-40 bg-white border-b border-secondary-200/80 shadow-xs">
        <div className="px-3 pt-2.5 pb-2.5 space-y-2">
          {/* Row 1: logo · location · radius · wishlist/services */}
          <div className="flex items-center gap-2">
            <Link to="/" className="flex items-center gap-1.5 shrink-0">
              <img src="/buyntra-logo-96.webp" alt="" width="28" height="28" className="h-7 w-7 object-contain" />
              <span className="text-base font-extrabold text-secondary-900 tracking-tight whitespace-nowrap">
                Buy<span className="text-primary-600">ntra</span>
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setLocationPickerOpen(true)}
              className="flex items-center gap-1 min-w-0 flex-1 text-secondary-800 font-semibold"
              aria-label="Change location"
            >
              <MapPinIcon className={`h-4 w-4 shrink-0 ${location ? 'text-primary-600' : 'text-secondary-400'}`} />
              <span className="truncate text-xs font-bold">{locationLabel}</span>
              <ChevronDownIcon className="h-3.5 w-3.5 text-secondary-400 shrink-0" />
            </button>

            <RadiusDropdown compact />

            {showCustomerActions && (
              <Link
                to="/favorites"
                className="relative shrink-0 p-1.5 rounded-full text-secondary-600 hover:text-rose-500 hover:bg-rose-50 transition-colors"
                aria-label="Saved items and favorite shops"
              >
                <HeartIcon className="h-5 w-5" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-0.5 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {wishlistCount > 9 ? '9+' : wishlistCount}
                  </span>
                )}
              </Link>
            )}

            <Link
              to="/services"
              className="flex items-center gap-1 shrink-0 bg-primary-50 border border-primary-200 text-primary-700 rounded-full px-2.5 py-1 text-[11px] font-bold hover:bg-primary-100 transition-colors"
            >
              <ScissorsIcon className="h-3.5 w-3.5" />
              Services
            </Link>
          </div>

          {/* Row 2: Full-width search trigger opening predictive overlay */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="w-full flex items-center gap-2.5 rounded-xl bg-secondary-100/90 border border-secondary-200 px-3.5 py-2.5 text-left text-sm text-secondary-500 active:bg-secondary-200/70 transition-colors"
          >
            <MagnifyingGlassIcon className="h-4.5 w-4.5 text-secondary-500 shrink-0" />
            <span className="truncate flex-1">Search products, shops, services…</span>
          </button>
        </div>
      </header>

      {searchOpen && (
        <SearchAutocomplete
          variant="mobile-overlay"
          autoFocus
          onClose={() => setSearchOpen(false)}
        />
      )}

      <LocationPickerModal open={locationPickerOpen} onClose={closeLocationPicker} />
    </>
  );
};

export default MobileHeader;
