import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { adminAiApi } from '../../api/aiContent';
import { Spinner } from '../../components/ui/Loader';
import AiContentSection from '../../components/ai/AiContentSection';
import SerpPreview from '../../components/seo/SerpPreview';
import { STATUS_LABELS, STATUS_STYLES, TYPE_LABELS, errorText } from './AiContent';

const card = 'bg-white rounded-2xl border border-gray-100 shadow-sm';
const input = 'w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-300';
const lines = (arr) => (arr || []).join('\n');
const fromLines = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean);
const paras = (arr) => (arr || []).join('\n\n');
const fromParas = (text) => text.split(/\n\s*\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean);

/** Readable text of a body, for side-by-side comparison. */
const asText = (type, b) => {
  if (!b) return '';
  if (type === 'overview') return [b.summary, '', ...(b.paragraphs || []), '', ...(b.highlights || []).map((h) => `• ${h}`)].join('\n');
  if (type === 'faq') return (b.faq || []).map((f) => `Q: ${f.question}\nA: ${f.answer}`).join('\n\n');
  if (type === 'metadata') return `Title: ${b.seoTitle}\nDescription: ${b.metaDescription}\nOpen Graph: ${b.ogDescription}${b.imageAlt ? `\nImage alt: ${b.imageAlt}` : ''}`;
  if (type === 'links') return (b.links || []).map((l) => `${l.anchor} → ${l.path}`).join('\n');
  if (type === 'research_summary') return [b.executiveSummary, '', ...(b.explanation || []), '', ...(b.chartSummaries || [])].join('\n');
  return JSON.stringify(b, null, 2);
};

const Counter = ({ value, max }) => <span className={`text-xs font-normal ${value.length > max ? 'text-red-600' : 'text-gray-400'}`}>{value.length}/{max}</span>;

/** Per-type form; produces the same structure the AI returns. */
const BodyEditor = ({ type, body, onChange, candidates, disabled }) => {
  const field = (label, value, set, max, rows = 1, help = '') => (
    <label className="block space-y-1 text-sm text-gray-700">
      <span className="font-medium">{label} {max ? <Counter value={value || ''} max={max} /> : null}</span>
      {rows === 1 ? <input value={value || ''} onChange={(e) => set(e.target.value)} className={input} disabled={disabled} /> : <textarea rows={rows} value={value || ''} onChange={(e) => set(e.target.value)} className={input} disabled={disabled} />}
      {help && <span className="block text-xs text-gray-500">{help}</span>}
    </label>
  );
  if (type === 'overview') return (
    <div className="space-y-3">
      {field('Summary', body.summary, (v) => onChange({ ...body, summary: v }), 320, 2)}
      {field('Paragraphs', paras(body.paragraphs), (v) => onChange({ ...body, paragraphs: fromParas(v) }), null, 8, 'Separate paragraphs with a blank line (up to 4).')}
      {field('Highlights', lines(body.highlights), (v) => onChange({ ...body, highlights: fromLines(v) }), null, 5, 'One per line (up to 6).')}
    </div>
  );
  if (type === 'research_summary') return (
    <div className="space-y-3">
      {field('Executive summary', body.executiveSummary, (v) => onChange({ ...body, executiveSummary: v }), 700, 3)}
      {field('Explanation', paras(body.explanation), (v) => onChange({ ...body, explanation: fromParas(v) }), null, 8, 'Separate paragraphs with a blank line (up to 5).')}
      {field('Chart summaries', lines(body.chartSummaries), (v) => onChange({ ...body, chartSummaries: fromLines(v) }), null, 4, 'One per line.')}
    </div>
  );
  if (type === 'metadata') return (
    <div className="space-y-3">
      {field('SEO title', body.seoTitle, (v) => onChange({ ...body, seoTitle: v }), 60, 1, '“| Buyntra” is added automatically.')}
      {field('Meta description', body.metaDescription, (v) => onChange({ ...body, metaDescription: v }), 160, 2)}
      {field('Open Graph description', body.ogDescription, (v) => onChange({ ...body, ogDescription: v }), 200, 2)}
      {field('Image alt text', body.imageAlt, (v) => onChange({ ...body, imageAlt: v }), 125)}
    </div>
  );
  if (type === 'faq') {
    const faq = body.faq || [];
    const setAt = (i, patch) => onChange({ faq: faq.map((f, j) => (j === i ? { ...f, ...patch } : f)) });
    return (
      <div className="space-y-3">
        {faq.map((f, i) => (
          <fieldset key={i} className="border border-gray-100 rounded-xl p-3 space-y-2" disabled={disabled}>
            <legend className="text-xs text-gray-500 px-1">Question {i + 1}</legend>
            <input value={f.question} onChange={(e) => setAt(i, { question: e.target.value })} className={input} aria-label={`Question ${i + 1}`} />
            <textarea rows={2} value={f.answer} onChange={(e) => setAt(i, { answer: e.target.value })} className={input} aria-label={`Answer ${i + 1}`} />
            <button type="button" className="text-xs text-red-600 hover:underline" onClick={() => onChange({ faq: faq.filter((_, j) => j !== i) })}>Remove</button>
          </fieldset>
        ))}
        {faq.length < 6 && !disabled && <button type="button" className="text-sm text-primary-600 hover:underline" onClick={() => onChange({ faq: [...faq, { question: '', answer: '' }] })}>Add a question</button>}
      </div>
    );
  }
  if (type === 'links') {
    const links = body.links || [];
    const setAt = (i, patch) => onChange({ links: links.map((l, j) => (j === i ? { ...l, ...patch } : l)) });
    return (
      <div className="space-y-2">
        {links.map((l, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] items-center">
            <select value={l.path} onChange={(e) => setAt(i, { path: e.target.value })} className={input} aria-label={`Link ${i + 1} page`} disabled={disabled}>
              {!candidates.some((c) => c.path === l.path) && <option value={l.path}>{l.path} (not a validated page)</option>}
              {candidates.map((c) => <option key={c.path} value={c.path}>{c.title} — {c.path}</option>)}
            </select>
            <input value={l.anchor} onChange={(e) => setAt(i, { anchor: e.target.value })} className={input} aria-label={`Link ${i + 1} anchor text`} disabled={disabled} />
            <button type="button" className="text-xs text-red-600 hover:underline" onClick={() => onChange({ links: links.filter((_, j) => j !== i) })} disabled={disabled}>Remove</button>
          </div>
        ))}
        {links.length < 5 && candidates.length > 0 && !disabled && <button type="button" className="text-sm text-primary-600 hover:underline" onClick={() => onChange({ links: [...links, { path: candidates[0].path, anchor: candidates[0].title }] })}>Add a link</button>}
      </div>
    );
  }
  return null;
};

/**
 * /admin/ai-content/:id — review one piece of AI-assisted content: what it
 * was written from, validation results, edit, compare and restore versions,
 * regenerate, translate, and the review workflow.
 */
const AiContentEditor = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ['ai-item', id], queryFn: async () => (await adminAiApi.get(id)).data });
  const [draft, setDraft] = useState(null);
  const [compare, setCompare] = useState({ a: null, b: null });
  const [regen, setRegen] = useState({ mode: 'refresh', instructions: '' });

  const current = useMemo(() => data?.versions?.find((v) => v.version === data.item.currentVersion), [data]);
  useEffect(() => { if (current) setDraft(current.body); }, [current]);

  const done = (msg) => () => { toast.success(msg); queryClient.invalidateQueries({ queryKey: ['ai-item', id] }); queryClient.invalidateQueries({ queryKey: ['ai-list'] }); };
  const fail = (e) => toast.error(errorText(e));
  const save = useMutation({ mutationFn: () => adminAiApi.edit(id, draft), onSuccess: done('Saved as a new version'), onError: fail });
  const action = useMutation({ mutationFn: ({ name, note }) => adminAiApi.action(id, name, note), onSuccess: (_, v) => done({ submit: 'Sent for review', approve: 'Approved', publish: 'Published', reject: 'Rejected', unpublish: 'Unpublished', archive: 'Archived', reopen: 'Reopened as draft' }[v.name])(), onError: fail });
  const restore = useMutation({ mutationFn: (v) => adminAiApi.restore(id, v), onSuccess: done('Restored as a new version'), onError: fail });
  const revalidate = useMutation({ mutationFn: () => adminAiApi.revalidate(id), onSuccess: done('Checked against current data'), onError: fail });
  const regenerate = useMutation({
    mutationFn: () => adminAiApi.generate({ entityType: data.item.entityType, entityId: data.item.entityId, contentType: data.item.contentType, mode: regen.mode, instructions: regen.instructions || undefined, force: true }),
    onSuccess: done('New version generated'),
    onError: fail,
  });
  const translate = useMutation({ mutationFn: (lang) => adminAiApi.translate(id, lang), onSuccess: (r) => { toast.success('Translation draft created'); queryClient.invalidateQueries({ queryKey: ['ai-item', id] }); navigate(`/admin/ai-content/${r.data.item._id}`); }, onError: fail });

  if (isLoading || (data && current && !draft)) return <div className="p-10 flex justify-center"><Spinner /></div>;
  if (error) return <p className="text-sm text-red-600">{errorText(error)}</p>;
  const { item, versions, source, sourceError, translations } = data;
  const dirty = current && JSON.stringify(draft) !== JSON.stringify(current.body);
  const busy = save.isPending || action.isPending || restore.isPending || regenerate.isPending || translate.isPending;
  const valid = current?.validation;
  const act = (name, needNote) => {
    const note = needNote ? window.prompt(name === 'reject' ? 'Why is it rejected?' : 'Note (optional)') : '';
    if (needNote && note === null) return;
    action.mutate({ name, note: note || '' });
  };
  const verA = versions.find((v) => v.version === compare.a);
  const verB = versions.find((v) => v.version === compare.b);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link to="/admin/ai-content" className="text-sm text-primary-600 hover:underline">← AI content</Link>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold text-gray-900 mr-auto">{TYPE_LABELS[item.contentType] || item.contentType}: {item.entityName}</h1>
          <span className={`px-2 py-0.5 rounded-md border text-xs font-semibold ${STATUS_STYLES[item.status]}`}>{STATUS_LABELS[item.status]}</span>
          {item.publishedVersion && <span className="px-2 py-0.5 rounded-md border text-xs font-semibold bg-emerald-50 text-emerald-700 border-emerald-100">v{item.publishedVersion} live</span>}
          {item.stale && <span className="px-2 py-0.5 rounded-md border text-xs font-semibold bg-amber-50 text-amber-700 border-amber-100" title={item.staleReason}>Needs refresh</span>}
          {item.sensitive && <span className="px-2 py-0.5 rounded-md border text-xs bg-amber-50 text-amber-700 border-amber-100">Sensitive category</span>}
        </div>
        <p className="text-sm text-gray-500">{item.entityType} · <a href={item.entityPath} target="_blank" rel="noreferrer" className="text-primary-600 hover:underline">{item.entityPath}</a> · {item.language}{item.language !== 'en' ? ' (stored for later; not shown on the site yet)' : ''}{item.staleReason ? ` · ${item.staleReason}` : ''}</p>
      </div>

      {/* Workflow */}
      <section aria-label="Workflow" className={`${card} p-4 flex flex-wrap gap-2 items-center`}>
        {item.status === 'draft' && <button type="button" className="btn-primary" disabled={busy || dirty} onClick={() => act('submit')}>Send for review</button>}
        {item.status === 'pending_review' && <button type="button" className="btn-primary" disabled={busy || dirty || !valid?.ok} onClick={() => act('approve')}>Approve</button>}
        {item.status === 'approved' && item.language === 'en' && <button type="button" className="btn-primary" disabled={busy || dirty || !valid?.ok} onClick={() => act('publish', true)}>Publish v{item.currentVersion}</button>}
        {['draft', 'pending_review', 'approved'].includes(item.status) && <button type="button" className="btn-outline" disabled={busy} onClick={() => act('reject', true)}>Reject</button>}
        {item.publishedVersion && <button type="button" className="btn-outline" disabled={busy} onClick={() => act('unpublish')}>Unpublish</button>}
        {['rejected', 'archived'].includes(item.status) && <button type="button" className="btn-outline" disabled={busy} onClick={() => act('reopen')}>Reopen</button>}
        {item.status !== 'archived' && <button type="button" className="btn-outline" disabled={busy} onClick={() => act('archive')}>Archive</button>}
        <button type="button" className="btn-outline" disabled={busy} onClick={() => revalidate.mutate()}>Re-check against current data</button>
        {dirty && <p className="w-full text-xs text-amber-700">Save your edits first: review applies to a saved version.</p>}
        {item.language !== 'en' && <p className="w-full text-xs text-gray-500">Translations are reviewed and stored; they are published when the site supports other languages.</p>}
        {item.reviewNote && <p className="w-full text-xs text-gray-600">Note: {item.reviewNote}</p>}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-6">
          {/* Edit current version */}
          <section className={`${card} p-4 space-y-4`} aria-labelledby="ai-edit">
            <div className="flex flex-wrap items-baseline gap-2">
              <h2 id="ai-edit" className="text-base font-semibold text-gray-900 mr-auto">Version {item.currentVersion}</h2>
              {current && <span className="text-xs text-gray-500">{current.origin === 'ai' ? `AI (${current.model}, ${current.templateId}${current.mode !== 'new' ? `, ${current.mode}` : ''})` : current.origin} · {new Date(current.createdAt).toLocaleString('en-IN')}{current.createdBy?.fullName ? ` · ${current.createdBy.fullName}` : ''}</span>}
            </div>
            {draft && <BodyEditor type={item.contentType} body={draft} onChange={setDraft} candidates={source?.links || []} disabled={item.status === 'archived'} />}
            <button type="button" className="btn-outline" disabled={!dirty || busy} onClick={() => save.mutate()}>{save.isPending ? 'Saving…' : 'Save as new version'}</button>
          </section>

          {draft && item.contentType === 'metadata' && (
            <section className={`${card} p-4 space-y-2`} aria-labelledby="ai-serp">
              <h2 id="ai-serp" className="text-base font-semibold text-gray-900">Search and share preview</h2>
              <SerpPreview title={draft.seoTitle} description={draft.metaDescription} path={item.entityPath} />
              <p className="text-xs text-gray-500">The page uses this title only if it contains the page’s name, and this description only if it is 50–170 characters; otherwise it keeps its own.</p>
            </section>
          )}

          {/* Preview of what the site shows */}
          {draft && item.contentType !== 'metadata' && (
            <section className="space-y-2" aria-labelledby="ai-preview">
              <h2 id="ai-preview" className="text-base font-semibold text-gray-900">Preview</h2>
              <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-secondary-50 p-4">
                <AiContentSection data={{ content: { [item.contentType]: draft }, publishedAt: item.publishedAt }} title="Preview" />
              </div>
            </section>
          )}

          {/* Versions + compare */}
          <section className={`${card} overflow-hidden`} aria-labelledby="ai-versions">
            <h2 id="ai-versions" className="px-4 pt-4 text-base font-semibold text-gray-900">Versions</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm mt-2">
                <thead><tr className="text-left text-xs uppercase tracking-wider text-gray-400">
                  <th scope="col" className="px-4 py-2">Version</th><th scope="col" className="px-4 py-2">Origin</th><th scope="col" className="px-4 py-2">Checks</th><th scope="col" className="px-4 py-2">Created</th><th scope="col" className="px-4 py-2">Compare</th><th scope="col" className="px-4 py-2"><span className="sr-only">Restore</span></th>
                </tr></thead>
                <tbody>
                  {versions.map((v) => (
                    <tr key={v.version} className="border-t border-gray-100">
                      <th scope="row" className="px-4 py-2 text-left">v{v.version}{v.version === item.publishedVersion && <span className="ml-1 text-xs text-emerald-700">live</span>}</th>
                      <td className="px-4 py-2 text-gray-600">{v.origin}{v.model ? ` · ${v.model}` : ''}{v.usage?.inputTokens ? ` · ${v.usage.inputTokens + v.usage.outputTokens} tokens` : ''}</td>
                      <td className="px-4 py-2 text-xs">{v.validation?.ok ? <span className="text-emerald-700">passing</span> : <span className="text-red-600">{v.validation?.errors?.length} errors</span>}</td>
                      <td className="px-4 py-2 text-gray-500 whitespace-nowrap">{new Date(v.createdAt).toLocaleString('en-IN')}</td>
                      <td className="px-4 py-2 text-xs space-x-2">
                        <button type="button" className={compare.a === v.version ? 'font-bold text-primary-700' : 'text-primary-600 hover:underline'} onClick={() => setCompare((c) => ({ ...c, a: v.version }))}>A</button>
                        <button type="button" className={compare.b === v.version ? 'font-bold text-primary-700' : 'text-primary-600 hover:underline'} onClick={() => setCompare((c) => ({ ...c, b: v.version }))}>B</button>
                      </td>
                      <td className="px-4 py-2">{v.version !== item.currentVersion && <button type="button" className="text-xs text-primary-600 hover:underline" disabled={busy} onClick={() => restore.mutate(v.version)}>Restore</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {verA && verB && (
              <div className="grid gap-3 md:grid-cols-2 p-4 border-t border-gray-100">
                {[verA, verB].map((v, i) => (
                  <div key={i} className="min-w-0">
                    <p className="text-xs font-semibold text-gray-500 mb-1">{i ? 'B' : 'A'}: v{v.version} ({v.origin})</p>
                    <pre className="whitespace-pre-wrap text-sm text-gray-800 bg-gray-50 rounded-lg p-3">{asText(item.contentType, v.body)}</pre>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          {/* Validation */}
          <section className={`${card} p-4 space-y-2`} aria-labelledby="ai-checks">
            <h2 id="ai-checks" className="text-base font-semibold text-gray-900">Checks (v{item.currentVersion})</h2>
            {!valid ? <p className="text-sm text-gray-500">Not checked yet.</p> : (
              <>
                <p className={`text-sm font-semibold ${valid.ok ? 'text-emerald-700' : 'text-red-600'}`}>{valid.ok ? 'Passes every check against the source data' : `${valid.errors.length} problem${valid.errors.length === 1 ? '' : 's'} block approval`}</p>
                <ul className="space-y-1 text-sm">
                  {valid.errors.map((e, i) => <li key={`e${i}`} className="text-red-700">✕ {e.message}</li>)}
                  {valid.warnings.map((w, i) => <li key={`w${i}`} className="text-amber-700">! {w.message}</li>)}
                </ul>
                <p className="text-xs text-gray-500">{valid.stats?.words} words · {valid.stats?.numbersChecked} numbers checked · max similarity {Math.round((valid.stats?.maxSimilarity || 0) * 100)}% · checked {new Date(valid.checkedAt).toLocaleString('en-IN')}</p>
              </>
            )}
          </section>

          {/* Regenerate */}
          {item.language === 'en' && item.status !== 'archived' && (
            <section className={`${card} p-4 space-y-3`} aria-labelledby="ai-regen">
              <h2 id="ai-regen" className="text-base font-semibold text-gray-900">Regenerate</h2>
              <p className="text-xs text-gray-500">Creates a new version; the live version stays until you publish another.</p>
              <select value={regen.mode} onChange={(e) => setRegen((r) => ({ ...r, mode: e.target.value }))} className={input} aria-label="Regeneration mode">
                <option value="refresh">Refresh from current data</option>
                <option value="simplify">Simplify</option>
                <option value="expand">Expand (only with available facts)</option>
                <option value="new">Write from scratch</option>
              </select>
              <textarea rows={2} maxLength={500} value={regen.instructions} onChange={(e) => setRegen((r) => ({ ...r, instructions: e.target.value }))} className={input} placeholder="Instructions (optional)" aria-label="Instructions" />
              <button type="button" className="btn-outline w-full" disabled={busy} onClick={() => regenerate.mutate()}>{regenerate.isPending ? 'Generating…' : 'Generate new version'}</button>
            </section>
          )}

          {/* Translations */}
          {item.language === 'en' && (
            <section className={`${card} p-4 space-y-2`} aria-labelledby="ai-tr">
              <h2 id="ai-tr" className="text-base font-semibold text-gray-900">Translations</h2>
              {translations.map((t) => <p key={t.language} className="text-sm"><Link className="text-primary-600 hover:underline" to={`/admin/ai-content/${t._id}`}>{t.language}</Link> · {STATUS_LABELS[t.status]} · v{t.currentVersion}</p>)}
              <div className="flex gap-2">
                {['hi', 'mr'].map((l) => <button key={l} type="button" className="btn-outline" disabled={busy || !(item.publishedVersion || item.status === 'approved')} onClick={() => translate.mutate(l)}>{l === 'hi' ? 'Hindi' : 'Marathi'}</button>)}
              </div>
              <p className="text-xs text-gray-500">From the reviewed English version. Names, prices and numbers are kept and checked.</p>
            </section>
          )}

          {/* Source data */}
          <section className={`${card} p-4 space-y-2`} aria-labelledby="ai-source">
            <h2 id="ai-source" className="text-base font-semibold text-gray-900">Source data</h2>
            {sourceError ? <p className="text-sm text-red-600">{sourceError}</p> : source && (
              <>
                {source.changedSincePublish && <p className="text-sm text-amber-700">Changed since the live version was published.</p>}
                {!source.eligibility.ok && <p className="text-sm text-amber-700">{source.eligibility.reasons.join(' ')}</p>}
                <details className="text-xs text-gray-600">
                  <summary className="cursor-pointer">Facts the AI was given (current)</summary>
                  <pre className="mt-2 p-3 bg-gray-50 rounded-lg overflow-x-auto max-h-80">{JSON.stringify(source.facts, null, 2)}</pre>
                </details>
                {source.links?.length > 0 && <p className="text-xs text-gray-500">{source.links.length} validated link targets.</p>}
              </>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
};

export default AiContentEditor;
