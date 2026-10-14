import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChartBarIcon } from '@heroicons/react/24/outline';
import { researchApi } from '../../api/research';

/**
 * Up to two published research reports about the same category and/or city,
 * for catalog and location pages. Renders nothing when there are none, so
 * pages without matching research are unchanged.
 */
const RelatedResearch = ({ category, state, city, title = 'Buyntra research' }) => {
  const { data } = useQuery({
    queryKey: ['research-related', category || '', state || '', city || ''],
    queryFn: async () => (await researchApi.list({ category, state, city, limit: 2 })).data.reports,
    enabled: Boolean(category || city),
    staleTime: 10 * 60 * 1000,
  });
  if (!data?.length) return null;
  return (
    <section aria-label={title} className="space-y-3">
      <h2 className="text-lg font-extrabold text-secondary-900">{title}</h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {data.map((r) => (
          <li key={r.slug}>
            <Link to={r.path} className="flex gap-3 bg-white rounded-xl border border-secondary-100 p-4 hover:border-primary-200 transition-colors h-full">
              <ChartBarIcon className="h-5 w-5 text-primary-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block font-semibold text-secondary-900">{r.title}</span>
                <span className="block text-xs text-secondary-500 mt-0.5">{r.period ? `Data: ${r.period.label}` : `Snapshot: ${r.asOf}`}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default RelatedResearch;
