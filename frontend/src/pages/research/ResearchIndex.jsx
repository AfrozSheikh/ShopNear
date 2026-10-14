import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChartBarIcon } from '@heroicons/react/24/outline';
import Seo from '../../components/seo/Seo';
import Breadcrumbs from '../../components/seo/Breadcrumbs';
import { LocationLoading } from '../../components/location/LocationShell';
import { formatDay } from '../../components/research/researchFormat';
import { breadcrumbSchema, itemListSchema } from '../../seo/schema';
import { researchIndexMeta } from '../../seo/metadata';
import { researchApi } from '../../api/research';

const DESCRIPTION = 'Research from Buyntra’s own marketplace data — orders, listings, shops and bookings — with the method, data period and limitations of every figure.';

/**
 * /research — published research. Indexed only when at least one report is
 * published; an empty index page is not a page worth searching for.
 */
const ResearchIndex = () => {
  const { data: reports, isLoading, error, refetch } = useQuery({
    queryKey: ['research-list'],
    queryFn: async () => (await researchApi.list()).data.reports,
    staleTime: 10 * 60 * 1000,
  });
  const crumbs = [{ name: 'Home', to: '/' }, { name: 'Research' }];

  if (isLoading) return <LocationLoading />;
  const list = reports || [];

  return (
    <div className="min-h-screen bg-secondary-50">
      <Seo
        {...researchIndexMeta({ count: list.length })}
        pageType="CollectionPage"
        jsonLd={list.length ? [
          breadcrumbSchema([{ name: 'Home', to: '/' }, { name: 'Research', to: '/research' }], '/research'),
          itemListSchema('Buyntra research', list.map((r) => ({ name: r.title, path: r.path })), '/research'),
        ] : undefined}
      />
      <header className="bg-white border-b border-secondary-100">
        <div className="container-custom py-6 sm:py-8 space-y-3 max-w-4xl">
          <Breadcrumbs items={crumbs} />
          <h1 className="text-2xl sm:text-3xl font-extrabold text-secondary-900">Research</h1>
          <p className="text-secondary-700">{DESCRIPTION}</p>
        </div>
      </header>

      <div className="container-custom py-8 max-w-4xl space-y-6">
        {error ? (
          <div className="text-center space-y-3 py-10">
            <p className="text-secondary-700">Could not load research.</p>
            <button type="button" onClick={() => refetch()} className="btn-primary">Try again</button>
          </div>
        ) : list.length === 0 ? (
          <p className="text-secondary-600 py-10 text-center">No research has been published yet.</p>
        ) : (
          <ul className="space-y-4">
            {list.map((r) => (
              <li key={r.slug}>
                <article className="bg-white rounded-2xl border border-secondary-100 p-4 sm:p-5 hover:border-primary-200 transition-colors">
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary-600 flex items-center gap-1.5">
                    <ChartBarIcon className="h-4 w-4" aria-hidden="true" /> {r.datasetTitle}
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-secondary-900">
                    <Link to={r.path} className="hover:text-primary-600">{r.title}</Link>
                  </h2>
                  {r.summary && <p className="mt-1 text-sm text-secondary-700">{r.summary}</p>}
                  <p className="mt-2 text-xs text-secondary-500">
                    {r.period ? `Data: ${r.period.label}` : `Snapshot: ${formatDay(r.asOf)}`}
                    {r.scope?.cityName ? ` · ${r.scope.cityName}` : ''}
                    {r.scope?.categoryName ? ` · ${r.scope.categoryName}` : ''}
                    {` · Updated ${formatDay(r.dateModified)}`}
                  </p>
                </article>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-secondary-500">
          Figures come only from activity recorded on Buyntra and are published only when a minimum number of customers, shops and records is reached.
        </p>
      </div>
    </div>
  );
};

export default ResearchIndex;
