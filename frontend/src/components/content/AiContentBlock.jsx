import React from 'react';
import { plainText } from '../../seo/entityMeta';

/**
 * Published AI-assisted copy for a page (bd/src/services/ai/content): the
 * overview/introduction and its lists, with a plain disclosure that it was
 * written with AI assistance from the listing's own details and reviewed by
 * Buyntra staff. It never replaces the shop's or admin's own text; pages show
 * it alongside. Works in server-rendered views and in the app (`renderLink`).
 *
 * @param {object}   item         one entry of GET /api/v1/content/:type → data.items
 * @param {string}   [title]      heading
 * @param {Function} [renderLink] (href, children, className) => element, for suggested links
 * @param {string}   [className]
 */
const LISTS = [
  ['highlights', 'Highlights'],
  ['whatToExpect', 'What to expect'],
  ['whatToCompare', 'What to compare'],
  ['plainLanguageFindings', 'In plain language'],
];

const AiContentBlock = ({ item, title, renderLink, className = '' }) => {
  if (!item?.fields) return null;
  const { fields } = item;
  const text = fields.overview || fields.intro || fields.executiveSummary;
  if (!text) return null;
  const lists = LISTS.filter(([key]) => Array.isArray(fields[key]) && fields[key].length);
  const links = Array.isArray(fields.links) ? fields.links.filter((l) => l?.path?.startsWith('/')) : [];

  return (
    <section className={`space-y-2 ${className}`} aria-label={title || 'Overview'}>
      {title && <h3 className="font-bold text-secondary-900">{title}</h3>}
      <p className="text-secondary-700 text-sm leading-relaxed">{plainText(text)}</p>
      {lists.map(([key, label]) => (
        <div key={key}>
          <p className="text-xs font-semibold uppercase tracking-wide text-secondary-500">{label}</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-secondary-700">
            {fields[key].map((line) => <li key={line}>{plainText(line)}</li>)}
          </ul>
        </div>
      ))}
      {links.length > 0 && renderLink && (
        <p className="text-sm">
          {links.map((l, i) => (
            <React.Fragment key={l.path}>
              {i > 0 && ' · '}
              {renderLink(l.path, plainText(l.anchor), 'text-primary-700 hover:underline')}
            </React.Fragment>
          ))}
        </p>
      )}
      <p className="text-[11px] text-secondary-400">
        {item.aiAssisted ? 'Written with AI assistance from this page’s listing details' : 'Written by Buyntra'}
        {item.humanReviewed ? ', reviewed by Buyntra staff.' : '.'}
      </p>
    </section>
  );
};

export default AiContentBlock;
