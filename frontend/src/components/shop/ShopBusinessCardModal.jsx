import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  XMarkIcon,
  ArrowPathIcon,
  ArrowDownTrayIcon,
  ShareIcon,
  CheckIcon,
  SparklesIcon,
  PrinterIcon,
} from '@heroicons/react/24/outline';
import BusinessCard, { CARD_THEMES, downloadVCard } from './BusinessCard';

export default function ShopBusinessCardModal({ isOpen, onClose, shop }) {
  const [selectedTheme, setSelectedTheme] = useState('midnightGold');
  const [isFlipped, setIsFlipped] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const shopName = shop?.name || 'Buyntra Store';
  const shopId = shop?._id || shop?.id || '';
  const profileUrl = `${window.location.origin}/shops/${shopId}`;
  const phone = shop?.phone || shop?.contactNumber || '';

  const handleCopyLink = () => {
    navigator.clipboard.writeText(profileUrl);
    setCopied(true);
    toast.success('Digital Card Link copied to clipboard!');
    setTimeout(() => setCopied(false), 2500);
  };

  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(`Check out ${shopName}'s official Digital Business Card on Buyntra:\n${profileUrl}`);
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-md"
        />

        {/* Modal Container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden z-10 text-white"
        >
          {/* Top Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/80 bg-slate-900/50">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-slate-950 font-black">
                <SparklesIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white leading-tight">Digital Business Card</h2>
                <p className="text-xs text-slate-400">{shopName}</p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-slate-800/80 hover:bg-slate-700 flex items-center justify-center text-slate-300 hover:text-white transition-colors"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>

          {/* Body Content */}
          <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
            {/* Theme Selector Palette */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Card Theme Finish:
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {Object.values(CARD_THEMES).map((theme) => {
                  const isActive = selectedTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      onClick={() => setSelectedTheme(theme.id)}
                      className={`relative flex flex-col items-center justify-center p-2 rounded-xl border text-xs font-medium transition-all ${
                        isActive
                          ? 'border-amber-400 bg-slate-800/90 text-white shadow-lg ring-2 ring-amber-400/30'
                          : 'border-slate-800 bg-slate-950/40 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      {/* Theme Preview Dot */}
                      <span
                        className="w-5 h-5 rounded-full mb-1 border border-white/20 shadow-inner"
                        style={{ background: theme.borderBg }}
                      />
                      <span className="text-[10px] truncate max-w-full">{theme.name.split(' ')[0]}</span>

                      {isActive && (
                        <motion.span
                          layoutId="activeThemeCheck"
                          className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center text-[10px]"
                        >
                          <CheckIcon className="w-3 h-3 stroke-[3]" />
                        </motion.span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Business Card Display */}
            <div className="py-2">
              <BusinessCard
                shop={shop}
                themeKey={selectedTheme}
                isFlippedControlled={isFlipped}
                onFlip={(flipped) => setIsFlipped(flipped)}
              />
            </div>

            {/* Quick Action Toolbar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsFlipped(!isFlipped)}
                className="flex items-center justify-center space-x-1.5 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
              >
                <ArrowPathIcon className="w-4 h-4 text-amber-400" />
                <span>Flip Card</span>
              </button>

              <button
                type="button"
                onClick={() => downloadVCard(shop)}
                className="flex items-center justify-center space-x-1.5 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
              >
                <ArrowDownTrayIcon className="w-4 h-4 text-emerald-400" />
                <span>Save .vcf</span>
              </button>

              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="flex items-center justify-center space-x-1.5 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
              >
                <ShareIcon className="w-4 h-4 text-sky-400" />
                <span>WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="flex items-center justify-center space-x-1.5 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
              >
                {copied ? (
                  <CheckIcon className="w-4 h-4 text-green-400" />
                ) : (
                  <ShareIcon className="w-4 h-4 text-purple-400" />
                )}
                <span>{copied ? 'Copied!' : 'Copy Link'}</span>
              </button>
            </div>
          </div>

          {/* Footer Info */}
          <div className="px-6 py-3 bg-slate-950/60 border-t border-slate-800/80 text-center text-[11px] text-slate-400">
            Scan QR code or click <strong className="text-amber-400">Save .vcf</strong> to store full business contact directly to phone contacts.
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
