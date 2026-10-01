// @ts-nocheck
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldExclamationIcon, HomeIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';

const Unauthorized = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-orange-50 flex items-center justify-center px-4">
      <div className="max-w-lg w-full text-center">
        {/* Animated Shield Icon */}
        <motion.div
          initial={{ opacity: 0, scale: 0.5, rotate: -10 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          className="relative mb-5 sm:mb-8 inline-block"
        >
          <div className="w-32 h-32 rounded-2xl bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center shadow-2xl shadow-red-500/30 mx-auto">
            <ShieldExclamationIcon className="h-16 w-16 text-white" />
          </div>
          {/* Pulse ring */}
          <motion.div
            animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 rounded-2xl border-2 border-red-300"
          />
        </motion.div>

        {/* Content */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.6 }}
        >
          <h1 className="text-4xl md:text-5xl font-black text-secondary-900 mb-3">
            Access Denied
          </h1>
          <p className="text-lg text-secondary-500 mb-10 max-w-md mx-auto leading-relaxed">
            You don't have permission to access this page. Contact your administrator if you believe this is a mistake.
          </p>
        </motion.div>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          <button
            onClick={() => navigate(-1)}
            className="flex items-center space-x-2 px-8 py-3.5 bg-white text-secondary-700 rounded-xl font-semibold border-2 border-secondary-200 hover:border-red-300 hover:text-red-600 hover:bg-red-50 transition-all duration-300"
          >
            <ArrowLeftIcon className="h-5 w-5" />
            <span>Go Back</span>
          </button>
          <Link
            to="/"
            className="flex items-center space-x-2 px-8 py-3.5 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-xl font-semibold shadow-lg shadow-red-500/30 hover:shadow-red-500/50 hover:scale-[1.03] transition-all duration-300"
          >
            <HomeIcon className="h-5 w-5" />
            <span>Go Home</span>
          </Link>
        </motion.div>
      </div>
    </div>
  );
};

export default Unauthorized;

