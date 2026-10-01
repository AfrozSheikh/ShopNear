import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNotificationFeed } from './useNotifications';

/**
 * Calls `onNewOrder` when a new order notification for this shop shows up in
 * the polled feed, so an already-open orders page refreshes itself without the
 * user reloading.
 *
 * Shares the same query as the bell, so enabling this on a page costs no extra
 * network traffic.
 */
export function useLiveOrderEvents(shopId, onNewOrder) {
  const queryClient = useQueryClient();
  const { notifications, isSuccess } = useNotificationFeed();
  const callbackRef = useRef(onNewOrder);
  const seenIdsRef = useRef(null);

  // Keep the latest callback without re-running the effect each render.
  useEffect(() => {
    callbackRef.current = onNewOrder;
  }, [onNewOrder]);

  // Reset the baseline when switching between shops.
  useEffect(() => {
    seenIdsRef.current = null;
  }, [shopId]);

  useEffect(() => {
    // The empty list shown while the first request is loading is not a
    // baseline: treating it as one made every existing notification look new.
    if (!isSuccess) return;

    const relevant = shopId
      ? notifications.filter((n) => String(n.data?.shopId) === String(shopId))
      : notifications;

    // First observation is the baseline, not an event.
    if (seenIdsRef.current === null) {
      seenIdsRef.current = new Set(relevant.map((n) => n._id));
      return;
    }

    const fresh = relevant.filter((n) => !seenIdsRef.current.has(n._id));

    if (!fresh.length) {
      return;
    }

    fresh.forEach((n) => seenIdsRef.current.add(n._id));

    queryClient.invalidateQueries({ queryKey: ['shop-pending-summary'] });
    callbackRef.current?.(fresh);
  }, [notifications, isSuccess, shopId, queryClient]);
}

export default useLiveOrderEvents;
