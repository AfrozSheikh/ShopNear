import React from 'react';
import { formatValue, NOT_AVAILABLE } from './researchFormat';

/**
 * One results table from a research snapshot. Scrolls sideways on small
 * screens (keyboard-focusable), with the first column as row headers.
 */
const ResearchTable = ({ table }) => {
  if (!table?.rows?.length) return null;
  const [first, ...rest] = table.columns;
  return (
    <figure className="space-y-2">
      <div className="overflow-x-auto rounded-xl border border-secondary-100 bg-white" tabIndex={0} role="region" aria-label={`${table.title} (scrolls sideways)`}>
        <table className="min-w-full text-sm">
          <caption className="text-left px-4 pt-3 pb-2 font-bold text-secondary-900">{table.title}</caption>
          <thead className="bg-secondary-50 text-secondary-600">
            <tr>
              {table.columns.map((c) => (
                <th key={c.key} scope="col" className={`px-4 py-2.5 font-semibold whitespace-nowrap ${c.key === first.key ? 'text-left' : 'text-right'}`}>
                  {c.label}
                  {c.unit && c.unit !== c.label.toLowerCase() && <span className="sr-only"> ({c.unit})</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-secondary-100">
            {table.rows.map((row, i) => (
              <tr key={`${row[first.key]}-${i}`}>
                <th scope="row" className="px-4 py-2.5 text-left font-medium text-secondary-900 min-w-[10rem]">{row[first.key]}</th>
                {rest.map((c) => {
                  const shown = formatValue(row[c.key], c.unit);
                  return (
                    <td key={c.key} className="px-4 py-2.5 text-right tabular-nums text-secondary-700 whitespace-nowrap">
                      {shown ?? (<><span aria-hidden="true">—</span><span className="sr-only">{NOT_AVAILABLE}</span></>)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.notes?.length > 0 && (
        <figcaption className="text-xs text-secondary-500 space-y-0.5">
          {table.notes.map((note) => <p key={note}>{note}</p>)}
        </figcaption>
      )}
    </figure>
  );
};

export default ResearchTable;
