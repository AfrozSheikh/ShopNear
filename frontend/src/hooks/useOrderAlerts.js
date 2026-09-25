import { useEffect, useRef } from 'react';
import { useNotificationFeed } from './useNotifications';
import { useAuth } from '../context/AuthContext';
import { showNotification, getPermission, primeNotifications } from '../utils/browserNotify';

// A notification that arrived this recently, is still unread and was never
// alerted is shown when the dashboard opens: it most likely came in while the
// tab was closed or reloading. Older ones stay in the bell without a popup.
const RECENT_MS = 10 * 60 * 1000;
// How many alerted ids to remember per user (the feed only holds the latest 10).
const REMEMBER_LIMIT = 200;

const storageKey = (userId) => `buyntra:alerted-notifications:${userId}`;

// Ids already raised as browser notifications, kept across reloads and shared
// by every open tab. Without this, reloading the dashboard re-raised every
// notification the owner had already swiped away.
const readAlerted = (userId) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey(userId)) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const rememberAlerted = (userId, ids) => {
  if (!ids.length) return;
  try {
    const merged = [...readAlerted(userId).filter((id) => !ids.includes(id)), ...ids];
    localStorage.setItem(storageKey(userId), JSON.stringify(merged.slice(-REMEMBER_LIMIT)));
  } catch {
    // Storage full or blocked: the in-memory set still prevents repeats this session.
  }
};

const isRecent = (notification) => {
  const created = Date.parse(notification.createdAt);
  return Number.isFinite(created) && Date.now() - created < RECENT_MS;
};

/**
 * Raises a browser notification when a new order notification appears in the
 * polled feed. Mounted once (via NotificationBell in ShopLayout) so an owner
 * gets exactly one alert per order regardless of which page they are on.
 */
export function useOrderAlerts() {
  const { notifications, isSuccess, dataUpdatedAt } = useNotificationFeed();
  const { user } = useAuth();
  const userId = user?._id;
  // Ids handled in this page session. null until the first real response, so
  // the empty list shown while loading is never mistaken for "nothing exists".
  const seenIdsRef = useRef(null);

  useEffect(() => {
    primeNotifications();
  }, []);

  // A different account starts from a fresh baseline.
  useEffect(() => {
    seenIdsRef.current = null;
  }, [userId]);

  useEffect(() => {
    if (!isSuccess || !userId) return;

    const isFirstLoad = seenIdsRef.current === null;
    if (isFirstLoad) seenIdsRef.current = new Set();

    const unseen = notifications.filter((n) => !seenIdsRef.current.has(n._id));
    if (!unseen.length) return;
    unseen.forEach((n) => seenIdsRef.current.add(n._id));

    // Re-read right before deciding, so a second tab that just alerted wins.
    const alreadyAlerted = new Set(readAlerted(userId));
    const toAlert = unseen.filter((n) => {
      if (alreadyAlerted.has(n._id)) return false;
      if (!isFirstLoad) return true;
      return !n.read && isRecent(n);
    });

    if (getPermission() !== 'granted') {
      // Nothing can be shown. Leave them unrecorded so they can still alert
      // after permission is granted and the page is reopened.
      return;
    }

    // Backlog that is too old or already read is recorded as handled, so it
    // cannot pop up on a later reload either.
    const handled = isFirstLoad
      ? unseen.filter((n) => !toAlert.includes(n)).map((n) => n._id)
      : [];
    rememberAlerted(userId, [...handled, ...toAlert.map((n) => n._id)]);

    // Oldest first, so the newest ends up on top of the notification stack.
    [...toAlert].reverse().forEach((n) => {
      showNotification(n.title, {
        body: n.message,
        link: n.link,
        tag: n.data?.orderId ? `order-${n.data.orderId}` : n._id,
      });
    });
    // dataUpdatedAt re-runs this after every poll, even when the list is equal.
  }, [notifications, isSuccess, dataUpdatedAt, userId]);
}

export default useOrderAlerts;
