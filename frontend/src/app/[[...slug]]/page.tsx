'use client';

import dynamic from 'next/dynamic';
import React from 'react';

// Dynamically import the SPA entry point with SSR disabled to avoid document/window reference errors
const ClientApp = dynamic(() => import('../../App'), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>
  ),
});

export default function CatchAllPage() {
  return <ClientApp />;
}
