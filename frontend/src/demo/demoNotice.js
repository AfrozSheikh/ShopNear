/**
 * Demo (sample) listings are shown so the app never looks empty in areas
 * Buyntra has not reached yet. They are clearly labelled, always listed after
 * real shops, products and services, and cannot be ordered or booked — trying
 * to shows DEMO_NOTICE instead.
 */
import { isDemoId, DEMO_ENABLED } from './demoData';

export const DEMO_NOTICE = {
  badge: 'Sample',
  title: 'This is a sample listing',
  message:
    "Buyntra isn't live in your area just yet, so what you're seeing here is sample data that shows how things will work. We're growing neighbourhood by neighbourhood — and we'll be there soon!",
  signOff: 'Stay in touch, come back soon, and happy shopping!',
};

/** True for a demo shop, product or service (or its id). */
export const isDemoItem = (item) => {
  if (!DEMO_ENABLED) return false;
  if (!item) return false;
  if (typeof item === 'string') return isDemoId(item);
  return item.isDemo === true || isDemoId(item._id) || isDemoId(item.id);
};

const EVENT = 'buyntra:demo-notice';

/** Opens the demo notice dialog (rendered once by <DemoNoticeModal />). */
export const showDemoNotice = () => {
  window.dispatchEvent(new Event(EVENT));
};

export const onDemoNotice = (handler) => {
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
};
