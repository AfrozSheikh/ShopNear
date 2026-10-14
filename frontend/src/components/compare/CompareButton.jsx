import React from 'react';
import { ScaleIcon, CheckIcon } from '@heroicons/react/24/outline';
import { useCompare } from '../../context/CompareContext';
import { COMPARISON_TYPES } from '../../config/comparison';

/**
 * Adds an item to (or removes it from) the comparison list for its type.
 * @param {'products'|'services'|'shops'} type
 * @param {{ id: string, name: string, image?: string }} item
 */
const CompareButton = ({ type, item, className = '' }) => {
  const { isSelected, toggle } = useCompare();
  const selected = isSelected(type, item.id);
  const noun = COMPARISON_TYPES[type].singular;

  return (
    <button
      type="button"
      onClick={() => toggle(type, item)}
      aria-pressed={selected}
      title={selected ? `Remove this ${noun} from your comparison` : `Add this ${noun} to compare with others`}
      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition-colors ${
        selected
          ? 'bg-primary-50 text-primary-700 border border-primary-200'
          : 'border-2 border-secondary-200 text-secondary-700 hover:border-primary-300 hover:text-primary-600 hover:bg-primary-50'
      } ${className}`}
    >
      {selected ? <CheckIcon className="h-4 w-4" /> : <ScaleIcon className="h-4 w-4" />}
      {selected ? 'Added to compare' : 'Compare'}
    </button>
  );
};

export default CompareButton;
