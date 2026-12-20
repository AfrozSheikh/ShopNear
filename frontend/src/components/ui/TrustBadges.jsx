import React from 'react';
import {
  CheckBadgeIcon,
  ShieldCheckIcon,
  BuildingStorefrontIcon,
  TruckIcon,
} from '@heroicons/react/24/outline';

const DEFAULT_ITEMS = [
  { icon: CheckBadgeIcon, label: 'Verified local shops' },
  { icon: TruckIcon, label: 'Live stock & delivery' },
  { icon: BuildingStorefrontIcon, label: 'Free store pickup' },
  { icon: ShieldCheckIcon, label: 'UPI · Cards · COD' },
];

/**
 * Compact trust strip for PDP Buy Box, Cart, Checkout, and Homepage.
 */
const TrustBadges = ({ layout = 'grid', compact = false, items = DEFAULT_ITEMS, className = '' }) => {
  if (layout === 'row') {
    return (
      <div className={`flex flex-wrap items-center gap-x-5 gap-y-2 ${className}`}>
        {items.map(({ icon: Icon, label }) => (
          <span
            key={label}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary-600"
          >
            <Icon className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{label}</span>
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className={`grid grid-cols-2 gap-2 ${className}`}>
      {items.map(({ icon: Icon, label }) => (
        <div
          key={label}
          className={`flex items-center gap-2 rounded-xl border border-secondary-100 bg-secondary-50/70 ${
            compact ? 'px-2.5 py-2' : 'px-3 py-2.5'
          }`}
        >
          <Icon className="h-4 w-4 text-emerald-600 shrink-0" />
          <span className="text-[11px] font-semibold text-secondary-700 leading-tight">
            {label}
          </span>
        </div>
      ))}
    </div>
  );
};

export default TrustBadges;
