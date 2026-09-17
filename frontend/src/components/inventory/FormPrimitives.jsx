import React from 'react';

/**
 * Shared form scaffolding for the shop dashboard.
 *
 * These pages are used mostly on phones, so the defaults are deliberately
 * plain: one column, tight vertical rhythm, no cards inside cards, and no
 * explanatory prose next to fields that already say what they are.
 */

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

export const Field = ({ label, required = false, error = '', children }) => (
  <div>
    {label && (
      <label className="mb-1.5 block text-[12px] font-medium text-secondary-700">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </label>
    )}
    {children}
    {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
  </div>
);
