import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Seo from '../../components/seo/Seo';
import Breadcrumbs from '../../components/seo/Breadcrumbs';
import ResearchBody from '../../components/research/ResearchBody';
import { describePeriod, formatDay } from '../../components/research/researchFormat';
import { LocationLoading } from '../../components/location/LocationShell';
import { breadcrumbSchema, researchSchemas } from '../../seo/schema';
import { researchMeta } from '../../seo/metadata';
import { researchApi } from '../../api/research';
import AiContentSection, { useAiContent } from '../../components/ai/AiContentSection';

/**
 * /research/:slug — one published research report, shown from its published
 * snapshot (it does not change when the underlying data does). Archived
 * reports stay readable at the same URL, marked as archived and noindex.
 */
const ResearchReport = () => {
  const { slug } = useParams();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['research', slug],
    queryFn: async () => (await researchApi.get(slug)).data,
    staleTime: 10 * 60 * 1000,
    retry: (count, err) => count < 2 && !(err?.response?.status < 500),
  });
  // Reviewed plain-language summary; the description always states the data period.
  const ai = useAiContent('research', slug);

  if (isLoading) return <LocationLoading />;
  if (error || !data) {
    const missing = error?.response?.status === 404 || error?.response?.status === 400;
    return (
      <div className="container-custom py-16 max-w-lg text-center space-y-4">
        <Seo title={missing ? 'Research not found' : 'Research unavailable'} noindex />
        <h1 className="text-2xl font-extrabold text-secondary-900">{missing ? 'This research is not available' : 'Could not load this research'}</h1>
        <p className="text-secondary-600">{missing ? 'It may not be published yet, or the link may be wrong.' : 'Please try again in a moment.'}</p>
        <div className="flex justify-center gap-3">
          {!missing && <button type="button" onClick={() => refetch()} className="btn-primary">Try again</button>}
          <Link to="/research" className="btn-outline">All research</Link>
        </div>
      </div>
    );
  }

  const { report, snapshot, versions, related } = data;
  const period = describePeriod(snapshot);
  const crumbs = [{ name: 'Home', to: '/' }, { name: 'Research', to: '/research' }, { name: report.title }];
  const csvUrl = researchApi.csvUrl(report.slug);

  return (
    <div className="min-h-screen bg-secondary-50">
      <Seo
        {...researchMeta({ report, snapshot, ai: ai.data })}
        pageType="WebPage"
        jsonLd={report.indexable ? [...researchSchemas({ report, snapshot, csvUrl }), breadcrumbSchema(crumbs, report.path)] : undefined}
      />

      <header className="bg-white border-b border-secondary-100">
        <div className="container-custom py-6 sm:py-8 space-y-3 max-w-4xl">
          <Breadcrumbs items={crumbs} className="print:hidden" />
          <p className="text-xs font-bold uppercase tracking-widest text-primary-600">Buyntra research · {report.datasetTitle}</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-secondary-900">{report.title}</h1>
          {report.summary && <p className="text-secondary-700 text-base sm:text-lg">{report.summary}</p>}
          <p className="text-sm text-secondary-500">
            Data: {period} · Published {formatDay(report.datePublished)}
            {report.dateModified && report.dateModified !== report.datePublished ? ` · Updated ${formatDay(report.dateModified)}` : ''}
          </p>
          {report.archived && (
            <p role="status" className="rounded-lg bg-secondary-100 text-secondary-700 text-sm px-3 py-2">
              This research is archived. It is kept here so existing links keep working, but it is no longer updated.
            </p>
          )}
        </div>
      </header>

      <div className="container-custom py-8 max-w-4xl space-y-12">
        <ResearchBody report={report} snapshot={snapshot} csvUrl={csvUrl} versions={versions} />

        {!report.archived && <AiContentSection data={ai.data} title="In plain language" className="print:hidden" />}

        {related?.length > 0 && (
          <section aria-labelledby="related-research" className="space-y-3 print:hidden">
            <h2 id="related-research" className="text-lg sm:text-xl font-extrabold text-secondary-900">Related research</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {related.map((r) => (
                <li key={r.slug}>
                  <Link to={r.path} className="block bg-white rounded-xl border border-secondary-100 p-4 hover:border-primary-200 h-full">
                    <span className="block font-semibold text-secondary-900">{r.title}</span>
                    <span className="block text-xs text-secondary-500 mt-1">{r.period ? `Data: ${r.period.label}` : `Snapshot: ${formatDay(r.asOf)}`}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {(report.scope?.citySlug || report.scope?.categorySlug) && (
          <nav aria-label="Browse" className="text-sm text-secondary-600 print:hidden">
            Browse:{' '}
            {report.scope.citySlug && <Link className="text-primary-600 hover:underline" to={`/locations/${report.scope.stateSlug}/${report.scope.citySlug}`}>shops and services in {report.scope.cityName}</Link>}
            {report.scope.citySlug && report.scope.categorySlug && ' · '}
            {report.scope.categorySlug && <Link className="text-primary-600 hover:underline" to={`/products/c/${report.scope.categorySlug}`}>{report.scope.categoryName} products</Link>}
          </nav>
        )}
      </div>
    </div>
  );
};

export default ResearchReport;
