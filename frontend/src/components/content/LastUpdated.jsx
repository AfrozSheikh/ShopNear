import React from 'react';
import registry from '../../content/content-registry.json';

const formatMonth = (isoDate) =>
  new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${isoDate}T00:00:00Z`));

/**
 * "Last updated: July 2026" for a hand-written page, taken from
 * content/content-registry.json — the date its wording last changed in
 * substance, not the date of the latest deploy. Opt-in per page; renders
 * nothing when the registry has no date for the path.
 */
const LastUpdated = ({ path, label = 'Last updated' }) => {
  const entry = registry.pages.find((page) => page.path === path);
  if (!entry?.lastUpdated) return null;
  return (
    <>
      {label}: <time dateTime={entry.lastUpdated}>{formatMonth(entry.lastUpdated)}</time>
    </>
  );
};

export default LastUpdated;
