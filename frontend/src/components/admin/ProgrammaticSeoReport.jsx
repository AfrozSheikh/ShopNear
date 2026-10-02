import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircleIcon, ExclamationTriangleIcon, Squares2X2Icon } from '@heroicons/react/24/outline';
import { adminApi } from '../../api/admin';

const STATUS_TONES = {
  noindex: 'text-amber-700',
  skip: 'text-secondary-500',
  invalid: 'text-red-600',
};

const num = (v) => (v == null ? '—' : v);

/**
 * Content Health section: every data-generated page template, how many pages
 * it produces and how many clear the indexing rules (bd/src/services/pseoService.js,
 * the same report as `npm run seo:audit`). Read-only.
 */
const ProgrammaticSeoReport = () => {
  const { data: report, isLoading, isError } = useQuery({
    queryKey: ['admin-pseo-audit'],
    queryFn: () => adminApi.getProgrammaticSeoAudit().then((res) => res.data),
    staleTime: 5 * 60 * 1000,
  });

  return (
    <section className="card p-4 sm:p-6 mb-6">
      <div className="flex items-center gap-2 mb-1">
        <Squares2X2Icon className="h-5 w-5 text-primary-600" />
        <h2 className="text-lg font-bold text-secondary-900">Generated pages</h2>
      </div>
      <p className="text-sm text-secondary-500 mb-4 max-w-3xl">
        Pages built from listings (locations, categories, shops, products, comparisons). A page is indexed only when it has
        enough real content of its own; the rest stay available to visitors with noindex, or answer 404 when nothing is listed.
      </p>

      {isLoading && <p className="text-sm text-secondary-500">Checking generated pages…</p>}
      {isError && <p className="text-sm text-red-600">Could not load the generated-pages report.</p>}

      {report && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4 text-center">
            {[
              ['Indexable', report.totals.index],
              ['Noindex', report.totals.noindex],
              ['Skipped (empty)', report.totals.skip],
              ['Invalid', report.totals.invalid],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg border border-secondary-100 bg-white p-3">
                <p className="text-2xl font-bold text-secondary-900 tabular-nums">{value}</p>
                <p className="text-xs text-secondary-500">{label}</p>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto mb-4">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-secondary-500 border-b border-secondary-100">
                  <th className="py-2 pr-4">Template</th>
                  <th className="py-2 pr-4 text-right">Potential</th>
                  <th className="py-2 pr-4 text-right">Generated</th>
                  <th className="py-2 pr-4 text-right">Indexable</th>
                  <th className="py-2 pr-4 text-right">Noindex</th>
                  <th className="py-2 pr-4 text-right">Empty</th>
                  <th className="py-2 pr-4 text-right">Invalid</th>
                  <th className="py-2 pr-4 text-right">Duplicates</th>
                  <th className="py-2 text-right">Orphans</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-100 tabular-nums">
                {report.templates.map((t) => (
                  <React.Fragment key={t.key}>
                    <tr className="align-top">
                      <td className="py-2 pr-4">
                        <p className="font-medium text-secondary-900">{t.label}</p>
                        <p className="text-xs text-secondary-500 font-mono break-all">{t.urlPattern}</p>
                      </td>
                      <td className="py-2 pr-4 text-right">{num(t.potential)}</td>
                      <td className="py-2 pr-4 text-right">{num(t.valid)}</td>
                      <td className="py-2 pr-4 text-right font-semibold">{num(t.index)}</td>
                      <td className="py-2 pr-4 text-right">{num(t.noindex)}</td>
                      <td className="py-2 pr-4 text-right">{num(t.skip)}</td>
                      <td className={`py-2 pr-4 text-right ${t.invalid ? 'text-red-600 font-semibold' : ''}`}>{num(t.invalid)}</td>
                      <td className="py-2 pr-4 text-right">{num(t.duplicates)}</td>
                      <td className={`py-2 text-right ${t.orphans ? 'text-amber-700 font-semibold' : ''}`}>{num(t.orphans)}</td>
                    </tr>
                    {t.samples.length > 0 && (
                      <tr>
                        <td colSpan={9} className="pb-3 pt-0">
                          <details className="text-xs">
                            <summary className="cursor-pointer text-secondary-500">Why {t.samples.length === 1 ? 'one page is' : `${t.samples.length} pages are`} not indexed</summary>
                            <ul className="mt-1 space-y-0.5">
                              {t.samples.map((s) => (
                                <li key={s.path} className="flex flex-wrap gap-x-2">
                                  <span className={`font-semibold ${STATUS_TONES[s.status] || ''}`}>{s.status}</span>
                                  {s.status === 'skip' || s.status === 'invalid'
                                    ? <span className="font-mono text-secondary-700 break-all">{s.path}</span>
                                    : <Link to={s.path} className="font-mono text-primary-700 hover:underline break-all">{s.path}</Link>}
                                  <span className="text-secondary-500">— {s.reasons.join('; ')}</span>
                                </li>
                              ))}
                            </ul>
                          </details>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>

          {report.sitemap.indexNotInSitemap.length || report.sitemap.sitemapNotIndexable.length ? (
            <div className="text-sm text-red-700 mb-4">
              <p className="flex items-center gap-2 font-semibold"><ExclamationTriangleIcon className="h-5 w-5" /> The sitemap and the indexing rules disagree.</p>
              <ul className="list-disc pl-6 text-xs mt-1">
                {report.sitemap.indexNotInSitemap.map((p) => <li key={p}>Indexable but not in the sitemap: {p}</li>)}
                {report.sitemap.sitemapNotIndexable.map((p) => <li key={p}>In the sitemap but not indexable: {p}</li>)}
              </ul>
            </div>
          ) : (
            <p className="flex items-center gap-2 text-sm text-emerald-700 mb-4">
              <CheckCircleIcon className="h-5 w-5" /> The sitemap lists exactly the indexable generated pages ({report.sitemap.urls} URLs in total).
            </p>
          )}

          <h3 className="text-sm font-semibold text-secondary-800 mb-2">Considered, not built</h3>
          <ul className="space-y-1 text-sm text-secondary-600 mb-3">
            {report.considered.map((c) => (
              <li key={c.key}>
                <span className="font-medium text-secondary-800">{c.label}</span>: {c.qualifying} of {c.candidates} candidate pages would have {c.rule}. {c.decision}
              </li>
            ))}
          </ul>

          <p className="text-xs text-secondary-500">
            Rules — locations: {report.rules.location}; categories: {report.rules.category}; comparisons: {report.rules.comparison}.
            Checked {new Date(report.generatedAt).toLocaleString('en-IN')}. Same report from the command line: <code>npm run seo:audit</code>.
          </p>
        </>
      )}
    </section>
  );
};

export default ProgrammaticSeoReport;
