import { useEffect, useRef } from 'react';
import { useNotificationFeed } from './useNotifications';
import { showNotification, getPermission, primeNotifications } from '../utils/browserNotify';

/**
 * Raises a browser notification when a new order notification appears in the
 * polled feed. Mounted once (via NotificationBell in ShopLayout) so an owner
 * gets exactly one alert per order regardless of which page they are on.
 */
export function useOrderAlerts() {
  const { notifications } = useNotificationFeed();
  // null means "we have not seen a baseline yet" — used to avoid alerting for
  // the backlog that already existed when the dashboard was opened.
  const seenIdsRef = useRef(null);

  useEffect(() => {
    primeNotifications();
  }, []);

  useEffect(() => {
    if (!notifications.length) {
      // Establish an empty baseline so the first real arrival still alerts.
      if (seenIdsRef.current === null) {
        seenIdsRef.current = new Set();
      }
      return;
    }

    // First load: record what already exists, alert for none of it.
    if (seenIdsRef.current === null) {
      seenIdsRef.current = new Set(notifications.map((n) => n._id));
      return;
    }

    const fresh = notifications.filter((n) => !seenIdsRef.current.has(n._id));

    if (!fresh.length) {
      return;
    }

    fresh.forEach((n) => seenIdsRef.current.add(n._id));

    if (getPermission() !== 'granted') {
      return;
    }

    // Oldest first, so the newest ends up on top of the notification stack.
    [...fresh].reverse().forEach((n) => {
      showNotification(n.title, {
        body: n.message,
        link: n.link,
        tag: n.data?.orderId ? `order-${n.data.orderId}` : n._id,
      });
    });
  }, [notifications]);
}

export default useOrderAlerts;
