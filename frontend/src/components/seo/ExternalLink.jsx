import React from 'react';

// Only absolute https URLs are rendered as links; anything else (a typo, an
// http:// URL, a javascript: URL) falls back to plain text instead of becoming
// a broken or unsafe link.
const isSafeExternalUrl = (href) => {
  try {
    return new URL(href).protocol === 'https:';
  } catch {
    return false;
  }
};

/**
 * Link to a trusted outside resource (an official portal, a provider's own
 * documentation). Opens in a new tab so the visitor keeps their place, with
 * `noopener noreferrer` so the new page cannot reach back into this one.
 */
const ExternalLink = ({ href, children, className = 'font-semibold text-primary-600 hover:text-primary-700 underline underline-offset-2' }) => {
  if (!isSafeExternalUrl(href)) return <span>{children}</span>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  );
};

export default ExternalLink;
