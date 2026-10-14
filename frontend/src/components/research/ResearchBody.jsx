import React, { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownTrayIcon, PrinterIcon } from '@heroicons/react/24/outline';
import ResearchTable from './ResearchTable';
import { formatValue, formatChange, formatDay, describePeriod, SOURCE_TYPE_LABELS, NOT_AVAILABLE } from './researchFormat';

const ResearchChart = lazy(() => import('./ResearchChart'));

const Section = ({ id, title, children }) => (
  <section aria-labelledby={id} className="space-y-3 break-inside-avoid-page">
    <h2 id={id} className="text-lg sm:text-xl font-extrabold text-secondary-900">{title}</h2>
    {children}
  </section>
);

const Fact = ({ label, children }) => (
  <div className="min-w-0">
    <dt className="text-xs font-semibold uppercase tracking-wider text-secondary-400">{label}</dt>
    <dd className="text-sm text-secondary-800 mt-0.5">{children}</dd>
  </div>
);

/**
 * The body of a research report, in the order a reader needs it: findings,
 * then how they were produced, then the data, then interpretation and
 * limitations. Used by the public page and the admin preview.
 *
 * Everything shown comes from the snapshot; `report.interpretation` is the
 * only editorial text, and it is labelled as such.
 */
const ResearchBody = ({ report, snapshot, csvUrl, versions = [], preview = false }) => {
  const result = snapshot.result || {};
  const tables = result.tables || [];
  const tableByKey = new Map(tables.map((t) => [t.key, t]));
  const sourceText = (snapshot.sources || []).map((s) => s.name).join('; ');
  const meets = result.meetsMinimums;

  return (
    <div className="space-y-10">
      {/* At a glance — when and what, before any number */}
      <dl className="grid gap-4 grid-cols-2 lg:grid-cols-4 bg-white rounded-2xl border border-secondary-100 p-4 sm:p-5">
        <Fact label="Data period">{describePeriod(snapshot)}</Fact>
        <Fact label="Source">{sourceText}</Fact>
        <Fact label="Sample">
          {(result.sample || []).length
            ? result.sample.map((s) => <span key={s.label} className="block">{formatValue(s.value)} {s.label.toLowerCase()}</span>)
            : NOT_AVAILABLE}
        </Fact>
        <Fact label="Published">
          {report.datePublished ? formatDay(report.datePublished) : 'Not published'}
          {report.dateModified && report.dateModified !== report.datePublished && <span className="block text-secondary-500">Updated {formatDay(report.dateModified)}</span>}
          <span className="block text-secondary-500">Version {snapshot.version} · method v{snapshot.methodologyVersion}</span>
        </Fact>
      </dl>

      {!meets && (
        <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">Insufficient data for a reliable estimate.</p>
          {(result.minimumReasons || []).length > 0 && <p className="mt-1">This calculation found {result.minimumReasons.join('; ')}.</p>}
        </div>
      )}

      {result.findings?.length > 0 && (
        <Section id="key-findings" title="Key findings">
          <ul className="space-y-2 list-disc pl-5 text-secondary-800">
            {result.findings.map((f) => <li key={f}>{f}</li>)}
          </ul>
          <p className="text-xs text-secondary-500">Observed in {sourceText.toLowerCase()} for the period above; see the methodology and limitations below.</p>
        </Section>
      )}

      {report.researchQuestion && (
        <Section id="question" title="Research question">
          <p className="text-secondary-800">{report.researchQuestion}</p>
        </Section>
      )}

      <Section id="methodology" title="Methodology">
        {result.methodology?.summary && <p className="text-secondary-800">{result.methodology.summary}</p>}
        {result.methodology?.steps?.length > 0 && (
          <ol className="list-decimal pl-5 space-y-1 text-sm text-secondary-700">
            {result.methodology.steps.map((s) => <li key={s}>{s}</li>)}
          </ol>
        )}
        <div className="grid gap-4 sm:grid-cols-2 text-sm">
          {result.methodology?.included?.length > 0 && (
            <div><h3 className="font-semibold text-secondary-900">Included</h3><ul className="list-disc pl-5 text-secondary-700">{result.methodology.included.map((s) => <li key={s}>{s}</li>)}</ul></div>
          )}
          {result.methodology?.excluded?.length > 0 && (
            <div><h3 className="font-semibold text-secondary-900">Excluded</h3><ul className="list-disc pl-5 text-secondary-700">{result.methodology.excluded.map((s) => <li key={s}>{s}</li>)}</ul></div>
          )}
        </div>
      </Section>

      {tables.some((t) => t.rows.length) && (
        <Section id="results" title="Results">
          <Suspense fallback={<div className="h-40 rounded-xl bg-secondary-100 animate-pulse" aria-hidden="true" />}>
            <div className="grid gap-6 lg:grid-cols-2 print:hidden">
              {(result.charts || []).map((c) => (
                <ResearchChart key={c.key} chart={c} table={tableByKey.get(c.table)} source={sourceText} />
              ))}
            </div>
          </Suspense>
          <div className="space-y-6">
            {tables.map((t) => <ResearchTable key={t.key} table={t} />)}
          </div>
        </Section>
      )}

      {result.comparison && (
        <Section id="comparison" title="Compared with the previous period">
          <p className="text-sm text-secondary-600">
            {result.comparison.current.label} against {result.comparison.previous.label}, the {result.comparison.current.months.length}{' '}
            {result.comparison.current.months.length === 1 ? 'month' : 'months'} immediately before it.
          </p>
          <div className="overflow-x-auto rounded-xl border border-secondary-100 bg-white" tabIndex={0} role="region" aria-label="Period comparison (scrolls sideways)">
            <table className="min-w-full text-sm">
              <caption className="sr-only">Previous period, current period, absolute and percentage change</caption>
              <thead className="bg-secondary-50 text-secondary-600">
                <tr>
                  <th scope="col" className="px-4 py-2.5 text-left font-semibold">Measure</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-semibold whitespace-nowrap">{result.comparison.previous.label}</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-semibold whitespace-nowrap">{result.comparison.current.label}</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-semibold">Difference</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-semibold">Change</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-100">
                {result.comparison.rows.map((r) => (
                  <tr key={r.metric}>
                    <th scope="row" className="px-4 py-2.5 text-left font-medium text-secondary-900">{r.metric}</th>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatValue(r.previous, r.unit)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatValue(r.current, r.unit)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{r.absolute !== null ? `${r.absolute > 0 ? '+' : ''}${formatValue(r.absolute, r.unit)}` : '—'}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatChange(r.percent) ?? <span title={r.note || ''}>—<span className="sr-only">{r.note || NOT_AVAILABLE}</span></span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {result.comparison.rows.some((r) => r.note) && (
            <ul className="text-xs text-secondary-500">{result.comparison.rows.filter((r) => r.note).map((r) => <li key={r.metric}>{r.metric}: {r.note}</li>)}</ul>
          )}
        </Section>
      )}

      {report.interpretation && (
        <Section id="interpretation" title="Interpretation">
          <div className="rounded-xl border-l-4 border-primary-300 bg-primary-50/50 p-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary-700">Editorial interpretation by the Buyntra team — not part of the data</p>
            {report.interpretation.split(/\n+/).map((p) => <p key={p} className="text-secondary-800">{p}</p>)}
          </div>
        </Section>
      )}

      <Section id="limitations" title="Limitations">
        <ul className="list-disc pl-5 space-y-1 text-secondary-800">
          {(result.limitations || []).map((l) => <li key={l}>{l}</li>)}
        </ul>
      </Section>

      <Section id="sources" title="How the data was collected">
        <ul className="space-y-3">
          {(snapshot.sources || []).map((s) => (
            <li key={s.name} className="text-sm">
              <p className="font-semibold text-secondary-900">{s.name} <span className="font-normal text-secondary-500">· {SOURCE_TYPE_LABELS[s.type] || s.type}</span></p>
              <p className="text-secondary-700">{s.description}</p>
            </li>
          ))}
        </ul>
        <p className="text-sm text-secondary-600">
          Only aggregated figures are published. Groups below the minimum number of customers, shops or records are combined or left out, and no customer, order or booking details are shown.
          {!preview && <> Generated {formatDay(snapshot.generatedAt)}.</>}
        </p>
        {versions.length > 1 && (
          <details className="text-sm">
            <summary className="cursor-pointer font-semibold text-secondary-800">Version history</summary>
            <ul className="mt-2 space-y-1 text-secondary-600">
              {versions.map((v) => (
                <li key={v.version}>Version {v.version} — generated {formatDay(v.generatedAt)}, data {v.period || `snapshot on ${formatDay(v.asOf)}`}, method v{v.methodologyVersion}</li>
              ))}
            </ul>
          </details>
        )}
      </Section>

      {!preview && meets && (
        <div className="flex flex-wrap gap-3 print:hidden">
          {csvUrl && (
            <a href={csvUrl} className="btn-outline inline-flex items-center gap-2" download>
              <ArrowDownTrayIcon className="h-4 w-4" aria-hidden="true" /> Download data (CSV)
            </a>
          )}
          <button type="button" onClick={() => window.print()} className="btn-outline inline-flex items-center gap-2">
            <PrinterIcon className="h-4 w-4" aria-hidden="true" /> Print or save as PDF
          </button>
          <Link to="/research" className="self-center text-sm font-semibold text-primary-600 hover:text-primary-700">All research →</Link>
        </div>
      )}
    </div>
  );
};

export default ResearchBody;
