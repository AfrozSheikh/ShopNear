import React from 'react';
import { Link } from 'react-router-dom';
import { MapPinIcon } from '@heroicons/react/24/outline';
import { cityPathForAddress } from '../../utils/locationUrls';

/**
 * Link from a shop, product or service to its city's location page. Only
 * render it for listings that are public (approved), since those are exactly
 * the addresses location pages are built from — otherwise the link could lead
 * to a city with nothing listed.
 */
const LocationLink = ({ address, label, className = '' }) => {
  const to = cityPathForAddress(address);
  if (!to) return null;
  return (
    <Link
      to={to}
      className={`inline-flex items-center gap-1 text-sm font-semibold text-primary-600 hover:text-primary-700 ${className}`}
    >
      <MapPinIcon className="h-4 w-4" aria-hidden="true" />
      {label || `More in ${address.city}`}
    </Link>
  );
};

export default LocationLink;
