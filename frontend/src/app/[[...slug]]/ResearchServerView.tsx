import React, { ReactNode } from 'react';
import ServerPageShell, { ServerLink } from './ServerPageShell';
import ResearchReportViewJs, { formatDate as formatDateJs } from '../../components/research/ResearchReportView';
import { pageSchema as pageSchemaJs, researchPageSchema as researchPageSchemaJs } from '../../seo/schema';
import { RESEARCH_INDEX } from '../../seo/config';
import { plainText as plainTextJs } from '../../seo/entityMeta';

/**
 * Server-rendered research pages: a published report (the same view the app
 * renders, without the chart, whose numbers are in the table) and the
 * /research index, with their structured data.
 */

type ReportSummary = { slug: string; title: string; summary?: string; topicLabel?: string; datePublished?: string; dateModified?: string; scope?: { citySlug?: string } };
export type ResearchReport = ReportSummary & { archived?: boolean; [key: string]: unknown };

// Plain-JS helpers: TypeScript misreads their JSDoc as types.
/* eslint-disable @typescript-eslint/no-explicit-any */
const ResearchReportView = ResearchReportViewJs as React.ComponentType<any>;
const researchPageSchema = researchPageSchemaJs as (report: unknown, options: Record<string, unknown>) => unknown;
const pageSchema = pageSchemaJs as (options: Record<string, any>) => unknown;
const formatDate = formatDateJs as (value: unknown) => string;
const plainText = plainTextJs as (value: unknown) => string;
/* eslint-enable @typescript-eslint/no-explicit-any */

const nextLink = (href: string, children: ReactNode, className?: string) => (
  <ServerLink href={href} className={className}>{children}</ServerLink>
);

export function ResearchReportServerView({ report, related, csvUrl, aiSummary = null }: { report: ResearchReport; related: ReportSummary[]; csvUrl: string; aiSummary?: unknown }) {
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Research', path: '/research' },
    { name: plainText(report.title), path: `/research/${report.slug}` },
  ];
  return (
    <ServerPageShell crumbs={crumbs} schema={researchPageSchema(report, { csvUrl })}>
      <ResearchReportView report={report} renderLink={nextLink} related={related} csvHref={csvUrl} aiSummary={aiSummary} />
    </ServerPageShell>
  );
}

export function ResearchIndexServerView({ reports }: { reports: ReportSummary[] }) {
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Research', path: '/research' }];
  const schema = reports.length
    ? pageSchema({
      path: '/research',
      name: RESEARCH_INDEX.title,
      description: RESEARCH_INDEX.description,
      pageType: 'CollectionPage',
      breadcrumbs: crumbs,
      itemList: { items: reports.map((r) => ({ ...r, name: plainText(r.title) })), itemPath: (r: ReportSummary) => `/research/${r.slug}` },
    })
    : null;
  return (
    <ServerPageShell crumbs={crumbs} schema={schema}>
      <header className="space-y-2">
        <h1 className="text-2xl font-extrabold text-secondary-900 sm:text-3xl">{RESEARCH_INDEX.title}</h1>
        <p className="max-w-3xl text-secondary-700">{RESEARCH_INDEX.description}</p>
      </header>
      {reports.length ? (
        <ul className="grid gap-4 md:grid-cols-2">
          {reports.map((r) => (
            <li key={r.slug} className="rounded-2xl border border-secondary-100 bg-white p-5">
              <p className="text-xs font-bold uppercase tracking-widest text-primary-600">{r.topicLabel}</p>
              <h2 className="mt-1 text-lg font-bold"><ServerLink href={`/research/${r.slug}`}>{plainText(r.title)}</ServerLink></h2>
              {r.summary && <p className="mt-1 text-sm text-secondary-600">{plainText(r.summary)}</p>}
              <p className="mt-2 text-xs text-secondary-500">Published {formatDate(r.datePublished)} · updated {formatDate(r.dateModified)}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-secondary-600">No research has been published yet.</p>
      )}
    </ServerPageShell>
  );
}
