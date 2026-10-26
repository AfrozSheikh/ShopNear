import { ClockIcon, NoSymbolIcon } from '@heroicons/react/24/outline';

/**
 * Shown while a shop is closed. Food and service shops can't take orders then
 * (red); any other shop takes pre-orders (amber). `orderingStatus` comes from
 * the API, so this is the same rule the server enforces. Renders nothing when
 * the shop is open.
 */
export default function ShopOrderingBanner({ orderingStatus, className = '' }) {
  if (!orderingStatus || orderingStatus.isOpen || !orderingStatus.message) return null;

  const blocked = !orderingStatus.acceptingOrders;
  const Icon = blocked ? NoSymbolIcon : ClockIcon;

  return (
    <div
      role="status"
      className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
        blocked ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-amber-200 bg-amber-50 text-amber-900'
      } ${className}`}
    >
      <Icon className={`h-5 w-5 flex-shrink-0 ${blocked ? 'text-rose-500' : 'text-amber-500'}`} />
      <div>
        <p className="font-semibold">{blocked ? 'Not taking orders right now' : 'Shop is closed: pre-order only'}</p>
        <p className="mt-0.5">{orderingStatus.message}</p>
      </div>
    </div>
  );
}
