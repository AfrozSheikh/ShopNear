import React from 'react';
import { PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import {
  MAX_SHOP_SPECIFICATIONS,
  specificationKey,
} from '../../utils/catalogInventory';

/**
 * Label/value rows a shop owner adds on top of the admin catalog's spec sheet.
 * A row whose label normalizes to the same key as a catalog spec replaces it
 * for this listing; every other row is appended.
 */
const SpecificationEditor = ({
  specifications = [],
  onChange,
  catalogSpecifications = [],
  disabled = false,
}) => {
  const usedKeys = specifications.map((spec) => specificationKey(spec.label));
  const overriddenKeys = new Set(usedKeys.filter(Boolean));
  const atLimit = specifications.length >= MAX_SHOP_SPECIFICATIONS;

  const addRow = (label = '', value = '') => {
    if (atLimit) return;
    onChange([...specifications, { label, value }]);
  };

  const updateRow = (index, key, nextValue) => {
    onChange(
      specifications.map((spec, position) =>
        position === index ? { ...spec, [key]: nextValue } : spec
      )
    );
  };

  const removeRow = (index) => {
    onChange(specifications.filter((_, position) => position !== index));
  };

  const overrideCatalogSpec = (spec) => {
    const existingIndex = specifications.findIndex(
      (row) => specificationKey(row.label) === spec.key
    );

    if (existingIndex >= 0) {
      updateRow(existingIndex, 'value', spec.value);
      return;
    }

    addRow(spec.label, spec.value);
  };

  return (
    <div className="space-y-3">
      {catalogSpecifications.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {catalogSpecifications.map((spec) => {
            const isOverridden = overriddenKeys.has(spec.key);

            return (
              <button
                key={spec.key}
                type="button"
                onClick={() => overrideCatalogSpec(spec)}
                disabled={disabled}
                title={isOverridden ? 'Already overridden' : 'Tap to override'}
                className={`max-w-full truncate rounded-full border px-2.5 py-1 text-xs transition-colors ${
                  isOverridden
                    ? 'border-amber-200 bg-amber-50 text-amber-700 line-through'
                    : 'border-secondary-200 bg-white text-secondary-600 hover:border-primary-300 hover:text-primary-700'
                }`}
              >
                {spec.label}: {spec.value}
              </button>
            );
          })}
        </div>
      )}

      {specifications.map((spec, index) => {
        const key = specificationKey(spec.label);
        const isDuplicate = Boolean(key) && usedKeys.indexOf(key) !== index;

        return (
          <div key={index} className="flex flex-wrap items-start gap-2">
            <div className="grid min-w-0 flex-1 grid-cols-2 gap-2">
              <input
                type="text"
                value={spec.label || ''}
                onChange={(event) => updateRow(index, 'label', event.target.value)}
                disabled={disabled}
                maxLength={60}
                className="input-field"
                placeholder="Label"
                aria-label="Specification label"
              />
              <input
                type="text"
                value={spec.value || ''}
                onChange={(event) => updateRow(index, 'value', event.target.value)}
                disabled={disabled}
                maxLength={200}
                className="input-field"
                placeholder="Value"
                aria-label="Specification value"
              />
            </div>
            <button
              type="button"
              onClick={() => removeRow(index)}
              disabled={disabled}
              aria-label="Remove specification"
              className="shrink-0 rounded-xl border border-secondary-200 p-3 text-secondary-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              <TrashIcon className="h-4 w-4" />
            </button>
            {isDuplicate && (
              <p className="basis-full text-xs font-medium text-red-600">
                Duplicate label — only the last one is saved.
              </p>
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
        Add specification
      </button>
    </div>
  );
};

export default SpecificationEditor;
