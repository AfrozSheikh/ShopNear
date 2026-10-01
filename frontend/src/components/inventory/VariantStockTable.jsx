import React, { useState } from 'react';
import { MAX_VARIANT_COMBINATIONS, buildCombinations, countCombinations } from '../../utils/productOptions';

/**
 * Stock, price and on/off per combination of the listing's attributes
 * ("Black / L"). Combinations come from the attribute rows; `value` maps a
 * combination signature to { stockQuantity, price, isActive, reservedQuantity }
 * and missing entries mean "0 in stock, listing price, on".
 */
const VariantStockTable = ({ optionRows = [], value = {}, onChange, listingPrice, disabled = false }) => {
  const [bulkStock, setBulkStock] = useState('');
  // Count first: building every combination of an oversized table would be
  // millions of rows.
  const combinationCount = countCombinations(optionRows);
  const combinations = combinationCount <= MAX_VARIANT_COMBINATIONS ? buildCombinations(optionRows) : [];

  if (!combinationCount) {
    return (
      <p className="rounded-xl bg-secondary-50 px-4 py-3 text-sm text-secondary-600">
        Add attributes with values above to set stock for each combination.
      </p>
    );
  }

  if (combinationCount > MAX_VARIANT_COMBINATIONS) {
    return (
      <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
        These attributes make {combinationCount} combinations; stock can be tracked for at most{' '}
        {MAX_VARIANT_COMBINATIONS}. Remove some values to continue.
      </p>
    );
  }

  const entryFor = (signature) => ({ stockQuantity: 0, price: '', isActive: true, reservedQuantity: 0, ...value[signature] });

  const update = (signature, patch) =>
    onChange({ ...value, [signature]: { ...entryFor(signature), ...patch } });

  const applyBulk = () => {
    const quantity = Number(bulkStock);
    if (!Number.isInteger(quantity) || quantity < 0) return;
    const next = { ...value };
    combinations.forEach(({ signature }) => {
      const entry = entryFor(signature);
      next[signature] = { ...entry, stockQuantity: Math.max(quantity, entry.reservedQuantity || 0) };
    });
    onChange(next);
    setBulkStock('');
  };

  const totals = combinations.reduce(
    (sum, { signature }) => {
      const entry = entryFor(signature);
      return {
        stock: sum.stock + (Number(entry.stockQuantity) || 0),
        sellable: sum.sellable + (entry.isActive !== false && Number(entry.stockQuantity) > 0 ? 1 : 0),
      };
    },
    { stock: 0, sellable: 0 }
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-xs font-medium text-secondary-600">
          Set every combination's stock to
          <input
            type="number"
            min="0"
            value={bulkStock}
            onChange={(event) => setBulkStock(event.target.value)}
            disabled={disabled}
            className="input-field mt-1 w-28"
            placeholder="e.g. 10"
          />
        </label>
        <button
          type="button"
          onClick={applyBulk}
          disabled={disabled || bulkStock === ''}
          className="rounded-xl border border-secondary-200 px-3 py-2.5 text-sm font-semibold text-secondary-700 hover:border-primary-300 hover:text-primary-700 disabled:opacity-50"
        >
          Apply to all
        </button>
        <p className="ml-auto text-xs text-secondary-500">
          {totals.stock} units · {totals.sellable} of {combinations.length} combinations sellable
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-secondary-200">
        <table className="w-full min-w-[520px] text-sm">
          <thead className="bg-secondary-50 text-left text-xs font-semibold uppercase tracking-wide text-secondary-500">
            <tr>
              <th className="px-3 py-2">Combination</th>
              <th className="px-3 py-2">Stock</th>
              <th className="px-3 py-2">Price (optional)</th>
              <th className="px-3 py-2 text-center">Available</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-secondary-100">
            {combinations.map(({ signature, selection }) => {
              const entry = entryFor(signature);
              const reserved = entry.reservedQuantity || 0;
              const off = entry.isActive === false;
              return (
                <tr key={signature} className={off ? 'bg-secondary-50/60 text-secondary-400' : ''}>
                  <td className="px-3 py-2 font-medium">
                    {selection.map((pick) => pick.value).join(' / ')}
                    {reserved > 0 && (
                      <span className="ml-2 text-xs font-normal text-amber-700">{reserved} reserved</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min={reserved}
                      value={entry.stockQuantity}
                      onChange={(event) => update(signature, { stockQuantity: event.target.value === '' ? '' : Number(event.target.value) })}
                      disabled={disabled}
                      className="input-field w-24 py-1.5"
                      aria-label={`Stock for ${selection.map((pick) => pick.value).join(' / ')}`}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={entry.price ?? ''}
                      onChange={(event) => update(signature, { price: event.target.value })}
                      disabled={disabled}
                      className="input-field w-28 py-1.5"
                      placeholder={listingPrice ? `₹${listingPrice}` : 'Listing price'}
                      aria-label={`Price for ${selection.map((pick) => pick.value).join(' / ')}`}
                    />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <input
                      type="checkbox"
                      checked={!off}
                      onChange={(event) => update(signature, { isActive: event.target.checked })}
                      disabled={disabled}
                      className="h-4 w-4 rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
                      aria-label={`Sell ${selection.map((pick) => pick.value).join(' / ')}`}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-secondary-500">
        Leave price empty to use the listing price. Untick a combination you don't sell; customers will see it as unavailable.
      </p>
    </div>
  );
};

// Table state ⇄ API payload.
export const variantStockToTable = (variantStock = []) =>
  Object.fromEntries((variantStock || []).map((row) => [row.signature, {
    stockQuantity: row.stockQuantity || 0,
    reservedQuantity: row.reservedQuantity || 0,
    price: row.price ?? '',
    isActive: row.isActive !== false,
  }]));

export const tableToVariantStock = (optionRows, table = {}) =>
  (countCombinations(optionRows) > MAX_VARIANT_COMBINATIONS ? [] : buildCombinations(optionRows)).map(({ signature, selection }) => {
    const entry = table[signature] || {};
    return {
      selection: Object.fromEntries(selection.map((pick) => [pick.key, pick.value])),
      stockQuantity: Number(entry.stockQuantity) || 0,
      price: entry.price === '' || entry.price === undefined || entry.price === null ? null : Number(entry.price),
      isActive: entry.isActive !== false,
    };
  });

// '' when the per-combination table can be saved, otherwise what to fix.
export const validateVariantTable = (optionRows, table = {}) => {
  const combinations = countCombinations(optionRows);
  if (!combinations) return 'Add at least one attribute with values to track stock per combination';
  if (combinations > MAX_VARIANT_COMBINATIONS) {
    return `Stock can be tracked for at most ${MAX_VARIANT_COMBINATIONS} combinations`;
  }
  const invalid = buildCombinations(optionRows).some(({ signature }) => {
    const entry = table[signature];
    if (!entry) return false;
    const quantity = Number(entry.stockQuantity);
    const price = entry.price === '' || entry.price === undefined || entry.price === null ? 0 : Number(entry.price);
    return entry.stockQuantity === '' || !Number.isInteger(quantity) || quantity < (entry.reservedQuantity || 0)
      || Number.isNaN(price) || price < 0;
  });
  return invalid ? 'Combination stock must be a whole number (not below reserved units) and prices 0 or more' : '';
};

export default VariantStockTable;
