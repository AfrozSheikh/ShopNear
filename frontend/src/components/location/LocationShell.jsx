import React from 'react';
import { Link } from 'react-router-dom';
import { MapPinIcon } from '@heroicons/react/24/outline';
import Seo from '../seo/Seo';
import Breadcrumbs from '../seo/Breadcrumbs';
import { Spinner } from '../ui/Loader';

/** Page header shared by the location and catalog pages: breadcrumb trail, title, summary. */
export const LocationHeader = ({ breadcrumbs, title, subtitle, children, icon: Icon = MapPinIcon }) => (
  <div className="bg-white border-b border-secondary-100">
    <div className="container-custom py-6 sm:py-8 space-y-3">
      <Breadcrumbs items={breadcrumbs} />
      <div className="flex items-start gap-3">
        <span className="hidden sm:flex w-11 h-11 rounded-xl bg-primary-50 text-primary-600 items-center justify-center shrink-0">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-secondary-900 text-balance">{title}</h1>
          {subtitle && <p className="text-secondary-500 text-sm sm:text-base mt-1 max-w-3xl">{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  </div>
);

/**
 * A wrap of links (or plain labels when an item has no `to`) for categories
 * and related places.
 */
export const LinkChips = ({ items, label }) => {
  if (!items?.length) return null;
  return (
    <ul aria-label={label} className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item.key || item.to || item.name}>
          {item.to ? (
            <Link
              to={item.to}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-secondary-200 bg-white text-sm font-medium text-secondary-700 hover:border-primary-300 hover:text-primary-700 transition-colors"
            >
              {item.name}
              {item.count != null && <span className="text-secondary-400 tabular-nums">{item.count}</span>}
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-secondary-100 text-sm text-secondary-600">
              {item.name}
              {item.count != null && <span className="text-secondary-400 tabular-nums">{item.count}</span>}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
};

/** A titled block of related links; renders nothing without items. */
export const RelatedBlock = ({ title, items }) => {
  if (!items?.length) return null;
  return (
    <section className="space-y-3" aria-label={title}>
      <h2 className="text-lg font-extrabold text-secondary-900">{title}</h2>
      <LinkChips items={items} />
    </section>
  );
};

export const LocationLoading = () => (
  <div className="min-h-[50vh] flex items-center justify-center" role="status" aria-label="Loading location">
    <Spinner size="lg" />
  </div>
);

/** Unknown place, or a place with no listings: never indexed, with ways onward. */
export const LocationNotFound = ({ error, onRetry }) => {
  const isMissing = error?.response?.status === 404 || error?.response?.status === 400;
  return (
    <>
      <Seo title={isMissing ? 'Location not found' : 'Location unavailable'} noindex />
      <div className="container-custom py-16 sm:py-24 text-center max-w-lg mx-auto space-y-4">
        <h1 className="text-2xl font-extrabold text-secondary-900">
          {isMissing ? 'We don’t have listings for this location' : 'Could not load this location'}
        </h1>
        <p className="text-secondary-500">
          {isMissing
            ? 'There are no approved shops or services here on Buyntra yet, or the address has changed.'
            : 'Something went wrong while loading. Check your connection and try again.'}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {!isMissing && onRetry && (
            <button type="button" onClick={onRetry} className="btn-primary">Try again</button>
          )}
          <Link to="/locations" className={isMissing ? 'btn-primary' : 'btn-outline'}>Browse all locations</Link>
          <Link to="/shops" className="btn-outline">Shops near you</Link>
        </div>
      </div>
    </>
  );
};

/** "12 shops, 340 products and 4 services" — only the parts that exist. */
// Shared with the page metadata builders.
export { describeCounts } from '../../seo/metadata';
