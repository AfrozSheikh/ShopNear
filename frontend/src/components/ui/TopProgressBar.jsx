import React, { useEffect, useRef, useState } from 'react';
import { useIsGlobalLoading } from '../../utils/loadingTracker';

// Waits shorter than this never show the bar, so quick navigations and saves
// do not flicker.
const SHOW_DELAY_MS = 150;

/**
 * The thin bar along the top of every page. It creeps towards 90% while
 * anything registered with utils/loadingTracker is pending, then fills and
 * fades out once it all settles.
 */
const TopProgressBar = () => {
  const loading = useIsGlobalLoading();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const timers = useRef([]);

  useEffect(() => {
    const clear = () => {
      timers.current.forEach(clearTimeout);
      timers.current.forEach(clearInterval);
      timers.current = [];
    };
    clear();

    if (loading) {
      timers.current.push(
        setTimeout(() => {
          setVisible(true);
          setProgress(12);
          timers.current.push(
            setInterval(() => {
              // Each tick closes a share of the remaining gap, so the bar keeps
              // moving on long waits but never reaches the end on its own.
              setProgress((p) => (p >= 90 ? p : p + (90 - p) * 0.08));
            }, 200)
          );
        }, SHOW_DELAY_MS)
      );
    } else {
      setProgress((p) => (p > 0 ? 100 : 0));
      timers.current.push(
        setTimeout(() => setVisible(false), 250),
        setTimeout(() => setProgress(0), 500)
      );
    }

    return clear;
  }, [loading]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[9999] h-[3px]"
      style={{ opacity: visible ? 1 : 0, transition: 'opacity 250ms ease' }}
    >
      <div
        className="h-full bg-gradient-to-r from-primary-400 via-primary-500 to-primary-600 shadow-[0_0_8px_rgba(249,115,22,0.6)]"
        style={{
          width: `${progress}%`,
          transition: progress === 0 ? 'none' : 'width 200ms ease-out',
        }}
      />
    </div>
  );
};

export default TopProgressBar;
