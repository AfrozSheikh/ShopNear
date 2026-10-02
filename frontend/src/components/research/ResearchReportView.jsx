import React from 'react';
import { plainText } from '../../seo/entityMeta';
import AiContentBlock from '../content/AiContentBlock';

/**
 * A published research report, laid out the same way on the server-rendered
 * page and in the app: summary, key findings, method, data, interpretation,
 * limitations, sources, versions. Observations (from the data) and the
 * editor's interpretation are always shown as separate sections. Groups that
 * did not clear the privacy/sample thresholds appear as "insufficient data",
 * never as numbers.
 *
 * @param {object}   report      GET /api/v1/research/:slug → data.report
 * @param {Function} renderLink  (href, children, className) => element (react-router or next/link)
 * @param {node}     [chart]     the chart, in the app only (the table always carries the same numbers)
 * @param {Array}    [related]   other published reports [{ slug, title }]
 * @param {string}   csvHref     download URL of the published figures
 */

export const formatDate = (value) =>
  value ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(value)) : '—';

export const formatValue = (value, unit) => {
  if (value === null || value === undefined || value === '') return '—';
  if (unit === 'INR') return `₹${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
  if (unit === '%') return `${value}%`;
  if (typeof value === 'number') return value.toLocaleString('en-IN');
  return plainText(value);
};

/** "1 January 2026 – 30 June 2026", or the single day for a snapshot. */
export const dataPeriodText = (report) => {
  const start = formatDate(report.dataStart);
  const end = formatDate(report.dataEnd);
  return start === end ? `${end} (snapshot of the listings that day)` : `${start} – ${end}`;
};

const SOURCE_KIND = {
  'first-party': 'Buyntra first-party data',
  'business-provided': 'Business-provided data',
  'user-submitted': 'User-submitted data',
  external: 'External / public data',
};

const sampleText = (sample = {}) =>
  Object.entries(sample)
    .map(([k, v]) => `${Number(v).toLocaleString('en-IN')} ${k.replace(/([A-Z])/g, ' $1').toLowerCase()}`)
    .join(', ');

const Section = ({ id, title, children }) => (
  <section aria-labelledby={id} className="space-y-3">
    <h2 id={id} className="text-xl font-extrabold text-secondary-900">{title}</h2>
    {children}
  </section>
);

const ResearchReportView = ({ report, renderLink, chart = null, related = [], csvHref, aiSummary = null }) => {
  const { result } = report;
  const unitNote = (c) => (c.unit && !['count', 'date'].includes(c.unit) ? ` (${c.unit === 'INR' ? '₹' : c.unit})` : '');
  return (
    <article className="space-y-8">
      <header className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-widest text-primary-600">Buyntra research · {report.topicLabel}</p>
        <h1 className="text-2xl font-extrabold leading-tight text-secondary-900 sm:text-3xl">{plainText(report.title)}</h1>
        {report.summary && <p className="max-w-3xl text-secondary-700">{plainText(report.summary)}</p>}
        <dl className="grid gap-x-6 gap-y-1 text-sm text-secondary-600 sm:grid-cols-2">
          <div><dt className="inline font-semibold">Data period: </dt><dd className="inline">{dataPeriodText(report)}</dd></div>
          <div><dt className="inline font-semibold">Sample: </dt><dd className="inline">{sampleText(result.sample)}</dd></div>
          <div><dt className="inline font-semibold">Published: </dt><dd className="inline">{formatDate(report.datePublished)}</dd></div>
          <div><dt className="inline font-semibold">Last updated: </dt><dd className="inline">{formatDate(report.dateModified)} (version {report.version})</dd></div>
        </dl>
        {report.archived && (
          <p role="note" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            This report has been archived. It is kept so existing references still work, but it is no longer maintained.
          </p>
        )}
      </header>

      {aiSummary && (
        <Section id="research-summary" title="Summary">
          <AiContentBlock item={aiSummary} />
          <p className="text-xs text-secondary-500">A plain-language summary of the findings below; the figures in the findings and tables are the authoritative ones.</p>
        </Section>
      )}

      <Section id="research-findings" title="Key findings">
        {result.findings?.length ? (
          <ul className="list-disc space-y-1.5 pl-5 text-secondary-800">
            {result.findings.map((f) => <li key={f}>{f}</li>)}
          </ul>
        ) : <p className="text-sm text-secondary-500">No finding cleared the thresholds for this period.</p>}
        <p className="text-xs text-secondary-500">Observed in Buyntra data for the period above; not a statement about the wider market.</p>
      </Section>

      <Section id="research-question" title="Research question">
        <p className="text-secondary-700">{report.question}</p>
      </Section>

      <Section id="research-method" title="Methodology">
        <ol className="list-decimal space-y-1.5 pl-5 text-sm text-secondary-700">
          {result.methodology.map((m) => <li key={m}>{m}</li>)}
        </ol>
        <p className="text-xs text-secondary-500">
          Methodology version {report.methodologyVersion}; figures generated {formatDate(report.generatedAt)}. Groups are reported only above fixed
          minimums of listings, shops, orders and customers, so no figure describes a single shop or a handful of people.
        </p>
      </Section>

      <Section id="research-data" title="Results">
        {chart}
        {result.rows.length > 0 && (
          <div className="overflow-x-auto rounded-xl border border-secondary-200 bg-white">
            <table className="min-w-full text-sm">
              <caption className="px-4 py-2 text-left text-xs text-secondary-500">
                {report.topicLabel}{report.scope?.placeName ? ` — ${plainText(report.scope.placeName)}` : ''}. Data period: {dataPeriodText(report)}. Source: Buyntra.
              </caption>
              <thead className="bg-secondary-50">
                <tr>
                  {result.columns.map((c) => (
                    <th key={c.key} scope="col" className={`whitespace-nowrap px-4 py-2 text-xs font-semibold uppercase tracking-wide text-secondary-600 ${c.key === 'label' ? 'text-left' : 'text-right'}`}>
                      {c.label}{unitNote(c)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-100 tabular-nums">
                {result.rows.map((row) => (
                  <tr key={row.key}>
                    {result.columns.map((c, i) => (i === 0 ? (
                      <th key={c.key} scope="row" className="px-4 py-2 text-left font-medium text-secondary-900">{formatValue(row[c.key])}</th>
                    ) : (
                      <td key={c.key} className="whitespace-nowrap px-4 py-2 text-right text-secondary-700">{formatValue(row[c.key], c.unit)}</td>
                    )))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {result.comparisons?.length > 0 && (
          <div className="overflow-x-auto rounded-xl border border-secondary-200 bg-white">
            <table className="min-w-full text-sm">
              <caption className="px-4 py-2 text-left text-xs text-secondary-500">Comparison with the previous period of the same length</caption>
              <thead className="bg-secondary-50">
                <tr>
                  {['Measure', 'Previous period', 'Value', 'Current period', 'Value', 'Change', 'Change (%)'].map((h, i) => (
                    <th key={i} scope="col" className="whitespace-nowrap px-4 py-2 text-left text-xs font-semibold uppercase tracking-wide text-secondary-600">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-100 tabular-nums">
                {result.comparisons.map((c) => (
                  <tr key={c.metric}>
                    <th scope="row" className="px-4 py-2 text-left font-medium">{c.metric}</th>
                    <td className="px-4 py-2">{c.previousPeriod}</td>
                    <td className="px-4 py-2">{formatValue(c.previous)}</td>
                    <td className="px-4 py-2">{c.currentPeriod}</td>
                    <td className="px-4 py-2">{formatValue(c.current)}</td>
                    <td className="px-4 py-2">{formatValue(c.absolute)}</td>
                    <td className="px-4 py-2">{c.percent == null ? 'n/a (no earlier activity)' : `${c.percent > 0 ? '+' : ''}${c.percent}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {(result.notes || []).map((n) => <p key={n} className="text-sm text-secondary-600">{n}</p>)}
        {result.suppressed?.length > 0 && (
          <div className="text-sm text-secondary-600">
            <p className="font-semibold">Insufficient data for a reliable estimate:</p>
            <ul className="mt-1 list-disc pl-5">
              {result.suppressed.map((s) => <li key={`${s.key}-${s.reason}`}>{plainText(s.label)} — {s.reason}</li>)}
            </ul>
          </div>
        )}
      </Section>

      {report.interpretation && (
        <Section id="research-interpretation" title="Editorial interpretation">
          <p className="text-xs font-semibold uppercase tracking-wide text-secondary-500">The editor’s reading of the figures above, not a finding of the data.</p>
          {plainText(report.interpretation).split(/\n{2,}/).map((p) => <p key={p} className="text-secondary-700">{p}</p>)}
        </Section>
      )}

      <Section id="research-limitations" title="Limitations">
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-secondary-700">
          {result.limitations.map((l) => <li key={l}>{plainText(l)}</li>)}
        </ul>
      </Section>

      <Section id="research-sources" title="Sources and how the data was collected">
        <ul className="space-y-2 text-sm text-secondary-700">
          {result.sources.map((s) => (
            <li key={s.key}>
              <span className="font-semibold">{s.label}</span>
              <span className="ml-2 rounded-full bg-secondary-100 px-2 py-0.5 text-xs text-secondary-600">{SOURCE_KIND[s.kind] || s.kind}</span>
              <p className="text-secondary-600">{s.detail}</p>
            </li>
          ))}
        </ul>
        <p className="text-sm">
          <a href={csvHref} className="font-semibold text-primary-700 hover:underline" download>Download the data (CSV, opens in Excel)</a>
          <span className="text-secondary-500"> · aggregated figures only, with the source, period and version in the file header.</span>
        </p>
      </Section>

      {report.versions?.length > 1 && (
        <Section id="research-versions" title="Version history">
          <ul className="text-sm text-secondary-600">
            {report.versions.map((v) => (
              <li key={v.version}>Version {v.version}: published {formatDate(v.publishedAt)}, data {formatDate(v.dataStart)} – {formatDate(v.dataEnd)}, methodology version {v.methodologyVersion}</li>
            ))}
          </ul>
        </Section>
      )}

      {related.length > 0 && (
        <Section id="research-related" title="Related research">
          <ul className="space-y-1 text-sm">
            {related.map((r) => <li key={r.slug}>{renderLink(`/research/${r.slug}`, plainText(r.title), 'font-semibold text-primary-700 hover:underline')}</li>)}
          </ul>
        </Section>
      )}

      <p className="text-sm">{renderLink('/research', 'All Buyntra research', 'text-primary-700 hover:underline')}</p>
    </article>
  );
};

export default ResearchReportView;
