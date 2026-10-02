'use client';

import dynamic from 'next/dynamic';
import React, { ReactNode, useEffect, useState } from 'react';
import { BrandLoader } from '../../components/ui/Loader';

// Dynamically import the SPA entry point with SSR disabled to avoid document/window reference errors.
// The brand loader shows while the app bundle downloads (the Vite build's index.html splash).
const App = dynamic(() => import('../../App'), {
  ssr: false,
  loading: () => <BrandLoader />,
});

/**
 * @param ssrContent  Server-rendered HTML for the route (e.g. a comparison
 *   table), shown in place of the brand loader until the app has loaded, so
 *   crawlers and slow connections get the real content in the first response.
 */
export default function ClientApp({ ssrContent }: { ssrContent?: ReactNode }) {
  const [appLoaded, setAppLoaded] = useState(false);

  useEffect(() => {
    if (!ssrContent) return undefined;
    let cancelled = false;
    // Same chunk the dynamic import above loads; resolves once it is ready.
    import('../../App').then(() => {
      if (!cancelled) setAppLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [ssrContent]);

  if (ssrContent && !appLoaded) return <>{ssrContent}</>;
  return <App />;
}
