import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { XMarkIcon } from '@heroicons/react/24/outline';
import SmartImage from '../ui/SmartImage';
import { NOT_SPECIFIED, rowDiffers } from '../../utils/comparison';
import { PLACEHOLDERS } from '../../utils/imageUrl';

/**
 * Side-by-side table for any comparable items. It only knows rows of
 * { key, label, group, values } — the attributes come from utils/comparison.js,
 * so nothing here is specific to products, services or shops.
 *
 * Columns scroll sideways on small screens while the attribute column stays
 * pinned, so every value stays readable next to its label.
 *
 * @param {Array<{ id, name, href, image }>} columns
 * @param {Array<{ key, label, group, values: Array<{ text }> }>} rows
 * @param {(id) => void} [onRemove]
 */
const ComparisonTable = ({ columns, rows, caption, onRemove }) => {
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const differing = useMemo(() => rows.filter(rowDiffers).length, [rows]);
  const shown = onlyDifferences ? rows.filter(rowDiffers) : rows;

  // Group rows under their headings, keeping first-seen order.
  const groups = useMemo(() => {
    const map = new Map();
    shown.forEach((row) => {
      if (!map.has(row.group)) map.set(row.group, []);
      map.get(row.group).push(row);
    });
    return [...map.entries()];
  }, [shown]);

  return (
    <div className="space-y-3">
      <label className="inline-flex items-center gap-2 text-sm text-secondary-700 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={onlyDifferences}
          onChange={(e) => setOnlyDifferences(e.target.checked)}
          className="h-4 w-4 rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
        />
        Show only differences <span className="text-secondary-400">({differing} of {rows.length} rows differ)</span>
      </label>

      <div className="overflow-x-auto rounded-2xl border border-secondary-100 bg-white" tabIndex={0} role="region" aria-label={`${caption} (scrolls sideways)`}>
        <table className="w-full border-collapse text-sm min-w-[36rem]">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 bg-white w-36 sm:w-44 p-3 text-left align-bottom text-xs font-semibold uppercase tracking-wider text-secondary-400">
                <span className="sr-only">Attribute</span>
              </th>
              {columns.map((col) => (
                <th key={col.id} scope="col" className="p-3 text-left align-top font-normal min-w-[10rem]">
                  <div className="flex items-start gap-2">
                    <SmartImage src={col.image || PLACEHOLDERS.product} alt="" fallback={PLACEHOLDERS.product} backdrop={false} className="w-14 h-14 rounded-lg shrink-0" />
                    <div className="min-w-0 flex-1">
                      <Link to={col.href} className="font-semibold text-secondary-900 hover:text-primary-600 line-clamp-3 break-words">
                        {col.name}
                      </Link>
                    </div>
                    {onRemove && columns.length > 2 && (
                      <button
                        type="button"
                        onClick={() => onRemove(col.id)}
                        aria-label={`Remove ${col.name} from this comparison`}
                        className="p-1 rounded text-secondary-400 hover:text-secondary-800 hover:bg-secondary-100 shrink-0"
                      >
                        <XMarkIcon className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          {groups.map(([group, groupRows]) => (
            <tbody key={group}>
              <tr>
                <th scope="colgroup" colSpan={columns.length + 1} className="sticky left-0 bg-secondary-50 px-3 py-2 text-left text-xs font-bold uppercase tracking-wider text-secondary-500">
                  {group}
                </th>
              </tr>
              {groupRows.map((row) => {
                const differs = rowDiffers(row);
                return (
                  <tr key={row.key} className="border-t border-secondary-100">
                    <th scope="row" className="sticky left-0 z-10 bg-white p-3 text-left align-top font-semibold text-secondary-600 w-36 sm:w-44 break-words">
                      {row.label}
                      {differs && <span className="sr-only"> (differs)</span>}
                    </th>
                    {row.values.map((value, i) => (
                      <td
                        key={columns[i].id}
                        className={`p-3 align-top break-words ${value.text === null ? 'text-secondary-400 italic' : 'text-secondary-900'} ${differs ? 'bg-amber-50/40' : ''}`}
                      >
                        {value.text ?? NOT_SPECIFIED}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          ))}
          {shown.length === 0 && (
            <tbody>
              <tr>
                <td colSpan={columns.length + 1} className="p-6 text-center text-secondary-500">
                  These {columns.length} items have the same values for every listed attribute.
                </td>
              </tr>
            </tbody>
          )}
        </table>
      </div>
    </div>
  );
};

export default ComparisonTable;
