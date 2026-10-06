import React from 'react';
import { PencilIcon, TrashIcon } from '@heroicons/react/24/outline';
import SmartImage from '../ui/SmartImage';
import { formatCurrency } from '../../utils/helpers';
import {
  getCatalogItemImage,
  getCatalogItemName,
  getCatalogItemUnitLabel,
  getInventoryBasePrice,
  getInventoryDisplayPrice,
  getInventoryStockStatus,
} from '../../utils/catalogInventory';

/**
 * An inventory item drawn like the customer's product card (square photo,
 * name, unit, price), with stock and the owner's Update / Remove actions.
 */
const InventoryGridCard = ({ item, onUpdate, onRemove }) => {
  const name = getCatalogItemName(item.masterProduct, item.productVariant);
  const stockStatus = getInventoryStockStatus(item);
  const displayPrice = getInventoryDisplayPrice(item);
  const basePrice = getInventoryBasePrice(item);
  const discounted = item.pricing?.discountPrice && item.pricing.discountPrice < basePrice;
  const available = item.stock?.availableQuantity || 0;

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-secondary-150 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <button type="button" onClick={onUpdate} className="relative block aspect-square overflow-hidden bg-secondary-50">
        <SmartImage
          src={getCatalogItemImage(item.masterProduct, item.productVariant)}
          alt={name}
          className="absolute inset-0"
          imgClassName="group-hover:scale-105"
          backdrop={false}
        />
        <span
          className={`absolute left-2 top-2 rounded-full border px-2 py-0.5 text-[10px] font-bold ${stockStatus.bg} ${stockStatus.color} ${stockStatus.border}`}
        >
          {stockStatus.label}
        </span>
        {discounted && (
          <span className="absolute right-2 top-2 rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
            {Math.round(((basePrice - displayPrice) / basePrice) * 100)}% off
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="truncate text-[10px] font-bold uppercase tracking-wider text-primary-700">
          {item.category?.name || 'Uncategorised'}
        </p>
        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-secondary-900" title={name}>
          {name}
        </h3>
        <p className="text-xs text-secondary-500">
          {getCatalogItemUnitLabel(item.masterProduct, item.productVariant)}
        </p>
        <div className="mt-auto flex items-baseline gap-1.5 pt-1">
          <span className="text-base font-extrabold text-secondary-900">{formatCurrency(displayPrice)}</span>
          {discounted && (
            <span className="text-xs text-secondary-400 line-through">{formatCurrency(basePrice)}</span>
          )}
        </div>
        <p className="text-xs font-medium text-secondary-500">
          Stock: <span className="font-bold text-secondary-800">{available}</span>
        </p>
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={onUpdate}
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-primary-50 px-2 py-2 text-xs font-semibold text-primary-700 transition-colors hover:bg-primary-100"
          >
            <PencilIcon className="h-3.5 w-3.5" />
            Update
          </button>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${name} from shop`}
            className="inline-flex items-center justify-center rounded-lg bg-red-50 px-2.5 py-2 text-red-700 transition-colors hover:bg-red-100"
          >
            <TrashIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default InventoryGridCard;
