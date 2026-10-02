import React from 'react';
import { ArrowsRightLeftIcon, CheckIcon } from '@heroicons/react/24/outline';
import { useCompare } from '../../context/CompareContext';

/**
 * Adds an item to (or removes it from) the comparison tray.
 *
 * - variant "chip":   small pill over a card image. Cards are links, so the
 *                     click is kept from opening the card.
 * - variant "button": full button for detail pages.
 *
 * @param {'products'|'services'|'shops'} type
 * @param {{key: string, name: string, image?: string}} item
 */
const CompareToggle = ({ type, item, variant = 'chip', className = '' }) => {
  const { isSelected, toggle } = useCompare();
  if (!item?.key) return null;
  const selected = isSelected(type, item.key);

  const onClick = (event) => {
    event.preventDefault();
    event.stopPropagation();
    toggle(type, item);
  };

  const label = selected ? `Remove ${item.name} from comparison` : `Add ${item.name} to comparison`;
  const Icon = selected ? CheckIcon : ArrowsRightLeftIcon;

  if (variant === 'button') {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={selected}
        aria-label={label}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
          selected
            ? 'border-primary-300 bg-primary-50 text-primary-700'
            : 'border-secondary-200 bg-white text-secondary-700 hover:border-primary-300 hover:text-primary-700'
        } ${className}`}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
        {selected ? 'Added to compare' : 'Compare'}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      aria-label={label}
      title={label}
      className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold shadow-sm backdrop-blur transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
        selected
          ? 'bg-primary-600 text-white'
          : 'bg-white/90 text-secondary-700 hover:bg-primary-50 hover:text-primary-700'
      } ${className}`}
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      {selected ? 'Added' : 'Compare'}
    </button>
  );
};

export default CompareToggle;
