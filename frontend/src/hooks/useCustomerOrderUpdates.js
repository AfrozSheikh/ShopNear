import { useEffect, useRef } from 'react';
import { useNotificationFeed } from './useNotifications';

/**
 * Calls `onUpdate` when a new order notification arrives in the polled feed —
 * the shop accepted, changed the status or set the delivery time. Pass an
 * `orderId` to react only to that order. Shares the bell's query, so it adds
 * no network traffic; the app has no push transport, and this poll is it.
 */
export function useCustomerOrderUpdates(onUpdate, orderId = null) {
  const { notifications, isSuccess } = useNotificationFeed();
  const callbackRef = useRef(onUpdate);
  const seenIdsRef = useRef(null);

  useEffect(() => {
    callbackRef.current = onUpdate;
  }, [onUpdate]);

  useEffect(() => {
    seenIdsRef.current = null;
  }, [orderId]);

  useEffect(() => {
    if (!isSuccess) return;

    const relevant = notifications.filter((notification) =>
      notification.category === 'order'
      && notification.data?.orderId
      && (!orderId || String(notification.data.orderId) === String(orderId))
    );

    // The first observation is the baseline, not an update.
    if (seenIdsRef.current === null) {
      seenIdsRef.current = new Set(relevant.map((notification) => notification._id));
      return;
    }

    const fresh = relevant.filter((notification) => !seenIdsRef.current.has(notification._id));
    if (!fresh.length) return;

    fresh.forEach((notification) => seenIdsRef.current.add(notification._id));
    callbackRef.current?.(fresh);
  }, [notifications, isSuccess, orderId]);
}

export default useCustomerOrderUpdates;
