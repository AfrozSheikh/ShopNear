import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircleIcon,
  PencilSquareIcon,
  PlusIcon,
  TrashIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { parseError } from '../../../utils/helpers';

const defaultPagination = {
  page: 1,
  limit: 10,
  total: 0,
  pages: 1,
};

const statusBadgeClass = (isActive) =>
  isActive
    ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
    : 'bg-secondary-100 text-secondary-600 border-secondary-200';

const resolveConfigValue = (value, context) =>
  typeof value === 'function' ? value(context) : value;

const objectToRows = (obj) => {
  if (!obj || typeof obj !== 'object') return [{ key: '', value: '' }];
  const entries = obj instanceof Map ? [...obj.entries()] : Object.entries(obj);
  if (entries.length === 0) return [{ key: '', value: '' }];
  return entries.map(([k, v]) => ({ key: String(k), value: String(v ?? '') }));
};

const rowsToJson = (rows) => {
  const obj = {};
  (rows || []).forEach(({ key, value }) => {
    if (key.trim()) obj[key.trim()] = value;
  });
  return JSON.stringify(obj);
};

const buildFormData = (values, fields) => {
  const formData = new FormData();

  fields.forEach((field) => {
    if (typeof field.serialize === 'function') {
      field.serialize(values[field.name], values, formData);
      return;
    }

    const value = values[field.name];

    if (field.type === 'file') {
      if (value instanceof File) {
        formData.append(field.fileFieldName || field.name, value);
      }
      return;
    }

    // key-value builder — serialise to JSON string
    if (field.type === 'keyvalue') {
      formData.append(field.apiFieldName || field.name, rowsToJson(value));
      return;
    }

    if (value === undefined || value === null) {
      return;
    }

    if (field.type === 'number' && value === '') {
      return;
    }

    formData.append(field.apiFieldName || field.name, value);
  });

  return formData;
};

const renderField = (field, value, onChange, error) => {
  const baseClass = `mt-2 block w-full rounded-2xl border px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition ${
    error
      ? 'border-red-300 bg-red-50'
      : 'border-secondary-200 bg-white focus:border-primary-500'
  }`;

  if (field.type === 'textarea') {
    return (
      <textarea
        rows={field.rows || 4}
        value={value}
        onChange={(event) => onChange(field.name, event.target.value)}
        placeholder={field.placeholder}
        disabled={field.disabled}
        className={baseClass}
      />
    );
  }

  if (field.type === 'select') {
    return (
      <select
        value={value}
        onChange={(event) => onChange(field.name, event.target.value)}
        disabled={field.disabled}
        className={baseClass}
      >
        <option value="">{field.placeholder || `Select ${field.label}`}</option>
        {(field.options || []).map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }

  if (field.type === 'file') {
    return (
      <input
        type="file"
        accept={field.accept || 'image/*'}
        onChange={(event) =>
          onChange(field.name, event.target.files?.[0] || null)
        }
        disabled={field.disabled}
        className={`${baseClass} cursor-pointer file:mr-4 file:rounded-xl file:border-0 file:bg-primary-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-primary-700`}
      />
    );
  }

  if (field.type === 'keyvalue') {
    const rows = Array.isArray(value) ? value : [{ key: '', value: '' }];
    return (
      <div className="mt-2 space-y-2">
        {rows.map((row, index) => (
          <div key={index} className="flex items-center gap-2">
            <input
              type="text"
              value={row.key}
              disabled={field.disabled}
              onChange={(e) => {
                const next = rows.map((r, i) =>
                  i === index ? { ...r, key: e.target.value } : r
                );
                onChange(field.name, next);
              }}
              placeholder="Label (e.g. Color)"
              className="flex-1 rounded-2xl border border-secondary-200 bg-white px-4 py-2.5 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500 disabled:bg-secondary-50 disabled:text-secondary-400"
            />
            <span className="text-secondary-400">→</span>
            <input
              type="text"
              value={row.value}
              disabled={field.disabled}
              onChange={(e) => {
                const next = rows.map((r, i) =>
                  i === index ? { ...r, value: e.target.value } : r
                );
                onChange(field.name, next);
              }}
              placeholder="Value (e.g. Black)"
              className="flex-1 rounded-2xl border border-secondary-200 bg-white px-4 py-2.5 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500 disabled:bg-secondary-50 disabled:text-secondary-400"
            />
            <button
              type="button"
              disabled={field.disabled}
              onClick={() => {
                const next = rows.filter((_, i) => i !== index);
                onChange(field.name, next.length ? next : [{ key: '', value: '' }]);
              }}
              className="rounded-xl p-2 text-secondary-400 transition hover:bg-red-50 hover:text-red-500 disabled:pointer-events-none"
            >
              <TrashIcon className="h-4 w-4" />
            </button>
          </div>
        ))}
        <button
          type="button"
          disabled={field.disabled}
          onClick={() => onChange(field.name, [...rows, { key: '', value: '' }])}
          className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-primary-50 px-3 py-1.5 text-xs font-bold text-primary-700 transition hover:bg-primary-100 disabled:pointer-events-none disabled:opacity-50"
        >
          <PlusIcon className="h-3.5 w-3.5" />
          Add row
        </button>
      </div>
    );
  }

  return (
    <input
      type={field.type || 'text'}
      min={field.min}
      step={field.step}
      value={value}
      onChange={(event) => onChange(field.name, event.target.value)}
      placeholder={field.placeholder}
      disabled={field.disabled}
      className={baseClass}
    />
  );
};

const CatalogEntityManager = ({
  title,
  description,
  entityLabel,
  entityLabelPlural,
  listKey,
  fields,
  columns,
  fetchItems,
  createItem,
  updateItem,
  updateStatus,
  deleteItem,
  getInitialValues,
  mapItemToForm,
  extraFilters = [],
  listLimit = 10,
}) => {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(defaultPagination);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [statusFilter, setStatusFilter] = useState('all');
  const [filterValues, setFilterValues] = useState(() =>
    extraFilters.reduce((acc, filter) => ({ ...acc, [filter.key]: '' }), {})
  );
  const [editingItem, setEditingItem] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formValues, setFormValues] = useState(() => getInitialValues(filterValues));
  const [formErrors, setFormErrors] = useState({});

  const activeExtraFilters = useMemo(
    () =>
      extraFilters.map((filter) => ({
        ...filter,
        value: filterValues[filter.key] || '',
        options: resolveConfigValue(filter.options, {
          filterValues,
          formValues,
          editingItem,
        }),
        placeholder: resolveConfigValue(filter.placeholder, {
          filterValues,
          formValues,
          editingItem,
        }),
        disabled: Boolean(
          resolveConfigValue(filter.disabled, {
            filterValues,
            formValues,
            editingItem,
          })
        ),
      })),
    [extraFilters, filterValues, formValues, editingItem]
  );

  const resolvedFields = useMemo(
    () =>
      fields.map((field) => ({
        ...field,
        options: resolveConfigValue(field.options, {
          filterValues,
          formValues,
          editingItem,
        }),
        placeholder: resolveConfigValue(field.placeholder, {
          filterValues,
          formValues,
          editingItem,
        }),
        disabled: Boolean(
          resolveConfigValue(field.disabled, {
            filterValues,
            formValues,
            editingItem,
          })
        ),
      })),
    [fields, filterValues, formValues, editingItem]
  );

  const loadItems = async (page = pagination.page) => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: listLimit,
      };

      if (deferredSearch) {
        params.search = deferredSearch;
      }

      if (statusFilter !== 'all') {
        params.isActive = statusFilter === 'active';
      }

      activeExtraFilters.forEach((filter) => {
        if (filter.value && filter.includeInQuery !== false) {
          params[filter.key] = filter.value;
        }
      });

      const response = await fetchItems(params);
      setItems(response.data?.[listKey] || []);
      setPagination(response.data?.pagination || defaultPagination);
    } catch (error) {
      toast.error(parseError(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems(1);
  }, [deferredSearch, statusFilter, activeExtraFilters.map((item) => item.value).join('|')]);

  const resetForm = (nextEditingItem = null) => {
    setEditingItem(nextEditingItem);
    setFormErrors({});
    setFormValues(
      nextEditingItem
        ? mapItemToForm(nextEditingItem)
        : getInitialValues(filterValues)
    );
  };

  const openCreateModal = () => {
    resetForm(null);
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    resetForm(item);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
    setFormErrors({});
  };

  const handleFieldChange = (key, value) => {
    const field = resolvedFields.find((item) => item.name === key);
    const nextValues =
      typeof field?.getNextValues === 'function'
        ? field.getNextValues(value, formValues) || {}
        : { [key]: value };
    const nextTouchedKeys = Object.keys(nextValues);

    setFormValues((prev) => ({ ...prev, ...nextValues }));

    setFormErrors((prev) => {
      const nextErrors = { ...prev };
      nextTouchedKeys.forEach((touchedKey) => {
        nextErrors[touchedKey] = '';
      });
      return nextErrors;
    });
  };

  const validateForm = () => {
    const nextErrors = {};

    resolvedFields.forEach((field) => {
      if (!field.required || field.disabled) {
        return;
      }

      const value = formValues[field.name];
      const isEmptyFile = field.type === 'file' && !value;
      const isEmptyScalar =
        value === undefined || value === null || value === '';

      if (isEmptyFile || isEmptyScalar) {
        nextErrors[field.name] = `${field.label} is required`;
      }
    });

    setFormErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validateForm()) {
      return;
    }

    try {
      setSubmitting(true);
      const formData = buildFormData(formValues, resolvedFields);

      if (editingItem) {
        await updateItem(editingItem._id, formData);
        toast.success(`${entityLabel} updated`);
      } else {
        await createItem(formData);
        toast.success(`${entityLabel} created`);
      }

      closeModal();
      await loadItems(editingItem ? pagination.page : 1);
    } catch (error) {
      toast.error(parseError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusToggle = async (item) => {
    try {
      await updateStatus(item._id, !item.isActive);
      toast.success(
        `${entityLabel} ${item.isActive ? 'deactivated' : 'activated'}`
      );
      await loadItems(pagination.page);
    } catch (error) {
      toast.error(parseError(error));
    }
  };

  const handleDelete = async (item) => {
    const confirmed = window.confirm(
      `Delete ${item.name || entityLabel.toLowerCase()}? This cannot be undone.`
    );

    if (!confirmed) {
      return;
    }

    try {
      await deleteItem(item._id);
      toast.success(`${entityLabel} deleted`);
      await loadItems(1);
    } catch (error) {
      toast.error(parseError(error));
    }
  };

  const goToPage = (page) => {
    if (page < 1 || page > pagination.pages || page === pagination.page) {
      return;
    }

    loadItems(page);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-secondary-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h2 className="text-2xl font-black text-secondary-900">{title}</h2>
            <p className="mt-2 max-w-2xl text-sm text-secondary-500">
              {description}
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-primary-700"
          >
            <PlusIcon className="h-5 w-5" />
            Add {entityLabel}
          </button>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-secondary-500">
                Search
              </label>
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={`Search ${entityLabelPlural.toLowerCase()}...`}
                className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-secondary-50 px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500 focus:bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-secondary-500">
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-secondary-50 px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500 focus:bg-white"
              >
                <option value="all">All</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          {activeExtraFilters.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              {activeExtraFilters.map((filter) => (
                <div key={filter.key}>
                  <label className="text-xs font-bold uppercase tracking-widest text-secondary-500">
                    {filter.label}
                  </label>
                  <select
                    value={filter.value}
                    onChange={(event) => {
                      const nextValue = event.target.value;
                      setFilterValues((prev) => {
                        if (typeof filter.getNextValues === 'function') {
                          return {
                            ...prev,
                            ...(filter.getNextValues(nextValue, prev) || {}),
                          };
                        }

                        return {
                          ...prev,
                          [filter.key]: nextValue,
                        };
                      });
                    }}
                    disabled={filter.disabled}
                    className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-secondary-50 px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500 focus:bg-white"
                  >
                    <option value="">{filter.placeholder || `All ${filter.label}`}</option>
                    {(filter.options || []).map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-3xl border border-secondary-200 bg-white shadow-sm">
        <div className="border-b border-secondary-100 px-6 py-4">
          <p className="text-sm font-semibold text-secondary-600">
            {pagination.total} {entityLabelPlural.toLowerCase()} found
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-secondary-100">
            <thead className="bg-secondary-50">
              <tr>
                {columns.map((column) => (
                  <th
                    key={column.key}
                    className={`px-6 py-4 text-left text-[11px] font-bold uppercase tracking-widest text-secondary-400 ${
                      column.align === 'right' ? 'text-right' : ''
                    }`}
                  >
                    {column.label}
                  </th>
                ))}
                <th className="px-6 py-4 text-right text-[11px] font-bold uppercase tracking-widest text-secondary-400">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary-100 bg-white">
              {loading ? (
                <tr>
                  <td
                    colSpan={columns.length + 1}
                    className="px-6 py-12 text-center text-sm text-secondary-500"
                  >
                    Loading {entityLabelPlural.toLowerCase()}...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length + 1}
                    className="px-6 py-12 text-center text-sm text-secondary-500"
                  >
                    No {entityLabelPlural.toLowerCase()} found.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item._id} className="hover:bg-secondary-50/80">
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className={`px-6 py-4 align-top text-sm text-secondary-700 ${
                          column.align === 'right' ? 'text-right' : ''
                        }`}
                      >
                        {column.render ? column.render(item) : item[column.key] || '-'}
                      </td>
                    ))}
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleStatusToggle(item)}
                          className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                            item.isActive
                              ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          <CheckCircleIcon className="h-4 w-4" />
                          {item.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="inline-flex items-center gap-2 rounded-xl border border-primary-200 bg-primary-50 px-3 py-2 text-xs font-bold text-primary-700 transition hover:bg-primary-100"
                        >
                          <PencilSquareIcon className="h-4 w-4" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100"
                        >
                          <TrashIcon className="h-4 w-4" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-4 border-t border-secondary-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm text-secondary-500">
            Page {pagination.page} of {pagination.pages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => goToPage(pagination.page - 1)}
              disabled={pagination.page <= 1}
              className="rounded-xl border border-secondary-200 px-4 py-2 text-sm font-semibold text-secondary-700 transition hover:bg-secondary-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => goToPage(pagination.page + 1)}
              disabled={pagination.page >= pagination.pages}
              className="rounded-xl border border-secondary-200 px-4 py-2 text-sm font-semibold text-secondary-700 transition hover:bg-secondary-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-secondary-900/60 backdrop-blur-sm"
            onClick={closeModal}
          />
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="relative z-10 max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-secondary-100 px-6 py-5">
              <div>
                <h3 className="text-xl font-black text-secondary-900">
                  {editingItem ? `Edit ${entityLabel}` : `Create ${entityLabel}`}
                </h3>
                <p className="mt-1 text-sm text-secondary-500">
                  Admin-controlled catalog data only.
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="rounded-2xl bg-secondary-100 p-2 text-secondary-500 transition hover:bg-secondary-200"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="max-h-[calc(90vh-96px)] overflow-y-auto px-6 py-6"
            >
              <div className="grid gap-5 md:grid-cols-2">
                {resolvedFields.map((field) => (
                  <div
                    key={field.name}
                    className={field.fullWidth ? 'md:col-span-2' : ''}
                  >
                    <label className="text-sm font-bold text-secondary-800">
                      {field.label}
                      {field.required ? ' *' : ''}
                    </label>
                    {renderField(
                      field,
                      formValues[field.name] ?? '',
                      handleFieldChange,
                      formErrors[field.name]
                    )}
                    {field.helpText && (
                      <p className="mt-2 text-xs text-secondary-500">
                        {field.helpText}
                      </p>
                    )}
                    {formErrors[field.name] && (
                      <p className="mt-2 text-xs font-semibold text-red-600">
                        {formErrors[field.name]}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-8 flex justify-end gap-3 border-t border-secondary-100 pt-5">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-2xl border border-secondary-200 px-5 py-3 text-sm font-semibold text-secondary-700 transition hover:bg-secondary-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-2xl bg-primary-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting
                    ? 'Saving...'
                    : editingItem
                    ? `Update ${entityLabel}`
                    : `Create ${entityLabel}`}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export const CatalogStatusPill = ({ isActive }) => (
  <span
    className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-widest ${statusBadgeClass(isActive)}`}
  >
    {isActive ? 'Active' : 'Inactive'}
  </span>
);

export default CatalogEntityManager;
