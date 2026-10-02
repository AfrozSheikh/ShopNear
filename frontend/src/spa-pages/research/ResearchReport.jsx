import React, { Suspense, lazy, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Seo from '../../components/seo/Seo';
import Breadcrumbs from '../../components/seo/Breadcrumbs';
import ResearchReportView from '../../components/research/ResearchReportView';
import { researchApi } from '../../api/research';
import { researchPageSchema } from '../../seo/schema';
import { researchMeta } from '../../seo/config';
import { plainText } from '../../seo/entityMeta';
import { usePublishedContent } from '../../api/aiContent';

// Charts load after the page: the table carries the same numbers.
const ResearchChart = lazy(() => import('../../components/research/ResearchChart'));

const renderLink = (href, children, className) => <Link to={href} className={className}>{children}</Link>;

/** /research/<slug>: one published report (its published version only). */
const ResearchReport = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const aiSummary = usePublishedContent('research', slug, 'research-summary');
  const { data: report, isLoading, error } = useQuery({
    queryKey: ['research', slug],
    queryFn: () => researchApi.get(slug).then((res) => res.data.report),
    retry: (count, err) => err?.response?.status !== 404 && count < 1,
    staleTime: 5 * 60 * 1000,
  });
  const { data: list } = useQuery({
    queryKey: ['research-list'],
    queryFn: () => researchApi.list().then((res) => res.data),
    staleTime: 5 * 60 * 1000,
  });

  const status = error?.response?.status;
  useEffect(() => {
    if (status === 404 || status === 400) navigate('/404', { replace: true });
  }, [status, navigate]);

  if (isLoading || !report) {
    return (
      <div className="min-h-screen bg-secondary-50">
        <div className="container-custom py-10 space-y-4" aria-busy="true">
          <div className="h-5 w-48 rounded bg-secondary-200 animate-pulse" />
          <div className="h-9 w-96 max-w-full rounded bg-secondary-200 animate-pulse" />
          <div className="h-40 rounded-2xl bg-white border border-secondary-100 animate-pulse" />
        </div>
      </div>
    );
  }

  const csvHref = researchApi.csvUrl(report.slug);
  const meta = researchMeta(report);
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Research', path: '/research' },
    { name: plainText(report.title), path: `/research/${report.slug}` },
  ];
  // Reports about the same place, then the most recent others.
  const related = (list?.reports || [])
    .filter((r) => r.slug !== report.slug)
    .sort((a, b) => Number(b.scope?.citySlug === report.scope?.citySlug) - Number(a.scope?.citySlug === report.scope?.citySlug))
    .slice(0, 3);

  return (
    <>
      <Seo
        title={meta.title}
        description={meta.description}
        path={`/research/${report.slug}`}
        type="article"
        noindex={report.archived}
        jsonLd={researchPageSchema(report, { csvUrl: csvHref })}
      />
      <div className="min-h-screen bg-secondary-50 print:bg-white">
        <div className="container-custom max-w-5xl py-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
            <Breadcrumbs items={crumbs} />
            <button type="button" onClick={() => window.print()} className="text-sm font-semibold text-primary-700 hover:underline">
              Print / save as PDF
            </button>
          </div>
          <ResearchReportView
            report={report}
            renderLink={renderLink}
            related={related}
            csvHref={csvHref}
            aiSummary={aiSummary}
            chart={<Suspense fallback={<div className="h-64 rounded-xl bg-white border border-secondary-100" />}><ResearchChart report={report} /></Suspense>}
          />
        </div>
      </div>
    </>
  );
};

export default ResearchReport;
