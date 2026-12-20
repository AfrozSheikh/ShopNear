import React from 'react';
import { StarIcon } from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';

const Rating = ({ value, reviewCount, size = 'sm', variant = 'stars', className = '' }) => {
  if (value == null || Number.isNaN(Number(value))) return null;
  const num = Number(value);
  if (num <= 0) return null;

  if (variant === 'pill') {
    const tone =
      num >= 4
        ? 'bg-emerald-700 text-white'
        : num >= 3
          ? 'bg-amber-600 text-white'
          : 'bg-red-600 text-white';
    return (
      <div className={`inline-flex items-center gap-1.5 ${className}`}>
        <span
          className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-bold leading-none price-tabular ${tone}`}
        >
          {num.toFixed(1)}
          <StarIconSolid className="h-2.5 w-2.5 text-white" />
        </span>
        {reviewCount > 0 && (
          <span className="text-[11px] font-medium text-secondary-500 price-tabular">
            ({reviewCount.toLocaleString('en-IN')})
          </span>
        )}
      </div>
    );
  }

  const starClass = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const rounded = Math.round(num);

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((star) =>
          star <= rounded ? (
            <StarIconSolid key={star} className={`${starClass} text-amber-400`} />
          ) : (
            <StarIcon key={star} className={`${starClass} text-amber-300`} />
          )
        )}
      </div>
      <span className="text-secondary-600 text-[11px] font-semibold price-tabular">
        {num.toFixed(1)}
        {reviewCount > 0 && ` (${reviewCount.toLocaleString('en-IN')})`}
      </span>
    </div>
  );
};

export default Rating;
