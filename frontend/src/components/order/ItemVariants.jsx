import React from 'react';

/**
 * The specialities chosen for one order or cart line. Empty values are never
 * shown, and nothing renders for a line without any.
 * layout="inline": "Size: XL · Color: White"  |  layout="rows": a label/value list.
 */
const ItemVariants = ({ variants = [], layout = 'inline', className = '' }) => {
  const filled = (variants || []).filter((variant) => variant?.label && variant?.value);
  if (!filled.length) return null;

  if (layout === 'rows') {
    return (
      <dl className={`grid grid-cols-[auto,1fr] gap-x-3 gap-y-0.5 text-sm ${className}`}>
        {filled.map((variant) => (
          <React.Fragment key={variant.key || variant.label}>
            <dt className="text-secondary-500">{variant.label}</dt>
            <dd className="font-semibold text-secondary-900">{variant.value}</dd>
          </React.Fragment>
        ))}
      </dl>
    );
  }

  return (
    <div className={`flex flex-wrap gap-1 ${className}`}>
      {filled.map((variant) => (
        <span
          key={variant.key || variant.label}
          className="rounded-md bg-secondary-100 px-1.5 py-0.5 text-[11px] font-medium text-secondary-700"
        >
          {variant.label}: <span className="font-bold text-secondary-900">{variant.value}</span>
        </span>
      ))}
    </div>
  );
};

export default ItemVariants;
