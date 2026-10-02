import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircleIcon, XCircleIcon, BeakerIcon, ArrowTopRightOnSquareIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { adminResearchApi, researchApi } from '../../api/research';
import { locationsApi } from '../../api/locations';
import { publicCatalogApi } from '../../api/publicCatalog';
import ResearchReportView, { formatDate } from '../../components/research/ResearchReportView';
import { plainText } from '../../seo/entityMeta';

const STATUS_TONES = {
  draft: 'bg-secondary-100 text-secondary-700',
  review: 'bg-amber-50 text-amber-700',
  published: 'bg-emerald-50 text-emerald-700',
  archived: 'bg-secondary-200 text-secondary-600',
};

const errorText = (error) => error?.response?.data?.message || error?.message || 'Something went wrong';
const noLink = (href, children, className) => <span className={className}>{children}</span>;

/** The latest calculated version, shaped like the public report for preview. */
const previewOf = (report, topics) => {
  const latest = report.versions?.[report.versions.length - 1];
  if (!latest) return null;
  const topic = topics.find((t) => t.key === report.topic) || {};
  return {
    ...report,
    topicLabel: topic.label,
    question: topic.question,
    version: latest.version,
    generatedAt: latest.generatedAt,
    methodologyVersion: latest.methodologyVersion,
    dataStart: latest.dataStart,
    dataEnd: latest.dataEnd,
    result: { ...latest.result, limitations: [...(latest.result.limitations || []), ...(report.extraLimitations || [])] },
  };
};

const NewReportForm = ({ topics, onCreated }) => {
  const [form, setForm] = useState({ title: '', topic: '', place: '', categoryId: '', periodStart: '', periodEnd: '', summary: '' });
  const [saving, setSaving] = useState(false);
  const { data: places = [] } = useQuery({
    queryKey: ['admin-research-places'],
    queryFn: () => locationsApi.getOverview().then((res) =>
      (res.data?.states || []).flatMap((s) => [
        { key: `${s.slug}/`, label: `${s.name} (whole state)`, stateSlug: s.slug, placeName: s.name },
        ...s.cities.map((c) => ({ key: `${s.slug}/${c.slug}`, label: `${c.name}, ${s.name}`, stateSlug: s.slug, citySlug: c.slug, placeName: `${c.name}, ${s.name}` })),
      ])),
    staleTime: 10 * 60 * 1000,
  });
  const { data: categories = [] } = useQuery({
    queryKey: ['admin-research-categories'],
    queryFn: () => publicCatalogApi.getCategories().then((res) => res.data?.categories || []),
    staleTime: 10 * 60 * 1000,
  });
  const topic = topics.find((t) => t.key === form.topic);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const place = places.find((p) => p.key === form.place);
    const category = categories.find((c) => c._id === form.categoryId);
    setSaving(true);
    try {
      const res = await adminResearchApi.create({
        title: form.title,
        topic: form.topic,
        summary: form.summary || undefined,
        scope: {
          ...(place ? { stateSlug: place.stateSlug, citySlug: place.citySlug, placeName: place.placeName } : {}),
          ...(category ? { catalogCategoryId: category._id, catalogCategoryName: category.name } : {}),
        },
        ...(topic && !topic.pointInTime ? { periodStart: form.periodStart, periodEnd: form.periodEnd } : {}),
      });
      toast.success('Draft created');
      onCreated(res.data.report._id);
    } catch (error) {
      toast.error(errorText(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="card p-4 sm:p-6 mb-6 space-y-3">
      <h2 className="text-lg font-bold text-secondary-900">New report</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm sm:col-span-2">
          <span className="block font-medium text-secondary-700 mb-1">Title (say the place and period, e.g. “Listed fan prices in Pune, October 2026”)</span>
          <input required minLength={5} maxLength={160} value={form.title} onChange={set('title')} className="input-field" />
        </label>
        <label className="text-sm">
          <span className="block font-medium text-secondary-700 mb-1">Topic</span>
          <select required value={form.topic} onChange={set('topic')} className="input-field">
            <option value="">Choose…</option>
            {topics.filter((t) => t.available).map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
          </select>
        </label>
        <label className="text-sm">
          <span className="block font-medium text-secondary-700 mb-1">Place {topic?.requiresScope ? '(required)' : '(optional)'}</span>
          <select value={form.place} onChange={set('place')} required={Boolean(topic?.requiresScope)} className="input-field">
            <option value="">All places</option>
            {places.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
          </select>
        </label>
        {topic?.scopes?.includes('catalogCategory') && (
          <label className="text-sm">
            <span className="block font-medium text-secondary-700 mb-1">Product category (optional)</span>
            <select value={form.categoryId} onChange={set('categoryId')} className="input-field">
              <option value="">All categories</option>
              {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </label>
        )}
        {topic && !topic.pointInTime && (
          <>
            <label className="text-sm">
              <span className="block font-medium text-secondary-700 mb-1">Data from</span>
              <input type="date" required value={form.periodStart} onChange={set('periodStart')} className="input-field" />
            </label>
            <label className="text-sm">
              <span className="block font-medium text-secondary-700 mb-1">Data to (inclusive)</span>
              <input type="date" required value={form.periodEnd} onChange={set('periodEnd')} className="input-field" />
            </label>
          </>
        )}
        <label className="text-sm sm:col-span-2">
          <span className="block font-medium text-secondary-700 mb-1">Summary (can be written after seeing the figures)</span>
          <textarea maxLength={600} rows={2} value={form.summary} onChange={set('summary')} className="input-field" />
        </label>
      </div>
      {topic && <p className="text-xs text-secondary-500">{topic.question} {topic.pointInTime ? 'Figures are a snapshot of the listings on the day the calculation runs.' : ''}</p>}
      <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Creating…' : 'Create draft'}</button>
    </form>
  );
};

const ReportDetail = ({ id, topics, onChanged }) => {
  const queryClient = useQueryClient();
  const { data: report, isLoading } = useQuery({
    queryKey: ['admin-research', id],
    queryFn: () => adminResearchApi.get(id).then((res) => res.data.report),
  });
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(null);
  const editing = draft || (report && {
    title: plainText(report.title) || '',
    summary: plainText(report.summary) || '',
    interpretation: plainText(report.interpretation) || '',
    extraLimitations: (report.extraLimitations || []).map(plainText).join('\n'),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-research', id] });
    onChanged();
  };

  const act = async (name, label) => {
    setBusy(name);
    try {
      await adminResearchApi.action(id, name);
      toast.success(label);
      refresh();
    } catch (error) {
      toast.error(errorText(error));
    } finally {
      setBusy(null);
    }
  };

  const save = async () => {
    setBusy('save');
    try {
      await adminResearchApi.update(id, {
        title: editing.title,
        summary: editing.summary,
        interpretation: editing.interpretation,
        extraLimitations: editing.extraLimitations.split('\n').map((l) => l.trim()).filter(Boolean),
      });
      toast.success('Saved');
      setDraft(null);
      refresh();
    } catch (error) {
      toast.error(errorText(error));
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!window.confirm('Delete this draft? This cannot be undone.')) return;
    try {
      await adminResearchApi.remove(id);
      toast.success('Draft deleted');
      onChanged(null);
    } catch (error) {
      toast.error(errorText(error));
    }
  };

  if (isLoading || !report) return <div className="card p-6 text-secondary-500">Loading report…</div>;
  const preview = previewOf(report, topics);
  const quality = report.latestQuality;
  const latest = report.versions?.[report.versions.length - 1];
  const unpublishedRun = latest && latest.version !== report.publishedVersion;
  const set = (key) => (e) => setDraft({ ...editing, [key]: e.target.value });

  return (
    <div className="space-y-6">
      <section className="card p-4 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-secondary-900">{plainText(report.title)}</h2>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_TONES[report.status]}`}>{report.status}</span>
        </div>
        <p className="text-sm text-secondary-600">
          /research/{report.slug} · {topics.find((t) => t.key === report.topic)?.label}
          {report.scope?.placeName ? ` · ${plainText(report.scope.placeName)}` : ''}
          {report.scope?.catalogCategoryName ? ` · ${plainText(report.scope.catalogCategoryName)}` : ''}
          {report.periodStart ? ` · ${formatDate(report.periodStart)} – ${formatDate(report.periodEnd)}` : ''}
          {report.publishedVersion != null && (
            <> · <a href={`/research/${report.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary-700 hover:underline">public page <ArrowTopRightOnSquareIcon className="h-3.5 w-3.5" /></a></>
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          {report.status !== 'archived' && <button type="button" onClick={() => act('run', 'Calculated')} disabled={busy} className="btn-outline">{busy === 'run' ? 'Calculating…' : latest ? 'Recalculate (new version)' : 'Run calculation'}</button>}
          {report.status === 'draft' && latest && <button type="button" onClick={() => act('submit', 'Submitted for review')} disabled={busy} className="btn-outline">Submit for review</button>}
          {(report.status === 'review' || (report.status === 'published' && unpublishedRun)) && (
            <button type="button" onClick={() => act('publish', report.publishedVersion != null ? 'Published the new version' : 'Published')} disabled={busy || !quality?.passed} className="btn-primary">
              {report.publishedVersion != null ? `Publish version ${latest.version}` : 'Publish'}
            </button>
          )}
          {report.status !== 'archived' && report.publishedVersion != null && <button type="button" onClick={() => act('archive', 'Archived')} disabled={busy} className="btn-outline">Archive</button>}
          {report.status === 'archived' && <button type="button" onClick={() => act('restore', 'Restored')} disabled={busy} className="btn-outline">Restore</button>}
          {report.publishedVersion == null && <button type="button" onClick={remove} className="text-sm text-red-600 hover:underline">Delete draft</button>}
        </div>
      </section>

      {quality && (
        <section className="card p-4 sm:p-6">
          <h3 className="font-bold text-secondary-900 mb-2">Publishing checklist (version {latest.version})</h3>
          <ul className="space-y-1 text-sm">
            {quality.checks.map((c) => (
              <li key={c.key} className="flex items-start gap-2">
                {c.pass ? <CheckCircleIcon className="h-5 w-5 shrink-0 text-emerald-600" /> : <XCircleIcon className={`h-5 w-5 shrink-0 ${c.required ? 'text-red-500' : 'text-secondary-400'}`} />}
                <span>{c.label}{c.detail ? ` — ${c.detail}` : ''}{!c.required ? ' (optional)' : ''}</span>
              </li>
            ))}
          </ul>
          {!quality.passed && <p className="mt-2 text-sm text-red-600">This version cannot be published until every required check passes.</p>}
        </section>
      )}

      <section className="card p-4 sm:p-6 space-y-3">
        <h3 className="font-bold text-secondary-900">Editorial text</h3>
        <label className="block text-sm"><span className="font-medium text-secondary-700">Title</span>
          <input value={editing.title} onChange={set('title')} maxLength={160} className="input-field mt-1" /></label>
        <label className="block text-sm"><span className="font-medium text-secondary-700">Summary (what the figures show, in a sentence or two)</span>
          <textarea value={editing.summary} onChange={set('summary')} maxLength={600} rows={2} className="input-field mt-1" /></label>
        <label className="block text-sm"><span className="font-medium text-secondary-700">Interpretation (optional; published under “Editorial interpretation”, separate from the data)</span>
          <textarea value={editing.interpretation} onChange={set('interpretation')} maxLength={4000} rows={4} className="input-field mt-1" /></label>
        <label className="block text-sm"><span className="font-medium text-secondary-700">Additional limitations (one per line)</span>
          <textarea value={editing.extraLimitations} onChange={set('extraLimitations')} rows={3} className="input-field mt-1" /></label>
        <button type="button" onClick={save} disabled={!draft || busy} className="btn-primary">{busy === 'save' ? 'Saving…' : 'Save text'}</button>
      </section>

      {preview ? (
        <section className="card p-4 sm:p-6">
          <h3 className="font-bold text-secondary-900 mb-4">Preview of version {preview.version}{unpublishedRun && report.publishedVersion != null ? ' (not yet published)' : ''}</h3>
          <ResearchReportView report={preview} renderLink={noLink} csvHref={researchApi.csvUrl(report.slug)} />
        </section>
      ) : (
        <p className="card p-6 text-sm text-secondary-500">Run the calculation to see the figures.</p>
      )}

      <section className="card p-4 sm:p-6">
        <h3 className="font-bold text-secondary-900 mb-2">History</h3>
        <ul className="space-y-1 text-sm text-secondary-600">
          {[...(report.history || [])].reverse().map((h, i) => (
            <li key={i}>{new Date(h.at).toLocaleString('en-IN')} — {h.action}{h.detail ? `: ${plainText(h.detail)}` : ''}</li>
          ))}
        </ul>
      </section>
    </div>
  );
};

/**
 * Admin → Research: create a report, choose its data, run the calculation,
 * review the figures and the publishing checklist, then publish. Every run is
 * kept as a version; the public page shows only the published one.
 */
const ResearchAdmin = () => {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState(null);
  const [now] = useState(() => Date.now());
  const { data: topics = [] } = useQuery({
    queryKey: ['admin-research-topics'],
    queryFn: () => adminResearchApi.topics().then((res) => res.data.topics),
    staleTime: Infinity,
  });
  const { data: reports = [], isLoading } = useQuery({
    queryKey: ['admin-research-list'],
    queryFn: () => adminResearchApi.list().then((res) => res.data.reports),
  });
  const refreshList = (next) => {
    queryClient.invalidateQueries({ queryKey: ['admin-research-list'] });
    if (next !== undefined) setSelected(next);
  };
  const unavailable = useMemo(() => topics.filter((t) => !t.available), [topics]);
  const dueForReview = reports.filter((r) => r.status === 'published' && r.dateModified && now - new Date(r.dateModified) > 90 * 86400000);

  return (
    <div className="min-h-screen bg-secondary-50 py-8 sm:py-12">
      <div className="container-custom">
        <div className="max-w-7xl mx-auto">
          <div className="mb-6">
            <h1 className="text-3xl font-bold mb-2 flex items-center gap-2"><BeakerIcon className="h-7 w-7 text-primary-600" /> Research</h1>
            <p className="text-secondary-600 max-w-3xl">
              Reports built from Buyntra’s own data. Figures are calculated, never typed in; groups below the privacy and sample
              thresholds are suppressed automatically, and a report can be published only when its checklist passes.
            </p>
            {unavailable.length > 0 && (
              <p className="text-xs text-secondary-500 mt-2">Not possible with the data recorded today: {unavailable.map((t) => `${t.label} (${t.missing})`).join('; ')}</p>
            )}
            {dueForReview.length > 0 && (
              <p className="text-sm text-amber-700 mt-2">Due for review (not updated in 90 days): {dueForReview.map((r) => plainText(r.title)).join(', ')}. Recalculate, check, then publish the new version.</p>
            )}
          </div>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <div>
              <button type="button" onClick={() => setSelected('new')} className="btn-primary mb-4 w-full">New report</button>
              {isLoading && <p className="text-secondary-500">Loading…</p>}
              <ul className="space-y-2">
                {reports.map((r) => (
                  <li key={r._id}>
                    <button
                      type="button"
                      onClick={() => setSelected(r._id)}
                      className={`w-full rounded-xl border bg-white p-3 text-left ${selected === r._id ? 'border-primary-400' : 'border-secondary-100'}`}
                    >
                      <span className={`float-right rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_TONES[r.status]}`}>{r.status}</span>
                      <span className="block font-semibold text-secondary-900">{plainText(r.title)}</span>
                      <span className="block text-xs text-secondary-500">{topics.find((t) => t.key === r.topic)?.label} · updated {formatDate(r.updatedAt)}</span>
                    </button>
                  </li>
                ))}
                {!isLoading && !reports.length && <li className="text-sm text-secondary-500">No reports yet.</li>}
              </ul>
            </div>
            <div>
              {selected === 'new' && <NewReportForm topics={topics} onCreated={(id) => refreshList(id)} />}
              {selected && selected !== 'new' && <ReportDetail key={selected} id={selected} topics={topics} onChanged={refreshList} />}
              {!selected && <p className="card p-6 text-sm text-secondary-500">Choose a report, or start a new one.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResearchAdmin;
