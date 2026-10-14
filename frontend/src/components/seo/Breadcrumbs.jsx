import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRightIcon } from '@heroicons/react/20/solid';
import { safeInternalPath } from '../../seo/links';

/**
 * Visible breadcrumb trail. The last item is the current page and is not a
 * link. Items without a valid internal `to` render as plain text.
 *
 * Pair it with breadcrumbSchema() in the page's <Seo jsonLd> — the structured
 * data uses clean canonical paths, this trail may point at filtered listings.
 *
 * @param {Array<{name: string, to?: string}>} items  Ordered from Home down.
 */
const Breadcrumbs = ({ items, className = '' }) => {
  const trail = (items || []).filter((item) => item?.name);
  if (trail.length < 2) return null;

  return (
    <nav aria-label="Breadcrumb" className={`min-w-0 ${className}`}>
      <ol className="flex items-center gap-1 text-xs sm:text-sm text-secondary-500 min-w-0">
        {trail.map((item, i) => {
          const isLast = i === trail.length - 1;
          const to = !isLast && safeInternalPath(item.to);
          return (
            <li key={`${i}-${item.name}`} className={`flex items-center gap-1 ${isLast ? 'min-w-0' : 'shrink-0'}`}>
              {i > 0 && <ChevronRightIcon className="h-3.5 w-3.5 text-secondary-300 shrink-0" aria-hidden="true" />}
              {to ? (
                <Link to={to} className="hover:text-primary-600 transition-colors whitespace-nowrap">
                  {item.name}
                </Link>
              ) : (
                <span
                  aria-current={isLast ? 'page' : undefined}
                  className={`truncate ${isLast ? 'font-semibold text-secondary-800' : ''}`}
                >
                  {item.name}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumbs;
