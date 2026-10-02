import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SparklesIcon, ExclamationTriangleIcon, CheckCircleIcon, ArrowTopRightOnSquareIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { adminAiApi } from '../../api/aiContent';
import { plainText } from '../../seo/entityMeta';
import SeoPreview from '../../components/seo/SeoPreview';

const STATUS_TONES = {
  draft: 'bg-secondary-100 text-secondary-700',
  pending_review: 'bg-amber-50 text-amber-700',
  approved: 'bg-sky-50 text-sky-700',
  published: 'bg-emerald-50 text-emerald-700',
  rejected: 'bg-red-50 text-red-700',
  archived: 'bg-secondary-200 text-secondary-600',
};
const errorText = (error) => error?.response?.data?.message || error?.message || 'Something went wrong';
const usd = (v) => `$${Number(v || 0).toFixed(2)}`;
const formatDate = (v) => (v ? new Date(v).toLocaleString('en-IN') : '—');

// Editable representation of a version's output: strings as text, lists one per line, links as "path | anchor".
const toForm = (output = {}) => Object.fromEntries(Object.entries(output).map(([k, v]) => [k,
  Array.isArray(v) ? v.map((x) => (typeof x === 'object' ? `${x.path} | ${x.anchor}` : plainText(x))).join('\n') : plainText(v || ''),
]));
const fromForm = (form, original = {}) => Object.fromEntries(Object.entries(form).map(([k, v]) => {
  if (!Array.isArray(original[k])) return [k, v];
  const lines = v.split('\n').map((l) => l.trim()).filter(Boolean);
  return [k, k === 'links' ? lines.map((l) => { const [path, ...rest] = l.split('|'); return { path: path.trim(), anchor: rest.join('|').trim() }; }) : lines];
}));

const Tile = ({ label, value, tone = '' }) => (
  <div className="rounded-xl border border-secondary-100 bg-white p-3">
    <p className={`text-2xl font-bold tabular-nums ${tone}`}>{value}</p>
    <p className="text-xs text-secondary-500">{label}</p>
  </div>
);

const Issues = ({ validation }) => {
  if (!validation) return null;
  if (!validation.issues?.length) return <p className="flex items-center gap-1 text-sm text-emerald-700"><CheckCircleIcon className="h-4 w-4" /> Matches the source data.</p>;
  return (
    <ul className="space-y-0.5 text-sm">
      {validation.issues.map((i, n) => (
        <li key={n} className={i.severity === 'error' ? 'text-red-700' : 'text-amber-700'}>
          <ExclamationTriangleIcon className="mr-1 inline h-4 w-4" />{i.severity}: {i.message}
        </li>
      ))}
    </ul>
  );
};

const GeneratePanel = ({ dashboard, onDone }) => {
  const [contentType, setContentType] = useState('');
  const [selected, setSelected] = useState([]);
  const [instructions, setInstructions] = useState('');
  const [busy, setBusy] = useState(null);
  const { data: candidates = [], isFetching } = useQuery({
    queryKey: ['ai-candidates', contentType],
    queryFn: () => adminAiApi.candidates(contentType).then((r) => r.data.candidates),
    enabled: Boolean(contentType),
  });
  const type = dashboard.contentTypes.find((t) => t.key === contentType);

  const generateOne = async (c) => {
    setBusy(c.entityId);
    try {
      const res = await adminAiApi.generate({ entityType: type.entityType, entityId: c.entityId, contentType, instructions: instructions || undefined });
      toast.success(res.data.reused ? 'An identical recent draft exists; opened it' : 'Draft generated');
      onDone(res.data.id);
    } catch (error) {
      toast.error(errorText(error));
    } finally {
      setBusy(null);
    }
  };

  const bulk = async () => {
    try {
      const preview = (await adminAiApi.previewJob({ contentType, entityIds: selected })).data;
      const cost = preview.estimate.totalUsd == null ? 'unknown (no generations of this type yet)' : `about ${usd(preview.estimate.totalUsd)}`;
      const answer = window.prompt(`Generate ${preview.count} drafts? Estimated cost: ${cost}. Each becomes a draft for review; nothing is published.\nType ${preview.count} to confirm.`);
      if (answer == null) return;
      await adminAiApi.createJob({ contentType, entityIds: selected, confirm: Number(answer), instructions: instructions || undefined });
      toast.success('Bulk job queued');
      setSelected([]);
      onDone();
    } catch (error) {
      toast.error(errorText(error));
    }
  };

  return (
    <section className="card p-4 sm:p-6 space-y-3">
      <h2 className="text-lg font-bold text-secondary-900">Generate</h2>
      <p className="text-sm text-secondary-500">Pages without this content yet. A page with too little real data is refused before any AI call.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <select value={contentType} onChange={(e) => { setContentType(e.target.value); setSelected([]); }} className="input-field">
          <option value="">Choose a content type…</option>
          {dashboard.contentTypes.map((t) => <option key={t.key} value={t.key}>{t.label} ({t.entityType}, {t.templateId})</option>)}
        </select>
        <input value={instructions} onChange={(e) => setInstructions(e.target.value)} maxLength={500} placeholder="Optional editor's note (style only)" className="input-field" />
      </div>
      {contentType && (
        <>
          {isFetching && <p className="text-sm text-secondary-500">Loading pages…</p>}
          {!isFetching && !candidates.length && <p className="text-sm text-secondary-500">Every eligible page already has this content.</p>}
          <ul className="max-h-72 divide-y divide-secondary-100 overflow-y-auto rounded-lg border border-secondary-100 bg-white">
            {candidates.map((c) => (
              <li key={c.entityId} className="flex items-center gap-2 px-3 py-2 text-sm">
                {dashboard.config.bulkEnabled && (
                  <input type="checkbox" aria-label={`Select ${c.label}`} checked={selected.includes(c.entityId)}
                    onChange={(e) => setSelected((s) => (e.target.checked ? [...s, c.entityId] : s.filter((x) => x !== c.entityId)))} />
                )}
                <span className="flex-1 truncate">{plainText(c.label)} <span className="text-secondary-400">{c.path}</span></span>
                <button type="button" disabled={Boolean(busy) || !dashboard.config.enabled} onClick={() => generateOne(c)} className="text-primary-700 font-semibold hover:underline disabled:opacity-40">
                  {busy === c.entityId ? 'Generating…' : 'Generate'}
                </button>
              </li>
            ))}
          </ul>
          {dashboard.config.bulkEnabled && selected.length > 0 && (
            <button type="button" onClick={bulk} className="btn-outline">Generate {selected.length} in the background…</button>
          )}
        </>
      )}
    </section>
  );
};

const Jobs = () => {
  const { data: jobs = [] } = useQuery({
    queryKey: ['ai-jobs'],
    queryFn: () => adminAiApi.jobs().then((r) => r.data.jobs),
    refetchInterval: (q) => ((q.state.data || []).some((j) => ['queued', 'running'].includes(j.status)) ? 5000 : false),
  });
  const queryClient = useQueryClient();
  if (!jobs.length) return null;
  return (
    <section className="card p-4 sm:p-6">
      <h2 className="text-lg font-bold text-secondary-900 mb-2">Bulk jobs</h2>
      <ul className="space-y-1 text-sm">
        {jobs.map((j) => (
          <li key={j._id} className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{j.contentType}</span>
            <span className="text-secondary-500">{j.status} · {j.counts.done} done, {j.counts.pending} pending, {j.counts.failed} failed, {j.counts.skipped} skipped of {j.total}</span>
            {['queued', 'running'].includes(j.status) && (
              <button type="button" className="text-red-600 hover:underline" onClick={async () => { await adminAiApi.cancelJob(j._id); queryClient.invalidateQueries({ queryKey: ['ai-jobs'] }); }}>Cancel</button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
};

const Detail = ({ id, onChanged }) => {
  const queryClient = useQueryClient();
  const { data: content, isLoading } = useQuery({ queryKey: ['ai-content', id], queryFn: () => adminAiApi.detail(id).then((r) => r.data.content) });
  const [form, setForm] = useState(null);
  const [compareWith, setCompareWith] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(null);
  const current = content?.versions.find((v) => v.version === content.currentVersion);
  const editing = form || (current ? toForm(current.output) : {});
  const other = compareWith != null ? content?.versions.find((v) => v.version === Number(compareWith)) : null;

  const run = async (name, fn, success) => {
    setBusy(name);
    try {
      await fn();
      toast.success(success);
      setForm(null);
      queryClient.invalidateQueries({ queryKey: ['ai-content', id] });
      onChanged();
    } catch (error) {
      toast.error(errorText(error));
    } finally {
      setBusy(null);
    }
  };

  if (isLoading || !content) return <div className="card p-6 text-secondary-500">Loading…</div>;
  const s = content.status;
  return (
    <div className="space-y-4">
      <section className="card p-4 sm:p-6 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">{content.contentType} · <a href={content.path} target="_blank" rel="noopener noreferrer" className="text-primary-700 hover:underline">{content.path} <ArrowTopRightOnSquareIcon className="inline h-4 w-4" /></a></h2>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_TONES[s]}`}>{s.replace('_', ' ')}</span>
        </div>
        <p className="text-sm text-secondary-600">
          Editing version {content.currentVersion}{content.publishedVersion != null ? ` · page shows version ${content.publishedVersion}` : ' · not on the page'}
          {content.stale ? ' · source data changed since publishing' : ''}{content.hidden ? ' · hidden: no longer matches the data' : ''}
          {current?.model ? ` · ${current.provider}/${current.model} · ${current.templateId}` : ''}
        </p>
        {content.source?.changed && <p className="text-sm text-amber-700">The live data differs from what this version was written from: regenerate or re-check before publishing.</p>}
        {!content.source?.sufficient && <p className="text-sm text-red-700">The page no longer has enough data: {content.source?.reason}</p>}
        <div className="flex flex-wrap gap-2 pt-1">
          {['draft', 'rejected'].includes(s) && <button type="button" disabled={busy} className="btn-outline" onClick={() => run('submit', () => adminAiApi.transition(id, 'submit'), 'Submitted for review')}>Submit for review</button>}
          {s === 'pending_review' && <button type="button" disabled={busy} className="btn-outline" onClick={() => run('approve', () => adminAiApi.transition(id, 'approve'), 'Approved')}>Approve</button>}
          {s === 'approved' && <button type="button" disabled={busy} className="btn-primary" onClick={() => run('publish', () => adminAiApi.transition(id, 'publish'), 'Published')}>Publish</button>}
          {['draft', 'pending_review', 'approved'].includes(s) && <button type="button" disabled={busy} className="text-sm text-red-600 hover:underline" onClick={() => run('reject', () => adminAiApi.transition(id, 'reject'), 'Rejected')}>Reject</button>}
          {content.publishedVersion != null && <button type="button" disabled={busy} className="btn-outline" onClick={() => run('unpublish', () => adminAiApi.transition(id, 'unpublish'), 'Taken off the page')}>Unpublish</button>}
          {s !== 'archived' && <button type="button" disabled={busy} className="text-sm text-secondary-500 hover:underline" onClick={() => run('archive', () => adminAiApi.transition(id, 'archive'), 'Archived')}>Archive</button>}
        </div>
      </section>

      <section className="card p-4 sm:p-6 space-y-3">
        <h3 className="font-bold">Version {current?.version} ({current?.origin})</h3>
        <Issues validation={current?.validation} />
        {Object.entries(editing).map(([field, value]) => (
          <label key={field} className="block text-sm">
            <span className="font-medium text-secondary-700">{field}{Array.isArray(current?.output?.[field]) ? (field === 'links' ? ' (one per line: path | anchor)' : ' (one per line)') : ''} · {value.length} chars</span>
            <textarea value={value} rows={field.match(/overview|intro|Summary/) ? 6 : Math.min(6, value.split('\n').length + 1)} onChange={(e) => setForm({ ...editing, [field]: e.target.value })} className="input-field mt-1" />
          </label>
        ))}
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={!form || busy} className="btn-primary" onClick={() => run('edit', () => adminAiApi.edit(id, fromForm(editing, current.output)), 'Saved as a new version')}>Save edit</button>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Note for regeneration (style only)" className="input-field w-auto flex-1" />
          <button type="button" disabled={busy} className="btn-outline" onClick={() => run('regen', () => adminAiApi.generate({ entityType: content.entityType, entityId: content.entityId, contentType: content.contentType, instructions: note || undefined, force: true }), 'Regenerated as a new version')}>{busy === 'regen' ? 'Generating…' : 'Regenerate'}</button>
        </div>
      </section>

      <section className="card p-4 sm:p-6 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-bold">Compare with</h3>
          <select value={compareWith ?? ''} onChange={(e) => setCompareWith(e.target.value || null)} className="input-field w-auto py-1.5">
            <option value="">choose a version</option>
            {content.versions.filter((v) => v.version !== content.currentVersion).map((v) => (
              <option key={v.version} value={v.version}>v{v.version} · {v.origin}{v.version === content.publishedVersion ? ' · published' : ''} · {formatDate(v.createdAt)}</option>
            ))}
          </select>
          {other && <button type="button" disabled={busy} className="text-sm text-primary-700 hover:underline" onClick={() => run('restore', () => adminAiApi.restore(id, other.version), `Restored v${other.version} as a new version`)}>Restore v{other.version}</button>}
        </div>
        {other && (
          <div className="grid gap-3 md:grid-cols-2 text-sm">
            {[[`v${other.version}`, other], [`v${current.version} (current)`, current]].map(([label, v]) => (
              <div key={label} className="rounded-lg border border-secondary-100 bg-white p-3 space-y-2">
                <p className="font-semibold">{label}</p>
                {Object.entries(toForm(v.output)).map(([k, text]) => (
                  <div key={k}><p className="text-xs text-secondary-500">{k}</p><p className={`whitespace-pre-wrap ${toForm(other.output)[k] !== toForm(current.output)[k] ? 'bg-amber-50' : ''}`}>{text || '—'}</p></div>
                ))}
              </div>
            ))}
          </div>
        )}
      </section>

      {(editing.seoTitle !== undefined || editing.metaDescription !== undefined) && (
        <section className="card p-4 sm:p-6">
          <h3 className="font-bold mb-2">Search and share preview</h3>
          <SeoPreview title={editing.seoTitle} description={editing.metaDescription} path={content.path} />
        </section>
      )}

      <details className="card p-4 sm:p-6 text-sm">
        <summary className="cursor-pointer font-bold">Source data the content is checked against</summary>
        <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap text-xs text-secondary-700">{JSON.stringify({ facts: content.source?.facts, links: content.source?.links }, null, 2)}</pre>
      </details>

      <section className="card p-4 sm:p-6">
        <h3 className="font-bold mb-2">History</h3>
        <ul className="space-y-0.5 text-sm text-secondary-600">
          {[...content.history].reverse().map((h, i) => (
            <li key={i}>{formatDate(h.at)} — {h.action}{h.version ? ` v${h.version}` : ''}{h.by?.fullName ? ` by ${h.by.fullName}` : ''}{h.detail ? ` · ${h.detail}` : ''}</li>
          ))}
        </ul>
      </section>
    </div>
  );
};

/**
 * Admin → AI Content: generate drafts from verified listing data, review and
 * edit them, publish, and watch for content that went stale.
 */
const AiContentAdmin = () => {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState(null);
  const [filters, setFilters] = useState({ contentType: '', status: '', stale: '' });
  const { data: dashboard } = useQuery({ queryKey: ['ai-dashboard'], queryFn: () => adminAiApi.dashboard().then((r) => r.data) });
  const params = useMemo(() => Object.fromEntries(Object.entries(filters).filter(([, v]) => v)), [filters]);
  const { data: list } = useQuery({ queryKey: ['ai-list', params], queryFn: () => adminAiApi.list(params).then((r) => r.data) });
  const refresh = (id) => {
    queryClient.invalidateQueries({ queryKey: ['ai-dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['ai-list'] });
    queryClient.invalidateQueries({ queryKey: ['ai-candidates'] });
    queryClient.invalidateQueries({ queryKey: ['ai-jobs'] });
    if (id) setSelected(id);
  };

  return (
    <div className="min-h-screen bg-secondary-50 py-8 sm:py-12">
      <div className="container-custom">
        <div className="max-w-7xl mx-auto space-y-6">
          <div>
            <h1 className="text-3xl font-bold mb-2 flex items-center gap-2"><SparklesIcon className="h-7 w-7 text-primary-600" /> AI Content</h1>
            <p className="text-secondary-600 max-w-3xl">
              Drafts written by AI from each page’s own listing data, checked against that data, and published only after review.
              Shops’ and admins’ own text is never changed; AI content is shown alongside it with a disclosure.
            </p>
          </div>

          {dashboard && (
            <>
              <p className={`text-sm ${dashboard.config.enabled ? 'text-emerald-700' : 'text-amber-700'}`}>
                Generation {dashboard.config.enabled ? 'on' : 'off (set AI_CONTENT_ENABLED=true on the server)'} · {dashboard.config.provider} / {dashboard.config.model} ·
                bulk {dashboard.config.bulkEnabled ? `on (max ${dashboard.config.bulkMaxItems})` : 'off'} · {dashboard.usage.today} of {dashboard.config.dailyLimit} generations today
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
                {['draft', 'pending_review', 'approved', 'published', 'rejected'].map((st) => <Tile key={st} label={st.replace('_', ' ')} value={dashboard.statuses[st] || 0} />)}
                <Tile label="stale (published)" value={dashboard.stalePublished} tone={dashboard.stalePublished ? 'text-amber-700' : ''} />
                <Tile label="hidden (no longer matches)" value={dashboard.hiddenPublished} tone={dashboard.hiddenPublished ? 'text-red-700' : ''} />
                <Tile label="drafts with errors" value={dashboard.withValidationErrors} />
              </div>
              <p className="text-xs text-secondary-500">
                Last 30 days: {dashboard.usage.last30Days.calls} generations ({dashboard.usage.failedLast30Days} failed or refused), {dashboard.usage.last30Days.input.toLocaleString('en-IN')} input /
                {' '}{dashboard.usage.last30Days.output.toLocaleString('en-IN')} output tokens, about {usd(dashboard.usage.last30Days.cost)}.
              </p>
              <GeneratePanel dashboard={dashboard} onDone={refresh} />
            </>
          )}
          <Jobs />

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <select value={filters.contentType} onChange={(e) => setFilters({ ...filters, contentType: e.target.value })} className="input-field w-auto py-1.5" aria-label="Content type">
                  <option value="">All types</option>
                  {(dashboard?.contentTypes || []).map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
                </select>
                <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} className="input-field w-auto py-1.5" aria-label="Status">
                  <option value="">All statuses</option>
                  {Object.keys(STATUS_TONES).map((st) => <option key={st} value={st}>{st.replace('_', ' ')}</option>)}
                </select>
                <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={filters.stale === 'true'} onChange={(e) => setFilters({ ...filters, stale: e.target.checked ? 'true' : '' })} /> stale only</label>
              </div>
              <ul className="space-y-2">
                {(list?.items || []).map((item) => (
                  <li key={item._id}>
                    <button type="button" onClick={() => setSelected(item._id)} className={`w-full rounded-xl border bg-white p-3 text-left ${selected === item._id ? 'border-primary-400' : 'border-secondary-100'}`}>
                      <span className={`float-right rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_TONES[item.status]}`}>{item.status.replace('_', ' ')}</span>
                      <span className="block font-semibold text-secondary-900">{item.path}</span>
                      <span className="block text-xs text-secondary-500">{item.contentType} · v{item.currentVersion}{item.publishedVersion != null ? ` · live v${item.publishedVersion}` : ''}{item.stale ? ' · stale' : ''}{item.passed === false ? ' · validation errors' : ''}</span>
                      <span className="mt-1 block text-xs text-secondary-600 line-clamp-2">{plainText(item.preview)}</span>
                    </button>
                  </li>
                ))}
                {list && !list.items.length && <li className="text-sm text-secondary-500">No AI content yet.</li>}
              </ul>
            </div>
            <div>{selected ? <Detail key={selected} id={selected} onChanged={() => refresh()} /> : <p className="card p-6 text-sm text-secondary-500">Choose an item, or generate one above.</p>}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AiContentAdmin;
