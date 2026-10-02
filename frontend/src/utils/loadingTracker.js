import { useSyncExternalStore } from 'react';

/**
 * Counts work the user is waiting on, so the top progress bar knows when to
 * show. Three things register here:
 *
 * - RouteFallback, while a lazily loaded page's code downloads
 * - SkeletonScreen, while a page shows its loading skeleton
 * - user actions sent through axios (POST/PUT/PATCH/DELETE)
 *
 * Plain GETs are deliberately left out: notifications, order status and
 * appointments poll in the background, and a bar flashing every few seconds
 * for those would teach people to ignore it. A GET a page is waiting on is
 * already covered by that page's skeleton.
 */

let pending = 0;
const listeners = new Set();

const emit = () => listeners.forEach((listener) => listener());

export const startLoading = () => {
  pending += 1;
  if (pending === 1) emit();

  let done = false;
  return () => {
    if (done) return;
    done = true;
    pending = Math.max(0, pending - 1);
    if (pending === 0) emit();
  };
};

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const getSnapshot = () => pending > 0;

export const useIsGlobalLoading = () => useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

const TRACKED_METHODS = new Set(['post', 'put', 'patch', 'delete']);

/**
 * Hooks an axios instance into the tracker. Pass `skipGlobalLoader: true` in a
 * request's config to keep a background write off the bar.
 */
export const trackAxiosInstance = (instance) => {
  instance.interceptors.request.use((config) => {
    const method = (config.method || 'get').toLowerCase();
    if (TRACKED_METHODS.has(method) && !config.skipGlobalLoader && !config.__stopLoading) {
      config.__stopLoading = startLoading();
    }
    return config;
  });

  instance.interceptors.response.use(
    (response) => {
      response.config?.__stopLoading?.();
      return response;
    },
    (error) => {
      error.config?.__stopLoading?.();
      return Promise.reject(error);
    }
  );
};
