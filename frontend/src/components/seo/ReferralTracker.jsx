import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { ENGAGED_AFTER_MS, trackEngaged, trackPageView } from '../../utils/referral';

/**
 * Reports page views to the first-party referral counters (utils/referral.js).
 * Rendered once at the app root; renders nothing.
 */
const ReferralTracker = () => {
  const { pathname, search } = useLocation();
  const lastPath = useRef(null);

  // One view per path (filters and sorting change only the query string).
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    trackPageView(pathname, search);
  }, [pathname, search]);

  // A session that keeps the page in view for 10 seconds counts as engaged.
  useEffect(() => {
    let timer;
    const arm = () => {
      clearTimeout(timer);
      if (document.visibilityState === 'visible') timer = setTimeout(trackEngaged, ENGAGED_AFTER_MS);
    };
    arm();
    document.addEventListener('visibilitychange', arm);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', arm);
    };
  }, []);

  return null;
};

export default ReferralTracker;
