/* Buyntra service worker.
 *
 * Exists only so notifications can be shown on Android, where the plain
 * Notification constructor is not allowed, and so clicking one opens the right
 * page. It does NOT listen for push events — notifications are raised by the
 * page itself, so no keys or subscriptions are involved.
 */

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const link = event.notification.data?.link || '/dashboard';

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        // Prefer focusing a tab that is already open on this origin.
        for (const client of clientList) {
          if ('focus' in client) {
            client.postMessage({ type: 'NOTIFICATION_CLICK', link });
            return client.focus();
          }
        }

        if (self.clients.openWindow) {
          return self.clients.openWindow(link);
        }

        return undefined;
      })
  );
});
