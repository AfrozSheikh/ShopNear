import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { XMarkIcon, ScaleIcon } from '@heroicons/react/24/outline';
import { useCompare } from '../../context/CompareContext';
import { useCart } from '../../context/CartContext';
import { COMPARISON_LIMIT, COMPARISON_MIN_ITEMS, COMPARISON_TYPES, comparisonPath } from '../../config/comparison';
import { PLACEHOLDERS } from '../../utils/imageUrl';

/**
 * Bottom tray listing what the visitor has picked to compare (for the type
 * they last added to). Hidden on the comparison page itself and when empty.
 */
const CompareTray = () => {
  const { selected, activeType, remove, clear } = useCompare();
  const { getCartCount } = useCart();
  const { pathname } = useLocation();
  const items = selected[activeType] || [];
  if (!items.length || pathname.startsWith('/compare')) return null;

  const { label, singular } = COMPARISON_TYPES[activeType];
  const ready = items.length >= COMPARISON_MIN_ITEMS;
  const mobileBottom = getCartCount() > 0 && !pathname.startsWith('/products/') ? 'bottom-36' : 'bottom-20';

  return (
    <aside
      aria-label={`${label} selected for comparison`}
      className={`fixed z-40 inset-x-3 ${mobileBottom} md:bottom-4 md:left-1/2 md:right-auto md:-translate-x-1/2 md:w-[min(46rem,calc(100vw-2rem))] bg-white border border-secondary-200 rounded-2xl shadow-2xl shadow-black/10 p-3`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm font-semibold text-secondary-900 flex items-center gap-1.5">
          <ScaleIcon className="h-4 w-4 text-primary-600" aria-hidden="true" />
          {items.length} of {COMPARISON_LIMIT} {label.toLowerCase()}
        </p>
        <ul className="flex flex-1 min-w-0 gap-2 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-1.5 shrink-0 max-w-[11rem] pl-1 pr-1 py-1 rounded-lg bg-secondary-50 border border-secondary-100">
              <img src={item.image || PLACEHOLDERS.product} alt="" className="w-7 h-7 rounded object-cover" />
              <span className="text-xs text-secondary-700 truncate">{item.name}</span>
              <button
                type="button"
                onClick={() => remove(activeType, item.id)}
                aria-label={`Remove ${item.name} from comparison`}
                className="p-0.5 rounded text-secondary-400 hover:text-secondary-800 hover:bg-secondary-200"
              >
                <XMarkIcon className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2 ml-auto">
          <button type="button" onClick={() => clear(activeType)} className="px-3 py-2 text-xs font-semibold text-secondary-500 hover:text-secondary-900">
            Clear all
          </button>
          {ready ? (
            <Link
              to={comparisonPath(activeType, items.map((i) => i.id))}
              className="px-4 py-2 rounded-xl bg-primary-600 text-white text-sm font-bold hover:bg-primary-700"
            >
              Compare now
            </Link>
          ) : (
            <span className="px-3 py-2 text-xs text-secondary-500">Add another {singular} to compare</span>
          )}
        </div>
      </div>
    </aside>
  );
};

export default CompareTray;
