import React from 'react';
import { Link } from 'react-router-dom';
import { Squares2X2Icon } from '@heroicons/react/24/outline';
import { HOMEPAGE_CATEGORY_GROUPS } from '../../utils/constants';
import { CATEGORY_GROUP_ICONS, CATEGORY_GROUP_STYLES } from '../../utils/catalogMeta';

/**
 * Crisp Flipkart-style horizontal category strip. Always renders every department
 * so categories never disappear when the first 12 nearby shops don't span all of them.
 */
const CategoryStrip = ({ shopCounts = {} }) => {
  return (
    <section aria-label="Shop by category" className="bg-white rounded-2xl border border-secondary-200/80 shadow-xs px-3 py-3 sm:px-5 sm:py-4">
      <div className="flex items-stretch gap-2.5 sm:gap-4 overflow-x-auto scrollbar-hide snap-x">
        {HOMEPAGE_CATEGORY_GROUPS.map((group) => {
          const Icon = CATEGORY_GROUP_ICONS[group.value];
          const style = CATEGORY_GROUP_STYLES[group.value] || CATEGORY_GROUP_STYLES.speciality;
          const count = shopCounts[group.value] || 0;

          return (
            <Link
              key={group.value}
              to={`/search?categoryGroup=${group.value}`}
              className="group flex flex-col items-center justify-start gap-1.5 w-[72px] sm:w-[84px] shrink-0 snap-start select-none"
            >
              <div
                className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border flex items-center justify-center transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-md ${style.tile}`}
              >
                {Icon && <Icon size={24} className="transition-transform group-hover:scale-110" />}
                {count > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-secondary-900 text-white text-[10px] font-bold flex items-center justify-center price-tabular shadow-xs">
                    {count}
                  </span>
                )}
              </div>
              <span className="text-[11px] sm:text-xs font-semibold text-secondary-800 group-hover:text-primary-700 text-center leading-tight line-clamp-2">
                {group.label}
              </span>
            </Link>
          );
        })}

        <Link
          to="/products"
          className="group flex flex-col items-center justify-start gap-1.5 w-[72px] sm:w-[84px] shrink-0 snap-start select-none"
        >
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border border-dashed border-secondary-300 bg-secondary-50 text-secondary-600 group-hover:border-primary-400 group-hover:bg-primary-50 group-hover:text-primary-700 flex items-center justify-center transition-all">
            <Squares2X2Icon className="h-6 w-6" />
          </div>
          <span className="text-[11px] sm:text-xs font-semibold text-secondary-700 group-hover:text-primary-700 text-center leading-tight">
            View All
          </span>
        </Link>
      </div>
    </section>
  );
};

export default CategoryStrip;
