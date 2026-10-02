import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowsRightLeftIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useCompare } from '../../context/CompareContext';
import { useCart } from '../../context/CartContext';
import { COMPARISON_LIMIT, COMPARISON_MIN_ITEMS, COMPARISON_TYPES } from '../../config/comparison';
import { resolveImageUrl, sizedImageUrl, PLACEHOLDERS } from '../../utils/imageUrl';

// The comparison page has its own controls; checkout and auth need the room.
const HIDDEN_PATHS = ['/compare', '/cart', '/checkout', '/order-confirmation', '/payment/callback', '/login', '/register', '/book/'];

/**
 * Floating bar listing the items picked for comparison: remove one, clear all,
 * or open the comparison. Sits above the mobile bottom nav (and the cart bar
 * when that is showing); bottom-centre on desktop.
 */
const CompareTray = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { type, items, count, canCompare, comparePath, remove, clear } = useCompare();
  const { getCartCount } = useCart();

  if (!count || HIDDEN_PATHS.some((p) => pathname.startsWith(p))) return null;

  const meta = COMPARISON_TYPES[type];
  const needed = COMPARISON_MIN_ITEMS - count;
  // MobileCartBar occupies the slot above the bottom nav when the cart has items.
  const mobileOffset = getCartCount() > 0 ? 'bottom-[8.75rem]' : 'bottom-16';

  return (
    <div
      role="region"
      aria-label={`Comparison: ${count} ${count === 1 ? meta.singular : meta.plural} selected`}
      className={`fixed inset-x-3 ${mobileOffset} z-40 md:inset-x-auto md:bottom-6 md:left-1/2 md:w-full md:max-w-2xl md:-translate-x-1/2`}
    >
      <div className="flex items-center gap-2 rounded-2xl border border-secondary-200 bg-white/95 p-2.5 shadow-2xl shadow-secondary-900/15 backdrop-blur sm:gap-3 sm:p-3">
        <ul className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2" aria-label="Selected items">
          {items.map((item) => (
            <li key={item.key} className="group relative shrink-0">
              <img
                src={sizedImageUrl(resolveImageUrl(item.image, PLACEHOLDERS.product), 48)}
                alt={item.name}
                title={item.name}
                className="h-10 w-10 rounded-lg border border-secondary-200 bg-white object-contain sm:h-11 sm:w-11"
              />
              <button
                type="button"
                onClick={() => remove(item.key)}
                aria-label={`Remove ${item.name} from comparison`}
                className="absolute -right-1.5 -top-1.5 rounded-full bg-secondary-900 p-0.5 text-white shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                <XMarkIcon className="h-3 w-3" aria-hidden="true" />
              </button>
            </li>
          ))}
          {Array.from({ length: Math.max(0, COMPARISON_LIMIT - count) }).map((_, i) => (
            <li
              key={`empty-${i}`}
              aria-hidden="true"
              className="hidden h-11 w-11 shrink-0 rounded-lg border border-dashed border-secondary-300 sm:block"
            />
          ))}
          <li className="ml-1 hidden min-w-0 text-xs text-secondary-500 sm:block">
            <span className="font-semibold text-secondary-800">{count}</span> of {COMPARISON_LIMIT} {meta.plural}
          </li>
        </ul>

        <button
          type="button"
          onClick={clear}
          className="shrink-0 rounded-lg px-2 py-2 text-xs font-semibold text-secondary-500 hover:bg-secondary-100 hover:text-secondary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          Clear all
        </button>
        <button
          type="button"
          onClick={() => comparePath && navigate(comparePath)}
          disabled={!canCompare}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-primary-600 px-3 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-secondary-200 disabled:text-secondary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:px-4 sm:text-sm"
        >
          <ArrowsRightLeftIcon className="h-4 w-4" aria-hidden="true" />
          {canCompare ? 'Compare now' : `Add ${needed} more`}
        </button>
      </div>
    </div>
  );
};

export default CompareTray;
