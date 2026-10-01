import React from 'react';

/**
 * Shown while a lazily loaded page's code downloads. Inside a layout it holds
 * the content area open so the footer does not jump up and back down.
 */
const RouteFallback = ({ fullScreen = false }) => (
  <div
    className={`flex items-center justify-center ${fullScreen ? 'min-h-screen' : 'min-h-[60vh]'}`}
    role="status"
    aria-label="Loading"
  >
    <div className="h-8 w-8 rounded-full border-2 border-primary-200 border-t-primary-600 animate-spin" />
  </div>
);

export default RouteFallback;
