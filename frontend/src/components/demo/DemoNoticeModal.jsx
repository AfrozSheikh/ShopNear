import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPinIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { DEMO_NOTICE, onDemoNotice } from '../../demo/demoNotice';

/**
 * Shown when someone tries to order or book a sample listing. Mounted once in
 * App; opened from anywhere with showDemoNotice().
 */
const DemoNoticeModal = () => {
  const [open, setOpen] = useState(false);
  const closeRef = useRef(null);

  useEffect(() => onDemoNotice(() => setOpen(true)), []);

  useEffect(() => {
    if (!open) return undefined;
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;
  const close = () => setOpen(false);

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={close} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-notice-title"
        className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden"
      >
        <button
          onClick={close}
          className="absolute top-3 right-3 p-2 rounded-full text-secondary-400 hover:bg-secondary-100 hover:text-secondary-700"
          aria-label="Close"
        >
          <XMarkIcon className="h-5 w-5" />
        </button>

        <div className="bg-gradient-to-br from-primary-500 to-primary-700 px-6 pt-8 pb-6 text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center mb-3">
            <MapPinIcon className="h-7 w-7 text-white" />
          </div>
          <h2 id="demo-notice-title" className="text-xl font-extrabold text-white">
            {DEMO_NOTICE.title}
          </h2>
        </div>

        <div className="px-6 py-5 text-center">
          <p className="text-secondary-600 text-sm leading-relaxed">{DEMO_NOTICE.message}</p>
          <p className="mt-3 font-bold text-secondary-900">{DEMO_NOTICE.signOff} 🛍️</p>

          <div className="mt-6 flex flex-col gap-2">
            <button
              ref={closeRef}
              onClick={close}
              className="w-full py-3 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-sm transition-colors"
            >
              Got it, I&apos;ll keep in touch
            </button>
            <Link
              to="/sell"
              onClick={close}
              className="w-full py-2.5 rounded-xl text-primary-700 hover:bg-primary-50 font-semibold text-sm transition-colors"
            >
              Own a shop here? Sell on Buyntra
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DemoNoticeModal;
