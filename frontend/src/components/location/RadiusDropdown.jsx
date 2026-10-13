import React from 'react';
import { ChevronDownIcon } from '@heroicons/react/24/outline';
import { useLocation, RADIUS_OPTIONS_KM } from '../../context/LocationContext';

/**
 * Compact "within N km" picker that sits next to the header location chip.
 * Writes the app-wide radius, so home, /shops, /products and /services follow it.
 */
const RadiusDropdown = ({ compact = false, className = '' }) => {
  const { location, radius, setRadius } = useLocation();
  if (!location) return null;

  // Keep a custom value chosen elsewhere (RadiusSelector) selectable here too.
  const options = RADIUS_OPTIONS_KM.includes(radius)
    ? RADIUS_OPTIONS_KM
    : [...RADIUS_OPTIONS_KM, radius].sort((a, b) => a - b);

  return (
    <label
      className={`relative inline-flex shrink-0 items-center rounded-full border border-primary-200 bg-primary-50 text-primary-700 transition-colors hover:bg-primary-100 ${
        compact ? 'pl-2 pr-5 py-1' : 'pl-3 pr-7 py-2'
      } ${className}`}
    >
      <span className="sr-only">Search radius</span>
      <select
        value={radius}
        onChange={(e) => setRadius(e.target.value)}
        className={`cursor-pointer appearance-none bg-transparent font-bold focus:outline-none ${
          compact ? 'text-[11px]' : 'text-sm'
        }`}
      >
        {options.map((km) => (
          <option key={km} value={km}>
            {km} km
          </option>
        ))}
      </select>
      <ChevronDownIcon
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 ${
          compact ? 'right-1.5 h-3 w-3' : 'right-2.5 h-3.5 w-3.5'
        }`}
      />
    </label>
  );
};

export default RadiusDropdown;
