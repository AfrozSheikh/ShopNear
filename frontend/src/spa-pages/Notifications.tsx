// @ts-nocheck
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { formatDistanceToNow } from 'date-fns';
import {
  BellIcon,
  ShoppingBagIcon,
  BuildingStorefrontIcon,
  CurrencyRupeeIcon,
  CheckCircleIcon,
  XCircleIcon,
  TruckIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

function Notifications() {
  const [filter, setFilter] = useState('all');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['notifications', filter],
    queryFn: async () => {
      const response = await api.get(`/notifications?type=${filter}`);
      return response.data;
    },
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId) => {
      const response = await api.patch(`/notifications/${notificationId}/read`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post('/notifications/mark-all-read');
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('All notifications marked as read');
    },
  });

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
        return <TruckIcon className="h-5 w-5 text-primary-500" />;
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
        return 'bg-green-50 border-green-200';
      case 'payment_failed':
      case 'shop_rejected':
      case 'order_cancelled':
        return 'bg-red-50 border-red-200';
      case 'order_out_for_delivery':
        return 'bg-primary-50 border-primary-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const unreadCount = data?.notifications?.filter(n => !n.read).length || 0;

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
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
            {unreadCount > 0 && (
              <button
                onClick={() => markAllAsReadMutation.mutate()}
                className="text-sm text-primary-600 hover:text-primary-800"
              >
                Mark all as read
              </button>
            )}
          </div>

          {/* Filters */}
          <div className="mt-4 flex space-x-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1 text-sm font-medium rounded-md ${
                filter === 'all'
                  ? 'bg-primary-100 text-primary-800'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('order')}
              className={`px-3 py-1 text-sm font-medium rounded-md ${
                filter === 'order'
                  ? 'bg-primary-100 text-primary-800'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Orders
            </button>
            <button
              onClick={() => setFilter('payment')}
              className={`px-3 py-1 text-sm font-medium rounded-md ${
                filter === 'payment'
                  ? 'bg-primary-100 text-primary-800'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Payments
            </button>
            <button
              onClick={() => setFilter('shop')}
              className={`px-3 py-1 text-sm font-medium rounded-md ${
                filter === 'shop'
                  ? 'bg-primary-100 text-primary-800'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Shop
            </button>
          </div>
        </div>

        {/* Notifications List */}
        <div className="divide-y divide-gray-200">
          {data?.notifications?.length === 0 ? (
            <div className="text-center py-12">
              <BellIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No notifications</h3>
              <p className="mt-1 text-sm text-gray-500">
                You're all caught up! Check back later for updates.
              </p>
            </div>
          ) : (
            data?.notifications?.map((notification) => (
              <div
                key={notification._id}
                className={`px-6 py-4 ${!notification.read ? 'bg-primary-50' : ''} hover:bg-gray-50 transition-colors duration-150`}
                onClick={() => !notification.read && markAsReadMutation.mutate(notification._id)}
              >
                <div className="flex items-start space-x-3">
                  <div className={`flex-shrink-0 p-2 rounded-lg ${getNotificationColor(notification.type)}`}>
                    {getNotificationIcon(notification.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-900">
                        {notification.title}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                      </p>
                    </div>
                    <p className="mt-1 text-sm text-gray-600">
                      {notification.message}
                    </p>
                    {notification.data && (
                      <div className="mt-2 text-xs text-gray-500">
                        {notification.data.orderNumber && (
                          <span>Order: {notification.data.orderNumber}</span>
                        )}
                        {notification.data.amount && (
                          <span className="ml-3">Amount: ₹{notification.data.amount}</span>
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

