import React from 'react';
import { StarIcon } from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';

const Rating = ({ value, reviewCount, size = 'sm' }) => {
  if (value == null) return null;
  const starClass = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const rounded = Math.round(value);

  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((star) =>
          star <= rounded ? (
            <StarIconSolid key={star} className={`${starClass} text-amber-400`} />
          ) : (
            <StarIcon key={star} className={`${starClass} text-amber-300`} />
          )
        )}
      </div>
      <span className="text-secondary-500 text-[11px] font-semibold">
        {value.toFixed(1)}
        {reviewCount > 0 && ` (${reviewCount})`}
      </span>
    </div>
  );
};

export default Rating;
