import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { BellIcon, CheckIcon, TrashIcon } from '@heroicons/react/24/outline';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import { useNotificationFeed, useNotificationActions } from '../../hooks/useNotifications';
import { useOrderAlerts } from '../../hooks/useOrderAlerts';
import { formatCurrency } from '../../utils/helpers';
import { Skeleton } from '../ui/Skeleton';
import {
  isNotifySupported,
  getPermission,
  requestPermission,
  primeNotifications,
} from '../../utils/browserNotify';

const NotificationBell = () => {
  const [open, setOpen] = useState(false);
  const [permission, setPermission] = useState(() => getPermission());
  const containerRef = useRef(null);
  const navigate = useNavigate();

  const { notifications, unreadCount, isLoading } = useNotificationFeed();
  const { markAsRead, markAllAsRead, clearAll } = useNotificationActions();

  // Mounted here (once, in the dashboard shell) so an owner gets exactly one
  // browser alert per order no matter which page they are on.
  useOrderAlerts();

  // Clicking a notification focuses this tab; the worker tells us where to go.
  useEffect(() => {
    if (!('serviceWorker' in navigator)) {
      return undefined;
    }

    const handleMessage = (event) => {
      if (event.data?.type === 'NOTIFICATION_CLICK' && event.data.link) {
        navigate(event.data.link);
      }
    };

    navigator.serviceWorker.addEventListener('message', handleMessage);
    return () => navigator.serviceWorker.removeEventListener('message', handleMessage);
  }, [navigate]);

  // Close on outside click / Escape.
  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const handleClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const handleEnable = async () => {
    const result = await requestPermission();
    setPermission(result);

    if (result === 'granted') {
      primeNotifications();
      toast.success('Alerts enabled for this device');
    } else if (result === 'denied') {
      toast.error('Alerts blocked. Enable them in your browser site settings.');
    }
  };

  const handleOpen = (notification) => {
    if (!notification.read) {
      markAsRead.mutate(notification._id);
    }
    setOpen(false);
    if (notification.link) {
      navigate(notification.link);
    }
  };

  const showEnablePrompt = isNotifySupported() && permission === 'default';

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        className="relative p-2.5 text-secondary-500 hover:text-secondary-900 hover:bg-secondary-100 rounded-xl transition-colors"
      >
        <BellIcon className="h-6 w-6" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-sm">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <>
            {/* Backdrop for mobile, where the panel spans the viewport. */}
            <div
              className="fixed inset-0 z-40 sm:hidden"
              onClick={() => setOpen(false)}
            />
            {/* Fixed, not absolute: the dashboard header sits inside an
                overflow-hidden column that would clip an absolute panel. */}
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.15 }}
              className="fixed right-2 sm:right-4 lg:right-8 top-16 z-50 w-[calc(100vw-1rem)] sm:w-96 max-h-[70vh] flex flex-col bg-white rounded-2xl shadow-2xl border border-secondary-200 overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-secondary-200 shrink-0">
                <h3 className="text-sm font-bold text-secondary-900">
                  Notifications
                  {unreadCount > 0 && (
                    <span className="ml-2 text-xs font-semibold text-rose-500">
                      {unreadCount} new
                    </span>
                  )}
                </h3>
                <div className="flex items-center gap-1">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => markAllAsRead.mutate()}
                      title="Mark all as read"
                      className="p-1.5 text-secondary-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                    >
                      <CheckIcon className="h-4 w-4" />
                    </button>
                  )}
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      onClick={() => clearAll.mutate()}
                      title="Clear all"
                      className="p-1.5 text-secondary-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {showEnablePrompt && (
                <div className="px-4 py-3 bg-primary-50 border-b border-primary-100 shrink-0">
                  <p className="text-xs text-secondary-600 mb-2">
                    Get a pop-up alert on this device the moment an order or booking comes in.
                  </p>
                  <button
                    type="button"
                    onClick={handleEnable}
                    className="w-full px-3 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold rounded-lg transition-colors"
                  >
                    Enable alerts
                  </button>
                </div>
              )}

              <div className="flex-1 overflow-y-auto">
                {isLoading ? (
                  <div role="status" aria-busy="true">
                    <span className="sr-only">Loading notifications</span>
                    <div aria-hidden="true" className="divide-y divide-secondary-100">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="px-4 py-3 space-y-1.5">
                          <Skeleton className="h-3.5 w-3/5" />
                          <Skeleton className="h-2.5 w-full" />
                          <Skeleton className="h-2.5 w-4/5" />
                          <Skeleton className="h-2 w-16" />
                        </div>
                      ))}
                    </div>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="text-center py-10 px-4">
                    <BellIcon className="mx-auto h-10 w-10 text-secondary-300" />
                    <p className="mt-2 text-sm font-medium text-secondary-900">
                      No notifications
                    </p>
                    <p className="mt-1 text-xs text-secondary-500">
                      New orders and bookings will show up here.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-secondary-100">
                    {notifications.map((notification) => (
                      <li key={notification._id}>
                        <button
                          type="button"
                          onClick={() => handleOpen(notification)}
                          className={`w-full text-left px-4 py-3 hover:bg-secondary-50 transition-colors ${
                            notification.read ? '' : 'bg-primary-50/60'
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-secondary-900 truncate">
                                {notification.title}
                              </p>
                              <p className="mt-0.5 text-xs text-secondary-600 line-clamp-2">
                                {notification.message}
                              </p>
                              <div className="mt-1 flex items-center gap-2 text-[11px] text-secondary-400">
                                <span>
                                  {formatDistanceToNow(new Date(notification.createdAt), {
                                    addSuffix: true,
                                  })}
                                </span>
                                {typeof notification.data?.amount === 'number' && (
                                  <span className="font-semibold text-secondary-600">
                                    {formatCurrency(notification.data.amount)}
                                  </span>
                                )}
                              </div>
                            </div>
                            {!notification.read && (
                              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary-600" />
                            )}
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="px-4 py-2 border-t border-secondary-200 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    navigate('/dashboard/notifications');
                  }}
                  className="w-full text-center text-xs font-semibold text-primary-600 hover:text-primary-800 py-1"
                >
                  View all notifications
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NotificationBell;
