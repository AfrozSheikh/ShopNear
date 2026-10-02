import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { ArrowTopRightOnSquareIcon, ClipboardDocumentIcon, LinkIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin';
import { SITE_URL, canonicalUrl, isIndexablePath } from '../../seo/config';

const RANGES = [7, 30, 90];

const SOURCE_LABELS = {
  reddit: 'Reddit', google: 'Google', bing: 'Bing', duckduckgo: 'DuckDuckGo', yahoo: 'Yahoo',
  facebook: 'Facebook', instagram: 'Instagram', x: 'X / Twitter', linkedin: 'LinkedIn',
  youtube: 'YouTube', whatsapp: 'WhatsApp', chatgpt: 'ChatGPT', perplexity: 'Perplexity',
  other: 'Other sites', direct: 'Direct / unknown',
};
const sourceLabel = (s) => SOURCE_LABELS[s] || s;

const pct = (part, whole) => (whole ? `${Math.round((part / whole) * 100)}%` : '—');
const perSession = (part, whole) => (whole ? (part / whole).toFixed(1) : '—');
const formatDay = (day) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

// Every day in the range, so quiet days show as gaps rather than disappearing.
const fillDays = (rows, since, days) => {
  const byDay = new Map(rows.map((r) => [r.day, r]));
  const start = new Date(`${since}T00:00:00Z`).getTime();
  return Array.from({ length: days }, (_, i) => {
    const day = new Date(start + i * 86400000).toISOString().slice(0, 10);
    const row = byDay.get(day);
    return { day, label: formatDay(day), sessions: row?.sessions || 0, engagedSessions: row?.engagedSessions || 0 };
  });
};

const Tile = ({ label, value, note }) => (
  <div className="rounded-xl border border-secondary-100 bg-white p-4">
    <p className="text-xs font-medium uppercase tracking-wider text-secondary-500">{label}</p>
    <p className="mt-1 text-2xl font-bold text-secondary-900 tabular-nums">{value}</p>
    {note && <p className="text-xs text-secondary-500 mt-0.5">{note}</p>}
  </div>
);

const MetricsTable = ({ rows, firstColumn, renderFirst }) => (
  <div className="overflow-x-auto">
    <table className="min-w-full text-sm">
      <thead>
        <tr className="text-left text-xs uppercase tracking-wider text-secondary-500 border-b border-secondary-100">
          <th className="py-2 pr-4">{firstColumn}</th>
          <th className="py-2 pr-4 text-right">Sessions</th>
          <th className="py-2 pr-4 text-right">Engaged</th>
          <th className="py-2 pr-4 text-right">Pages / session</th>
          <th className="py-2 pr-4 text-right">Returning</th>
          <th className="py-2 pr-4 text-right">Signups</th>
          <th className="py-2 pr-4 text-right">Orders</th>
          <th className="py-2 pr-4 text-right">Bookings</th>
          <th className="py-2 text-right">Shops listed</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-secondary-100 tabular-nums">
        {rows.map((row, i) => (
          <tr key={i}>
            <td className="py-2 pr-4 font-medium text-secondary-900 break-all">{renderFirst(row)}</td>
            <td className="py-2 pr-4 text-right">{row.sessions}</td>
            <td className="py-2 pr-4 text-right">{pct(row.engagedSessions, row.sessions)}</td>
            <td className="py-2 pr-4 text-right">{perSession(row.pageViews, row.sessions)}</td>
            <td className="py-2 pr-4 text-right">{row.returningVisitors}</td>
            <td className="py-2 pr-4 text-right">{row.signups}</td>
            <td className="py-2 pr-4 text-right">{row.orders}</td>
            <td className="py-2 pr-4 text-right">{row.bookings}</td>
            <td className="py-2 text-right">{row.shopsListed}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const ChartTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-lg border border-secondary-200 bg-white px-3 py-2 text-xs shadow-sm">
      <p className="font-semibold text-secondary-900">{row.label}</p>
      <p className="text-secondary-700">{row.sessions} sessions · {row.engagedSessions} engaged</p>
    </div>
  );
};

// Comparison pages are indexable when the API says so; other paths follow the
// site's public allowlist.
const COMPARE_PATH = /^\/compare\/[a-z]+\/[a-z0-9-]+$/;
const toPath = (value) => {
  const raw = String(value || '').trim();
  if (!raw) return '';
  try {
    const url = new URL(raw, SITE_URL);
    if (!/(^|\.)buyntra\.in$/.test(url.hostname) && url.origin !== SITE_URL) return null;
    return url.pathname.replace(/\/+$/, '') || '/';
  } catch {
    return null;
  }
};

/**
 * Builds the link to paste into a Reddit answer: the page's canonical URL plus
 * utm tags, so visits from Reddit's apps (which send no referrer) are still
 * attributed. The canonical tag drops the query string, so tagged links never
 * become separate pages in search.
 */
const LinkBuilder = () => {
  const [page, setPage] = useState('/locations');
  const [campaign, setCampaign] = useState('community');
  const path = toPath(page);
  const isPublic = path && (isIndexablePath(path) || COMPARE_PATH.test(path));
  const slug = campaign.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9_-]/g, '').slice(0, 40);
  const canonical = isPublic ? canonicalUrl(path) : '';
  const tagged = isPublic
    ? `${canonical}?${new URLSearchParams({ utm_source: 'reddit', utm_medium: 'referral', ...(slug ? { utm_campaign: slug } : {}) })}`
    : '';

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Copied');
    } catch {
      toast.error('Could not copy — select the link and copy it');
    }
  };

  return (
    <section className="card p-4 sm:p-6 mb-6">
      <div className="flex items-center gap-2 mb-1">
        <LinkIcon className="h-5 w-5 text-primary-600" />
        <h2 className="text-lg font-bold text-secondary-900">Reddit link builder</h2>
      </div>
      <p className="text-sm text-secondary-500 mb-4 max-w-3xl">
        For a link you are about to add to a Reddit answer. Link the most specific page that answers the question,
        and only when it adds something your answer does not. If a subreddit dislikes tracking parameters, use the plain link.
      </p>
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr] mb-4">
        <label className="text-sm">
          <span className="block font-medium text-secondary-700 mb-1">Page (path or buyntra.in URL)</span>
          <input value={page} onChange={(e) => setPage(e.target.value)} className="input-field" placeholder="/locations/maharashtra/pune" />
        </label>
        <label className="text-sm">
          <span className="block font-medium text-secondary-700 mb-1">Campaign</span>
          <input value={campaign} onChange={(e) => setCampaign(e.target.value)} className="input-field" placeholder="community" />
        </label>
      </div>
      {path === null || (path && !isPublic) ? (
        <p className="text-sm text-red-600">
          Not a public page. Only pages search engines may index can be shared — never account, cart, order or admin links.
        </p>
      ) : path ? (
        <div className="space-y-2">
          {[['Tagged link', tagged], ['Plain link', canonical]].map(([label, url]) => (
            <div key={label} className="flex flex-wrap items-center gap-2 rounded-lg border border-secondary-100 bg-white px-3 py-2">
              <span className="text-xs font-semibold text-secondary-500 w-24">{label}</span>
              <code className="flex-1 min-w-0 break-all text-xs text-secondary-800">{url}</code>
              <button type="button" onClick={() => copy(url)} className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:underline">
                <ClipboardDocumentIcon className="h-4 w-4" /> Copy
              </button>
            </div>
          ))}
          <a href={canonical} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-primary-600 hover:underline">
            Open the page and check it before sharing <ArrowTopRightOnSquareIcon className="h-3.5 w-3.5" />
          </a>
        </div>
      ) : null}
      <details className="mt-4 text-sm text-secondary-600">
        <summary className="cursor-pointer font-medium text-secondary-800">Before you share a page</summary>
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li>Prices, stock and opening hours shown are current, and the shop is still active.</li>
          <li>The page is not listed with open issues in <Link to="/admin/content-health" className="text-primary-600 hover:underline">Content Health</Link>.</li>
          <li>It answers the question better than your comment alone would — otherwise leave the link out.</li>
          <li>You say you work on Buyntra, in the same comment.</li>
          <li>The subreddit’s own rules allow links of this kind (check the sidebar every time).</li>
        </ul>
      </details>
    </section>
  );
};

const ReferralTraffic = () => {
  const [days, setDays] = useState(30);
  const [source, setSource] = useState('reddit');
  const { data: report, isLoading, isError } = useQuery({
    queryKey: ['admin-referrals', days, source],
    queryFn: () => adminApi.getReferralReport({ days, source }).then((res) => res.data),
    staleTime: 60 * 1000,
  });

  const daily = useMemo(
    () => (report ? fillDays(report.daily, report.since, report.days) : []),
    [report]
  );
  const sourceOptions = useMemo(() => {
    const seen = new Set(['reddit', ...(report?.sources || []).map((s) => s.source)]);
    return [...seen];
  }, [report]);
  const focus = report?.focus;

  return (
    <div className="min-h-screen bg-secondary-50 py-8 sm:py-12">
      <div className="container-custom">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap justify-between items-start gap-4 mb-5 sm:mb-8">
            <div>
              <h1 className="text-3xl font-bold mb-2">Referral Traffic</h1>
              <p className="text-secondary-600 max-w-2xl">
                How visits arrive and what they lead to. Judge a source by engaged sessions and what visitors go on to do,
                not by how many links point here. Counts are anonymous daily totals; visitors with Do Not Track on are not counted.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <select value={source} onChange={(e) => setSource(e.target.value)} className="input-field w-auto py-2" aria-label="Source">
                {sourceOptions.map((s) => <option key={s} value={s}>{sourceLabel(s)}</option>)}
              </select>
              <div className="inline-flex rounded-lg border border-secondary-200 bg-white p-0.5" role="group" aria-label="Date range">
                {RANGES.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDays(d)}
                    aria-pressed={days === d}
                    className={`px-3 py-1.5 text-sm rounded-md ${days === d ? 'bg-primary-600 text-white' : 'text-secondary-600 hover:bg-secondary-50'}`}
                  >
                    {d} days
                  </button>
                ))}
              </div>
            </div>
          </div>

          {isLoading && <div className="card p-6 text-secondary-500 mb-6">Loading referral data…</div>}
          {isError && <div className="card p-6 text-red-600 mb-6">Could not load the referral report.</div>}

          {report && focus && (
            <>
              <section className="mb-6">
                <h2 className="text-lg font-bold text-secondary-900 mb-3">{sourceLabel(report.source)} · last {report.days} days</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <Tile label="Sessions" value={focus.sessions} note={`${pct(focus.sessions, report.totals.sessions)} of all sessions`} />
                  <Tile label="Engaged sessions" value={focus.engagedSessions} note={`${pct(focus.engagedSessions, focus.sessions)} of sessions`} />
                  <Tile label="Page views" value={focus.pageViews} note={`${perSession(focus.pageViews, focus.sessions)} per session`} />
                  <Tile label="Returning visitors" value={focus.returningVisitors} note={`${focus.newVisitors} new`} />
                  <Tile label="Signups" value={focus.signups} />
                  <Tile label="Orders" value={focus.orders} />
                  <Tile label="Bookings" value={focus.bookings} />
                  <Tile label="Shops listed" value={focus.shopsListed} />
                </div>
              </section>

              <section className="card p-4 sm:p-6 mb-6">
                <h2 className="text-lg font-bold text-secondary-900">Sessions per day</h2>
                <p className="text-sm text-secondary-500 mb-4">Sessions that started from {sourceLabel(report.source)}.</p>
                {focus.sessions ? (
                  <>
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={daily} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
                          <CartesianGrid vertical={false} stroke="#e2e8f0" />
                          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} minTickGap={16} />
                          <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                          <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(37, 99, 235, 0.06)' }} />
                          <Bar dataKey="sessions" fill="#2563eb" radius={[4, 4, 0, 0]} maxBarSize={24} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <details className="mt-3 text-sm">
                      <summary className="cursor-pointer text-secondary-600">Show as table</summary>
                      <table className="mt-2 text-sm tabular-nums">
                        <thead>
                          <tr className="text-left text-xs uppercase tracking-wider text-secondary-500">
                            <th className="pr-6 py-1">Day</th><th className="pr-6 py-1 text-right">Sessions</th><th className="py-1 text-right">Engaged</th>
                          </tr>
                        </thead>
                        <tbody>
                          {daily.filter((d) => d.sessions).map((d) => (
                            <tr key={d.day}><td className="pr-6 py-0.5">{d.label}</td><td className="pr-6 text-right">{d.sessions}</td><td className="text-right">{d.engagedSessions}</td></tr>
                          ))}
                        </tbody>
                      </table>
                    </details>
                  </>
                ) : (
                  <p className="text-sm text-secondary-500">
                    No sessions from {sourceLabel(report.source)} in this period.
                    {report.source === 'reddit' && ' Visits through Reddit’s apps usually arrive without a referrer — use the link builder below so they are counted.'}
                  </p>
                )}
              </section>

              <section className="card p-4 sm:p-6 mb-6">
                <h2 className="text-lg font-bold text-secondary-900 mb-1">Landing pages</h2>
                <p className="text-sm text-secondary-500 mb-3">
                  Where {sourceLabel(report.source)} visitors arrived. “(private)” is any non-public page, such as an account screen.
                </p>
                {report.landingPages.length ? (
                  <MetricsTable
                    rows={report.landingPages}
                    firstColumn="Page"
                    renderFirst={(row) => (row.landingPath.startsWith('/')
                      ? <Link to={row.landingPath} className="text-primary-700 hover:underline">{row.landingPath}</Link>
                      : row.landingPath)}
                  />
                ) : <p className="text-sm text-secondary-500">Nothing yet.</p>}
              </section>

              {report.campaigns.some((c) => c.campaign) && (
                <section className="card p-4 sm:p-6 mb-6">
                  <h2 className="text-lg font-bold text-secondary-900 mb-1">Campaigns</h2>
                  <p className="text-sm text-secondary-500 mb-3">From the utm_campaign of tagged links.</p>
                  <MetricsTable rows={report.campaigns} firstColumn="Campaign" renderFirst={(row) => row.campaign || '(untagged)'} />
                </section>
              )}

              <section className="card p-4 sm:p-6 mb-6">
                <h2 className="text-lg font-bold text-secondary-900 mb-1">All sources</h2>
                <p className="text-sm text-secondary-500 mb-3">
                  {report.totals.sessions} sessions in total. Conversions are credited to the last non-direct source within 30 days.
                </p>
                {report.sources.length ? (
                  <MetricsTable
                    rows={report.sources}
                    firstColumn="Source"
                    renderFirst={(row) => (
                      <button type="button" onClick={() => setSource(row.source)} className="text-primary-700 hover:underline">
                        {sourceLabel(row.source)}
                      </button>
                    )}
                  />
                ) : <p className="text-sm text-secondary-500">No visits recorded yet.</p>}
                {report.otherHosts.length > 0 && (
                  <p className="text-xs text-secondary-500 mt-3">
                    Other sites: {report.otherHosts.slice(0, 10).map((h) => `${h.otherHost || 'unknown'} (${h.sessions})`).join(', ')}
                  </p>
                )}
              </section>
            </>
          )}

          <LinkBuilder />
        </div>
      </div>
    </div>
  );
};

export default ReferralTraffic;
