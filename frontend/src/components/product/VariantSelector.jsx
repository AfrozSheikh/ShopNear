import React from 'react';
import { getProductOptions } from '../../utils/productOptions';

/**
 * One row of choice chips per option the product offers. Renders nothing for a
 * product without options. `showErrors` highlights options still unanswered.
 */
const VariantSelector = ({ product, selection = {}, onChange, showErrors = false, compact = false }) => {
  const options = getProductOptions(product);
  if (!options.length) return null;

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {options.map((option) => {
        const selected = selection[option.key];
        const missing = showErrors && !selected;
        const groupId = `variant-${option.key}`;

        return (
          <div key={option.key} role="radiogroup" aria-labelledby={groupId}>
            <p id={groupId} className={`mb-2 font-semibold ${compact ? 'text-xs' : 'text-sm'} ${missing ? 'text-red-600' : 'text-secondary-700'}`}>
              {option.label}
              {selected ? (
                <span className="ml-1.5 font-normal text-secondary-500">: {selected}</span>
              ) : missing ? (
                <span className="ml-1.5 font-normal">— please choose</span>
              ) : null}
            </p>
            <div className="flex flex-wrap gap-2">
              {option.values.map((value) => {
                const active = selected === value;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onChange({ ...selection, [option.key]: value })}
                    className={`min-w-[44px] rounded-xl border-2 px-3 font-semibold transition-colors ${
                      compact ? 'py-1.5 text-xs' : 'py-2 text-sm'
                    } ${
                      active
                        ? 'border-primary-600 bg-primary-50 text-primary-700'
                        : missing
                          ? 'border-red-200 bg-white text-secondary-700 hover:border-primary-300'
                          : 'border-secondary-200 bg-white text-secondary-700 hover:border-primary-300'
                    }`}
                  >
                    {value}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default VariantSelector;
