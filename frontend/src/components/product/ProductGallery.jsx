import React, { useState, useRef } from 'react';
import { Dialog, DialogPanel } from '@headlessui/react';
import { XMarkIcon, MagnifyingGlassPlusIcon, ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import SmartImage from '../ui/SmartImage';
import { PLACEHOLDERS, resolveImageUrl } from '../../utils/imageUrl';

/**
 * Amazon/Flipkart-style product gallery:
 * - Desktop: vertical thumbnail rail + square canvas with smooth cursor-tracked hover zoom + lightbox
 * - Mobile: swipeable horizontal snap carousel + pagination dots + tap-to-zoom lightbox
 */
const ProductGallery = ({ images = [], productName = '', discountPct = 0, isInStock = true }) => {
  const safeImages = images.length > 0 ? images : [{ url: null }];
  const [selected, setSelected] = useState(0);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [zooming, setZooming] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const scrollerRef = useRef(null);

  const currentUrl = resolveImageUrl(safeImages[selected]?.url, PLACEHOLDERS.product);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
  };

  const handleMobileScroll = (e) => {
    const el = e.currentTarget;
    if (!el.clientWidth) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== selected && idx >= 0 && idx < safeImages.length) {
      setSelected(idx);
    }
  };

  const jumpTo = (idx) => {
    setSelected(idx);
    if (scrollerRef.current) {
      scrollerRef.current.scrollTo({ left: idx * scrollerRef.current.clientWidth, behavior: 'smooth' });
    }
  };

  return (
    <div className="w-full">
      {/* Desktop: vertical thumbnail rail + hover-zoom stage */}
      <div className="hidden md:flex gap-3">
        {safeImages.length > 1 && (
          <div className="flex flex-col gap-2 w-16 shrink-0 max-h-[440px] overflow-y-auto scrollbar-hide">
            {safeImages.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelected(idx)}
                onMouseEnter={() => setSelected(idx)}
                aria-label={`View image ${idx + 1}`}
                className={`w-16 h-16 rounded-xl overflow-hidden border-2 bg-white shrink-0 transition-all ${
                  selected === idx
                    ? 'border-primary-600 ring-2 ring-primary-500/20'
                    : 'border-secondary-200 hover:border-secondary-400'
                }`}
              >
                <SmartImage
                  src={resolveImageUrl(img.url, PLACEHOLDERS.product)}
                  alt={`${productName} thumbnail ${idx + 1}`}
                  fallback={PLACEHOLDERS.product}
                  backdrop={false}
                  background="bg-white"
                  className="w-full h-full"
                />
              </button>
            ))}
          </div>
        )}

        <div
          className="relative flex-1 aspect-square max-h-[480px] rounded-2xl overflow-hidden bg-white border border-secondary-200/80 shadow-xs cursor-zoom-in group"
          onMouseEnter={() => setZooming(true)}
          onMouseLeave={() => setZooming(false)}
          onMouseMove={handleMouseMove}
          onClick={() => setLightboxOpen(true)}
        >
          <img
            src={currentUrl}
            alt={productName}
            onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = PLACEHOLDERS.product; }}
            className="w-full h-full object-contain p-4 transition-transform duration-150 ease-out"
            style={
              zooming
                ? { transform: 'scale(1.85)', transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%` }
                : { transform: 'scale(1)' }
            }
          />

          {discountPct > 0 && (
            <span className="absolute top-3 left-3 bg-red-600 text-white text-xs font-extrabold px-2.5 py-1 rounded-lg shadow-sm price-tabular">
              {discountPct}% OFF
            </span>
          )}

          <span className="absolute bottom-3 right-3 bg-white/90 border border-secondary-200 rounded-full px-2.5 py-1 text-[11px] font-semibold text-secondary-700 inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shadow-xs">
            <MagnifyingGlassPlusIcon className="h-3.5 w-3.5" />
            Click to expand
          </span>

          {!isInStock && (
            <div className="absolute inset-0 bg-white/65 flex items-center justify-center">
              <span className="bg-secondary-900 text-white font-bold text-sm px-5 py-2.5 rounded-xl shadow-lg">
                Out of Stock
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Mobile: snap carousel */}
      <div className="md:hidden relative bg-white">
        <div
          ref={scrollerRef}
          onScroll={handleMobileScroll}
          className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide"
        >
          {safeImages.map((img, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => { setSelected(idx); setLightboxOpen(true); }}
              className="w-full shrink-0 snap-center h-80 flex items-center justify-center bg-white relative"
            >
              <SmartImage
                src={resolveImageUrl(img.url, PLACEHOLDERS.product)}
                alt={`${productName} ${idx + 1}`}
                fallback={PLACEHOLDERS.product}
                background="bg-white"
                className="w-full h-full"
              />
            </button>
          ))}
        </div>

        {discountPct > 0 && (
          <span className="absolute top-3 left-3 bg-red-600 text-white text-xs font-extrabold px-2.5 py-1 rounded-lg shadow-xs price-tabular">
            {discountPct}% OFF
          </span>
        )}
        {!isInStock && (
          <div className="absolute inset-0 bg-white/60 flex items-center justify-center pointer-events-none">
            <span className="bg-secondary-900 text-white font-bold text-sm px-4 py-2 rounded-xl">Out of Stock</span>
          </div>
        )}
        {safeImages.length > 1 && (
          <div className="flex items-center justify-center gap-1.5 py-2.5 bg-white border-t border-secondary-100">
            {safeImages.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() => jumpTo(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  selected === idx ? 'w-5 bg-primary-600' : 'w-1.5 bg-secondary-300'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox */}
      <Dialog open={lightboxOpen} onClose={() => setLightboxOpen(false)} className="relative z-[90]">
        <div className="fixed inset-0 bg-black/90" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <DialogPanel className="relative max-w-4xl w-full flex flex-col items-center gap-4">
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close image preview"
              className="self-end p-2 rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <XMarkIcon className="h-6 w-6" />
            </button>
            <div className="relative w-full flex items-center justify-center">
              {safeImages.length > 1 && (
                <button
                  type="button"
                  onClick={() => setSelected((prev) => (prev - 1 + safeImages.length) % safeImages.length)}
                  aria-label="Previous image"
                  className="absolute left-0 p-2.5 rounded-full bg-white/15 text-white hover:bg-white/25"
                >
                  <ChevronLeftIcon className="h-6 w-6" />
                </button>
              )}
              <img
                src={currentUrl}
                alt={productName}
                className="max-h-[75vh] max-w-full object-contain rounded-xl bg-white p-2"
              />
              {safeImages.length > 1 && (
                <button
                  type="button"
                  onClick={() => setSelected((prev) => (prev + 1) % safeImages.length)}
                  aria-label="Next image"
                  className="absolute right-0 p-2.5 rounded-full bg-white/15 text-white hover:bg-white/25"
                >
                  <ChevronRightIcon className="h-6 w-6" />
                </button>
              )}
            </div>
            {safeImages.length > 1 && (
              <p className="text-xs font-semibold text-white/80 price-tabular">
                {selected + 1} / {safeImages.length}
              </p>
            )}
          </DialogPanel>
        </div>
      </Dialog>
    </div>
  );
};

export default ProductGallery;
