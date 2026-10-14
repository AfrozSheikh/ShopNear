import React, { useId } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { SparklesIcon } from '@heroicons/react/24/outline';
import { aiContentApi } from '../../api/aiContent';
import { safeInternalPath } from '../../seo/links';

/**
 * Published AI-assisted content for one page, read from storage (never
 * generated on the fly). Pages also read `metadata` from it for their head tags.
 */
export const useAiContent = (type, id) =>
  useQuery({
    queryKey: ['ai-content', type, id],
    queryFn: async () => (await aiContentApi.getPublished(type, id)).data,
    enabled: Boolean(type && id),
    staleTime: 10 * 60 * 1000,
    retry: false,
  });

const formatDay = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

/**
 * Overview, FAQ and related links, shown beside — never instead of — what the
 * seller or Buyntra wrote, and labelled as AI-assisted and reviewed. Renders
 * nothing when there is no published content, so pages are otherwise unchanged.
 */
const AiContentSection = ({ data, title = 'Overview', className = '' }) => {
  const headingId = useId();
  const content = data?.content || {};
  const { overview, faq, links, research_summary: research } = content;
  const safeLinks = (links?.links || []).map((l) => ({ ...l, to: safeInternalPath(l.path) })).filter((l) => l.to);
  if (!overview && !faq?.faq?.length && !safeLinks.length && !research) return null;

  return (
    <section aria-labelledby={headingId} className={`space-y-5 ${className}`}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id={headingId} className="text-lg sm:text-xl font-extrabold text-secondary-900">{title}</h2>
        <p className="text-xs text-secondary-500 inline-flex items-center gap-1">
          <SparklesIcon className="h-3.5 w-3.5" aria-hidden="true" />
          AI-assisted from Buyntra listing data, reviewed by the Buyntra team{data.publishedAt ? ` · ${formatDay(data.publishedAt)}` : ''}
        </p>
      </div>

      {research && (
        <div className="space-y-3 text-secondary-800">
          <p className="font-medium">{research.executiveSummary}</p>
          {(research.explanation || []).map((p) => <p key={p}>{p}</p>)}
          {research.chartSummaries?.length > 0 && (
            <ul className="list-disc pl-5 text-sm text-secondary-700">{research.chartSummaries.map((c) => <li key={c}>{c}</li>)}</ul>
          )}
        </div>
      )}

      {overview && (
        <div className="space-y-3 text-secondary-800">
          <p className="font-medium">{overview.summary}</p>
          {(overview.paragraphs || []).map((p) => <p key={p}>{p}</p>)}
          {overview.highlights?.length > 0 && (
            <ul className="list-disc pl-5 space-y-1 text-sm text-secondary-700">{overview.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
          )}
        </div>
      )}

      {faq?.faq?.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-bold text-secondary-900">Questions and answers</h3>
          {faq.faq.map((f) => (
            <details key={f.question} className="group rounded-xl border border-secondary-100 bg-white">
              <summary className="cursor-pointer list-none px-4 py-3 font-semibold text-sm text-secondary-900 flex justify-between gap-3">
                {f.question}
                <span aria-hidden="true" className="text-secondary-400 group-open:rotate-180 transition-transform">⌄</span>
              </summary>
              <p className="px-4 pb-3 text-sm text-secondary-700">{f.answer}</p>
            </details>
          ))}
        </div>
      )}

      {safeLinks.length > 0 && (
        <nav aria-label="Related on Buyntra" className="text-sm">
          <h3 className="font-bold text-secondary-900 mb-2">Related on Buyntra</h3>
          <ul className="flex flex-wrap gap-2">
            {safeLinks.map((l) => (
              <li key={l.to}><Link to={l.to} className="inline-block px-3 py-1.5 rounded-full bg-secondary-50 border border-secondary-100 text-primary-700 hover:bg-primary-50">{l.anchor}</Link></li>
            ))}
          </ul>
        </nav>
      )}
    </section>
  );
};

export default AiContentSection;
