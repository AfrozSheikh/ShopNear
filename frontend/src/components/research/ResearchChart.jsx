import React, { useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { formatValue, dataPeriodText } from './ResearchReportView';
import { plainText } from '../../seo/entityMeta';

/**
 * The chart for a research report, drawn from exactly the rows (or series) in
 * the published result. One series at a time in one colour; where a report has
 * several series (price trends), a selector switches between them. The table
 * on the page carries the same numbers, so nothing is only in the chart.
 */
const COLOR = '#2563eb';
const AXIS = { fontSize: 11, fill: '#64748b' };

const unitOf = (result, key) => result.columns.find((c) => c.key === key)?.unit;

const TooltipBox = ({ active, payload, unit }) => {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-lg border border-secondary-200 bg-white px-3 py-2 text-xs shadow-sm">
      <p className="font-semibold text-secondary-900">{p.label}</p>
      <p className="text-secondary-700">{formatValue(p.value, unit)}</p>
    </div>
  );
};

const ResearchChart = ({ report }) => {
  const { result } = report;
  const { chart } = result;
  const [seriesIndex, setSeriesIndex] = useState(0);
  if (!chart) return null;

  const useSeries = (chart.series || chart.type === 'line') && result.series?.length;
  const series = useSeries ? result.series[Math.min(seriesIndex, result.series.length - 1)] : null;
  const data = series
    ? series.points.map((p) => ({ label: p.x, value: p.y }))
    : result.rows.map((r) => ({ label: plainText(r[chart.x]), value: r[chart.y] }));
  if (data.length < 2) return null;
  const unit = series ? (chart.type === 'line' ? 'INR' : 'count') : unitOf(result, chart.y);
  const describe = `${chart.yLabel}${series ? ` — ${plainText(series.label)}` : ''}. ${data.length} values from ${data[0].label} to ${data[data.length - 1].label}. The same figures are in the table below.`;

  return (
    <figure className="rounded-xl border border-secondary-200 bg-white p-4">
      {result.series?.length > 1 && (
        <label className="mb-3 flex flex-wrap items-center gap-2 text-sm text-secondary-700">
          Product type
          <select value={seriesIndex} onChange={(e) => setSeriesIndex(Number(e.target.value))} className="input-field w-auto py-1.5">
            {result.series.map((s, i) => <option key={s.key} value={i}>{plainText(s.label)}</option>)}
          </select>
        </label>
      )}
      <div className="h-64" role="img" aria-label={describe}>
        <ResponsiveContainer width="100%" height="100%">
          {chart.type === 'line' ? (
            <LineChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
              <CartesianGrid vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} minTickGap={24} />
              <YAxis tick={AXIS} axisLine={false} tickLine={false} width={64} tickFormatter={(v) => formatValue(v, unit)} />
              <Tooltip content={<TooltipBox unit={unit} />} />
              <Line type="monotone" dataKey="value" stroke={COLOR} strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 5 }} />
            </LineChart>
          ) : (
            <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
              <CartesianGrid vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} interval={0} height={48} />
              <YAxis tick={AXIS} axisLine={false} tickLine={false} width={64} tickFormatter={(v) => formatValue(v, unit)} allowDecimals={unit !== 'count'} />
              <Tooltip content={<TooltipBox unit={unit} />} cursor={{ fill: 'rgba(37, 99, 235, 0.06)' }} />
              <Bar dataKey="value" fill={COLOR} radius={[4, 4, 0, 0]} maxBarSize={40} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-2 text-xs text-secondary-500">
        {chart.yLabel}{chart.xLabel ? ` by ${chart.xLabel.toLowerCase()}` : ''}. Source: Buyntra. Data period: {dataPeriodText(report)}.
      </figcaption>
    </figure>
  );
};

export default ResearchChart;
