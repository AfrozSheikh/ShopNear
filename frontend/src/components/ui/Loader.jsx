import React from 'react';

/**
 * Spinners for waits that have no page structure to sketch: a button that is
 * submitting, a modal saving, a payment being verified. When a page or a list
 * is loading, use the skeletons in ./Skeleton instead, so the layout appears
 * at once and does not jump when the data lands.
 *
 * - Spinner        the bare ring, inherits text colour; for buttons and inline use
 * - Loader         a centred spinner with an optional label
 * - PageLoader     Loader that fills the screen (or the content area)
 * - LoadingOverlay covers its positioned parent while an action runs
 * - BrandLoader    the logo mark with a ring, for full-screen app-level waits
 */

const SPINNER_SIZES = {
  xs: 'h-3.5 w-3.5 border-2',
  sm: 'h-4 w-4 border-2',
  md: 'h-6 w-6 border-2',
  lg: 'h-8 w-8 border-[3px]',
  xl: 'h-12 w-12 border-4',
};

export const Spinner = ({ size = 'sm', className = '' }) => (
  <span
    aria-hidden="true"
    className={`inline-block shrink-0 animate-spin rounded-full border-current border-r-transparent ${SPINNER_SIZES[size] || SPINNER_SIZES.sm} ${className}`}
  />
);

export const Loader = ({ label = '', size = 'lg', className = '' }) => (
  <div
    role="status"
    aria-live="polite"
    className={`flex flex-col items-center justify-center gap-3 text-primary-600 ${className}`}
  >
    <Spinner size={size} />
    {label ? (
      <p className="text-sm font-medium text-secondary-500">{label}</p>
    ) : (
      <span className="sr-only">Loading</span>
    )}
  </div>
);

export const PageLoader = ({ label = '', fullScreen = false }) => (
  <Loader
    label={label}
    size="xl"
    className={fullScreen ? 'min-h-screen' : 'min-h-[60vh]'}
  />
);

export const LoadingOverlay = ({ show = true, label = '' }) => {
  if (!show) return null;
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center rounded-[inherit] bg-white/70 backdrop-blur-[1px]">
      <Loader label={label} />
    </div>
  );
};

export const BrandLoader = ({ label = '' }) => (
  <div
    role="status"
    aria-live="polite"
    className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white"
  >
    <div className="relative h-16 w-16">
      <span className="absolute inset-0 animate-spin rounded-full border-4 border-primary-100 border-t-primary-600" />
      <img
        src="/buyntra-logo-96.webp"
        alt=""
        className="absolute inset-3 h-10 w-10 rounded-full object-contain"
      />
    </div>
    {label ? (
      <p className="text-sm font-medium text-secondary-500">{label}</p>
    ) : (
      <span className="sr-only">Loading</span>
    )}
  </div>
);

export default Loader;
