import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRightIcon } from '@heroicons/react/20/solid';

/**
 * Visible breadcrumb trail. Takes the same `[{ name, path }]` list the page
 * passes to breadcrumbSchema(), so what visitors see and what search engines
 * read stay in step. The last item is the current page and is not a link; an
 * item without a path is shown as plain text.
 */
const Breadcrumbs = ({ items, className = '' }) => {
  const crumbs = (items || []).filter((crumb) => crumb && crumb.name);
  if (crumbs.length < 2) return null;

  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-1 text-xs sm:text-sm text-secondary-500">
        {crumbs.map((crumb, i) => {
          const isLast = i === crumbs.length - 1;
          return (
            <li key={`${crumb.path || crumb.name}-${i}`} className="flex items-center gap-1 min-w-0">
              {i > 0 && <ChevronRightIcon className="h-3.5 w-3.5 shrink-0 text-secondary-300" aria-hidden="true" />}
              {isLast || !crumb.path ? (
                <span
                  aria-current={isLast ? 'page' : undefined}
                  className="truncate max-w-[12rem] sm:max-w-xs font-medium text-secondary-700"
                >
                  {crumb.name}
                </span>
              ) : (
                <Link to={crumb.path} className="whitespace-nowrap hover:text-primary-600 transition-colors">
                  {crumb.name}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumbs;
