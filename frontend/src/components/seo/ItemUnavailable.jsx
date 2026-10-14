import React from 'react';
import { Link } from 'react-router-dom';
import Seo from './Seo';

const KINDS = {
  product: { noun: 'product', browse: '/products', browseLabel: 'Browse products' },
  shop: { noun: 'shop', browse: '/shops', browseLabel: 'Browse shops' },
  service: { noun: 'service', browse: '/services', browseLabel: 'Browse services' },
};

/**
 * Shown in place of a product, shop or service page that cannot be loaded.
 *
 * A removed or unpublished item says so and is marked noindex, rather than
 * redirecting somewhere else (search engines treat that as a "soft 404" and
 * visitors never learn what happened). A network or server error offers a
 * retry instead.
 */
const ItemUnavailable = ({ kind, error, onRetry }) => {
  const { noun, browse, browseLabel } = KINDS[kind];
  const status = error?.response?.status;
  const gone = status === 404 || status === 400 || status === 403;

  return (
    <div className="container-custom py-16 sm:py-24 max-w-lg text-center space-y-4">
      <Seo title={gone ? `${noun[0].toUpperCase()}${noun.slice(1)} not available` : 'Page unavailable'} noindex />
      <h1 className="text-2xl font-extrabold text-secondary-900">
        {gone ? `This ${noun} is no longer available` : `Could not load this ${noun}`}
      </h1>
      <p className="text-secondary-500">
        {gone
          ? `It may have been removed or is not listed publicly any more.`
          : 'Check your connection and try again.'}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {!gone && onRetry && <button type="button" onClick={onRetry} className="btn-primary">Try again</button>}
        <Link to={browse} className={gone ? 'btn-primary' : 'btn-outline'}>{browseLabel}</Link>
        <Link to="/" className="btn-outline">Home</Link>
      </div>
    </div>
  );
};

export default ItemUnavailable;
