import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Seo from '../../components/seo/Seo';
import Breadcrumbs from '../../components/seo/Breadcrumbs';
import { researchApi } from '../../api/research';
import { pageSchema } from '../../seo/schema';
import { RESEARCH_INDEX } from '../../seo/config';
import { plainText } from '../../seo/entityMeta';
import { formatDate } from '../../components/research/ResearchReportView';

const CRUMBS = [{ name: 'Home', path: '/' }, { name: 'Research', path: '/research' }];

/**
 * /research: Buyntra's published research, and an honest note of what cannot
 * be researched yet. Indexed only once there is at least one report.
 */
const ResearchIndex = () => {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['research-list'],
    queryFn: () => researchApi.list().then((res) => res.data),
    staleTime: 5 * 60 * 1000,
  });
  const reports = data?.reports || [];

  return (
    <>
      <Seo
        title={RESEARCH_INDEX.title}
        description={RESEARCH_INDEX.description}
        path="/research"
        noindex={!reports.length}
        jsonLd={reports.length ? pageSchema({
          path: '/research',
          name: RESEARCH_INDEX.title,
          description: RESEARCH_INDEX.description,
          pageType: 'CollectionPage',
          breadcrumbs: CRUMBS,
          itemList: { items: reports.map((r) => ({ ...r, name: plainText(r.title) })), itemPath: (r) => `/research/${r.slug}` },
        }) : undefined}
      />
      <div className="min-h-screen bg-secondary-50">
        <div className="bg-white border-b border-secondary-100">
          <div className="container-custom py-8 space-y-3">
            <Breadcrumbs items={CRUMBS} />
            <h1 className="text-2xl sm:text-3xl font-extrabold text-secondary-900">{RESEARCH_INDEX.title}</h1>
            <p className="max-w-3xl text-secondary-700">{RESEARCH_INDEX.description}</p>
            <p className="max-w-3xl text-sm text-secondary-600">
              Every report states its data period, sample, method and limitations. Figures are aggregates; any group too small to
              protect people’s privacy or to be reliable is shown as “insufficient data”, never as a number.
            </p>
          </div>
        </div>
        <div className="container-custom py-8 space-y-8">
          {isLoading && <p className="text-secondary-500">Loading research…</p>}
          {isError && <p className="text-red-600">Research could not be loaded right now.</p>}
          {data && (reports.length ? (
            <ul className="grid gap-4 md:grid-cols-2">
              {reports.map((r) => (
                <li key={r.slug} className="rounded-2xl border border-secondary-100 bg-white p-5">
                  <p className="text-xs font-bold uppercase tracking-widest text-primary-600">{r.topicLabel}</p>
                  <h2 className="mt-1 text-lg font-bold text-secondary-900">
                    <Link to={`/research/${r.slug}`} className="hover:text-primary-700">{plainText(r.title)}</Link>
                  </h2>
                  {r.summary && <p className="mt-1 text-sm text-secondary-600">{plainText(r.summary)}</p>}
                  <p className="mt-2 text-xs text-secondary-500">Published {formatDate(r.datePublished)} · updated {formatDate(r.dateModified)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-2xl border border-secondary-100 bg-white p-5 text-secondary-600">
              No research has been published yet: there is not yet enough data for figures that clear our minimum samples.
            </p>
          ))}
          {data?.notProducible?.length > 0 && (
            <section aria-labelledby="not-yet" className="space-y-2">
              <h2 id="not-yet" className="text-lg font-bold text-secondary-900">What we cannot research yet</h2>
              <ul className="list-disc pl-5 text-sm text-secondary-600">
                {data.notProducible.map((t) => <li key={t.label}><span className="font-semibold">{t.label}:</span> {t.missing}</li>)}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
};

export default ResearchIndex;
