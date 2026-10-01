import React, { useState } from 'react';
import { PlusIcon, TrashIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { MAX_OPTION_VALUES, MAX_PRODUCT_OPTIONS } from '../../utils/productOptions';

const SUGGESTIONS = [
  { label: 'Size', values: ['S', 'M', 'L', 'XL', 'XXL'] },
  { label: 'Color', values: [] },
  { label: 'Material', values: [] },
  { label: 'Storage', values: [] },
  { label: 'Weight', values: [] },
  { label: 'Pack Size', values: [] },
];

// Typing "S, M, L" or pressing Enter after each value both work.
const splitValues = (text) => text.split(',').map((value) => value.trim()).filter(Boolean);

const ValueChips = ({ values, onChange, disabled, label }) => {
  const [draft, setDraft] = useState('');
  const full = values.length >= MAX_OPTION_VALUES;

  const commit = () => {
    const incoming = splitValues(draft);
    if (!incoming.length) return;
    const seen = new Set(values.map((value) => value.toLowerCase()));
    const next = [...values];
    incoming.forEach((value) => {
      if (next.length < MAX_OPTION_VALUES && !seen.has(value.toLowerCase())) {
        seen.add(value.toLowerCase());
        next.push(value.slice(0, 60));
      }
    });
    onChange(next);
    setDraft('');
  };

  return (
    <div className="flex min-h-[46px] flex-wrap items-center gap-1.5 rounded-xl border border-secondary-200 bg-white px-2 py-1.5 focus-within:border-primary-400">
      {values.map((value, index) => (
        <span key={`${value}-${index}`} className="inline-flex items-center gap-1 rounded-lg bg-secondary-100 py-0.5 pl-2 pr-1 text-xs font-medium text-secondary-700">
          {value}
          <button
            type="button"
            onClick={() => onChange(values.filter((_, position) => position !== index))}
            disabled={disabled}
            aria-label={`Remove ${value}`}
            className="rounded p-0.5 text-secondary-400 hover:bg-secondary-200 hover:text-red-600"
          >
            <XMarkIcon className="h-3 w-3" />
          </button>
        </span>
      ))}
      <input
        type="text"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ',') {
            event.preventDefault();
            commit();
          } else if (event.key === 'Backspace' && !draft && values.length) {
            onChange(values.slice(0, -1));
          }
        }}
        onBlur={commit}
        disabled={disabled || full}
        className="min-w-[120px] flex-1 border-0 bg-transparent px-1 py-1 text-sm outline-none focus:ring-0"
        placeholder={full ? `Up to ${MAX_OPTION_VALUES} values` : values.length ? 'Add value…' : 'Type a value and press Enter'}
        aria-label={`Add a value for ${label || 'attribute'}`}
      />
    </div>
  );
};

/**
 * Product attributes the customer chooses from when ordering this listing —
 * any name the owner likes (Size, Color, Storage, Flavour…) with its values.
 * rows: [{ label, values: string[], required }].
 * lockRequired: every attribute is required (per-combination stock needs one
 * exact combination per order line).
 */
const ProductOptionsEditor = ({ rows = [], onChange, disabled = false, lockRequired = false }) => {
  const atLimit = rows.length >= MAX_PRODUCT_OPTIONS;
  const usedLabels = new Set(rows.map((row) => row.label.trim().toLowerCase()));

  const addRow = (label = '', values = []) => {
    if (atLimit) return;
    onChange([...rows, { label, values: [...values], required: true }]);
  };

  const updateRow = (index, key, value) =>
    onChange(rows.map((row, position) => (position === index ? { ...row, [key]: value } : row)));

  const removeRow = (index) => onChange(rows.filter((_, position) => position !== index));

  return (
    <div className="space-y-3">
      {!atLimit && (
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTIONS.filter((suggestion) => !usedLabels.has(suggestion.label.toLowerCase())).map((suggestion) => (
            <button
              key={suggestion.label}
              type="button"
              onClick={() => addRow(suggestion.label, suggestion.values)}
              disabled={disabled}
              className="rounded-full border border-secondary-200 bg-white px-2.5 py-1 text-xs text-secondary-600 transition-colors hover:border-primary-300 hover:text-primary-700"
            >
              + {suggestion.label}
            </button>
          ))}
        </div>
      )}

      {rows.map((row, index) => (
        <div key={index} className="rounded-xl border border-secondary-200 p-3">
          <div className="flex items-start gap-2">
            <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[minmax(0,1fr),minmax(0,2fr)]">
              <input
                type="text"
                value={row.label}
                onChange={(event) => updateRow(index, 'label', event.target.value)}
                disabled={disabled}
                maxLength={40}
                className="input-field"
                placeholder="Attribute, e.g. Size"
                aria-label="Attribute name"
              />
              <ValueChips
                values={row.values}
                onChange={(values) => updateRow(index, 'values', values)}
                disabled={disabled}
                label={row.label}
              />
            </div>
            <button
              type="button"
              onClick={() => removeRow(index)}
              disabled={disabled}
              aria-label="Remove attribute"
              className="shrink-0 rounded-xl border border-secondary-200 p-3 text-secondary-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              <TrashIcon className="h-4 w-4" />
            </button>
          </div>
          <label className="mt-2 inline-flex items-center gap-2 text-xs text-secondary-600">
            <input
              type="checkbox"
              checked={lockRequired || row.required !== false}
              onChange={(event) => updateRow(index, 'required', event.target.checked)}
              disabled={disabled || lockRequired}
              className="h-4 w-4 rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
            />
            Customer must choose this
            {lockRequired && <span className="text-secondary-400">(required while stock is tracked per combination)</span>}
          </label>
        </div>
      ))}

      <button
        type="button"
        onClick={() => addRow()}
        disabled={disabled || atLimit}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-secondary-300 px-4 py-3 text-sm font-semibold text-secondary-600 transition-colors hover:border-primary-300 hover:text-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <PlusIcon className="h-4 w-4" />
        {atLimit ? `Up to ${MAX_PRODUCT_OPTIONS} attributes` : 'Add attribute'}
      </button>
    </div>
  );
};

export default ProductOptionsEditor;
