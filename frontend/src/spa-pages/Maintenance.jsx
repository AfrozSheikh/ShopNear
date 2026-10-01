import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Helmet } from 'react-helmet-async';
import {
  ShoppingBagIcon,
  WrenchScrewdriverIcon,
  SparklesIcon,
  ArrowPathIcon,
  EnvelopeIcon,
  ShieldCheckIcon,
  BoltIcon,
} from '@heroicons/react/24/outline';

const Maintenance = () => {
  const [checking, setChecking] = useState(false);

  const handleRefresh = () => {
    setChecking(true);
    setTimeout(() => {
      window.location.reload();
    }, 600);
  };

  return (
    <>
      <Helmet>
        <title>Buyntra — Under Maintenance</title>
        <meta
          name="description"
          content="Buyntra is currently undergoing scheduled maintenance. We are working hard to enhance your experience and will be back shortly."
        />
      </Helmet>

      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-primary-950 text-white flex flex-col justify-between relative overflow-hidden selection:bg-primary-500 selection:text-white">
        {/* Ambient background glow effects */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <motion.div
            animate={{
              scale: [1, 1.2, 1],
              opacity: [0.2, 0.35, 0.2],
              x: [-20, 20, -20],
              y: [-20, 20, -20],
            }}
            transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-40 -left-40 w-96 h-96 bg-primary-600/30 rounded-full blur-3xl"
          />
          <motion.div
            animate={{
              scale: [1, 1.25, 1],
              opacity: [0.15, 0.3, 0.15],
              x: [20, -20, 20],
              y: [20, -20, 20],
            }}
            transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
            className="absolute top-1/2 -right-40 w-96 h-96 bg-amber-500/20 rounded-full blur-3xl"
          />
          <motion.div
            animate={{
              scale: [1, 1.15, 1],
              opacity: [0.15, 0.25, 0.15],
            }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
            className="absolute -bottom-32 left-1/3 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl"
          />
        </div>

        {/* Top bar with brand */}
        <header className="relative z-10 w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary-600 to-amber-500 p-0.5 shadow-lg shadow-primary-500/20">
              <div className="w-full h-full bg-slate-950/80 rounded-[10px] flex items-center justify-center">
                <ShoppingBagIcon className="w-5 h-5 text-primary-400" />
              </div>
            </div>
            <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-200 to-primary-300 bg-clip-text text-transparent">
              Buyntra
            </span>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-medium">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
            </span>
            <span>Maintenance Mode</span>
          </div>
        </header>

        {/* Main Content */}
        <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-12">
          <div className="max-w-2xl w-full text-center">
            {/* Animated Icon Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6 }}
              className="inline-flex items-center justify-center mb-8 relative"
            >
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-tr from-primary-500/20 via-amber-500/20 to-purple-500/20 p-1 border border-white/10 backdrop-blur-xl shadow-2xl shadow-primary-500/10">
                <div className="w-full h-full bg-slate-900/90 rounded-[22px] flex items-center justify-center relative overflow-hidden">
                  <motion.div
                    animate={{ rotate: [0, 15, -15, 0] }}
                    transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <WrenchScrewdriverIcon className="w-12 h-12 sm:w-14 sm:h-14 text-primary-400" />
                  </motion.div>
                  <motion.div
                    animate={{ scale: [1, 1.3, 1], opacity: [0.5, 1, 0.5] }}
                    transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute top-3 right-3"
                  >
                    <SparklesIcon className="w-5 h-5 text-amber-300" />
                  </motion.div>
                </div>
              </div>
            </motion.div>

            {/* Heading */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              <div className="inline-block mb-3 px-4 py-1 rounded-full bg-primary-500/10 border border-primary-500/30 text-primary-300 text-xs sm:text-sm font-semibold tracking-wide uppercase">
                Under Scheduled Maintenance
              </div>
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white mb-5 leading-tight">
                Buyntra Under Maintenance
              </h1>
              <p className="text-base sm:text-lg text-slate-300 max-w-xl mx-auto mb-8 leading-relaxed font-normal">
                We are currently performing important system upgrades and maintenance to improve speed, reliability, and security. We will be back online shortly!
              </p>
            </motion.div>

            {/* Feature cards highlighting updates */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-10 text-left"
            >
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 backdrop-blur-md">
                <div className="w-8 h-8 rounded-lg bg-primary-500/10 flex items-center justify-center text-primary-400 mb-2">
                  <BoltIcon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-semibold text-white mb-1">Performance</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Optimizing platform speed & real-time responsiveness.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 backdrop-blur-md">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400 mb-2">
                  <ShieldCheckIcon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-semibold text-white mb-1">System Security</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Applying latest security patches & database updates.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 backdrop-blur-md">
                <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-400 mb-2">
                  <SparklesIcon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-semibold text-white mb-1">Better Experience</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Refining features for a smoother shopping journey.
                </p>
              </div>
            </motion.div>

            {/* Call-to-action buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4"
            >
              <button
                onClick={handleRefresh}
                disabled={checking}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-primary-600 to-amber-600 hover:from-primary-500 hover:to-amber-500 text-white font-medium text-sm transition-all duration-200 shadow-lg shadow-primary-600/25 active:scale-95 disabled:opacity-75 cursor-pointer"
              >
                <ArrowPathIcon className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
                <span>{checking ? 'Checking Status...' : 'Check Status'}</span>
              </button>

              <a
                href="mailto:support@buyntra.in"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-white/10 text-slate-200 hover:text-white font-medium text-sm transition-all duration-200 backdrop-blur-md"
              >
                <EnvelopeIcon className="w-4 h-4 text-slate-400" />
                <span>Contact Support</span>
              </a>
            </motion.div>
          </div>
        </main>

        {/* Footer */}
        <footer className="relative z-10 w-full max-w-7xl mx-auto px-6 py-6 text-center text-xs text-slate-500 border-t border-white/5">
          <p>© {new Date().getFullYear()} Buyntra. All rights reserved. Thank you for your patience.</p>
        </footer>
      </div>
    </>
  );
};

export default Maintenance;
