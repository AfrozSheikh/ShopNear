import React from 'react';
import {
  ArrowUturnLeftIcon,
  PlusIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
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
  const overriddenKeys = new Set(
    specifications
      .map((spec) => specificationKey(spec.label))
      .filter(Boolean)
  );

  const usedKeys = specifications.map((spec) => specificationKey(spec.label));

  const addRow = (label = '', value = '') => {
    if (specifications.length >= MAX_SHOP_SPECIFICATIONS) return;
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
    <div className="rounded-2xl border border-secondary-200 bg-white p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-base font-bold text-secondary-900">
            Product specifications
          </h3>
          <p className="mt-1 text-sm text-secondary-500">
            Add your own label and value pairs. A specification with the same
            label as the catalog's overrides it for this listing, and customers
            see the result on the product page.
          </p>
        </div>
        <button
          type="button"
          onClick={() => addRow()}
          disabled={disabled || specifications.length >= MAX_SHOP_SPECIFICATIONS}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-primary-200 bg-primary-50 px-3.5 py-2 text-sm font-semibold text-primary-700 transition-colors hover:bg-primary-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <PlusIcon className="h-4 w-4" />
          Add specification
        </button>
      </div>

      {catalogSpecifications.length > 0 && (
        <div className="mt-4 rounded-xl bg-secondary-50 p-3">
          <p className="text-xs font-bold uppercase tracking-wider text-secondary-500">
            From the catalog
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {catalogSpecifications.map((spec) => {
              const isOverridden = overriddenKeys.has(spec.key);

              return (
                <button
                  key={spec.key}
                  type="button"
                  onClick={() => overrideCatalogSpec(spec)}
                  disabled={disabled}
                  title={
                    isOverridden
                      ? 'You are already overriding this specification'
                      : 'Override this specification for your shop'
                  }
                  className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    isOverridden
                      ? 'border-amber-200 bg-amber-50 text-amber-700 line-through'
                      : 'border-secondary-200 bg-white text-secondary-600 hover:border-primary-300 hover:text-primary-700'
                  }`}
                >
                  <span className="truncate">
                    {spec.label}: {spec.value}
                  </span>
                  {!isOverridden && <ArrowUturnLeftIcon className="h-3 w-3 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {specifications.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-secondary-300 p-4 text-center text-sm text-secondary-500">
          No shop specifications yet. Customers will see the catalog's
          specifications as-is.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {specifications.map((spec, index) => {
            const key = specificationKey(spec.label);
            const isDuplicate =
              Boolean(key) && usedKeys.indexOf(key) !== index;
            const overridesCatalog = catalogSpecifications.some(
              (catalogSpec) => catalogSpec.key === key
            );
            const isIncomplete =
              (spec.label?.trim() && !spec.value?.trim()) ||
              (!spec.label?.trim() && spec.value?.trim());

            return (
              <div
                key={index}
                className="rounded-xl border border-secondary-200 p-3"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                  <div className="flex-1">
                    <label className="mb-1 block text-xs font-semibold text-secondary-500">
                      Label
                    </label>
                    <input
                      type="text"
                      value={spec.label || ''}
                      onChange={(event) =>
                        updateRow(index, 'label', event.target.value)
                      }
                      disabled={disabled}
                      maxLength={60}
                      className="input-field"
                      placeholder="Warranty"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="mb-1 block text-xs font-semibold text-secondary-500">
                      Value
                    </label>
                    <input
                      type="text"
                      value={spec.value || ''}
                      onChange={(event) =>
                        updateRow(index, 'value', event.target.value)
                      }
                      disabled={disabled}
                      maxLength={200}
                      className="input-field"
                      placeholder="1 year onsite"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeRow(index)}
                    disabled={disabled}
                    aria-label="Remove specification"
                    className="inline-flex items-center justify-center gap-1.5 self-stretch rounded-xl border border-secondary-200 px-3 py-2.5 text-sm font-semibold text-secondary-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 sm:mt-6 sm:self-start"
                  >
                    <TrashIcon className="h-4 w-4" />
                    <span className="sm:hidden">Remove</span>
                  </button>
                </div>

                {isDuplicate && (
                  <p className="mt-2 text-xs font-medium text-red-600">
                    Another row uses this label. Only the last one will be saved.
                  </p>
                )}
                {!isDuplicate && isIncomplete && (
                  <p className="mt-2 text-xs font-medium text-amber-600">
                    Fill in both the label and the value, or this row is dropped.
                  </p>
                )}
                {!isDuplicate && !isIncomplete && overridesCatalog && (
                  <p className="mt-2 text-xs font-medium text-primary-600">
                    Overrides the catalog specification with this label.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {specifications.length >= MAX_SHOP_SPECIFICATIONS && (
        <p className="mt-3 text-xs font-medium text-amber-600">
          You have reached the limit of {MAX_SHOP_SPECIFICATIONS} specifications.
        </p>
      )}
    </div>
  );
};

export default SpecificationEditor;
