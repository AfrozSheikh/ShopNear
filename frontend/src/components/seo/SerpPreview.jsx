import React from 'react';
import { SITE_NAME, DEFAULT_IMAGE, formatTitle, canonicalUrl } from '../../seo/config';
import { clamp, cleanText } from '../../seo/metadata';

/**
 * Approximate search-result and link-card preview for admins. Uses the same
 * title/description rules as <Seo>; search engines and social apps may still
 * shorten or rewrite what they show.
 */
const SerpPreview = ({ title, description, path, image }) => {
  const fullTitle = formatTitle(cleanText(title));
  const desc = clamp(description);
  const url = canonicalUrl(path || '/');
  const crumbs = url.replace(/^https:\/\//, '').split('/').filter(Boolean);
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-gray-200 bg-white p-4 max-w-xl">
        <p className="text-xs text-gray-600 truncate">{crumbs.join(' › ')}</p>
        <p className={`text-lg text-[#1a0dab] leading-snug ${fullTitle.length > 60 ? 'line-clamp-1' : ''}`}>{fullTitle}</p>
        <p className="text-sm text-gray-700 line-clamp-2">{desc || <span className="text-red-600">No description</span>}</p>
      </div>
      <div className="rounded-xl border border-gray-200 bg-white overflow-hidden max-w-sm flex">
        <img src={image || DEFAULT_IMAGE.url} alt="" className="w-24 h-24 object-cover shrink-0 bg-gray-100" />
        <div className="p-3 min-w-0">
          <p className="text-[11px] uppercase text-gray-500 truncate">{new URL(url).host}</p>
          <p className="text-sm font-semibold text-gray-900 line-clamp-2">{fullTitle}</p>
          <p className="text-xs text-gray-600 line-clamp-2">{desc}</p>
        </div>
      </div>
      <p className="text-xs text-gray-500">
        Approximate preview. Title {fullTitle.length}/60 characters{fullTitle.includes(SITE_NAME) ? '' : ' (brand left off so it fits)'} · description {desc.length}/160. Search engines may show different text.
      </p>
    </div>
  );
};

export default SerpPreview;
