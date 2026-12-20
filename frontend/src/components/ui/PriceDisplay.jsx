import React from 'react';
import { formatCurrency } from '../../utils/helpers';

/**
 * Shared Flipkart/Amazon-style price cluster with tabular numerals.
 * Displays current price, strikethrough MRP, discount %, and optional savings amount.
 */
const PriceDisplay = ({
  price,
  mrp,
  showFrom = false,
  showDiscount = true,
  showSavings = false,
  size = 'md',
  className = '',
}) => {
  const numPrice = Number(price) || 0;
  const numMrp = Number(mrp) || 0;
  const hasDiscount = numMrp > numPrice;
  const savings = hasDiscount ? numMrp - numPrice : 0;
  const discountPct = hasDiscount ? Math.round((savings / numMrp) * 100) : 0;

  const sizeMap = {
    sm: {
      price: 'text-base font-extrabold',
      mrp: 'text-[11px]',
      discount: 'text-[11px] font-bold',
      from: 'text-[11px]',
    },
    md: {
      price: 'text-lg font-extrabold',
      mrp: 'text-xs',
      discount: 'text-xs font-bold',
      from: 'text-xs',
    },
    lg: {
      price: 'text-2xl sm:text-3xl font-extrabold',
      mrp: 'text-sm sm:text-base',
      discount: 'text-sm font-bold',
      from: 'text-sm',
    },
  };
  const s = sizeMap[size] || sizeMap.md;

  return (
    <div className={`min-w-0 ${className}`}>
      <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 price-tabular">
        <span className={`${s.price} text-secondary-900 leading-tight whitespace-nowrap`}>
          {showFrom && (
            <span className={`mr-1 font-medium text-secondary-500 ${s.from}`}>From</span>
          )}
          {formatCurrency(numPrice)}
        </span>
        {hasDiscount && (
          <span className={`${s.mrp} text-secondary-500 line-through whitespace-nowrap`}>
            {formatCurrency(numMrp)}
          </span>
        )}
        {showDiscount && discountPct > 0 && (
          <span className={`${s.discount} text-emerald-700 whitespace-nowrap`}>
            {discountPct}% off
          </span>
        )}
      </div>
      {showSavings && savings > 0 && (
        <p className="mt-0.5 text-xs font-semibold text-emerald-700 price-tabular">
          You save {formatCurrency(savings)}
        </p>
      )}
    </div>
  );
};

export default PriceDisplay;
