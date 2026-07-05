import React from 'react';
import { CheckCircleIcon } from '@heroicons/react/24/solid';
import { formatCurrency } from '../../utils/helpers';

const PricingModeCard = ({
  title,
  description,
  active,
  onClick,
  accentClass,
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`rounded-2xl border p-4 text-left transition-all ${
      active
        ? `${accentClass} shadow-sm`
        : 'border-secondary-200 bg-white hover:border-secondary-300'
    }`}
  >
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-semibold text-secondary-900">{title}</p>
        <p className="mt-1 text-sm text-secondary-500">{description}</p>
      </div>
      {active && <CheckCircleIcon className="h-5 w-5 text-primary-600" />}
    </div>
  </button>
);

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
  const sellingPrice = useDefaultPrice ? adminPrice : Number(customPrice || 0);
  const displayedSellingPrice = useDefaultPrice ? adminPrice : sellingPrice;
  const hasDiscountPrice =
    discountPrice !== '' &&
    discountPrice !== null &&
    discountPrice !== undefined;
  const finalPrice = hasDiscountPrice ? Number(discountPrice) : sellingPrice;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <PricingModeCard
          title="Use admin default price"
          description={`Keep the catalog price of ${formatCurrency(adminPrice)} for this shop.`}
          active={useDefaultPrice}
          onClick={() => onUseDefaultPriceChange(true)}
          accentClass="border-primary-300 bg-primary-50"
        />
        <PricingModeCard
          title="Set custom shop price"
          description="Override the admin default with a local selling price."
          active={!useDefaultPrice}
          onClick={() => onUseDefaultPriceChange(false)}
          accentClass="border-amber-300 bg-amber-50"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium text-secondary-700">
            Custom selling price {!useDefaultPrice ? '*' : '(optional)'}
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={customPrice}
            onChange={(event) => onCustomPriceChange(event.target.value)}
            disabled={useDefaultPrice}
            className={`input-field ${customPriceError ? 'border-red-500' : ''}`}
            placeholder={useDefaultPrice ? 'Using admin default price' : 'Enter shop price'}
          />
          {customPriceError && (
            <p className="mt-1 text-sm text-red-600">{customPriceError}</p>
          )}
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-secondary-700">
            Discount price
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={discountPrice}
            onChange={(event) => onDiscountPriceChange(event.target.value)}
            className={`input-field ${discountPriceError ? 'border-red-500' : ''}`}
            placeholder="Optional promotional price"
          />
          {discountPriceError && (
            <p className="mt-1 text-sm text-red-600">{discountPriceError}</p>
          )}
        </div>
      </div>

      <div className="grid gap-3 rounded-2xl bg-secondary-50 p-4 text-sm text-secondary-600 md:grid-cols-3">
        <div>
          <p className="font-semibold text-secondary-500">Admin price</p>
          <p className="mt-1 text-base font-bold text-secondary-900">
            {formatCurrency(adminPrice)}
          </p>
        </div>
        <div>
          <p className="font-semibold text-secondary-500">Selling price</p>
          <p className="mt-1 text-base font-bold text-secondary-900">
            {formatCurrency(displayedSellingPrice)}
          </p>
        </div>
        <div>
          <p className="font-semibold text-secondary-500">Final customer price</p>
          <p className="mt-1 text-base font-bold text-primary-700">
            {formatCurrency(
              hasDiscountPrice ? finalPrice : displayedSellingPrice
            )}
          </p>
        </div>
      </div>
    </div>
  );
};

export default PricingModeToggle;

