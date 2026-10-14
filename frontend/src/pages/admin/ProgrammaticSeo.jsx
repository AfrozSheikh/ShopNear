import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { GlobeAltIcon } from '@heroicons/react/24/outline';
import { adminApi } from '../../api/admin';
import { Spinner } from '../../components/ui/Loader';

const TEMPLATE_LABELS = {
  catalogCategory: 'Catalog category',
  catalogSubcategory: 'Catalog subcategory',
  brand: 'Brand',
  locationState: 'Location: state',
  locationCity: 'Location: city',
  locationCityCategory: 'Location: city + shop category',
  shop: 'Shop',
  product: 'Product',
  service: 'Service',
  comparison: 'Comparison (pairs)',
};

const STATUS = {
  index: { label: 'Indexed', className: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
  noindex: { label: 'Noindex', className: 'bg-amber-50 text-amber-700 border-amber-100' },
  skip: { label: 'Not generated', className: 'bg-gray-50 text-gray-600 border-gray-200' },
};

export default function ProgrammaticSeo() {
  const [status, setStatus] = useState('noindex');
  const [template, setTemplate] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-programmatic-seo'],
    queryFn: async () => (await adminApi.getProgrammaticSeo()).data,
  });

  const pages = useMemo(
    () => (data?.pages || []).filter((p) => (!status || p.status === status) && (!template || p.template === template)),
    [data, status, template]
  );

  return (
    <div className="space-y-5 pb-10">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <GlobeAltIcon className="h-7 w-7 text-primary-600" /> Programmatic SEO
        </h1>
        <p className="text-gray-500 text-sm mt-1 max-w-3xl">
          Every data-driven page template, how many pages the listings could produce, and which ones search engines may index.
          Only <strong>indexed</strong> pages go in the sitemap. Rules live in <code className="text-xs bg-gray-100 px-1 rounded">bd/src/utils/programmaticSeo.js</code>;
          the same report is available as <code className="text-xs bg-gray-100 px-1 rounded">npm run seo:audit</code>.
        </p>
      </motion.div>

      {isLoading ? (
        <div className="py-12 flex justify-center"><Spinner size="md" /></div>
      ) : isError ? (
        <p className="text-sm text-red-600">Could not load the report. <button type="button" onClick={() => refetch()} className="underline">Try again</button></p>
      ) : (
        <>
          <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden" aria-labelledby="pseo-summary">
            <h2 id="pseo-summary" className="px-4 pt-4 text-base font-semibold text-gray-900">Templates</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm mt-2">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-gray-400">
                    <th scope="col" className="px-4 py-2 font-semibold">Template</th>
                    {['Potential', 'Valid', 'Indexed', 'Noindex', 'Not generated', 'Duplicates'].map((h) => (
                      <th key={h} scope="col" className="px-4 py-2 font-semibold text-right">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.summary.map((r) => (
                    <tr key={r.template} className="border-t border-gray-100">
                      <th scope="row" className="px-4 py-2 text-left font-medium text-gray-800">
                        <button type="button" onClick={() => { setTemplate(r.template); setStatus(''); }} className="hover:text-primary-600 text-left">
                          {TEMPLATE_LABELS[r.template] || r.template}
                        </button>
                        {r.note && <span className="block text-xs font-normal text-gray-400">{r.note}</span>}
                      </th>
                      {[r.potential, r.valid, r.index, r.noindex, r.skip, r.duplicate].map((v, i) => (
                        <td key={i} className={`px-4 py-2 text-right tabular-nums ${i === 2 && v > 0 ? 'text-emerald-700 font-semibold' : 'text-gray-700'}`}>{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="px-4 py-3 text-xs text-gray-500 border-t border-gray-100">
              Thresholds: {Object.entries(data.thresholds).map(([k, v]) => `${TEMPLATE_LABELS[k] || k} — ${v.minProducts}+ products from ${v.minShops}+ shops`).join(' · ')}.
              Built {new Date(data.generatedAt).toLocaleString('en-IN')} (refreshes every 10 minutes).
            </p>
          </section>

          <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden" aria-labelledby="pseo-pages">
            <div className="px-4 pt-4 flex flex-wrap items-center gap-3">
              <h2 id="pseo-pages" className="text-base font-semibold text-gray-900 mr-auto">Pages</h2>
              <label className="text-sm text-gray-600 flex items-center gap-2" htmlFor="pseo-template">
                Template
                <select id="pseo-template" value={template} onChange={(e) => setTemplate(e.target.value)} className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm bg-white">
                  <option value="">All</option>
                  {[...new Set((data.pages || []).map((p) => p.template))].map((t) => <option key={t} value={t}>{TEMPLATE_LABELS[t] || t}</option>)}
                </select>
              </label>
              <div className="flex gap-1" role="group" aria-label="Status">
                {[['', 'All'], ['index', 'Indexed'], ['noindex', 'Noindex'], ['skip', 'Not generated']].map(([v, label]) => (
                  <button key={v || 'all'} type="button" onClick={() => setStatus(v)} aria-pressed={status === v}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${status === v ? 'bg-primary-600 text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {pages.length === 0 ? (
              <p className="px-4 py-6 text-sm text-gray-500">No pages match these filters.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm mt-2">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-wider text-gray-400">
                      <th scope="col" className="px-4 py-2 font-semibold">Page</th>
                      <th scope="col" className="px-4 py-2 font-semibold">Status</th>
                      <th scope="col" className="px-4 py-2 font-semibold text-right">Products</th>
                      <th scope="col" className="px-4 py-2 font-semibold text-right">Shops</th>
                      <th scope="col" className="px-4 py-2 font-semibold">Why</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pages.slice(0, 300).map((p) => (
                      <tr key={`${p.template}:${p.path}:${p.id || ''}`} className="border-t border-gray-100 align-top">
                        <td className="px-4 py-2 min-w-[14rem]">
                          <span className="block font-medium text-gray-800">{p.name}</span>
                          {p.status === 'skip'
                            ? <span className="text-xs text-gray-400 break-all">{p.path}</span>
                            : <Link to={p.path} target="_blank" className="text-xs text-primary-600 hover:underline break-all">{p.path}</Link>}
                        </td>
                        <td className="px-4 py-2"><span className={`inline-flex px-2 py-0.5 rounded-full border text-xs font-semibold whitespace-nowrap ${STATUS[p.status].className}`}>{STATUS[p.status].label}</span></td>
                        <td className="px-4 py-2 text-right tabular-nums">{p.counts?.products ?? '—'}</td>
                        <td className="px-4 py-2 text-right tabular-nums">{p.counts?.shops ?? '—'}</td>
                        <td className="px-4 py-2 text-xs text-gray-500">{p.reasons?.join('; ') || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {pages.length > 300 && <p className="px-4 py-3 text-xs text-gray-500">Showing the first 300 of {pages.length}. Use <code>npm run seo:audit -- --all</code> for the full list.</p>}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
