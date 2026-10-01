import React from 'react';
import { formatCurrency } from '../../utils/helpers';
import { Field } from './FormPrimitives';

/**
 * Catalog price vs. the shop's own price, as a two-option segmented control.
 * The running total lives in the page's action bar, so nothing is repeated here.
 */
const PricingModeToggle = ({
  product,
  useDefaultPrice,
  customPrice,
  onUseDefaultPriceChange,
  onCustomPriceChange,
  discountPrice,
  onDiscountPriceChange,
  customPriceError = '',
  discountPriceError = '',
}) => {
  const adminPrice = product?.pricing?.defaultPrice || 0;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-secondary-100 p-1">
        <button
          type="button"
          onClick={() => onUseDefaultPriceChange(true)}
          className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
            useDefaultPrice
              ? 'bg-white text-primary-700 shadow-sm'
              : 'text-secondary-600'
          }`}
        >
          Catalog price
          <span className="mt-0.5 block text-xs font-medium text-secondary-500">
            {formatCurrency(adminPrice)}
          </span>
        </button>
        <button
          type="button"
          onClick={() => onUseDefaultPriceChange(false)}
          className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
            useDefaultPrice
              ? 'text-secondary-600'
              : 'bg-white text-primary-700 shadow-sm'
          }`}
        >
          My price
          <span className="mt-0.5 block text-xs font-medium text-secondary-500">
            Set your own
          </span>
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {!useDefaultPrice && (
          <Field label="Selling price" required error={customPriceError}>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={customPrice}
              onChange={(event) => onCustomPriceChange(event.target.value)}
              className={`input-field ${customPriceError ? 'border-red-500' : ''}`}
              placeholder="0.00"
            />
          </Field>
        )}

        <Field label="Discount price (optional)" error={discountPriceError}>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={discountPrice}
            onChange={(event) => onDiscountPriceChange(event.target.value)}
            className={`input-field ${discountPriceError ? 'border-red-500' : ''}`}
            placeholder="0.00"
          />
        </Field>
      </div>
    </div>
  );
};

export default PricingModeToggle;

