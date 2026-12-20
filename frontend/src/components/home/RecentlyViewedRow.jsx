import React from 'react';
import { Link } from 'react-router-dom';
import { ClockIcon } from '@heroicons/react/24/outline';
import { useRecentlyViewed } from '../../hooks/useRecentlyViewed';
import SmartImage from '../ui/SmartImage';
import { PLACEHOLDERS } from '../../utils/imageUrl';
import { formatCurrency } from '../../utils/helpers';

/**
 * Amazon-style "Recently Viewed" horizontal strip backed by localStorage.
 */
const RecentlyViewedRow = () => {
  const { items, clear } = useRecentlyViewed();
  if (!items.length) return null;

  return (
    <section aria-label="Recently viewed" className="bg-white rounded-2xl border border-secondary-200/80 shadow-xs p-4 sm:p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base sm:text-lg font-extrabold text-secondary-900 flex items-center gap-2">
          <ClockIcon className="h-5 w-5 text-primary-600" />
          Recently Viewed
        </h2>
        <button
          type="button"
          onClick={clear}
          className="text-xs font-semibold text-secondary-500 hover:text-secondary-800"
        >
          Clear
        </button>
      </div>
      <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-1">
        {items.map((item) => {
          const to = item.type === 'shop' ? `/shops/${item.id}` : `/products/${item.id}`;
          return (
            <Link
              key={`${item.type}-${item.id}`}
              to={to}
              className="w-32 sm:w-36 shrink-0 group flex flex-col"
            >
              <div className="aspect-square rounded-xl overflow-hidden border border-secondary-100 bg-secondary-50">
                <SmartImage
                  src={item.image}
                  alt={item.name}
                  fallback={item.type === 'shop' ? PLACEHOLDERS.shop : PLACEHOLDERS.product}
                  className="h-full w-full"
                  imgClassName="group-hover:scale-105"
                />
              </div>
              <span className="mt-1.5 text-xs font-semibold text-secondary-800 line-clamp-2 leading-snug group-hover:text-primary-700">
                {item.name}
              </span>
              {item.type === 'product' && item.price != null ? (
                <span className="mt-0.5 text-xs font-extrabold text-secondary-900 price-tabular">
                  {formatCurrency(item.price)}
                </span>
              ) : item.city ? (
                <span className="mt-0.5 text-[11px] text-secondary-500 truncate">{item.city}</span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </section>
  );
};

export default RecentlyViewedRow;
