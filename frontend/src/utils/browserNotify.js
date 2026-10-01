/* Browser notifications with no keys, no server push, and nothing external.
 *
 * The page itself raises the notification once polling finds a new order, so
 * no keys, no subscriptions and no third-party service are involved.
 *
 * Android Chrome forbids `new Notification()` (it throws "Illegal constructor"),
 * and only allows notifications through a ServiceWorkerRegistration. So we
 * register a tiny service worker purely to call showNotification() through it,
 * and fall back to the plain constructor on desktop browsers.
 */

export const isNotifySupported = () =>
  typeof window !== 'undefined' && 'Notification' in window;

export const getPermission = () =>
  isNotifySupported() ? Notification.permission : 'unsupported';

export async function requestPermission() {
  if (!isNotifySupported()) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

let registrationPromise = null;

// The service worker here handles clicks and mobile display only — it never
// listens for push events.
function getRegistration() {
  if (!('serviceWorker' in navigator)) {
    return Promise.resolve(null);
  }

  if (!registrationPromise) {
    registrationPromise = navigator.serviceWorker
      .register('/sw.js')
      .then(() => navigator.serviceWorker.ready)
      .catch((error) => {
        console.error('[notify] service worker registration failed:', error);
        return null;
      });
  }

  return registrationPromise;
}

// Warm up the registration early so the first alert is not delayed by it.
export function primeNotifications() {
  if (getPermission() === 'granted') {
    getRegistration();
  }
}

export async function showNotification(title, options = {}) {
  if (!isNotifySupported() || Notification.permission !== 'granted') {
    return false;
  }

  const payload = {
    body: options.body || '',
    icon: '/buyntra-logo.png',
    badge: '/buyntra-logo.png',
    tag: options.tag,
    renotify: Boolean(options.tag),
    requireInteraction: options.requireInteraction ?? true,
    data: { link: options.link },
  };

  const registration = await getRegistration();

  if (registration) {
    try {
      await registration.showNotification(title, payload);
      return true;
    } catch (error) {
      console.error('[notify] showNotification failed:', error);
    }
  }

  // Desktop fallback when no service worker is available.
  try {
    const notification = new Notification(title, payload);
    if (options.link) {
      notification.onclick = () => {
        window.focus();
        window.location.href = options.link;
        notification.close();
      };
    }
    return true;
  } catch (error) {
    console.error('[notify] Notification constructor failed:', error);
    return false;
  }
}
