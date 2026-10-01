import type { Metadata } from 'next';
import ClientApp from './ClientApp';
import {
  SITE_NAME,
  DEFAULT_DESCRIPTION,
  DEFAULT_IMAGE,
  STATIC_PAGES,
  formatTitle,
  canonicalUrl,
  isIndexablePath,
} from '../../seo/config';

type Props = { params: Promise<{ slug?: string[] }> };

// Server-rendered head tags for every route, so crawlers that do not run
// JavaScript (link-preview bots) still get page-specific tags for the static
// public pages. Once the app loads, the <Seo> component keeps them current.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const pathname = `/${(slug || []).join('/')}`;
  const page = (STATIC_PAGES as Record<string, { title: string; description: string }>)[pathname];
  const title = formatTitle(page?.title);
  const description = page?.description || DEFAULT_DESCRIPTION;
  const indexable = isIndexablePath(pathname);
  const url = canonicalUrl(pathname);
  const image = {
    url: DEFAULT_IMAGE.url,
    width: DEFAULT_IMAGE.width,
    height: DEFAULT_IMAGE.height,
    alt: DEFAULT_IMAGE.alt,
  };

  return {
    title: { absolute: title },
    description,
    // A noindexed page must not also declare itself canonical.
    alternates: indexable ? { canonical: url } : undefined,
    robots: indexable
      ? { index: true, follow: true, 'max-image-preview': 'large' }
      : { index: false, follow: true },
    openGraph: {
      siteName: SITE_NAME,
      type: 'website',
      title,
      description,
      url,
      images: [image],
      locale: 'en_IN',
    },
    twitter: {
      card: 'summary',
      title,
      description,
      images: [{ url: image.url, alt: image.alt }],
    },
  };
}

export default function CatchAllPage() {
  return <ClientApp />;
}
