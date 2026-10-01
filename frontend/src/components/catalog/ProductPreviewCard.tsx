// @ts-nocheck
import React from 'react';
import { formatCurrency } from '../../utils/helpers';
import SmartImage from '../ui/SmartImage';
import {
  getCatalogItemDefaultPrice,
  getCatalogItemImage,
  getCatalogItemName,
  getCatalogItemUnitLabel,
} from '../../utils/catalogInventory';

/**
 * Compact confirmation of which catalog item is selected. It is read-only
 * context next to a form, so it shows only what identifies the product —
 * picture, name, pack size and the admin price the form starts from.
 */
const ProductPreviewCard = ({ product, variant = null }) => {
  if (!product) return null;

  return (
    <div className="flex items-center gap-3 rounded-xl border border-secondary-200 bg-secondary-50 p-3">
      <SmartImage
        src={getCatalogItemImage(product, variant)}
        alt={getCatalogItemName(product, variant)}
        className="h-14 w-14 shrink-0 rounded-lg border border-secondary-200"
        background="bg-white"
        backdrop={false}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-secondary-900">
          {getCatalogItemName(product, variant)}
        </p>
        <p className="truncate text-xs text-secondary-500">
          {getCatalogItemUnitLabel(product, variant)}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-[10px] font-medium uppercase tracking-wide text-secondary-400">
          Catalog
        </p>
        <p className="text-sm font-bold text-secondary-900">
          {formatCurrency(getCatalogItemDefaultPrice(product, variant))}
        </p>
      </div>
    </div>
  );
};

export default ProductPreviewCard;

