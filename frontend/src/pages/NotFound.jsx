import React from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/seo/Seo';
import { motion } from 'framer-motion';
import { HomeIcon, ArrowLeftIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';

const NotFound = () => {
  return (
    <>
    <Seo title="Page Not Found" description="The page you are looking for does not exist or has moved." noindex />
    <div className="min-h-screen bg-gradient-to-br from-secondary-50 via-white to-primary-50 flex items-center justify-center px-4">
      <div className="max-w-lg w-full text-center">
        {/* Animated 404 Number */}
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20, duration: 0.8 }}
          className="relative mb-5 sm:mb-8"
        >
          <span className="text-[180px] md:text-[220px] font-black leading-none bg-gradient-to-br from-primary-400 via-purple-500 to-pink-500 bg-clip-text text-transparent select-none">
            404
          </span>
          {/* Floating decorative shapes */}
          <motion.div
            animate={{ y: [-8, 8, -8], rotate: [0, 10, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-8 -left-4 w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-200 to-primary-200 opacity-60 blur-sm"
          />
          <motion.div
            animate={{ y: [6, -6, 6], rotate: [0, -8, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
            className="absolute bottom-16 -right-4 w-12 h-12 rounded-full bg-gradient-to-br from-pink-200 to-primary-200 opacity-60 blur-sm"
          />
          <motion.div
            animate={{ y: [-5, 5, -5] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
            className="absolute top-20 right-8 w-8 h-8 rounded-lg bg-gradient-to-br from-amber-200 to-orange-200 opacity-50 blur-sm rotate-12"
          />
        </motion.div>

        {/* Content */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.6 }}
        >
          <h1 className="text-3xl md:text-4xl font-bold text-secondary-900 mb-3">
            Page Not Found
          </h1>
          <p className="text-secondary-500 text-lg mb-10 max-w-md mx-auto leading-relaxed">
            Oops! The page you're looking for doesn't exist or has been moved to a new location.
          </p>
        </motion.div>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          <Link
            to="/"
            className="flex items-center space-x-2 px-8 py-3.5 bg-gradient-to-r from-primary-600 to-primary-600 text-white rounded-xl font-semibold shadow-lg shadow-primary-500/30 hover:shadow-primary-500/50 hover:scale-[1.03] transition-all duration-300"
          >
            <HomeIcon className="h-5 w-5" />
            <span>Go Home</span>
          </Link>
          <button
            onClick={() => window.history.back()}
            className="flex items-center space-x-2 px-8 py-3.5 bg-white text-secondary-700 rounded-xl font-semibold border-2 border-secondary-200 hover:border-primary-300 hover:text-primary-600 hover:bg-primary-50 transition-all duration-300"
          >
            <ArrowLeftIcon className="h-5 w-5" />
            <span>Go Back</span>
          </button>
        </motion.div>

        {/* Search suggestion */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 0.5 }}
          className="mt-12"
        >
          <Link
            to="/search"
            className="inline-flex items-center space-x-2 text-sm text-secondary-400 hover:text-primary-600 transition-colors"
          >
            <MagnifyingGlassIcon className="h-4 w-4" />
            <span>Or try searching for what you need</span>
          </Link>
          <nav aria-label="Popular pages" className="mt-6">
            <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm">
              {[
                { to: '/shops', label: 'Shops near you' },
                { to: '/products', label: 'Products near you' },
                { to: '/services', label: 'Local services' },
                { to: '/faq', label: 'Help & FAQs' },
              ].map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="font-medium text-primary-600 hover:text-primary-700">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </motion.div>
      </div>
    </div>
    </>
  );
};

export default NotFound;