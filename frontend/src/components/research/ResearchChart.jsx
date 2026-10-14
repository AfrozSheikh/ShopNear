import React from 'react';
import {
  ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, LabelList,
} from 'recharts';
import { formatValue } from './researchFormat';

/**
 * A chart drawn from one snapshot table — the same rows, no extra data.
 * Loaded lazily (recharts is large). The figures are always in the table
 * below it, and the chart has a text alternative listing its values; nothing
 * depends on hovering.
 *
 * Bar charts are horizontal so category names stay readable on phones.
 */
const ResearchChart = ({ chart, table, source }) => {
  const rows = (table?.rows || []).filter((r) => r[chart.y] !== null && r[chart.y] !== undefined);
  if (rows.length < 2) return null;
  const data = rows.map((r) => ({ name: r[chart.x], value: r[chart.y] }));
  const fmt = (v) => formatValue(v, chart.unit) ?? '';
  const alt = `${chart.type === 'line' ? 'Line' : 'Bar'} chart, ${chart.title}: ${data.map((d) => `${d.name} ${fmt(d.value)}`).join('; ')}.`;

  return (
    <figure className="bg-white rounded-xl border border-secondary-100 p-4 space-y-3 break-inside-avoid">
      <figcaption className="font-bold text-secondary-900">{chart.title}</figcaption>
      <div role="img" aria-label={alt} style={{ height: chart.type === 'line' ? 260 : Math.max(160, data.length * 44 + 40) }}>
        <ResponsiveContainer width="100%" height="100%">
          {chart.type === 'line' ? (
            <LineChart data={data} margin={{ top: 16, right: 16, bottom: 24, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} label={{ value: 'Month', position: 'insideBottom', offset: -12, fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} allowDecimals={false} label={{ value: chart.yLabel, angle: -90, position: 'insideLeft', fontSize: 12, dy: 50 }} width={64} />
              <Tooltip formatter={(v) => [fmt(v), chart.yLabel]} />
              <Line type="monotone" dataKey="value" stroke="#2563eb" strokeWidth={2} dot={{ r: 4 }} isAnimationActive={false}>
                <LabelList dataKey="value" position="top" formatter={fmt} fontSize={11} />
              </Line>
            </LineChart>
          ) : (
            <BarChart data={data} layout="vertical" margin={{ top: 4, right: 56, bottom: 24, left: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 12 }} domain={chart.unit === '%' ? [0, 100] : [0, 'auto']} label={{ value: chart.yLabel, position: 'insideBottom', offset: -12, fontSize: 12 }} />
              <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12 }} tickFormatter={(v) => (v.length > 18 ? `${v.slice(0, 17)}…` : v)} />
              <Tooltip formatter={(v) => [fmt(v), chart.yLabel]} />
              <Bar dataKey="value" fill="#2563eb" radius={[0, 4, 4, 0]} isAnimationActive={false}>
                <LabelList dataKey="value" position="right" formatter={fmt} fontSize={11} />
              </Bar>
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-secondary-500">
        {chart.yLabel}. Source: {source}. The same figures are in the table “{table.title}”.
      </p>
    </figure>
  );
};

export default ResearchChart;
