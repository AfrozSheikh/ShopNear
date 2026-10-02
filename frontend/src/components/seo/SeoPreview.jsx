import React from 'react';
import { formatTitle, clampDescription, canonicalUrl, SITE_NAME } from '../../seo/config';
import { plainText } from '../../seo/entityMeta';

/**
 * Approximate search-result and link-share previews of a page's title and
 * description, with the same formatting the site applies (brand suffix,
 * description clamp). Search engines and apps may rewrite or truncate
 * differently; this is a guide, not their rendering.
 */
const SeoPreview = ({ title, description, path }) => {
  const fullTitle = formatTitle(plainText(title) || undefined);
  const desc = clampDescription(plainText(description));
  const url = canonicalUrl(path);
  const note = (n, lo, hi) => (n < lo ? 'short' : n > hi ? 'may be truncated' : 'ok');
  return (
    <div className="space-y-3 text-sm">
      <div className="rounded-lg border border-secondary-100 bg-white p-3">
        <p className="text-xs text-secondary-500">Search result (approximate)</p>
        <p className="truncate text-xs text-emerald-800">{url}</p>
        <p className="text-lg leading-snug text-blue-800">{fullTitle}</p>
        <p className="text-secondary-700">{desc || '—'}</p>
      </div>
      <div className="max-w-sm overflow-hidden rounded-lg border border-secondary-100 bg-white">
        <p className="px-3 pt-2 text-xs text-secondary-500">Link preview (approximate)</p>
        <div className="p-3">
          <p className="text-xs uppercase text-secondary-500">{new URL(url).host} · {SITE_NAME}</p>
          <p className="font-semibold text-secondary-900">{fullTitle}</p>
          <p className="line-clamp-2 text-secondary-600">{desc}</p>
        </div>
      </div>
      <p className="text-xs text-secondary-500">
        Title {fullTitle.length} characters ({note(fullTitle.length, 15, 65)}); description {desc.length} characters ({note(desc.length, 70, 160)}).
      </p>
    </div>
  );
};

export default SeoPreview;
