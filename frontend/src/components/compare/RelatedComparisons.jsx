import React from 'react';
import { ArrowsRightLeftIcon } from '@heroicons/react/24/outline';

const defaultLink = (href, children, className) => (
  <a href={href} className={className}>{children}</a>
);

/**
 * Links to other comparisons. Only ever given the bounded set of indexable
 * comparisons the API returns, never generated pairs. Pure, so the server view
 * can render it too.
 *
 * @param {Array<{path: string, names: string[]}>} comparisons
 */
const RelatedComparisons = ({ comparisons, title = 'Related comparisons', renderLink = defaultLink, className = '' }) => {
  if (!comparisons?.length) return null;
  return (
    <section aria-label={title} className={className}>
      <h2 className="mb-3 text-base font-bold text-secondary-900">{title}</h2>
      <ul className="grid gap-2 sm:grid-cols-2">
        {comparisons.map((c) => (
          <li key={c.path}>
            {renderLink(
              c.path,
              <>
                <ArrowsRightLeftIcon className="h-4 w-4 shrink-0 text-primary-600" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="sr-only">Compare </span>
                  {c.names.join(' vs ')}
                </span>
              </>,
              'flex items-center gap-2 rounded-xl border border-secondary-200 bg-white px-3 py-2.5 text-sm font-medium text-secondary-800 transition-colors hover:border-primary-300 hover:text-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500'
            )}
          </li>
        ))}
      </ul>
    </section>
  );
};

export default RelatedComparisons;
