import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { SparklesIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { adminAiApi, entityFromUrl } from '../../api/aiContent';
import { Spinner } from '../../components/ui/Loader';

export const errorText = (e) => e?.response?.data?.errors?.map((x) => x.message).join('; ') || e?.response?.data?.message || 'Something went wrong';
export const STATUS_LABELS = { draft: 'Draft', pending_review: 'Pending review', approved: 'Approved', published: 'Published', rejected: 'Rejected', archived: 'Archived' };
export const STATUS_STYLES = {
  draft: 'bg-gray-50 text-gray-700 border-gray-200',
  pending_review: 'bg-amber-50 text-amber-700 border-amber-100',
  approved: 'bg-sky-50 text-sky-700 border-sky-100',
  published: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  rejected: 'bg-red-50 text-red-700 border-red-100',
  archived: 'bg-slate-100 text-slate-600 border-slate-200',
};
export const TYPE_LABELS = { overview: 'Overview', faq: 'FAQ', metadata: 'SEO metadata', links: 'Internal links', research_summary: 'Research summary' };
const input = 'border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-300';
const card = 'bg-white rounded-2xl border border-gray-100 shadow-sm';
const fmt = (n) => Number(n || 0).toLocaleString('en-IN');

const GeneratePanel = ({ config }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [url, setUrl] = useState('');
  const [contentType, setContentType] = useState('');
  const [instructions, setInstructions] = useState('');
  const target = entityFromUrl(url);
  const entity = useQuery({
    queryKey: ['ai-entity', target?.type, target?.id],
    queryFn: async () => (await adminAiApi.entity(target.type, target.id)).data,
    enabled: Boolean(target),
    retry: false,
  });
  const generate = useMutation({
    mutationFn: () => adminAiApi.generate({ entityType: target.type, entityId: target.id, contentType, instructions: instructions || undefined }),
    onSuccess: (res) => {
      toast.success(res.data.reused ? 'The data has not changed since the last draft; showing it.' : 'Draft generated. Review it before publishing.');
      queryClient.invalidateQueries({ queryKey: ['ai-list'] });
      navigate(`/admin/ai-content/${res.data.item._id}`);
    },
    onError: (e) => toast.error(errorText(e)),
  });
  const e = entity.data;
  return (
    <section className={`${card} p-4 sm:p-5 space-y-4`} aria-labelledby="ai-generate">
      <h2 id="ai-generate" className="text-base font-semibold text-gray-900">Generate for one page</h2>
      <label className="block space-y-1 text-sm text-gray-700">
        <span className="font-medium">Page address</span>
        <input value={url} onChange={(ev) => { setUrl(ev.target.value); setContentType(''); }} className={`${input} w-full`} placeholder="e.g. https://www.buyntra.in/products/… or /locations/maharashtra/pune" />
        <span className="block text-xs text-gray-500">Product, shop, service, catalogue category, location, comparison or research page.</span>
      </label>
      {url && !target && <p className="text-sm text-amber-700">That is not a page AI content can be written for.</p>}
      {entity.isLoading && target && <Spinner size="sm" />}
      {entity.error && <p className="text-sm text-red-600">{errorText(entity.error)}</p>}
      {e && (
        <div className="space-y-3">
          <p className="text-sm text-gray-700"><span className="font-semibold">{e.entity.name}</span> · {e.entity.type} · <a className="text-primary-600 hover:underline" href={e.entity.path} target="_blank" rel="noreferrer">{e.entity.path}</a>{e.sensitive && <span className="ml-2 text-xs px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-100">sensitive category</span>}</p>
          {!e.eligibility.ok ? (
            <p className="text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-lg p-3">Not enough real data: {e.eligibility.reasons.join(' ')}</p>
          ) : (
            <>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Content type">
                {e.contentTypes.map((t) => {
                  const existing = e.items.find((i) => i.contentType === t && i.language === 'en');
                  return (
                    <button key={t} type="button" onClick={() => setContentType(t)} aria-pressed={contentType === t}
                      className={`px-3 py-1.5 rounded-lg text-sm border ${contentType === t ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-gray-700 border-gray-200'}`}>
                      {TYPE_LABELS[t] || t}{existing ? ` · v${existing.currentVersion}${existing.publishedVersion ? ' live' : ''}` : ''}
                    </button>
                  );
                })}
              </div>
              <label className="block space-y-1 text-sm text-gray-700">
                <span className="font-medium">Instructions (optional)</span>
                <input value={instructions} maxLength={500} onChange={(ev) => setInstructions(ev.target.value)} className={`${input} w-full`} placeholder="e.g. Focus on the differences between variants" />
              </label>
              <button type="button" className="btn-primary" disabled={!contentType || generate.isPending || !config.enabled} onClick={() => generate.mutate()}>
                {generate.isPending ? 'Generating…' : 'Generate draft'}
              </button>
              <details className="text-xs text-gray-600">
                <summary className="cursor-pointer">Source data the AI will see</summary>
                <pre className="mt-2 p-3 bg-gray-50 rounded-lg overflow-x-auto max-h-64">{JSON.stringify(e.facts, null, 2)}</pre>
              </details>
            </>
          )}
        </div>
      )}
    </section>
  );
};

const BulkPanel = ({ config, matrix }) => {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ entityType: 'product', contentType: 'overview', selection: 'missing' });
  const [preview, setPreview] = useState(null);
  const set = (k) => (ev) => { setForm((f) => ({ ...f, [k]: ev.target.value, ...(k === 'entityType' ? { contentType: matrix[ev.target.value][0] } : {}) })); setPreview(null); };
  const jobs = useQuery({
    queryKey: ['ai-jobs'],
    queryFn: async () => (await adminAiApi.bulkList()).data.jobs,
    refetchInterval: (q) => ((q.state.data || []).some((j) => ['queued', 'running'].includes(j.status)) ? 5000 : false),
  });
  const previewMut = useMutation({ mutationFn: () => adminAiApi.bulkPreview(form), onSuccess: (r) => setPreview(r.data), onError: (e) => toast.error(errorText(e)) });
  const create = useMutation({
    mutationFn: () => adminAiApi.bulkCreate(form),
    onSuccess: () => { toast.success('Job queued. Results arrive as drafts for review.'); setPreview(null); queryClient.invalidateQueries({ queryKey: ['ai-jobs'] }); },
    onError: (e) => toast.error(errorText(e)),
  });
  const cancel = useMutation({ mutationFn: (id) => adminAiApi.bulkCancel(id), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ai-jobs'] }) });

  return (
    <section className={`${card} p-4 sm:p-5 space-y-4`} aria-labelledby="ai-bulk">
      <h2 id="ai-bulk" className="text-base font-semibold text-gray-900">Bulk generation</h2>
      {!config.bulkEnabled && <p className="text-xs text-gray-500">Bulk jobs are off (AI_BULK_GENERATION_ENABLED). Previews still work.</p>}
      <div className="flex flex-wrap gap-3 items-end">
        <label className="text-sm text-gray-700 space-y-1"><span className="block font-medium">Pages</span>
          <select value={form.entityType} onChange={set('entityType')} className={input}>{Object.keys(matrix).filter((t) => t !== 'comparison').map((t) => <option key={t} value={t}>{t}</option>)}</select>
        </label>
        <label className="text-sm text-gray-700 space-y-1"><span className="block font-medium">Content</span>
          <select value={form.contentType} onChange={set('contentType')} className={input}>{matrix[form.entityType].map((t) => <option key={t} value={t}>{TYPE_LABELS[t] || t}</option>)}</select>
        </label>
        <label className="text-sm text-gray-700 space-y-1"><span className="block font-medium">Which</span>
          <select value={form.selection} onChange={set('selection')} className={input}>
            <option value="missing">Pages without this content</option>
            <option value="stale">Content marked stale (refresh)</option>
          </select>
        </label>
        <button type="button" className="btn-outline" disabled={previewMut.isPending} onClick={() => previewMut.mutate()}>Preview</button>
      </div>
      {preview && (
        <div className="rounded-xl border border-gray-200 p-3 text-sm space-y-2">
          <p><span className="font-semibold">{fmt(preview.count)}</span> pages (limit {fmt(preview.limit)}). About {fmt(preview.totalTokens)} tokens ({fmt(preview.perItemTokens)} per page, {preview.basedOn}){preview.estimatedCostUsd !== null ? `, about $${preview.estimatedCostUsd}` : ''}. Used today: {fmt(preview.budget.usedToday)} of {fmt(preview.budget.dailyTokens)}.</p>
          {preview.sample.length > 0 && <p className="text-xs text-gray-500">e.g. {preview.sample.slice(0, 5).map((s) => s.name).join(', ')}</p>}
          <p className="text-xs text-gray-500">Pages without enough data are skipped. Every result is a draft; nothing is published.</p>
          <button type="button" className="btn-primary" disabled={!preview.count || !preview.enabled || create.isPending} onClick={() => create.mutate()}>
            Confirm: generate {fmt(preview.count)} drafts
          </button>
        </div>
      )}
      {jobs.data?.length > 0 && (
        <ul className="divide-y divide-gray-100 text-sm">
          {jobs.data.map((j) => (
            <li key={j._id} className="py-2 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-medium text-gray-800">{j.entityType} · {TYPE_LABELS[j.contentType] || j.contentType}</span>
              <span className="text-gray-500">{j.status}{j.pausedReason ? ` — ${j.pausedReason}` : ''}</span>
              <span className="tabular-nums text-gray-600">Completed {j.counts.done} · Pending {j.counts.pending} · Skipped {j.counts.skipped} · Failed {j.counts.failed}</span>
              {['queued', 'running'].includes(j.status) && <button type="button" className="text-xs text-red-600 hover:underline" onClick={() => cancel.mutate(j._id)}>Cancel</button>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

/**
 * /admin/ai-content — AI-assisted content: configuration, quality signals,
 * every item with filters, one-page generation and bulk jobs.
 */
const AiContent = () => {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState({ status: '', entityType: '', contentType: '', language: '', flagged: '', stale: '', model: '', q: '' });
  const setF = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));
  const cfg = useQuery({ queryKey: ['ai-config'], queryFn: async () => (await adminAiApi.config()).data });
  const dash = useQuery({ queryKey: ['ai-dashboard'], queryFn: async () => (await adminAiApi.dashboard()).data });
  const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
  const list = useQuery({ queryKey: ['ai-list', params], queryFn: async () => (await adminAiApi.list(params)).data });
  const freshness = useMutation({
    mutationFn: () => adminAiApi.freshness(),
    onSuccess: (r) => { toast.success(`Checked ${r.data.checked}: ${r.data.stale} stale, ${r.data.fresh} up to date`); queryClient.invalidateQueries({ queryKey: ['ai-list'] }); queryClient.invalidateQueries({ queryKey: ['ai-dashboard'] }); },
    onError: (e) => toast.error(errorText(e)),
  });

  if (cfg.isLoading) return <div className="p-10 flex justify-center"><Spinner /></div>;
  const config = cfg.data?.config || {};
  const c = dash.data?.counts || {};
  const tiles = [
    ['Total', c.total], ['Pending review', c.pending_review], ['Approved', c.approved], ['Live', c.live], ['Rejected', c.rejected],
    ['Needs refresh', c.stale, 'stale'], ['Potential hallucinations', c.potentialHallucinations, 'hallucination'], ['High similarity', c.highSimilarity, 'similar'],
    ['Failed (30 days)', c.failedGenerations30d], ['Human-edited', c.humanEdited],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start gap-3">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><SparklesIcon className="h-6 w-6 text-primary-600" aria-hidden="true" /> AI content</h1>
          <p className="text-sm text-gray-500 mt-1 max-w-2xl">Drafts written from Buyntra’s own data, checked against it, and published only after review. Nothing here is shown on the site until it is published.</p>
        </div>
        <button type="button" className="btn-outline" disabled={freshness.isPending} onClick={() => freshness.mutate()}>{freshness.isPending ? 'Checking…' : 'Check freshness'}</button>
      </div>

      <div className={`${card} p-4 text-sm flex flex-wrap gap-x-6 gap-y-1`}>
        {!config.enabled ? (
          <p className="text-amber-800 flex items-center gap-2"><ExclamationTriangleIcon className="h-5 w-5" aria-hidden="true" /> Generation is off. Set AI_CONTENT_ENABLED=true and ANTHROPIC_API_KEY on the server to turn it on.</p>
        ) : !config.keyConfigured ? (
          <p className="text-amber-800">ANTHROPIC_API_KEY is not set on the server.</p>
        ) : (
          <p className="text-emerald-700">Generation is on.</p>
        )}
        <p className="text-gray-600">Provider: {config.provider} · Model: {config.model}</p>
        <p className="text-gray-600">Today: {fmt(dash.data?.usage?.today?.tokens)} of {fmt(config.dailyTokenBudget)} tokens · {fmt(dash.data?.usage?.today?.requests)} requests · limit {config.rateLimit} per admin / 10 min</p>
        <p className="text-gray-600">Auto-publish metadata: {config.autoPublishMetadata ? 'on' : 'off'}</p>
      </div>

      <div className="grid gap-3 grid-cols-2 sm:grid-cols-5">
        {tiles.map(([label, n, flag]) => (
          <button key={label} type="button" disabled={!flag} onClick={() => setFilters((f) => ({ ...f, flagged: flag === 'stale' ? '' : flag, stale: flag === 'stale' ? 'true' : '' }))}
            className={`${card} p-3 text-left disabled:cursor-default ${flag ? 'hover:border-primary-200' : ''}`}>
            <span className="block text-xs text-gray-500">{label}</span>
            <span className={`block text-xl font-bold tabular-nums ${flag && n ? 'text-amber-700' : 'text-gray-900'}`}>{fmt(n)}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <GeneratePanel config={config} />
        {cfg.data && <BulkPanel config={config} matrix={cfg.data.matrix} />}
      </div>

      <section className={`${card} overflow-hidden`} aria-labelledby="ai-items">
        <div className="px-4 pt-4 flex flex-wrap gap-2 items-center">
          <h2 id="ai-items" className="text-base font-semibold text-gray-900 mr-auto">Content</h2>
          <input value={filters.q} onChange={setF('q')} placeholder="Search page name" aria-label="Search page name" className={input} />
          <select value={filters.status} onChange={setF('status')} aria-label="Status" className={input}><option value="">Any status</option>{Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          <select value={filters.entityType} onChange={setF('entityType')} aria-label="Page type" className={input}><option value="">Any page</option>{Object.keys(cfg.data?.matrix || {}).map((t) => <option key={t} value={t}>{t}</option>)}</select>
          <select value={filters.contentType} onChange={setF('contentType')} aria-label="Content type" className={input}><option value="">Any content</option>{Object.entries(TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          <select value={filters.language} onChange={setF('language')} aria-label="Language" className={input}><option value="">Any language</option>{Object.entries(cfg.data?.languages || {}).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          <select value={filters.flagged} onChange={setF('flagged')} aria-label="Flags" className={input}><option value="">Any flags</option><option value="errors">Validation errors</option><option value="hallucination">Potential hallucinations</option><option value="similar">High similarity</option></select>
          <select value={filters.stale} onChange={setF('stale')} aria-label="Freshness" className={input}><option value="">Any freshness</option><option value="true">Needs refresh</option></select>
          {dash.data?.models?.length > 0 && <select value={filters.model} onChange={setF('model')} aria-label="Model" className={input}><option value="">Any model</option>{dash.data.models.map((m) => <option key={m} value={m}>{m}</option>)}</select>}
        </div>
        {list.isLoading ? <div className="p-8 flex justify-center"><Spinner /></div> : !list.data?.items?.length ? (
          <p className="p-4 text-sm text-gray-500">No content matches.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm mt-2">
              <thead><tr className="text-left text-xs uppercase tracking-wider text-gray-400">
                <th scope="col" className="px-4 py-2">Page</th><th scope="col" className="px-4 py-2">Content</th><th scope="col" className="px-4 py-2">Status</th>
                <th scope="col" className="px-4 py-2">Checks</th><th scope="col" className="px-4 py-2">Versions</th><th scope="col" className="px-4 py-2">Updated</th>
              </tr></thead>
              <tbody>
                {list.data.items.map((i) => (
                  <tr key={i._id} className="border-t border-gray-100 align-top">
                    <th scope="row" className="px-4 py-2 text-left font-medium">
                      <Link to={`/admin/ai-content/${i._id}`} className="text-gray-800 hover:text-primary-600">{i.entityName}</Link>
                      <span className="block text-xs font-normal text-gray-400">{i.entityType} · {i.entityPath}</span>
                    </th>
                    <td className="px-4 py-2 text-gray-600 whitespace-nowrap">{TYPE_LABELS[i.contentType] || i.contentType} · {i.language}{i.sensitive ? ' · sensitive' : ''}</td>
                    <td className="px-4 py-2"><span className={`px-2 py-0.5 rounded-md border text-xs font-semibold ${STATUS_STYLES[i.status]}`}>{STATUS_LABELS[i.status]}</span>{i.stale && <span className="block text-xs text-amber-700 mt-1">Needs refresh</span>}</td>
                    <td className="px-4 py-2 text-xs">{i.errorCount ? <span className="text-red-600">{i.errorCount} errors</span> : <span className="text-emerald-700">passing</span>}{i.warningCount ? <span className="text-gray-500"> · {i.warningCount} warnings</span> : ''}</td>
                    <td className="px-4 py-2 text-gray-600 whitespace-nowrap">v{i.currentVersion}{i.publishedVersion ? ` · v${i.publishedVersion} live` : ''}</td>
                    <td className="px-4 py-2 text-gray-500 whitespace-nowrap">{new Date(i.updatedAt).toLocaleDateString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="px-4 py-2 text-xs text-gray-500">{fmt(list.data.total)} items</p>
          </div>
        )}
      </section>

      {dash.data?.usage?.last30Days?.length > 0 && (
        <section className={`${card} p-4`} aria-labelledby="ai-usage">
          <h2 id="ai-usage" className="text-base font-semibold text-gray-900">Usage, last 30 days</h2>
          <table className="w-full text-sm mt-2">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-gray-400"><th scope="col" className="py-1">Model</th><th scope="col" className="py-1 text-right">Requests</th><th scope="col" className="py-1 text-right">Input tokens</th><th scope="col" className="py-1 text-right">Output tokens</th><th scope="col" className="py-1 text-right">Estimated cost</th></tr></thead>
            <tbody>{dash.data.usage.last30Days.map((u) => (
              <tr key={u._id || 'none'} className="border-t border-gray-100"><th scope="row" className="py-1 text-left font-medium">{u._id || '—'}</th><td className="py-1 text-right tabular-nums">{fmt(u.requests)}</td><td className="py-1 text-right tabular-nums">{fmt(u.inputTokens)}</td><td className="py-1 text-right tabular-nums">{fmt(u.outputTokens)}</td><td className="py-1 text-right tabular-nums">{config.costEstimates ? `$${u.costUsd.toFixed(2)}` : 'set AI_PRICE_*'}</td></tr>
            ))}</tbody>
          </table>
        </section>
      )}
    </div>
  );
};

export default AiContent;
