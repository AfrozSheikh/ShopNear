import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  ShoppingCartIcon,
  UserCircleIcon,
  Bars3Icon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useLocation } from '../../context/LocationContext';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { user, isAuthenticated, logout } = useAuth();
  const { getCartCount } = useCart();
  const { location, getCurrentLocation, loading: locationLoading } = useLocation();
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
      setIsOpen(false);
    }
  };

  const handleLocationClick = () => {
    if (!location) {
      getCurrentLocation();
    }
  };

  return (
    <nav className="bg-white shadow-sm sticky top-0 z-50">
      <div className="container-custom">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <span className="text-2xl font-bold text-primary-600">ShopNear</span>
          </Link>

          {/* Location */}
          <button
            onClick={handleLocationClick}
            className="hidden md:flex items-center space-x-2 text-sm text-secondary-600 hover:text-primary-600"
            disabled={locationLoading}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span>
              {locationLoading ? 'Detecting...' : location ? 'Location set' : 'Set location'}
            </span>
          </button>

          {/* Search - Desktop */}
          <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-lg mx-8">
            <div className="relative w-full">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for products or shops..."
                className="w-full px-4 py-2 pl-10 pr-4 border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
              <MagnifyingGlassIcon className="absolute left-3 top-2.5 h-5 w-5 text-secondary-400" />
            </div>
          </form>

          {/* Right menu - Desktop */}
          <div className="hidden md:flex items-center space-x-4">
            {isAuthenticated ? (
              <>
                <Link
                  to="/cart"
                  className="relative p-2 text-secondary-600 hover:text-primary-600"
                >
                  <ShoppingCartIcon className="h-6 w-6" />
                  {getCartCount() > 0 && (
                    <span className="absolute -top-1 -right-1 bg-primary-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {getCartCount()}
                    </span>
                  )}
                </Link>

                <div className="relative group">
                  <button className="flex items-center space-x-2 p-2 text-secondary-600 hover:text-primary-600">
                    <UserCircleIcon className="h-6 w-6" />
                    <span className="text-sm font-medium">{user?.fullName?.split(' ')[0]}</span>
                  </button>

                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-2 hidden group-hover:block">
                    <Link to="/profile" className="block px-4 py-2 text-sm text-secondary-700 hover:bg-secondary-100">
                      Profile
                    </Link>
                    {user?.role === 'shop_owner' && (
                      <Link to="/my-shops" className="block px-4 py-2 text-sm text-secondary-700 hover:bg-secondary-100">
                        My Shops
                      </Link>
                    )}
                    {user?.role === 'admin' && (
                      <Link to="/admin/dashboard" className="block px-4 py-2 text-sm text-secondary-700 hover:bg-secondary-100">
                        Admin Dashboard
                      </Link>
                    )}
                    <Link to="/orders" className="block px-4 py-2 text-sm text-secondary-700 hover:bg-secondary-100">
                      My Orders
                    </Link>
                    <hr className="my-2" />
                    <button
                      onClick={logout}
                      className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-secondary-100"
                    >
                      Logout
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary text-sm px-4 py-2">
                  Login
                </Link>
                <Link to="/register" className="btn-primary text-sm px-4 py-2">
                  Register
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="md:hidden p-2 rounded-md text-secondary-400 hover:text-secondary-500 hover:bg-secondary-100"
          >
            {isOpen ? <XMarkIcon className="h-6 w-6" /> : <Bars3Icon className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden pb-4"
            >
              {/* Mobile search */}
              <form onSubmit={handleSearch} className="mt-4">
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search..."
                    className="w-full px-4 py-2 pl-10 border border-secondary-300 rounded-lg"
                  />
                  <MagnifyingGlassIcon className="absolute left-3 top-2.5 h-5 w-5 text-secondary-400" />
                </div>
              </form>

              {/* Mobile location */}
              <button
                onClick={handleLocationClick}
                className="flex items-center space-x-2 mt-4 text-sm text-secondary-600"
                disabled={locationLoading}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                </svg>
                <span>
                  {locationLoading ? 'Detecting...' : location ? 'Location set' : 'Set location'}
                </span>
              </button>

              {/* Mobile menu items */}
              <div className="mt-4 space-y-2">
                {isAuthenticated ? (
                  <>
                    <Link
                      to="/cart"
                      className="flex items-center justify-between w-full px-4 py-2 text-secondary-700 hover:bg-secondary-100 rounded-lg"
                      onClick={() => setIsOpen(false)}
                    >
                      <span>Cart</span>
                      {getCartCount() > 0 && (
                        <span className="bg-primary-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                          {getCartCount()}
                        </span>
                      )}
                    </Link>
                    <Link
                      to="/profile"
                      className="block w-full px-4 py-2 text-secondary-700 hover:bg-secondary-100 rounded-lg"
                      onClick={() => setIsOpen(false)}
                    >
                      Profile
                    </Link>
                    {user?.role === 'shop_owner' && (
                      <Link
                        to="/my-shops"
                        className="block w-full px-4 py-2 text-secondary-700 hover:bg-secondary-100 rounded-lg"
                        onClick={() => setIsOpen(false)}
                      >
                        My Shops
                      </Link>
                    )}
                    {user?.role === 'admin' && (
                      <Link
                        to="/admin/dashboard"
                        className="block w-full px-4 py-2 text-secondary-700 hover:bg-secondary-100 rounded-lg"
                        onClick={() => setIsOpen(false)}
                      >
                        Admin Dashboard
                      </Link>
                    )}
                    <Link
                      to="/orders"
                      className="block w-full px-4 py-2 text-secondary-700 hover:bg-secondary-100 rounded-lg"
                      onClick={() => setIsOpen(false)}
                    >
                      My Orders
                    </Link>
                    <button
                      onClick={() => {
                        logout();
                        setIsOpen(false);
                      }}
                      className="block w-full text-left px-4 py-2 text-red-600 hover:bg-secondary-100 rounded-lg"
                    >
                      Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      className="block w-full px-4 py-2 text-secondary-700 hover:bg-secondary-100 rounded-lg"
                      onClick={() => setIsOpen(false)}
                    >
                      Login
                    </Link>
                    <Link
                      to="/register"
                      className="block w-full px-4 py-2 text-secondary-700 hover:bg-secondary-100 rounded-lg"
                      onClick={() => setIsOpen(false)}
                    >
                      Register
                    </Link>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </nav>
  );
};

export default Navbar;