import type { Metadata } from 'next';
import ClientApp from './[[...slug]]/ClientApp';

// notFound() (e.g. a comparison whose items are no longer listed) answers with
// a real 404 status; the app still renders its own page for that URL.
export const metadata: Metadata = {
  title: { absolute: 'Page not found | Buyntra' },
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return <ClientApp />;
}
