'use client';

import dynamic from 'next/dynamic';
import React from 'react';
import { BrandLoader } from '../../components/ui/Loader';

// Dynamically import the SPA entry point with SSR disabled to avoid document/window reference errors.
// The brand loader shows while the app bundle downloads (the Vite build's index.html splash).
const App = dynamic(() => import('../../App'), {
  ssr: false,
  loading: () => <BrandLoader />,
});

export default function ClientApp() {
  return <App />;
}
