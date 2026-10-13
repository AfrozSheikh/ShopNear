import React, { useRef } from 'react';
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
  const customPriceRef = useRef(null);
  const adminPrice = product?.pricing?.defaultPrice || 0;
  const sellingPrice = useDefaultPrice ? adminPrice : Number(customPrice || 0);
  const discount = discountPrice === '' ? null : Number(discountPrice);
  const percentOff =
    discount !== null && sellingPrice > 0 && discount >= 0 && discount < sellingPrice
      ? Math.round(((sellingPrice - discount) / sellingPrice) * 100)
      : 0;

  const segmentClass = (active) =>
    `rounded-lg px-3 py-3 text-sm font-semibold transition-colors ${
      active ? 'bg-white text-primary-700 shadow-sm' : 'text-secondary-600 hover:text-secondary-800'
    }`;

  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-label="Selling price" className="grid grid-cols-2 gap-1 rounded-xl bg-secondary-100 p-1">
        <button
          type="button"
          role="radio"
          aria-checked={useDefaultPrice}
          onClick={() => onUseDefaultPriceChange(true)}
          className={segmentClass(useDefaultPrice)}
        >
          Catalog price
          <span className="mt-0.5 block text-xs font-medium text-secondary-500">
            {formatCurrency(adminPrice)}
          </span>
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={!useDefaultPrice}
          onClick={() => {
            onUseDefaultPriceChange(false);
            // The input mounts on this render; focus it once it exists.
            window.requestAnimationFrame(() => customPriceRef.current?.focus());
          }}
          className={segmentClass(!useDefaultPrice)}
        >
          My price
          <span className="mt-0.5 block text-xs font-medium text-secondary-500">
            Set your own
          </span>
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {!useDefaultPrice && (
          <Field label="Your selling price (₹)" required error={customPriceError}>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={customPrice}
              onChange={(event) => onCustomPriceChange(event.target.value)}
              className={`input-field ${customPriceError ? 'border-red-500' : ''}`}
              placeholder={adminPrice ? String(adminPrice) : '0.00'}
              ref={customPriceRef}
            />
          </Field>
        )}

        <Field
          label="Offer price (₹, optional)"
          error={discountPriceError}
          hint={
            percentOff > 0
              ? `${percentOff}% off — customers see ${formatCurrency(sellingPrice)} struck out`
              : 'Leave empty if there is no offer'
          }
        >
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={discountPrice}
            onChange={(event) => onDiscountPriceChange(event.target.value)}
            className={`input-field ${discountPriceError ? 'border-red-500' : ''}`}
            placeholder="No offer"
          />
        </Field>
      </div>
    </div>
  );
};

export default PricingModeToggle;
