import React from 'react';
import { plainText } from '../../seo/entityMeta';

/**
 * Published research about the place or category a page shows: a short,
 * contextual list (internal links), rendered only when such research exists.
 *
 * @param {Array}    reports     [{ slug, title, topicLabel }]
 * @param {string}   about       "Pune", "Electricals", …
 * @param {Function} renderLink  (href, children, className) => element
 */
const RelatedResearch = ({ reports = [], about, renderLink }) => {
  if (!reports.length) return null;
  return (
    <section aria-labelledby="related-research" className="mb-10 space-y-3">
      <h2 id="related-research" className="text-xl font-extrabold text-secondary-900">Research about {about}</h2>
      <ul className="space-y-1.5 text-sm">
        {reports.slice(0, 3).map((r) => (
          <li key={r.slug}>
            {renderLink(`/research/${r.slug}`, plainText(r.title), 'font-semibold text-primary-700 hover:underline')}
            {r.topicLabel && <span className="text-secondary-500"> · {r.topicLabel}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
};

export default RelatedResearch;
