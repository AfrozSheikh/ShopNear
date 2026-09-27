import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { ClockIcon } from '@heroicons/react/24/outline';
import { ordersApi } from '../../api/orders';
import { parseError } from '../../utils/helpers';
import { FULFILLMENT_TYPE } from '../../utils/constants';
import { formatExpectedDelivery } from '../../utils/productOptions';

const pad = (number) => String(number).padStart(2, '0');
const toLocalInputValue = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;

const atTime = (daysAhead, hours) => {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  date.setHours(hours, 0, 0, 0);
  return date;
};

// "Today" means by this evening — offered only while that is still ahead.
const buildPresets = () => {
  const presets = [
    { id: '30m', label: '30 Minutes', minutes: 30 },
    { id: '1h', label: '1 Hour', minutes: 60 },
    { id: '2h', label: '2 Hours', minutes: 120 },
  ];
  const todayEvening = atTime(0, 20);
  if (todayEvening.getTime() - Date.now() > 30 * 60 * 1000) {
    presets.push({ id: 'today', label: 'Today', expectedAt: todayEvening, hint: 'by 8 PM' });
  }
  presets.push({ id: 'tomorrow', label: 'Tomorrow', expectedAt: atTime(1, 12), hint: 'by 12 PM' });
  presets.push({ id: 'custom', label: 'Custom Time' });
  return presets;
};

/**
 * Lets the shop owner quote (or revise) when an accepted order will reach the
 * customer. Sends either a duration or an absolute time; the server stores both.
 */
const DeliveryEstimateEditor = ({ order, shopId, onUpdated, compact = false }) => {
  const current = order.deliveryDetails?.estimatedTime;
  const isPickup = order.fulfillmentType === FULFILLMENT_TYPE.PICKUP;
  const [editing, setEditing] = useState(!current);
  const [choice, setChoice] = useState('1h');
  const [customMinutes, setCustomMinutes] = useState('60');
  const [customAt, setCustomAt] = useState(() => toLocalInputValue(new Date(Date.now() + 90 * 60 * 1000)));
  const [customMode, setCustomMode] = useState('minutes');
  const [saving, setSaving] = useState(false);

  const presets = buildPresets();
  const selected = presets.find((preset) => preset.id === choice) || presets[1];

  const handleSave = async () => {
    let payload;
    if (selected.id === 'custom') {
      if (customMode === 'minutes') {
        const minutes = Number(customMinutes);
        if (!Number.isInteger(minutes) || minutes < 5 || minutes > 10080) {
          toast.error('Enter minutes between 5 and 10080 (7 days)');
          return;
        }
        payload = { estimatedMinutes: minutes };
      } else {
        const date = new Date(customAt);
        if (Number.isNaN(date.getTime()) || date.getTime() < Date.now() + 5 * 60 * 1000) {
          toast.error('Pick a time at least 5 minutes from now');
          return;
        }
        payload = { expectedAt: date.toISOString() };
      }
    } else if (selected.minutes) {
      payload = { estimatedMinutes: selected.minutes };
    } else {
      payload = { expectedAt: selected.expectedAt.toISOString() };
    }

    try {
      setSaving(true);
      const response = await ordersApi.setDeliveryTime(order._id, shopId, payload);
      toast.success(`${isPickup ? 'Pickup' : 'Delivery'} time shared with the customer`);
      setEditing(false);
      onUpdated?.(response.data?.order);
    } catch (error) {
      toast.error(parseError(error) || 'Could not update the delivery time. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (!editing && current) {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3">
        <ClockIcon className="h-5 w-5 text-emerald-600" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
            {isPickup ? 'Ready by' : 'Expected delivery'}
          </p>
          <p className="text-sm font-bold text-secondary-900">{formatExpectedDelivery(current)}</p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700"
        >
          Change
        </button>
      </div>
    );
  }

  return (
    <div className={`rounded-2xl border border-primary-100 bg-primary-50/60 ${compact ? 'px-3 py-3' : 'px-4 py-4'}`}>
      <p className="flex items-center gap-2 text-sm font-bold text-primary-900">
        <ClockIcon className="h-4 w-4" />
        Estimated {isPickup ? 'pickup' : 'delivery'} time
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {presets.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => setChoice(preset.id)}
            className={`rounded-xl border-2 px-2 py-2 text-xs font-semibold transition-colors ${
              choice === preset.id
                ? 'border-primary-600 bg-white text-primary-700'
                : 'border-transparent bg-white text-secondary-700 hover:border-primary-200'
            }`}
          >
            {preset.label}
            {preset.hint && <span className="block text-[10px] font-normal text-secondary-500">{preset.hint}</span>}
          </button>
        ))}
      </div>

      {choice === 'custom' && (
        <div className="mt-3 space-y-2">
          <div className="flex gap-2 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setCustomMode('minutes')}
              className={`rounded-lg px-2.5 py-1 ${customMode === 'minutes' ? 'bg-primary-600 text-white' : 'bg-white text-secondary-600'}`}
            >
              In minutes
            </button>
            <button
              type="button"
              onClick={() => setCustomMode('time')}
              className={`rounded-lg px-2.5 py-1 ${customMode === 'time' ? 'bg-primary-600 text-white' : 'bg-white text-secondary-600'}`}
            >
              At a time
            </button>
          </div>
          {customMode === 'minutes' ? (
            <label className="flex items-center gap-2 text-sm text-secondary-700">
              <input
                type="number"
                min="5"
                max="10080"
                step="5"
                value={customMinutes}
                onChange={(event) => setCustomMinutes(event.target.value)}
                className="w-24 rounded-xl border border-primary-200 bg-white px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
                aria-label="Estimated minutes"
              />
              minutes
            </label>
          ) : (
            <input
              type="datetime-local"
              value={customAt}
              min={toLocalInputValue(new Date())}
              onChange={(event) => setCustomAt(event.target.value)}
              className="w-full rounded-xl border border-primary-200 bg-white px-3 py-2 text-sm focus:border-primary-500 focus:outline-none sm:w-auto"
              aria-label="Expected delivery time"
            />
          )}
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="rounded-xl bg-primary-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Confirm Delivery Time'}
        </button>
        {current && (
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="rounded-xl border border-primary-200 bg-white px-4 py-2 text-sm font-semibold text-primary-700"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
};

export default DeliveryEstimateEditor;
