import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowPathIcon,
  ArrowRightOnRectangleIcon,
  BuildingStorefrontIcon,
  ChevronDownIcon,
  ClockIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
  PhoneIcon,
  TruckIcon,
  UserIcon,
} from '@heroicons/react/24/outline';
import { deliveryApi } from '../../api/delivery';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, formatRelativeTime, parseError } from '../../utils/helpers';
import { DELIVERY_OTP_STATUSES, ORDER_STATUS, ORDER_STATUS_COLORS } from '../../utils/constants';
import {
  getOrderStatusLabel,
  getPaymentMethodLabel,
  getPaymentStatusLabel,
} from '../../utils/orderLedger';
import { Skeleton, SkeletonScreen } from '../../components/ui/Skeleton';

// The backend has no push channel — the shop owner's own orders page keeps
// itself current by polling the notification feed. This board does the same so
// a change made by a shop owner shows up here without a reload.
const POLL_INTERVAL_MS = 15000;

const TABS = [
  { id: 'open', label: 'Needs action' },
  { id: ORDER_STATUS.REQUESTED, label: 'Awaiting shop' },
  { id: ORDER_STATUS.PREPARING, label: 'Preparing' },
  { id: ORDER_STATUS.OUT_FOR_DELIVERY, label: 'Out for delivery' },
  { id: ORDER_STATUS.READY_FOR_PICKUP, label: 'Ready for pickup' },
  { id: ORDER_STATUS.COMPLETED, label: 'Completed' },
  { id: 'all', label: 'All orders' },
];

const TRANSITION_LABEL = {
  [ORDER_STATUS.PREPARING]: 'Mark preparing',
  [ORDER_STATUS.READY_FOR_PICKUP]: 'Mark ready for pickup',
  [ORDER_STATUS.OUT_FOR_DELIVERY]: 'Mark out for delivery',
  [ORDER_STATUS.COMPLETED]: 'Mark delivered',
};

const TRANSITION_TONE = {
  [ORDER_STATUS.PREPARING]: 'bg-orange-600 hover:bg-orange-700',
  [ORDER_STATUS.READY_FOR_PICKUP]: 'bg-teal-600 hover:bg-teal-700',
  [ORDER_STATUS.OUT_FOR_DELIVERY]: 'bg-indigo-600 hover:bg-indigo-700',
  [ORDER_STATUS.COMPLETED]: 'bg-emerald-600 hover:bg-emerald-700',
};

const StatTile = ({ label, value, tone = 'text-secondary-900' }) => (
  <div className="rounded-2xl border border-secondary-200 bg-white px-4 py-3">
    <div className="text-xs font-semibold uppercase tracking-wide text-secondary-500">{label}</div>
    <div className={`mt-1 text-2xl font-extrabold ${tone}`}>{value}</div>
  </div>
);

const StatTilesSkeleton = () => (
  <div aria-hidden="true" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
    {[1, 2, 3, 4, 5, 6].map((i) => (
      <div key={i} className="rounded-2xl border border-secondary-200 bg-white px-4 py-3">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="mt-2 h-7 w-12" />
      </div>
    ))}
  </div>
);

const OrderCardSkeleton = () => (
  <div aria-hidden="true" className="rounded-2xl border border-secondary-200 bg-white overflow-hidden">
    <div className="p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton rounded="rounded-full" className="h-5 w-20" />
            <Skeleton rounded="rounded-full" className="h-5 w-16" />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3.5 w-20" />
          </div>
        </div>
        <div className="shrink-0 space-y-1.5 text-right">
          <Skeleton className="ml-auto h-5 w-16" />
          <Skeleton className="ml-auto h-3 w-20" />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Skeleton rounded="rounded-xl" className="h-9 w-36" />
        <Skeleton className="ml-auto h-4 w-20" />
      </div>
    </div>
  </div>
);

const formatAddress = (address) => {
  if (!address) return '';
  if (address.fullAddress) return address.fullAddress;
  return [address.street, address.city, address.state, address.pincode].filter(Boolean).join(', ');
};

const OrderCard = ({ order, onAdvance, busy }) => {
  const [expanded, setExpanded] = useState(false);

  const deliveryAddress = formatAddress(order.deliveryDetails?.address);
  const contact = order.deliveryDetails?.contactNumber || order.customer?.phone;
  const transitions = order.allowedTransitions || [];
  // Delivery orders with an OTP are completed on their public delivery page,
  // so that page stands in for the "Delivered" button while the OTP is pending.
  const otpPending =
    Boolean(order.deliveryToken) &&
    !order.deliveryVerification?.verified &&
    DELIVERY_OTP_STATUSES.includes(order.status);

  return (
    <div className="rounded-2xl border border-secondary-200 bg-white overflow-hidden">
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-secondary-900">{order.orderNumber}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                  ORDER_STATUS_COLORS[order.status] || 'bg-secondary-100 text-secondary-700'
                }`}
              >
                {getOrderStatusLabel(order.status)}
              </span>
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-secondary-100 text-secondary-600">
                {order.fulfillmentType === 'pickup' ? 'Pickup' : 'Delivery'}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-secondary-600">
              <span className="inline-flex items-center gap-1.5">
                <BuildingStorefrontIcon className="h-4 w-4 text-secondary-400" />
                {order.shop?.name || 'Unknown shop'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <UserIcon className="h-4 w-4 text-secondary-400" />
                {order.customer?.fullName || 'Unknown customer'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ClockIcon className="h-4 w-4 text-secondary-400" />
                {formatRelativeTime(order.createdAt)}
              </span>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-lg font-extrabold text-secondary-900">
              {formatCurrency(order.totalAmount)}
            </div>
            <div className="text-xs text-secondary-500">
              {getPaymentMethodLabel(order.paymentMethod)} · {getPaymentStatusLabel(order.paymentStatus)}
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {transitions.map((next) => (
            <button
              key={next}
              type="button"
              disabled={busy}
              onClick={() => onAdvance(order, next)}
              className={`px-3.5 py-2 rounded-xl text-sm font-semibold text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                TRANSITION_TONE[next] || 'bg-primary-600 hover:bg-primary-700'
              }`}
            >
              {TRANSITION_LABEL[next] || next}
            </button>
          ))}

          {otpPending && (
            <a
              href={`/delivery/${order.deliveryToken}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl text-sm font-semibold text-primary-700 bg-primary-50 border border-primary-200 hover:bg-primary-100 transition-colors"
            >
              Enter delivery OTP ↗
            </a>
          )}

          {!transitions.length && !otpPending && (
            <span className="text-sm text-secondary-500">
              {order.status === ORDER_STATUS.REQUESTED
                ? 'Waiting for the shop to accept or reject this order.'
                : 'No delivery action available at this stage.'}
            </span>
          )}

          <button
            type="button"
            onClick={() => setExpanded((open) => !open)}
            className="ml-auto inline-flex items-center gap-1 text-sm font-semibold text-primary-600 hover:text-primary-700"
          >
            {expanded ? 'Hide details' : 'Details'}
            <ChevronDownIcon className={`h-4 w-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-secondary-200 bg-secondary-50/60 p-4 sm:p-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="text-xs font-bold uppercase tracking-wide text-secondary-500 mb-1.5">
                Customer
              </div>
              <div className="text-sm text-secondary-800">{order.customer?.fullName || '—'}</div>
              {order.customer?.email && (
                <div className="text-sm text-secondary-600">{order.customer.email}</div>
              )}
              {contact && (
                <a
                  href={`tel:${contact}`}
                  className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-600"
                >
                  <PhoneIcon className="h-4 w-4" />
                  {contact}
                </a>
              )}
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wide text-secondary-500 mb-1.5">
                Shop
              </div>
              <div className="text-sm text-secondary-800">{order.shop?.name || '—'}</div>
              {order.shop?.contactNumber && (
                <a
                  href={`tel:${order.shop.contactNumber}`}
                  className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-600"
                >
                  <PhoneIcon className="h-4 w-4" />
                  {order.shop.contactNumber}
                </a>
              )}
              {formatAddress(order.shop?.address) && (
                <div className="mt-1 text-sm text-secondary-600">
                  {formatAddress(order.shop.address)}
                </div>
              )}
            </div>
          </div>

          {deliveryAddress && (
            <div>
              <div className="text-xs font-bold uppercase tracking-wide text-secondary-500 mb-1.5">
                Deliver to
              </div>
              <div className="flex items-start gap-1.5 text-sm text-secondary-700">
                <MapPinIcon className="h-4 w-4 mt-0.5 text-secondary-400 shrink-0" />
                <span>{deliveryAddress}</span>
              </div>
              {order.deliveryDetails?.instructions && (
                <div className="mt-1.5 text-sm italic text-secondary-600">
                  “{order.deliveryDetails.instructions}”
                </div>
              )}
            </div>
          )}

          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-secondary-500 mb-1.5">
              Items
            </div>
            <div className="rounded-xl border border-secondary-200 bg-white divide-y divide-secondary-100">
              {(order.items || []).map((item, index) => (
                <div key={item._id || index} className="flex items-center justify-between px-3 py-2 text-sm">
                  <span className="text-secondary-800">
                    {item.name}
                    {item.unit ? <span className="text-secondary-500"> ({item.unit})</span> : null}
                    <span className="text-secondary-500"> × {item.quantity}</span>
                  </span>
                  <span className="font-semibold text-secondary-900">
                    {formatCurrency(item.totalPrice)}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between px-3 py-2 text-sm font-bold">
                <span className="text-secondary-700">Total</span>
                <span className="text-secondary-900">{formatCurrency(order.totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const DeliveryDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState(null);
  const [activeTab, setActiveTab] = useState('open');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  // Guards against a poll that resolves after the operator has already moved
  // on, which would otherwise overwrite the newer list with stale rows.
  const requestIdRef = useRef(0);

  const params = useMemo(() => {
    const next = { page: 1, limit: 100 };
    if (activeTab !== 'all') next.status = activeTab;
    if (search) next.search = search;
    return next;
  }, [activeTab, search]);

  const load = useCallback(
    async ({ silent = false } = {}) => {
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;

      if (silent) setRefreshing(true);
      else setLoading(true);

      try {
        const [ordersRes, statsRes] = await Promise.all([
          deliveryApi.getOrders(params),
          deliveryApi.getStats(),
        ]);

        if (requestIdRef.current !== requestId) return;

        setOrders(ordersRes.data.orders || []);
        setStats(statsRes.data.stats || null);
        setLastSyncedAt(new Date());
      } catch (error) {
        if (requestIdRef.current !== requestId) return;
        // A failed background poll should not throw a toast over the operator's
        // screen every 15 seconds; only an explicit load reports.
        if (!silent) toast.error(parseError(error) || 'Failed to load orders');
      } finally {
        if (requestIdRef.current === requestId) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [params]
  );

  useEffect(() => {
    load();
  }, [load]);

  // Picks up status changes made by shop owners while this page is open.
  useEffect(() => {
    const timer = setInterval(() => load({ silent: true }), POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [load]);

  // Debounce so a search does not fire a request per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const handleAdvance = async (order, nextStatus) => {
    setBusyOrderId(order._id);
    try {
      const response = await deliveryApi.updateStatus(order._id, nextStatus);
      const updated = response.data.order;

      // Patch the row in place so the card does not jump while the operator is
      // still looking at it; the next poll reconciles the rest.
      setOrders((current) =>
        current.map((row) => (row._id === updated._id ? { ...row, ...updated } : row))
      );
      toast.success(response.message || 'Order updated');

      deliveryApi.getStats().then((res) => setStats(res.data.stats)).catch(() => {});
    } catch (error) {
      toast.error(parseError(error) || 'Could not update this order');
      // The server refused, so this page's idea of the order is out of date.
      load({ silent: true });
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-secondary-50">
      <Helmet>
        <title>Delivery Dashboard — Buyntra</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <header className="sticky top-0 z-20 bg-white border-b border-secondary-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-primary-600 flex items-center justify-center shrink-0">
              <TruckIcon className="h-5 w-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="font-extrabold text-secondary-900 leading-tight truncate">
                Delivery Dashboard
              </div>
              <div className="text-xs text-secondary-500 truncate">
                {user?.email} · every order, every shop
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => load({ silent: true })}
              className="p-2 rounded-xl text-secondary-500 hover:text-primary-600 hover:bg-primary-50 transition-colors"
              title={lastSyncedAt ? `Last updated ${lastSyncedAt.toLocaleTimeString()}` : 'Refresh'}
            >
              <ArrowPathIcon className={`h-5 w-5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold text-secondary-600 hover:text-red-600 hover:bg-red-50 transition-colors"
            >
              <ArrowRightOnRectangleIcon className="h-5 w-5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {!stats && loading && <StatTilesSkeleton />}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <StatTile label="Open" value={stats.open} tone="text-primary-700" />
            <StatTile label="Awaiting shop" value={stats.awaitingShop} tone="text-amber-600" />
            <StatTile label="Preparing" value={stats.preparing} tone="text-orange-600" />
            <StatTile label="Out for delivery" value={stats.outForDelivery} tone="text-indigo-600" />
            <StatTile label="Today's orders" value={stats.todayOrders} />
            <StatTile label="Today's value" value={formatCurrency(stats.todayValue)} />
          </div>
        )}

        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-secondary-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by order number, customer, phone or shop"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-secondary-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-secondary-600 border border-secondary-200 hover:border-primary-300 hover:text-primary-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <SkeletonScreen label="Loading orders" className="space-y-3">
            {[1, 2, 3, 4].map((i) => <OrderCardSkeleton key={i} />)}
          </SkeletonScreen>
        ) : orders.length === 0 ? (
          <div className="py-20 text-center">
            <TruckIcon className="h-12 w-12 mx-auto text-secondary-300" />
            <p className="mt-3 font-semibold text-secondary-700">No orders here</p>
            <p className="text-sm text-secondary-500">
              {search ? 'Nothing matched that search.' : 'Nothing needs attention in this view.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <OrderCard
                key={order._id}
                order={order}
                busy={busyOrderId === order._id}
                onAdvance={handleAdvance}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default DeliveryDashboard;
