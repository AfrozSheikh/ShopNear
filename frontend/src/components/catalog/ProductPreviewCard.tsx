// @ts-nocheck
import React from 'react';
import { CubeTransparentIcon, TagIcon } from '@heroicons/react/24/outline';
import { formatCurrency } from '../../utils/helpers';
import {
  formatAttributes,
  getCatalogItemDefaultPrice,
  getCatalogItemImage,
  getCatalogItemName,
  getCatalogItemUnitLabel,
} from '../../utils/catalogInventory';

const ProductPreviewCard = ({ product, variant = null }) => {
  if (!product) {
    return (
      <div className="rounded-2xl border border-dashed border-secondary-300 bg-secondary-50 p-6 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm">
          <CubeTransparentIcon className="h-7 w-7 text-secondary-300" />
        </div>
        <h3 className="text-sm font-semibold text-secondary-700">
          Select a catalog product
        </h3>
        <p className="mt-1 text-sm text-secondary-500">
          The admin-managed product details will appear here.
        </p>
      </div>
    );
  }

  const attributesText = [formatAttributes(product.attributes), formatAttributes(variant?.attributes)]
    .filter(Boolean)
    .join(' / ');

  return (
    <div className="rounded-3xl border border-secondary-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row">
        <img
          src={getCatalogItemImage(product, variant)}
          alt={getCatalogItemName(product, variant)}
          className="h-28 w-28 rounded-2xl border border-secondary-100 object-cover"
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xl font-bold text-secondary-900">
              {getCatalogItemName(product, variant)}
            </h3>
            {variant?.variantName && (
              <span className="inline-flex items-center rounded-full bg-secondary-100 px-3 py-1 text-xs font-semibold text-secondary-700">
                <TagIcon className="mr-1 h-3.5 w-3.5" />
                Specification
              </span>
            )}
          </div>

          <p className="mt-2 text-sm text-secondary-500">
            {[
              product.categoryId?.name,
              product.subcategoryId?.name,
              getCatalogItemUnitLabel(product, variant),
            ]
              .filter(Boolean)
              .join(' / ')}
          </p>

          {attributesText && (
            <p className="mt-2 text-sm text-secondary-500">{attributesText}</p>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-primary-50 px-4 py-3">
              <p className="text-xs font-bold uppercase tracking-wider text-primary-600">
                Admin Default Price
              </p>
              <p className="mt-1 text-lg font-extrabold text-primary-800">
                {formatCurrency(getCatalogItemDefaultPrice(product, variant))}
              </p>
            </div>
            <div className="rounded-2xl bg-secondary-50 px-4 py-3 text-sm text-secondary-600">
              <p>
                SKU:{' '}
                <span className="font-semibold text-secondary-800">
                  {variant?.identifiers?.sku || product.identifiers?.sku || 'Not set'}
                </span>
              </p>
              <p className="mt-1">
                Barcode:{' '}
                <span className="font-semibold text-secondary-800">
                  {variant?.identifiers?.barcode ||
                    product.identifiers?.barcode ||
                    'Not set'}
                </span>
              </p>
            </div>
          </div>

          {product.description && (
            <p className="mt-4 text-sm leading-6 text-secondary-600">
              {product.description}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductPreviewCard;

