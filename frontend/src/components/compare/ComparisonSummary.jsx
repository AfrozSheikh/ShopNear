import React from 'react';
import { CheckIcon } from '@heroicons/react/20/solid';
import { getDifferences, getSimilarities, NOT_SPECIFIED } from '../../utils/comparison';

const MAX_LINES = 6;

/**
 * "Key differences" and "What they have in common", read straight off the
 * table rows. Neutral: it lists values, never ranks them. Pure, so the server
 * view can render it too.
 */
const ComparisonSummary = ({ items, rows }) => {
  const differences = getDifferences(rows).slice(0, MAX_LINES);
  const similarities = getSimilarities(rows).slice(0, MAX_LINES);
  if (!differences.length && !similarities.length) return null;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {differences.length > 0 && (
        <section aria-labelledby="compare-differences" className="rounded-2xl border border-secondary-200 bg-white p-4 sm:p-5">
          <h2 id="compare-differences" className="mb-3 text-base font-bold text-secondary-900">Key differences</h2>
          <dl className="space-y-3">
            {differences.map((row) => (
              <div key={row.key}>
                <dt className="text-xs font-semibold uppercase tracking-wide text-secondary-500">{row.label}</dt>
                <dd className="mt-1 space-y-0.5 text-sm">
                  {items.map((item, i) => (
                    <p key={item.key} className="flex gap-1.5">
                      <span className="min-w-0 truncate font-medium text-secondary-700">{item.name}</span>
                      <span aria-hidden="true" className="text-secondary-300">–</span>
                      <span className={row.values[i] === null ? 'italic text-secondary-400' : 'text-secondary-900'}>
                        {row.values[i] ?? NOT_SPECIFIED}
                      </span>
                    </p>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {similarities.length > 0 && (
        <section aria-labelledby="compare-common" className="rounded-2xl border border-secondary-200 bg-white p-4 sm:p-5">
          <h2 id="compare-common" className="mb-3 text-base font-bold text-secondary-900">
            What {items.length === 2 ? 'both' : `all ${items.length}`} have in common
          </h2>
          <ul className="space-y-2">
            {similarities.map((row) => (
              <li key={row.key} className="flex items-start gap-2 text-sm">
                <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>
                  <span className="font-medium text-secondary-700">{row.label}:</span>{' '}
                  <span className="text-secondary-900">{row.values[0]}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

export default ComparisonSummary;
