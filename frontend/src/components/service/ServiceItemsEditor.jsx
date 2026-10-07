import React from 'react';
import { PlusIcon, TrashIcon } from '@heroicons/react/24/outline';

export const MAX_SERVICE_ITEMS = 20;

const newKey = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export const emptyServiceItem = () => ({
  key: newKey(),
  name: '',
  description: '',
  durationMinutes: '',
  basePrice: '',
  discountPrice: '',
});

// Existing options from the API → editable rows (ids are kept so bookings that
// reference an option stay linked after an edit).
export const toEditableItems = (items = []) =>
  items.map((it) => ({
    key: it._id || newKey(),
    _id: it._id,
    name: it.name || '',
    description: it.description || '',
    durationMinutes: it.durationMinutes ?? '',
    basePrice: it.basePrice ?? '',
    discountPrice: it.discountPrice ?? '',
  }));

// Returns the first problem as a message, or '' when every row is valid.
export const validateServiceItems = (items) => {
  const names = new Set();
  for (let i = 0; i < items.length; i += 1) {
    const it = items[i];
    const label = it.name.trim() || `Option ${i + 1}`;
    if (it.name.trim().length < 2) return `${label}: enter a name (at least 2 characters)`;
    const key = it.name.trim().toLowerCase();
    if (names.has(key)) return `"${it.name.trim()}" is listed twice`;
    names.add(key);
    const duration = Number(it.durationMinutes);
    if (it.durationMinutes === '' || duration < 5 || duration > 480) return `${label}: duration must be 5–480 minutes`;
    const price = Number(it.basePrice);
    if (it.basePrice === '' || Number.isNaN(price) || price < 0) return `${label}: enter a valid price`;
    if (it.discountPrice !== '' && it.discountPrice !== null) {
      const discount = Number(it.discountPrice);
      if (Number.isNaN(discount) || discount < 0 || discount >= price) return `${label}: discount must be less than the price`;
    }
  }
  return '';
};

export const serializeServiceItems = (items) =>
  JSON.stringify(
    items.map((it) => ({
      ...(it._id ? { _id: it._id } : {}),
      name: it.name.trim(),
      description: it.description.trim() || undefined,
      durationMinutes: Number(it.durationMinutes),
      basePrice: Number(it.basePrice),
      discountPrice: it.discountPrice === '' || it.discountPrice === null ? undefined : Number(it.discountPrice),
    }))
  );

// Lets an owner list several related services (e.g. Haircut, Beard Trim, Head
// Massage) under one listing so customers can book any combination at once.
const ServiceItemsEditor = ({ items, onChange }) => {
  const update = (key, field, value) =>
    onChange(items.map((it) => (it.key === key ? { ...it, [field]: value } : it)));
  const remove = (key) => onChange(items.filter((it) => it.key !== key));
  const add = () => onChange([...items, emptyServiceItem()]);

  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={it.key} className="rounded-2xl border border-secondary-200 bg-secondary-50 p-3 sm:p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-widest text-secondary-500">Option {i + 1}</span>
            <button
              type="button"
              onClick={() => remove(it.key)}
              className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
              aria-label={`Remove option ${i + 1}`}
            >
              <TrashIcon className="h-4 w-4" /> Remove
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={it.name}
              onChange={(e) => update(it.key, 'name', e.target.value)}
              maxLength={100}
              className="input-field bg-white sm:col-span-2"
              placeholder="Name, e.g. Haircut, Head Massage"
            />
            <input
              value={it.description}
              onChange={(e) => update(it.key, 'description', e.target.value)}
              maxLength={200}
              className="input-field bg-white sm:col-span-2"
              placeholder="Short description (optional)"
            />
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-secondary-500">Duration (min)</span>
              <input
                type="number"
                min="5"
                max="480"
                value={it.durationMinutes}
                onChange={(e) => update(it.key, 'durationMinutes', e.target.value)}
                className="input-field bg-white"
                placeholder="30"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-secondary-500">Price (₹)</span>
                <input
                  type="number"
                  min="0"
                  value={it.basePrice}
                  onChange={(e) => update(it.key, 'basePrice', e.target.value)}
                  className="input-field bg-white"
                  placeholder="0"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-secondary-500">Discount (₹)</span>
                <input
                  type="number"
                  min="0"
                  value={it.discountPrice}
                  onChange={(e) => update(it.key, 'discountPrice', e.target.value)}
                  className="input-field bg-white"
                  placeholder="Optional"
                />
              </label>
            </div>
          </div>
        </div>
      ))}

      {items.length < MAX_SERVICE_ITEMS && (
        <button
          type="button"
          onClick={add}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary-300 bg-white py-3 text-sm font-bold text-primary-700 hover:border-primary-500 hover:bg-primary-50"
        >
          <PlusIcon className="h-5 w-5" />
          {items.length ? 'Add another service' : 'Add multiple services to this listing'}
        </button>
      )}
    </div>
  );
};

export default ServiceItemsEditor;
