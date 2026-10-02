// @ts-nocheck
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import {
  BellIcon,
  ShoppingBagIcon,
  BuildingStorefrontIcon,
  CurrencyRupeeIcon,
  XCircleIcon,
  TruckIcon,
  CalendarDaysIcon,
} from '@heroicons/react/24/outline';
import { useNotifications } from '../hooks/useNotifications';
import { formatCurrency } from '../utils/helpers';
import { Skeleton, SkeletonScreen } from '../components/ui/Skeleton';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'order', label: 'Orders' },
  { id: 'payment', label: 'Payments' },
  { id: 'shop', label: 'Shop' },
  { id: 'appointment', label: 'Bookings' },
];

function Notifications() {
  const [filter, setFilter] = useState('all');
  const navigate = useNavigate();

  const {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    markAllAsRead,
    clearAll,
  } = useNotifications(filter);

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'order_placed':
      case 'order_confirmed':
      case 'order_delivered':
        return <ShoppingBagIcon className="h-5 w-5 text-primary-500" />;
      case 'payment_success':
        return <CurrencyRupeeIcon className="h-5 w-5 text-green-500" />;
      case 'payment_failed':
        return <CurrencyRupeeIcon className="h-5 w-5 text-red-500" />;
      case 'shop_verified':
        return <BuildingStorefrontIcon className="h-5 w-5 text-green-500" />;
      case 'shop_rejected':
        return <BuildingStorefrontIcon className="h-5 w-5 text-red-500" />;
      case 'order_cancelled':
        return <XCircleIcon className="h-5 w-5 text-red-500" />;
      case 'order_out_for_delivery':
      case 'order_estimate_updated':
      case 'order_status_updated':
        return <TruckIcon className="h-5 w-5 text-primary-500" />;
      case 'appointment_booked':
      case 'appointment_confirmed':
      case 'appointment_completed':
        return <CalendarDaysIcon className="h-5 w-5 text-primary-500" />;
      case 'appointment_cancelled':
        return <CalendarDaysIcon className="h-5 w-5 text-red-500" />;
      default:
        return <BellIcon className="h-5 w-5 text-gray-500" />;
    }
  };

  const getNotificationColor = (type) => {
    switch (type) {
      case 'order_placed':
      case 'order_confirmed':
      case 'payment_success':
      case 'shop_verified':
      case 'order_delivered':
      case 'appointment_booked':
      case 'appointment_confirmed':
      case 'appointment_completed':
        return 'bg-green-50 border-green-200';
      case 'payment_failed':
      case 'shop_rejected':
      case 'order_cancelled':
      case 'appointment_cancelled':
        return 'bg-red-50 border-red-200';
      case 'order_out_for_delivery':
      case 'order_estimate_updated':
      case 'order_status_updated':
        return 'bg-primary-50 border-primary-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  const handleOpen = (notification) => {
    if (!notification.read) {
      markAsRead.mutate(notification._id);
    }
    if (notification.link) {
      navigate(notification.link);
    }
  };

  if (isLoading) {
    return (
      <SkeletonScreen label="Loading notifications" className="max-w-4xl mx-auto">
        <div className="bg-white shadow rounded-lg">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <BellIcon className="h-6 w-6 text-gray-400 mr-2" />
                <h1 className="text-2xl font-semibold text-gray-900">Notifications</h1>
              </div>
              <Skeleton className="h-4 w-24" />
            </div>
            <div className="mt-4 flex space-x-2">
              {FILTERS.map((tab) => (
                <Skeleton key={tab.id} className="h-7 w-16" />
              ))}
            </div>
          </div>
          <div className="divide-y divide-gray-200">
            {[1, 2, 3, 4, 5, 6].map((row) => (
              <div key={row} className="px-6 py-4">
                <div className="flex items-start space-x-3">
                  <Skeleton rounded="rounded-lg" className="h-9 w-9 flex-shrink-0" />
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center justify-between gap-4">
                      <Skeleton className="h-3.5 w-2/5" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                    <Skeleton className="h-3.5 w-4/5" />
                    <Skeleton className="h-3 w-1/4" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </SkeletonScreen>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white shadow rounded-lg">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <BellIcon className="h-6 w-6 text-gray-400 mr-2" />
              <h1 className="text-2xl font-semibold text-gray-900">Notifications</h1>
              {unreadCount > 0 && (
                <span className="ml-3 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
                  {unreadCount} unread
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              {unreadCount > 0 && (
                <button
                  onClick={() => markAllAsRead.mutate()}
                  className="text-sm text-primary-600 hover:text-primary-800"
                >
                  Mark all as read
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  onClick={() => clearAll.mutate()}
                  className="text-sm text-rose-600 hover:text-rose-800"
                >
                  Clear all
                </button>
              )}
            </div>
          </div>

          {/* Filters */}
          <div className="mt-4 flex space-x-2">
            {FILTERS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1 text-sm font-medium rounded-md ${
                  filter === tab.id
                    ? 'bg-primary-100 text-primary-800'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Notifications List */}
        <div className="divide-y divide-gray-200">
          {notifications.length === 0 ? (
            <div className="text-center py-8 sm:py-12">
              <BellIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No notifications</h3>
              <p className="mt-1 text-sm text-gray-500">
                You&apos;re all caught up! Check back later for updates.
              </p>
            </div>
          ) : (
            notifications.map((notification) => (
              <div
                key={notification._id}
                role="button"
                tabIndex={0}
                onClick={() => handleOpen(notification)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    handleOpen(notification);
                  }
                }}
                className={`px-6 py-4 cursor-pointer ${
                  !notification.read ? 'bg-primary-50' : ''
                } hover:bg-gray-50 transition-colors duration-150`}
              >
                <div className="flex items-start space-x-3">
                  <div
                    className={`flex-shrink-0 p-2 rounded-lg ${getNotificationColor(
                      notification.type
                    )}`}
                  >
                    {getNotificationIcon(notification.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-900">
                        {notification.title}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatDistanceToNow(new Date(notification.createdAt), {
                          addSuffix: true,
                        })}
                      </p>
                    </div>
                    <p className="mt-1 text-sm text-gray-600">{notification.message}</p>
                    {notification.data && (
                      <div className="mt-2 text-xs text-gray-500">
                        {notification.data.orderNumber && (
                          <span>Order: {notification.data.orderNumber}</span>
                        )}
                        {typeof notification.data.amount === 'number' && (
                          <span className="ml-3">
                            Amount: {formatCurrency(notification.data.amount)}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  {!notification.read && (
                    <div className="flex-shrink-0">
                      <span className="inline-block h-2 w-2 rounded-full bg-primary-600"></span>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default Notifications;

