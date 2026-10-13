import React, { useState } from 'react';
import {
  ArrowUturnLeftIcon,
  EyeIcon,
  EyeSlashIcon,
  PencilSquareIcon,
  PlusIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import {
  MAX_SHOP_SPECIFICATIONS,
  specificationKey,
} from '../../utils/catalogInventory';

const TAGS = {
  catalog: { text: 'From catalog', className: 'bg-secondary-100 text-secondary-600' },
  edited: { text: 'Edited by you', className: 'bg-primary-50 text-primary-700' },
  own: { text: 'Added by you', className: 'bg-emerald-50 text-emerald-700' },
  hidden: { text: 'Hidden', className: 'bg-secondary-200 text-secondary-600' },
};

const iconButton =
  'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-secondary-500 transition-colors hover:bg-secondary-100 hover:text-secondary-800 disabled:cursor-not-allowed disabled:opacity-40';

/**
 * The listing's spec sheet, shown exactly as the customer will see it: the
 * admin catalog's rows first, then the shop's own. Each catalog row can be
 * edited, hidden or reset; the shop's rows can be edited or deleted.
 *
 * Stored state is only the shop's changes — `{ label, value, hidden? }` rows
 * whose label key matches a catalog row override it (or hide it), and every
 * other row is appended. The backend merges them the same way.
 */
const SpecificationEditor = ({
  specifications = [],
  onChange,
  catalogSpecifications = [],
  disabled = false,
}) => {
  // { key, label, value, isCatalog } while a row (or the new-row form, key '')
  // is open for editing; edits stay local until Save.
  const [draft, setDraft] = useState(null);
  const [draftError, setDraftError] = useState('');

  const catalogKeys = new Set(catalogSpecifications.map((spec) => spec.key));
  const overrideFor = (key) =>
    specifications.find((row) => specificationKey(row.label) === key);
  const ownRows = specifications.filter(
    (row) => !catalogKeys.has(specificationKey(row.label))
  );
  const atLimit = specifications.length >= MAX_SHOP_SPECIFICATIONS;

  const rows = [
    ...catalogSpecifications.map((spec) => {
      const override = overrideFor(spec.key);
      return {
        key: spec.key,
        label: spec.label,
        value: override?.value || spec.value,
        catalogValue: spec.value,
        isCatalog: true,
        status: override?.hidden
          ? 'hidden'
          : override && override.value !== spec.value
            ? 'edited'
            : 'catalog',
      };
    }),
    ...ownRows.map((row) => ({
      key: specificationKey(row.label),
      label: row.label,
      value: row.value,
      isCatalog: false,
      status: 'own',
    })),
  ];
  const visibleCount = rows.filter((row) => row.status !== 'hidden').length;

  // Replace the stored row for `key` (or drop it with `next = null`).
  const setRow = (key, next) => {
    const index = specifications.findIndex((row) => specificationKey(row.label) === key);
    if (index < 0) {
      if (next) onChange([...specifications, next]);
      return;
    }
    onChange(
      next
        ? specifications.map((row, position) => (position === index ? next : row))
        : specifications.filter((_, position) => position !== index)
    );
  };

  const openDraft = (row) => {
    setDraftError('');
    setDraft(
      row
        ? { key: row.key, label: row.label, value: row.value, isCatalog: row.isCatalog, catalogValue: row.catalogValue }
        : { key: '', label: '', value: '', isCatalog: false }
    );
  };

  const saveDraft = () => {
    const label = draft.label.trim();
    const value = draft.value.trim();
    if (!label || !value) {
      setDraftError(draft.isCatalog ? 'Enter a value' : 'Enter both a name and a value');
      return;
    }

    const nextKey = specificationKey(label);
    if (draft.isCatalog) {
      // Typing the catalog value back in is the same as resetting it.
      setRow(draft.key, value === draft.catalogValue ? null : { label, value });
      setDraft(null);
      return;
    }

    if (nextKey !== draft.key && rows.some((row) => row.key === nextKey)) {
      setDraftError(`"${label}" is already in the list — edit that row instead`);
      return;
    }
    if (!draft.key && atLimit) {
      setDraftError(`You can add up to ${MAX_SHOP_SPECIFICATIONS} details`);
      return;
    }

    if (draft.key) {
      setRow(draft.key, { label, value });
    } else {
      onChange([...specifications, { label, value }]);
    }
    setDraft(null);
  };

  const handleDraftKeyDown = (event) => {
    if (event.key === 'Enter') {
      // Enter would submit the surrounding form.
      event.preventDefault();
      saveDraft();
    } else if (event.key === 'Escape') {
      setDraft(null);
    }
  };

  const toggleHidden = (row) => {
    const override = overrideFor(row.key);
    if (row.status === 'hidden') {
      // Showing it again restores any edit made before it was hidden.
      const edited = override && override.value !== row.catalogValue;
      setRow(row.key, edited ? { label: override.label, value: override.value } : null);
    } else {
      setRow(row.key, { label: row.label, value: override?.value || row.catalogValue, hidden: true });
    }
  };

  const renderDraft = () => (
    <div className="space-y-2 bg-primary-50/40 p-3">
      {draft.isCatalog ? (
        <p className="text-[11px] font-bold uppercase tracking-wide text-secondary-500">{draft.label}</p>
      ) : (
        <input
          type="text"
          value={draft.label}
          onChange={(event) => setDraft((prev) => ({ ...prev, label: event.target.value }))}
          onKeyDown={handleDraftKeyDown}
          maxLength={60}
          autoFocus
          className="input-field"
          placeholder="Name, e.g. Warranty"
          aria-label="Specification name"
        />
      )}
      <input
        type="text"
        value={draft.value}
        onChange={(event) => setDraft((prev) => ({ ...prev, value: event.target.value }))}
        onKeyDown={handleDraftKeyDown}
        maxLength={200}
        autoFocus={draft.isCatalog}
        className="input-field"
        placeholder="Value, e.g. 2 years"
        aria-label="Specification value"
      />
      {draftError && <p className="text-[11px] font-medium text-red-600">{draftError}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={saveDraft}
          className="flex-1 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700 sm:flex-none"
        >
          {draft.key ? 'Save' : 'Add'}
        </button>
        <button
          type="button"
          onClick={() => setDraft(null)}
          className="flex-1 rounded-xl border border-secondary-200 bg-white px-4 py-2.5 text-sm font-semibold text-secondary-700 transition-colors hover:bg-secondary-50 sm:flex-none"
        >
          Cancel
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-3">
      <p className="text-xs text-secondary-500">
        This is exactly what customers see on your product page
        {rows.length > 0 ? ` (${visibleCount} shown)` : ''}. Edit a value to correct it, or hide rows that don&apos;t apply.
      </p>

      {rows.length > 0 && (
        <ul className="divide-y divide-secondary-100 overflow-hidden rounded-xl border border-secondary-200">
          {rows.map((row) => {
            if (draft?.key === row.key) return <li key={row.key}>{renderDraft()}</li>;
            const hidden = row.status === 'hidden';
            const tag = TAGS[row.status];
            return (
              <li key={row.key} className={`flex items-center gap-2 px-3 py-2.5 ${hidden ? 'bg-secondary-50' : 'bg-white'}`}>
                <div className={`min-w-0 flex-1 ${hidden ? 'opacity-60' : ''}`}>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-secondary-500">
                      {row.label}
                    </span>
                    <span className={`rounded-full px-1.5 py-px text-[10px] font-semibold ${tag.className}`}>
                      {tag.text}
                    </span>
                  </div>
                  <p className={`break-words text-sm font-semibold text-secondary-900 ${hidden ? 'line-through' : ''}`}>
                    {row.value}
                  </p>
                  {row.status === 'edited' && (
                    <p className="text-[11px] text-secondary-400">Catalog says: {row.catalogValue}</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center">
                  {!hidden && (
                    <button
                      type="button"
                      onClick={() => openDraft(row)}
                      disabled={disabled || Boolean(draft)}
                      aria-label={`Edit ${row.label}`}
                      title="Edit"
                      className={iconButton}
                    >
                      <PencilSquareIcon className="h-5 w-5" />
                    </button>
                  )}
                  {row.status === 'edited' && (
                    <button
                      type="button"
                      onClick={() => setRow(row.key, null)}
                      disabled={disabled || Boolean(draft)}
                      aria-label={`Reset ${row.label} to the catalog value`}
                      title="Reset to catalog"
                      className={iconButton}
                    >
                      <ArrowUturnLeftIcon className="h-5 w-5" />
                    </button>
                  )}
                  {row.isCatalog ? (
                    <button
                      type="button"
                      onClick={() => toggleHidden(row)}
                      disabled={disabled || Boolean(draft) || (!hidden && atLimit && !overrideFor(row.key))}
                      aria-label={hidden ? `Show ${row.label} to customers` : `Hide ${row.label} from customers`}
                      title={hidden ? 'Show to customers' : 'Hide from customers'}
                      className={`${iconButton} ${hidden ? 'text-primary-600' : ''}`}
                    >
                      {hidden ? <EyeIcon className="h-5 w-5" /> : <EyeSlashIcon className="h-5 w-5" />}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setRow(row.key, null)}
                      disabled={disabled || Boolean(draft)}
                      aria-label={`Delete ${row.label}`}
                      title="Delete"
                      className={`${iconButton} hover:bg-red-50 hover:text-red-600`}
                    >
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {draft && !draft.key ? (
        <div className="overflow-hidden rounded-xl border border-primary-200">{renderDraft()}</div>
      ) : (
        <button
          type="button"
          onClick={() => openDraft(null)}
          disabled={disabled || atLimit || Boolean(draft)}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-secondary-300 px-4 py-3 text-sm font-semibold text-secondary-600 transition-colors hover:border-primary-300 hover:text-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <PlusIcon className="h-4 w-4" />
          {rows.length > 0 ? 'Add another detail' : 'Add a detail, e.g. Warranty'}
        </button>
      )}
    </div>
  );
};

export default SpecificationEditor;
