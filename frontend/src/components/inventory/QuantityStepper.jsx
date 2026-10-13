import React from 'react';
import { MinusIcon, PlusIcon } from '@heroicons/react/24/outline';

/**
 * Number input flanked by large − / + buttons, so a count can be nudged with
 * a thumb on a phone without opening the keyboard, or typed directly.
 * The value stays a string, like the form state it feeds.
 */
const QuantityStepper = ({
  value,
  onChange,
  min = 0,
  disabled = false,
  invalid = false,
  label = 'Quantity',
}) => {
  const current = Number(value) || 0;
  const step = (delta) => onChange(String(Math.max(min, current + delta)));
  const buttonClass =
    'flex h-12 w-12 shrink-0 items-center justify-center text-secondary-600 transition-colors hover:bg-secondary-100 active:bg-secondary-200 disabled:cursor-not-allowed disabled:text-secondary-300 disabled:hover:bg-transparent';

  return (
    <div
      className={`flex items-stretch overflow-hidden rounded-xl border bg-white ${
        invalid ? 'border-red-500' : 'border-secondary-300'
      } ${disabled ? 'bg-secondary-100' : 'focus-within:ring-2 focus-within:ring-primary-500'}`}
    >
      <button
        type="button"
        onClick={() => step(-1)}
        disabled={disabled || current <= min}
        aria-label={`Decrease ${label.toLowerCase()}`}
        className={`${buttonClass} border-r border-secondary-200`}
      >
        <MinusIcon className="h-5 w-5" />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={(event) => event.target.select()}
        disabled={disabled}
        aria-label={label}
        className="w-full min-w-0 border-0 bg-transparent text-center text-lg font-semibold text-secondary-900 focus:outline-none focus:ring-0 disabled:cursor-not-allowed disabled:text-secondary-500 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <button
        type="button"
        onClick={() => step(1)}
        disabled={disabled}
        aria-label={`Increase ${label.toLowerCase()}`}
        className={`${buttonClass} border-l border-secondary-200`}
      >
        <PlusIcon className="h-5 w-5" />
      </button>
    </div>
  );
};

export default QuantityStepper;
