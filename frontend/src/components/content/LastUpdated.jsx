import React from 'react';
import { CONTENT_PAGE_BY_PATH, parseContentDate } from '../../content/pages';

const formatter = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

/**
 * "Last updated: 13 October 2026" for a hand-written page, taken from its
 * contentUpdatedAt in content/pages.js — the date its copy last changed, never
 * today's date. Renders nothing when that date is unknown. Opt-in per page;
 * use it where readers care when the text changed (policies, help).
 *
 * @param {string} page      Path of the page in content/pages.js, e.g. "/faq".
 * @param {string} [label]
 */
const LastUpdated = ({ page, label = 'Last updated', className = '' }) => {
  const value = CONTENT_PAGE_BY_PATH[page]?.contentUpdatedAt;
  const date = parseContentDate(value);
  if (!date) return null;
  return (
    <p className={`text-sm ${className}`}>
      {label}: <time dateTime={value}>{formatter.format(date)}</time>
    </p>
  );
};

export default LastUpdated;
