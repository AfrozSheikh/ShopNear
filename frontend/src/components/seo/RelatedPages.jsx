import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon } from '@heroicons/react/24/outline';
import { relatedPagesFor } from '../../seo/linkGraph';

/**
 * "Where to next" links at the foot of an informational page, taken from the
 * central link map in seo/linkGraph.js. Renders nothing when the page has no
 * related pages configured.
 */
const RelatedPages = ({ from, title = 'Helpful pages' }) => {
  const links = relatedPagesFor(from);
  if (!links.length) return null;

  return (
    <section aria-labelledby="related-pages-heading" className="container-custom py-10 sm:py-14">
      <h2 id="related-pages-heading" className="text-lg sm:text-xl font-extrabold text-secondary-900 mb-4">
        {title}
      </h2>
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {links.map((link) => (
          <li key={link.to}>
            <Link
              to={link.to}
              className="group flex h-full items-start justify-between gap-3 rounded-2xl border border-secondary-200 bg-white p-4 hover:border-primary-300 hover:shadow-md transition-all"
            >
              <span>
                <span className="block font-bold text-secondary-900 group-hover:text-primary-600 transition-colors">
                  {link.label}
                </span>
                <span className="mt-1 block text-sm text-secondary-500">{link.description}</span>
              </span>
              <ArrowRightIcon className="mt-1 h-4 w-4 shrink-0 text-secondary-400 group-hover:text-primary-600 group-hover:translate-x-0.5 transition-all" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default RelatedPages;
