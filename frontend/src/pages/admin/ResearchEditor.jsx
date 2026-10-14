import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { CheckCircleIcon, XCircleIcon, MinusCircleIcon } from '@heroicons/react/24/solid';
import { adminResearchApi } from '../../api/research';
import { Spinner } from '../../components/ui/Loader';
import ResearchBody from '../../components/research/ResearchBody';
import { formatValue, formatChange, formatDay } from '../../components/research/researchFormat';
import { STATUS_STYLES, PERIOD_LABELS, errorText } from './Research';
import SerpPreview from '../../components/seo/SerpPreview';
import { researchMeta } from '../../seo/metadata';

const input = 'w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-300';
const TEXT_FIELDS = [
  { key: 'title', label: 'Title', max: 110, rows: 1, help: 'Shown as the page title. Name the period the data covers.' },
  { key: 'summary', label: 'Summary', max: 300, rows: 3, help: 'Used as the page introduction and meta description (50–300 characters).' },
  { key: 'researchQuestion', label: 'Research question', max: 300, rows: 2, help: 'What the report answers, in one sentence.' },
  { key: 'interpretation', label: 'Interpretation (optional)', max: 3000, rows: 5, help: 'Editorial reading of the results. Shown under its own heading, labelled as interpretation, never mixed with the findings.' },
  { key: 'extraLimitations', label: 'Extra limitations (optional)', max: 1500, rows: 3, help: 'One per line. Added to the limitations the dataset already states, on the next calculation.' },
];

const CheckIcon = ({ check }) => {
  if (check.passed) return <CheckCircleIcon className="h-5 w-5 text-emerald-500 shrink-0" aria-label="Passed" />;
  if (!check.required) return <MinusCircleIcon className="h-5 w-5 text-gray-300 shrink-0" aria-label="Optional" />;
  return <XCircleIcon className="h-5 w-5 text-red-500 shrink-0" aria-label="Failing" />;
};

/**
 * /admin/research/:id — edit, calculate, review, preview and publish one report.
 * Workflow: draft → calculate → send for review → (checks pass) → publish.
 * Recalculating creates a new version; the public page keeps showing the
 * published version until a reviewer publishes the new one.
 */
const ResearchEditor = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ['admin-research', id], queryFn: async () => (await adminResearchApi.get(id)).data });
  const [text, setText] = useState(null);
  const [viewVersion, setViewVersion] = useState(null);

  useEffect(() => {
    if (data?.report) setText(Object.fromEntries(TEXT_FIELDS.map((f) => [f.key, data.report[f.key] || ''])));
  }, [data?.report]);

  const versionQuery = useQuery({
    queryKey: ['admin-research', id, 'version', viewVersion],
    queryFn: async () => (await adminResearchApi.version(id, viewVersion)).data.snapshot,
    enabled: Boolean(viewVersion && data?.latest && viewVersion !== data.latest.version),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-research'] });
  };
  const run = (fn, success) => ({
    mutationFn: fn,
    onSuccess: () => { toast.success(success); refresh(); },
    onError: (e) => toast.error(errorText(e)),
  });
  const save = useMutation(run(() => adminResearchApi.update(id, text), 'Saved'));
  const generate = useMutation(run(() => adminResearchApi.generate(id), 'Calculated — review the new version below'));
  const action = useMutation({
    mutationFn: ({ name, version }) => adminResearchApi.action(id, name, version ? { version } : {}),
    onSuccess: (_, { name }) => { toast.success({ submit: 'Sent for review', return: 'Returned to draft', publish: 'Published', archive: 'Archived', restore: 'Restored as draft' }[name]); refresh(); },
    onError: (e) => toast.error(errorText(e)),
  });
  const remove = useMutation({
    mutationFn: () => adminResearchApi.remove(id),
    onSuccess: () => { toast.success('Draft deleted'); refresh(); navigate('/admin/research'); },
    onError: (e) => toast.error(errorText(e)),
  });

  if (isLoading || (data && !text)) return <div className="p-10 flex justify-center"><Spinner /></div>;
  if (error) return <p className="text-sm text-red-600">{errorText(error)}</p>;

  const { report, dataset, checks, snapshots, latest, url } = data;
  const dirty = TEXT_FIELDS.some((f) => (report[f.key] || '') !== text[f.key]);
  const blocking = checks.filter((c) => c.required && !c.passed);
  const shown = viewVersion && viewVersion !== latest?.version ? versionQuery.data : latest;
  const busy = save.isPending || generate.isPending || action.isPending;
  const previewReport = { ...report, ...text };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link to="/admin/research" className="text-sm text-primary-600 hover:underline">← All research</Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-gray-900 mr-auto">{report.title}</h1>
          <span className={`px-2 py-0.5 rounded-md border text-xs font-semibold ${STATUS_STYLES[report.status]}`}>{report.status}</span>
        </div>
        <p className="text-sm text-gray-500">
          {dataset.title}{report.scope.cityName ? ` · ${report.scope.cityName}, ${report.scope.stateName}` : ' · All of Buyntra'}{report.scope.categoryName ? ` · ${report.scope.categoryName}` : ''}
          {dataset.period ? ` · ${PERIOD_LABELS[report.period.preset]}${report.period.preset === 'custom' ? ` (${report.period.start} to ${report.period.end})` : ''}` : ' · point-in-time snapshot'}
          {report.everPublished && <> · <a href={url.replace(/^https:\/\/www\.buyntra\.in/, '')} className="text-primary-600 hover:underline">/research/{report.slug}</a></>}
        </p>
      </div>

      {/* Workflow actions */}
      <section aria-label="Workflow" className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-wrap items-center gap-2">
        {report.status !== 'archived' && (
          <button type="button" className="btn-primary" disabled={busy} onClick={() => generate.mutate()}>
            {generate.isPending ? 'Calculating…' : latest ? 'Recalculate (new version)' : 'Run calculation'}
          </button>
        )}
        {report.status === 'draft' && latest && <button type="button" className="btn-outline" disabled={busy || dirty} onClick={() => action.mutate({ name: 'submit' })}>Send for review</button>}
        {report.status === 'review' && <button type="button" className="btn-outline" disabled={busy} onClick={() => action.mutate({ name: 'return' })}>Return to draft</button>}
        {['review', 'published'].includes(report.status) && latest && latest.version !== report.publishedVersion && (
          <button type="button" className="btn-primary" disabled={busy || dirty || blocking.length > 0} onClick={() => action.mutate({ name: 'publish', version: latest.version })}>
            Publish version {latest.version}
          </button>
        )}
        {report.status !== 'archived' && report.everPublished && <button type="button" className="btn-outline" disabled={busy} onClick={() => action.mutate({ name: 'archive' })}>Archive</button>}
        {report.status === 'archived' && <button type="button" className="btn-outline" disabled={busy} onClick={() => action.mutate({ name: 'restore' })}>Restore as draft</button>}
        {!report.everPublished && (
          <button type="button" className="ml-auto text-sm text-red-600 hover:underline" disabled={busy}
            onClick={() => { if (window.confirm('Delete this draft and all its calculated versions?')) remove.mutate(); }}>
            Delete draft
          </button>
        )}
        {dirty && <p className="w-full text-xs text-amber-700">Save your text changes before sending for review or publishing.</p>}
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {/* Text */}
        <form className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }} aria-label="Report text">
          {TEXT_FIELDS.map((f) => (
            <label key={f.key} className="block space-y-1 text-sm text-gray-700">
              <span className="font-medium">{f.label} <span className="text-xs font-normal text-gray-400">{text[f.key].length}/{f.max}</span></span>
              {f.rows === 1
                ? <input value={text[f.key]} maxLength={f.max} onChange={(e) => setText((t) => ({ ...t, [f.key]: e.target.value }))} className={input} disabled={report.status === 'archived'} />
                : <textarea rows={f.rows} value={text[f.key]} maxLength={f.max} onChange={(e) => setText((t) => ({ ...t, [f.key]: e.target.value }))} className={input} disabled={report.status === 'archived'} />}
              <span className="block text-xs text-gray-500">{f.help}</span>
            </label>
          ))}
          <button type="submit" className="btn-outline" disabled={!dirty || busy}>{save.isPending ? 'Saving…' : 'Save text'}</button>
        </form>

        {/* Checklist */}
        <aside className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3 h-fit" aria-labelledby="checks">
          <h2 id="checks" className="text-base font-semibold text-gray-900">Publishing checklist</h2>
          <p className="text-xs text-gray-500">Internal only. Every required check must pass before publishing{latest ? ` (checked against version ${latest.version} and the saved text)` : ''}.</p>
          <ul className="space-y-2">
            {checks.map((c) => (
              <li key={c.key} className="flex gap-2 text-sm">
                <CheckIcon check={c} />
                <span><span className="text-gray-800">{c.label}</span>{c.detail && <span className="block text-xs text-gray-500">{c.detail}</span>}</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      {latest && (() => {
        const meta = researchMeta({ report: { ...previewReport, path: `/research/${report.slug}`, indexable: true }, snapshot: latest });
        return (
          <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-2" aria-labelledby="research-serp">
            <h2 id="research-serp" className="text-base font-semibold text-gray-900">Search and share preview (version {latest.version})</h2>
            <SerpPreview title={meta.title} description={meta.description} path={meta.path} />
          </section>
        );
      })()}

      {/* Versions + change detection */}
      {snapshots.length > 0 && (
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden" aria-labelledby="versions">
          <h2 id="versions" className="px-4 pt-4 text-base font-semibold text-gray-900">Versions</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm mt-2">
              <thead><tr className="text-left text-xs uppercase tracking-wider text-gray-400">
                <th scope="col" className="px-4 py-2">Version</th><th scope="col" className="px-4 py-2">Generated</th><th scope="col" className="px-4 py-2">Data</th>
                <th scope="col" className="px-4 py-2">Method</th><th scope="col" className="px-4 py-2">Minimums</th><th scope="col" className="px-4 py-2">Changes vs published</th><th scope="col" className="px-4 py-2"><span className="sr-only">Actions</span></th>
              </tr></thead>
              <tbody>
                {snapshots.map((s) => (
                  <tr key={s.version} className="border-t border-gray-100 align-top">
                    <th scope="row" className="px-4 py-2 text-left font-medium">v{s.version}{s.version === report.publishedVersion && <span className="ml-1 text-xs text-emerald-700">live</span>}</th>
                    <td className="px-4 py-2 text-gray-600 whitespace-nowrap">{formatDay(s.generatedAt)}</td>
                    <td className="px-4 py-2 text-gray-600 whitespace-nowrap">{s.period?.label || `Snapshot ${s.asOf}`}</td>
                    <td className="px-4 py-2 text-gray-600">v{s.methodologyVersion}</td>
                    <td className="px-4 py-2">{s.meetsMinimums ? <span className="text-emerald-700">Met</span> : <span className="text-red-600">Not met</span>}</td>
                    <td className="px-4 py-2 text-xs text-gray-600">
                      {(s.changes || []).length ? s.changes.map((c) => (
                        <p key={c.label}>{c.label}: {typeof c.previous === 'number' ? formatValue(c.previous) : c.previous} → {typeof c.current === 'number' ? formatValue(c.current) : c.current}{c.percent !== null && c.percent !== undefined ? ` (${formatChange(c.percent)})` : ''}</p>
                      )) : '—'}
                    </td>
                    <td className="px-4 py-2">
                      <button type="button" className="text-xs text-primary-600 hover:underline" onClick={() => setViewVersion(s.version)} aria-pressed={(viewVersion || latest.version) === s.version}>Preview</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Preview: exactly what the public page will show */}
      {shown && (
        <section className="space-y-3" aria-labelledby="preview">
          <h2 id="preview" className="text-base font-semibold text-gray-900">Preview — version {shown.version}</h2>
          <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-secondary-50 p-4 sm:p-6 space-y-4">
            <div className="space-y-2 max-w-4xl">
              <h3 className="text-2xl font-extrabold text-secondary-900">{previewReport.title}</h3>
              <p className="text-secondary-700">{previewReport.summary}</p>
            </div>
            <div className="max-w-4xl"><ResearchBody report={{ ...previewReport, datePublished: report.datePublished, dateModified: report.dateModified }} snapshot={shown} preview /></div>
          </div>
        </section>
      )}
    </div>
  );
};

export default ResearchEditor;
