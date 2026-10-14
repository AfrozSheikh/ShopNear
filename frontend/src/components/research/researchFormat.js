// Display helpers for research figures. A missing value is shown as a dash
// with a screen-reader label, never as 0.

export const NOT_AVAILABLE = 'Not available';

export const formatValue = (value, unit) => {
  if (value === null || value === undefined || Number.isNaN(value)) return null;
  if (typeof value !== 'number') return String(value);
  if (unit === '%') return `${value.toLocaleString('en-IN', { maximumFractionDigits: 1 })}%`;
  if (unit === 'INR') return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
  return value.toLocaleString('en-IN', { maximumFractionDigits: 2 });
};

export const formatChange = (percent) =>
  percent === null || percent === undefined ? null : `${percent > 0 ? '+' : ''}${percent.toLocaleString('en-IN', { maximumFractionDigits: 1 })}%`;

export const formatDay = (value) => {
  if (!value) return '';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
};

/** "1 July 2026 – 30 September 2026", or "Snapshot on 14 October 2026". */
export const describePeriod = (snapshot) =>
  snapshot?.period ? `${formatDay(snapshot.period.start)} – ${formatDay(snapshot.period.end)}` : `Snapshot on ${formatDay(snapshot?.asOf)}`;

export const SOURCE_TYPE_LABELS = {
  first_party: 'Buyntra first-party data',
  business_provided: 'Provided by businesses on Buyntra',
};
