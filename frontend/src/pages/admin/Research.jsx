import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ChartBarIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { adminResearchApi } from '../../api/research';
import { Spinner } from '../../components/ui/Loader';

export const STATUS_STYLES = {
  draft: 'bg-gray-50 text-gray-700 border-gray-200',
  review: 'bg-amber-50 text-amber-700 border-amber-100',
  published: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  archived: 'bg-slate-100 text-slate-600 border-slate-200',
};
export const PERIOD_LABELS = {
  last_month: 'Last complete month',
  last_quarter: 'Last complete quarter',
  last_6_months: 'Last 6 complete months',
  last_12_months: 'Last 12 complete months',
  custom: 'Custom (whole months)',
};
export const errorText = (e) =>
  e?.response?.data?.errors?.map((x) => x.message).join('; ') || e?.response?.data?.message || 'Something went wrong';

const input = 'w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-300';

const NewResearchForm = ({ topics, onDone }) => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ dataset: '', title: '', location: '', catalogCategoryId: '', preset: 'last_quarter', start: '', end: '' });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const dataset = topics.datasets.find((d) => d.key === form.dataset);

  const create = useMutation({
    mutationFn: () => adminResearchApi.create({
      dataset: form.dataset,
      title: form.title,
      scope: { location: form.location || undefined, catalogCategoryId: form.catalogCategoryId || undefined },
      period: dataset?.period ? { preset: form.preset, start: form.preset === 'custom' ? form.start : undefined, end: form.preset === 'custom' ? form.end : undefined } : undefined,
    }),
    onSuccess: (res) => {
      toast.success('Draft created. Run the calculation next.');
      onDone();
      navigate(`/admin/research/${res.data.report._id}`);
    },
    onError: (e) => toast.error(errorText(e)),
  });

  return (
    <form
      className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-5 space-y-4"
      onSubmit={(e) => { e.preventDefault(); create.mutate(); }}
      aria-labelledby="new-research"
    >
      <h2 id="new-research" className="text-base font-semibold text-gray-900">New research</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm text-gray-700 sm:col-span-2">
          <span className="font-medium">Dataset</span>
          <select required value={form.dataset} onChange={set('dataset')} className={input}>
            <option value="">Choose what to study…</option>
            {topics.datasets.map((d) => <option key={d.key} value={d.key}>{d.title}</option>)}
          </select>
          {dataset && <span className="block text-xs text-gray-500">{dataset.description}</span>}
        </label>
        <label className="space-y-1 text-sm text-gray-700 sm:col-span-2">
          <span className="font-medium">Title</span>
          <input required minLength={10} maxLength={110} value={form.title} onChange={set('title')} className={input} placeholder="e.g. Product demand from orders in Pune, Q3 2026" />
          <span className="block text-xs text-gray-500">Name the period the data covers, not the publication year.</span>
        </label>
        <label className="space-y-1 text-sm text-gray-700">
          <span className="font-medium">City (optional)</span>
          <select value={form.location} onChange={set('location')} className={input}>
            <option value="">All of Buyntra</option>
            {topics.locations.map((l) => <option key={l.value} value={l.value}>{l.label} — {l.shops} shops</option>)}
          </select>
        </label>
        {(!dataset || dataset.scopes.includes('category')) && (
          <label className="space-y-1 text-sm text-gray-700">
            <span className="font-medium">Product category (optional)</span>
            <select value={form.catalogCategoryId} onChange={set('catalogCategoryId')} className={input} disabled={dataset && !dataset.scopes.includes('category')}>
              <option value="">All categories</option>
              {topics.categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </label>
        )}
        {dataset?.period && (
          <>
            <label className="space-y-1 text-sm text-gray-700">
              <span className="font-medium">Period</span>
              <select value={form.preset} onChange={set('preset')} className={input}>
                {topics.periods.map((p) => <option key={p} value={p}>{PERIOD_LABELS[p] || p}</option>)}
              </select>
            </label>
            {form.preset === 'custom' && (
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1 text-sm text-gray-700"><span className="font-medium">From</span><input type="month" required value={form.start} onChange={set('start')} className={input} /></label>
                <label className="space-y-1 text-sm text-gray-700"><span className="font-medium">To</span><input type="month" required value={form.end} onChange={set('end')} className={input} /></label>
              </div>
            )}
          </>
        )}
      </div>
      <button type="submit" disabled={create.isPending} className="btn-primary">{create.isPending ? 'Creating…' : 'Create draft'}</button>
    </form>
  );
};

/**
 * /admin/research — every research report, its status and data freshness,
 * plus what can and cannot be researched with the data Buyntra has.
 */
const Research = () => {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const list = useQuery({ queryKey: ['admin-research'], queryFn: async () => (await adminResearchApi.list()).data.reports });
  const topics = useQuery({ queryKey: ['admin-research-topics'], queryFn: async () => (await adminResearchApi.topics()).data, staleTime: 5 * 60 * 1000 });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start gap-3">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><ChartBarIcon className="h-6 w-6 text-primary-600" aria-hidden="true" /> Research</h1>
          <p className="text-sm text-gray-500 mt-1 max-w-2xl">
            Original research from Buyntra’s own data. Each report is a fixed calculation over a chosen city, category and period; results are stored as versions and only published after review.
          </p>
        </div>
        <button type="button" onClick={() => setShowForm((v) => !v)} className="btn-primary" aria-expanded={showForm}>{showForm ? 'Close' : 'New research'}</button>
      </div>

      {showForm && topics.data && <NewResearchForm topics={topics.data} onDone={() => { setShowForm(false); queryClient.invalidateQueries({ queryKey: ['admin-research'] }); }} />}

      <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden" aria-labelledby="research-list">
        <h2 id="research-list" className="px-4 pt-4 text-base font-semibold text-gray-900">Reports</h2>
        {list.isLoading ? (
          <div className="p-8 flex justify-center"><Spinner /></div>
        ) : list.error ? (
          <p className="p-4 text-sm text-red-600">{errorText(list.error)}</p>
        ) : !list.data.length ? (
          <p className="p-4 text-sm text-gray-500">No research yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm mt-2">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-gray-400">
                  <th scope="col" className="px-4 py-2 font-semibold">Report</th>
                  <th scope="col" className="px-4 py-2 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-2 font-semibold">Data</th>
                  <th scope="col" className="px-4 py-2 font-semibold">Versions</th>
                  <th scope="col" className="px-4 py-2 font-semibold">Needs attention</th>
                </tr>
              </thead>
              <tbody>
                {list.data.map((r) => (
                  <tr key={r._id} className="border-t border-gray-100 align-top">
                    <th scope="row" className="px-4 py-2.5 text-left font-medium text-gray-800">
                      <Link to={`/admin/research/${r._id}`} className="hover:text-primary-600">{r.title}</Link>
                      <span className="block text-xs font-normal text-gray-400">{r.datasetTitle}{r.scope?.cityName ? ` · ${r.scope.cityName}` : ''}{r.scope?.categoryName ? ` · ${r.scope.categoryName}` : ''}</span>
                    </th>
                    <td className="px-4 py-2.5"><span className={`inline-block px-2 py-0.5 rounded-md border text-xs font-semibold ${STATUS_STYLES[r.status]}`}>{r.status}</span></td>
                    <td className="px-4 py-2.5 text-gray-600 whitespace-nowrap">{r.latest ? (r.latest.period?.label || `Snapshot ${r.latest.asOf}`) : '—'}</td>
                    <td className="px-4 py-2.5 text-gray-600 whitespace-nowrap">{r.publishedVersion ? `v${r.publishedVersion} live` : 'not live'}{r.latestVersion ? ` · v${r.latestVersion} latest` : ''}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-600 space-y-0.5">
                      {!r.latestVersion && <p>Not calculated yet</p>}
                      {r.latest?.blocking > 0 && r.status !== 'published' && <p className="text-amber-700">{r.latest.blocking} publishing check{r.latest.blocking === 1 ? '' : 's'} failing</p>}
                      {r.updateCandidate && <p className="text-primary-700">New version ready for review</p>}
                      {r.freshness && <p className="text-primary-700">{r.freshness}</p>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {topics.data && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3" aria-labelledby="research-datasets">
            <h2 id="research-datasets" className="text-base font-semibold text-gray-900">Datasets available</h2>
            <ul className="space-y-2 text-sm">
              {topics.data.datasets.map((d) => (
                <li key={d.key}>
                  <p className="font-medium text-gray-800">{d.title} <span className="text-xs text-gray-400">method v{d.methodologyVersion}</span></p>
                  <p className="text-gray-500">{d.description}</p>
                  <p className="text-xs text-gray-400">Source: {d.sources.map((s) => topics.data.sources[s].name).join(', ')}{d.privacy ? ' · customer data: privacy minimums apply' : ''}</p>
                </li>
              ))}
            </ul>
            <p className="text-xs text-gray-500">
              Minimums: {topics.data.thresholds.minCustomersPerGroup} customers and {topics.data.thresholds.minShopsPerGroup} shops per figure;
              {' '}{topics.data.thresholds.minOrdersPerReport} orders or {topics.data.thresholds.minBookingsPerReport} bookings per report;
              {' '}{topics.data.thresholds.minListingsPerGroup} listings per price group; trends need {topics.data.thresholds.minMonthsForTrend}+ months and seasonality {topics.data.thresholds.minMonthsForSeasonality}+ months.
            </p>
          </section>
          <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3" aria-labelledby="research-unavailable">
            <h2 id="research-unavailable" className="text-base font-semibold text-gray-900 flex items-center gap-2">
              <ExclamationTriangleIcon className="h-5 w-5 text-amber-500" aria-hidden="true" /> Not possible with current data
            </h2>
            <ul className="space-y-2 text-sm">
              {topics.data.unavailable.map((u) => (
                <li key={u.topic}><p className="font-medium text-gray-800">{u.topic}</p><p className="text-gray-500">{u.reason}</p></li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
};

export default Research;
