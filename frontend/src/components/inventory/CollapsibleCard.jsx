import React, { useEffect, useState } from 'react';
import { ChevronDownIcon } from '@heroicons/react/24/outline';

/**
 * A card whose body folds away behind a one-line header, for the optional
 * parts of a long form. `forceOpen` (e.g. a validation error inside) opens
 * it so the problem is never hidden.
 */
const CollapsibleCard = ({
  title,
  description = '',
  badge = null,
  defaultOpen = false,
  forceOpen = false,
  children,
}) => {
  const [open, setOpen] = useState(defaultOpen);

  useEffect(() => {
    if (forceOpen) setOpen(true);
  }, [forceOpen]);

  return (
    <div className={`rounded-2xl border bg-white ${forceOpen ? 'border-red-300' : 'border-secondary-200'}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-left transition-colors hover:bg-secondary-50"
      >
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="text-sm font-semibold text-secondary-900">{title}</span>
            {badge}
          </span>
          {description && (
            <span className="mt-0.5 block text-xs text-secondary-500">{description}</span>
          )}
        </span>
        <ChevronDownIcon
          className={`h-5 w-5 shrink-0 text-secondary-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && <div className="space-y-3 border-t border-secondary-100 p-4">{children}</div>}
    </div>
  );
};

export default CollapsibleCard;
