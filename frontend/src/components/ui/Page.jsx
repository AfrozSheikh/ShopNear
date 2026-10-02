import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeftIcon } from '@heroicons/react/24/outline';

/**
 * The shared page standard. Phones come first: every screen is one column by
 * default and widens from `sm` up, headings start small, and nothing carries
 * prose that only restates what the controls already show.
 *
 * - PageHeader      title, optional one-line context, optional back arrow and actions
 * - FormSection     a labelled group of fields
 * - Field           one labelled control with its error
 * - StatGrid/Stat   compact figures that stay two-up on the narrowest phone
 * - StickyActionBar the primary action, pinned on mobile and inline from lg up
 *
 * StickyActionBar is fixed on mobile, so any page using it needs bottom padding
 * (`pb-24 lg:pb-0`) or the last control ends up underneath it.
 */

export const PageHeader = ({
  title,
  subtitle = null,
  backTo = null,
  actions = null,
}) => {
  const navigate = useNavigate();

  return (
    <div className="mb-4 flex items-center gap-2 sm:mb-5">
      {backTo && (
        <button
          type="button"
          onClick={() => navigate(backTo)}
          aria-label="Go back"
          className="-ml-2 shrink-0 rounded-full p-2 text-secondary-500 transition-colors hover:bg-secondary-100"
        >
          <ChevronLeftIcon className="h-5 w-5" />
        </button>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-xl font-bold text-secondary-900 sm:text-2xl">
          {title}
        </h1>
        {subtitle && (
          <p className="truncate text-xs text-secondary-500">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
};

export const FormSection = ({ title, action = null, children }) => (
  <section className="space-y-3">
    {(title || action) && (
      <div className="flex items-center justify-between gap-3">
        {title && (
          <h2 className="text-[10px] font-bold uppercase tracking-widest text-secondary-400">
            {title}
          </h2>
        )}
        {action}
      </div>
    )}
    {children}
  </section>
);

export const Field = ({ label, required = false, error = '', hint = '', children }) => (
  <div>
    {label && (
      <label className="mb-1.5 block text-[12px] font-medium text-secondary-700">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </label>
    )}
    {children}
    {hint && !error && <p className="mt-1 text-[11px] text-secondary-500">{hint}</p>}
    {error && <p className="mt-1 text-[11px] font-medium text-red-600">{error}</p>}
  </div>
);

const STAT_TONES = {
  default: 'border-secondary-200 bg-white text-secondary-900',
  primary: 'border-primary-100 bg-primary-50 text-primary-800',
  success: 'border-emerald-100 bg-emerald-50 text-emerald-800',
  warning: 'border-amber-100 bg-amber-50 text-amber-800',
  danger: 'border-red-100 bg-red-50 text-red-800',
};

export const Stat = ({ label, value, tone = 'default' }) => (
  <div className={`rounded-xl border p-3 ${STAT_TONES[tone] || STAT_TONES.default}`}>
    <p className="text-[10px] font-bold uppercase tracking-wider opacity-70">
      {label}
    </p>
    <p className="mt-1 truncate text-xl font-extrabold">{value}</p>
  </div>
);

export const StatGrid = ({ children, columns = 4 }) => (
  <div
    className={`grid grid-cols-2 gap-2 sm:grid-cols-3 ${
      columns >= 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
    }`}
  >
    {children}
  </div>
);

export const StickyActionBar = ({ children }) => (
  <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-secondary-200 bg-white/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:static lg:rounded-2xl lg:border lg:px-5 lg:pb-3 lg:backdrop-blur-none">
    {children}
  </div>
);
