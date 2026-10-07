import React, { useState } from 'react';
import { NoSymbolIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { localDateString } from '../../utils/bookingHelpers';

const formatDay = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

// Upcoming days only, sorted — past closures no longer matter to anyone.
export const toEditableClosedDates = (list = []) => {
  const today = localDateString();
  return list
    .filter((d) => d?.date && d.date >= today)
    .map((d) => ({ date: d.date, reason: d.reason || '' }))
    .sort((a, b) => a.date.localeCompare(b.date));
};

export const serializeClosedDates = (list) =>
  JSON.stringify(list.map((d) => (d.reason.trim() ? { date: d.date, reason: d.reason.trim() } : { date: d.date })));

// Lets a provider stop taking bookings on specific days while their normal
// opening hours stay unchanged (holiday, fully committed, staff away…).
const BookingClosedDatesEditor = ({ dates, onChange }) => {
  const [date, setDate] = useState('');
  const [reason, setReason] = useState('');
  const today = localDateString();

  const add = () => {
    if (!date || date < today) return;
    const rest = dates.filter((d) => d.date !== date);
    onChange([...rest, { date, reason: reason.trim() }].sort((a, b) => a.date.localeCompare(b.date)));
    setDate('');
    setReason('');
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="date"
          value={date}
          min={today}
          onChange={(e) => setDate(e.target.value)}
          className="input-field sm:w-48"
          aria-label="Date to close bookings"
        />
        <input
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={120}
          className="input-field flex-1"
          placeholder="Reason shown to customers (optional), e.g. Fully booked"
        />
        <button
          type="button"
          onClick={add}
          disabled={!date || date < today}
          className="shrink-0 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-40"
        >
          Close bookings
        </button>
      </div>

      {dates.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {dates.map((d) => (
            <li key={d.date} className="flex items-center gap-2 rounded-full border border-red-200 bg-red-50 py-1 pl-3 pr-1 text-xs text-red-800">
              <NoSymbolIcon className="h-3.5 w-3.5" />
              <span className="font-semibold">{formatDay(d.date)}</span>
              {d.reason && <span className="text-red-600">· {d.reason}</span>}
              <button
                type="button"
                onClick={() => onChange(dates.filter((x) => x.date !== d.date))}
                className="rounded-full p-1 hover:bg-red-100"
                aria-label={`Reopen bookings on ${formatDay(d.date)}`}
              >
                <XMarkIcon className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-secondary-400">Bookings are open on every working day.</p>
      )}
    </div>
  );
};

export default BookingClosedDatesEditor;
