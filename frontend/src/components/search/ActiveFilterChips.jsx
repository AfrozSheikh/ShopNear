import React from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';

/**
 * Displays active filters as removable chips above search / catalog grids.
 */
const ActiveFilterChips = ({ chips = [], onClearAll, className = '' }) => {
  if (!chips.length) return null;

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.onRemove}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-50 border border-primary-200 text-primary-800 text-xs font-semibold hover:bg-primary-100 transition-colors"
        >
          <span>{chip.label}</span>
          <XMarkIcon className="h-3.5 w-3.5 text-primary-600" />
        </button>
      ))}
      {onClearAll && chips.length > 1 && (
        <button
          type="button"
          onClick={onClearAll}
          className="px-2 py-1 text-xs font-bold text-secondary-600 hover:text-red-600 transition-colors"
        >
          Clear all
        </button>
      )}
    </div>
  );
};

export default ActiveFilterChips;
