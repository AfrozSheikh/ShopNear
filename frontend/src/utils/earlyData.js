/**
 * Responses fetched by the inline script in index.html before the app loaded.
 * Each is handed out once: later requests (a retry, a new location) go to the
 * API as usual.
 */
export const takeEarlyHomeShops = () => {
  const promise = window.__buyntraHomeShops;
  window.__buyntraHomeShops = undefined;
  return promise || null;
};
