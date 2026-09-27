import React from 'react';
import { PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import { MAX_PRODUCT_OPTIONS } from '../../utils/productOptions';

const SUGGESTIONS = [
  { label: 'Size', values: 'S, M, L, XL, XXL' },
  { label: 'Color', values: '' },
  { label: 'Material', values: '' },
  { label: 'Storage', values: '' },
  { label: 'Weight', values: '' },
  { label: 'Pack Size', values: '' },
];

/**
 * Options the customer must choose when ordering this listing — one row per
 * option, with its choices typed comma-separated ("S, M, L, XL").
 * rows: [{ label, values }] where values is the comma-separated string.
 */
const ProductOptionsEditor = ({ rows = [], onChange, disabled = false }) => {
  const atLimit = rows.length >= MAX_PRODUCT_OPTIONS;
  const usedLabels = new Set(rows.map((row) => row.label.trim().toLowerCase()));

  const addRow = (label = '', values = '') => {
    if (atLimit) return;
    onChange([...rows, { label, values }]);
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

      {rows.map((row, index) => {
        const choices = row.values.split(',').map((value) => value.trim()).filter(Boolean);
        return (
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
                  placeholder="Option, e.g. Size"
                  aria-label="Option name"
                />
                <input
                  type="text"
                  value={row.values}
                  onChange={(event) => updateRow(index, 'values', event.target.value)}
                  disabled={disabled}
                  className="input-field"
                  placeholder="Choices, comma separated: S, M, L"
                  aria-label={`Choices for ${row.label || 'option'}`}
                />
              </div>
              <button
                type="button"
                onClick={() => removeRow(index)}
                disabled={disabled}
                aria-label="Remove option"
                className="shrink-0 rounded-xl border border-secondary-200 p-3 text-secondary-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                <TrashIcon className="h-4 w-4" />
              </button>
            </div>
            {choices.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {choices.map((choice, choiceIndex) => (
                  <span key={`${choice}-${choiceIndex}`} className="rounded-lg bg-secondary-100 px-2 py-0.5 text-xs font-medium text-secondary-700">
                    {choice}
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })}

      <button
        type="button"
        onClick={() => addRow()}
        disabled={disabled || atLimit}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-secondary-300 px-4 py-3 text-sm font-semibold text-secondary-600 transition-colors hover:border-primary-300 hover:text-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <PlusIcon className="h-4 w-4" />
        {atLimit ? `Up to ${MAX_PRODUCT_OPTIONS} options` : 'Add option'}
      </button>
    </div>
  );
};

export default ProductOptionsEditor;
