import React from 'react';
import { NOT_SPECIFIED } from '../../utils/comparison';
import { resolveImageUrl, PLACEHOLDERS } from '../../utils/imageUrl';

/**
 * The side-by-side comparison table. Generic: it renders whatever rows
 * utils/comparison.js#normalizeComparisonData produced and knows nothing about
 * products, services or shops.
 *
 * Pure (no hooks, no router), so the client page and the server-rendered view
 * share it. Links go through `renderLink(href, children, className)` so each
 * side can use its own link component.
 *
 * - ComparisonTable   the whole table, in a horizontally scrollable region
 * - ComparisonHeader  one column header: image, name, optional actions
 * - ComparisonRow     one attribute row
 * - ComparisonValue   one cell value, or "Not specified"
 */

const defaultLink = (href, children, className) => (
  <a href={href} className={className}>{children}</a>
);

export const ComparisonValue = ({ value }) =>
  value === null || value === undefined ? (
    <span className="text-secondary-400 italic">{NOT_SPECIFIED}</span>
  ) : (
    <span className="text-secondary-900 break-words">{value}</span>
  );

export const ComparisonHeader = ({ item, renderLink = defaultLink, actions = null }) => (
  <th scope="col" className="p-3 align-top text-left font-normal sm:p-4">
    <div className="flex flex-col gap-2">
      <div className="relative aspect-square w-full max-w-[9rem] overflow-hidden rounded-xl border border-secondary-100 bg-white">
        <img
          src={resolveImageUrl(item.image, PLACEHOLDERS.product)}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-contain p-1.5"
        />
      </div>
      {renderLink(
        item.href,
        item.name,
        'line-clamp-3 text-sm font-bold leading-snug text-secondary-900 hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded'
      )}
      {actions}
    </div>
  </th>
);

export const ComparisonRow = ({ row }) => (
  <tr className={row.isDifferent ? 'bg-amber-50/50' : undefined}>
    <th
      scope="row"
      className={`sticky left-0 z-10 w-32 border-r border-secondary-100 p-3 text-left align-top text-xs font-semibold text-secondary-600 sm:w-44 sm:p-4 sm:text-sm ${
        row.isDifferent ? 'bg-amber-50' : 'bg-white'
      }`}
    >
      <span className="flex items-start gap-1.5">
        {row.isDifferent && (
          <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
        )}
        <span>
          {row.label}
          {row.isDifferent && <span className="sr-only"> (differs)</span>}
        </span>
      </span>
    </th>
    {row.values.map((value, i) => (
      <td key={i} className="p-3 align-top text-sm sm:p-4">
        <ComparisonValue value={value} />
      </td>
    ))}
  </tr>
);

/**
 * @param {object[]} items  [{ key, name, image, href }]
 * @param {object[]} rows   from normalizeComparisonData
 * @param {boolean}  showOnlyDifferences  hide rows where every item agrees
 * @param {(item) => ReactNode} [renderActions]  e.g. a remove button per column
 */
const ComparisonTable = ({
  id,
  caption,
  items,
  rows,
  showOnlyDifferences = false,
  renderLink = defaultLink,
  renderActions,
}) => {
  const visible = showOnlyDifferences ? rows.filter((r) => r.isDifferent) : rows;

  // Group headers in first-seen order.
  const groups = [];
  for (const row of visible) {
    let group = groups.find((g) => g.name === row.group);
    if (!group) {
      group = { name: row.group, rows: [] };
      groups.push(group);
    }
    group.rows.push(row);
  }

  return (
    <div
      id={id}
      role="region"
      aria-label={caption}
      // Focusable so keyboard users can scroll it sideways on small screens.
      tabIndex={0}
      className="overflow-x-auto rounded-2xl border border-secondary-200 bg-white shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
    >
      <table
        className="w-full border-collapse"
        style={{ minWidth: `${8 + items.length * 10}rem` }}
      >
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-secondary-200">
          <tr>
            <td className="sticky left-0 z-10 w-32 border-r border-secondary-100 bg-white p-3 align-bottom text-[10px] font-bold uppercase tracking-widest text-secondary-400 sm:w-44 sm:p-4">
              {items.length} items
            </td>
            {items.map((item) => (
              <ComparisonHeader
                key={item.key}
                item={item}
                renderLink={renderLink}
                actions={renderActions ? renderActions(item) : null}
              />
            ))}
          </tr>
        </thead>
        {groups.map((group) => (
          <tbody key={group.name} className="divide-y divide-secondary-100 border-b border-secondary-200 last:border-b-0">
            <tr>
              <th
                scope="colgroup"
                colSpan={items.length + 1}
                className="bg-secondary-50 px-3 py-2 text-left text-[10px] font-bold uppercase tracking-widest text-secondary-500 sm:px-4"
              >
                {group.name}
              </th>
            </tr>
            {group.rows.map((row) => (
              <ComparisonRow key={row.key} row={row} />
            ))}
          </tbody>
        ))}
        {visible.length === 0 && (
          <tbody>
            <tr>
              <td colSpan={items.length + 1} className="p-6 text-center text-sm text-secondary-500">
                These items have the same details for everything listed.
              </td>
            </tr>
          </tbody>
        )}
      </table>
    </div>
  );
};

export default ComparisonTable;
