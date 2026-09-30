import React from 'react';
import { getOrderItemDetails } from '../../utils/productOptions';

const formatCategory = (value) =>
  String(value).replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

/** Brand · category and a short description for one ordered item. */
const OrderItemDetails = ({ item, className = '' }) => {
  const { brand, category, description } = getOrderItemDetails(item);
  const meta = [brand, category && formatCategory(category)].filter(Boolean).join(' · ');
  if (!meta && !description) return null;

  return (
    <div className={className}>
      {meta && <p className="text-xs font-semibold text-secondary-500">{meta}</p>}
      {description && (
        <p className="mt-0.5 text-xs leading-relaxed text-secondary-600 line-clamp-2">{description}</p>
      )}
    </div>
  );
};

export default OrderItemDetails;
