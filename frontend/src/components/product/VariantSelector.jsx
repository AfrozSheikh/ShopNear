import React from 'react';
import { getProductOptions, isOptionValueAvailable } from '../../utils/productOptions';

/**
 * One row of choice chips per attribute the product offers. Renders nothing for
 * a product without attributes. `showErrors` highlights required attributes
 * still unanswered. On listings stocked per combination, a value that can't
 * lead to an in-stock combination with the current picks is shown struck
 * through; it stays clickable so the customer can switch the other picks.
 */
const VariantSelector = ({ product, selection = {}, onChange, showErrors = false, compact = false }) => {
  const options = getProductOptions(product);
  if (!options.length) return null;

  const toggle = (option, value) => {
    // Optional attributes can be un-picked by tapping the chosen value again.
    if (!option.required && selection[option.key] === value) {
      const next = { ...selection };
      delete next[option.key];
      onChange(next);
      return;
    }
    onChange({ ...selection, [option.key]: value });
  };

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {options.map((option) => {
        const selected = selection[option.key];
        const missing = showErrors && option.required && !selected;
        const groupId = `variant-${option.key}`;

        return (
          <div key={option.key} role="radiogroup" aria-labelledby={groupId}>
            <p id={groupId} className={`mb-2 font-semibold ${compact ? 'text-xs' : 'text-sm'} ${missing ? 'text-red-600' : 'text-secondary-700'}`}>
              {option.label}
              {!option.required && <span className="ml-1 font-normal text-secondary-400">(optional)</span>}
              {selected ? (
                <span className="ml-1.5 font-normal text-secondary-500">: {selected}</span>
              ) : missing ? (
                <span className="ml-1.5 font-normal">— please choose</span>
              ) : null}
            </p>
            <div className="flex flex-wrap gap-2">
              {option.values.map((value) => {
                const active = selected === value;
                const available = isOptionValueAvailable(product, selection, option.key, value);
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={available ? value : `${value} (out of stock)`}
                    title={available ? undefined : 'Out of stock with your current choices'}
                    onClick={() => toggle(option, value)}
                    className={`min-w-[44px] rounded-xl border-2 px-3 font-semibold transition-colors ${
                      compact ? 'py-1.5 text-xs' : 'py-2 text-sm'
                    } ${
                      active
                        ? available
                          ? 'border-primary-600 bg-primary-50 text-primary-700'
                          : 'border-red-300 bg-red-50 text-red-600 line-through'
                        : !available
                          ? 'border-dashed border-secondary-200 bg-secondary-50 text-secondary-400 line-through'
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
