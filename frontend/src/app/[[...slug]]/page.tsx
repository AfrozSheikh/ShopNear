import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import ClientApp from './ClientApp';
import CompareServerView from './CompareServerView';
import {
  SITE_NAME,
  DEFAULT_DESCRIPTION,
  DEFAULT_IMAGE,
  STATIC_PAGES,
  formatTitle,
  canonicalUrl,
  isIndexablePath,
  clampDescription,
  categoryPageMeta,
  locationPageMeta,
} from '../../seo/config';
import { businessCategoryLabel } from '../../utils/locationUrls';
import {
  isPublicProduct,
  isPublicService,
  isPublicShop,
  productPageMeta,
  servicePageMeta,
  shopPageMeta,
} from '../../seo/entityMeta';
import { ogImage } from '../../seo/schema';
import { comparisonMeta } from '../../utils/comparison';
import { isComparisonType } from '../../config/comparison';

type Props = { params: Promise<{ slug?: string[] }> };

type CatalogEntry = { _id: string; slug?: string; name: string; description?: string; productCount?: number };

// The API as seen from this server. A relative public URL (/api/v1, served
// through the rewrite in next.config.ts) is not fetchable server-side.
const serverApiV1 = () => {
  const configured = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_VITE_API_URL || '';
  return (/^https?:\/\//.test(configured) ? configured : 'http://localhost:3000/api/v1').replace(/\/+$/, '');
};

const fetchCatalog = async (path: string): Promise<CatalogEntry[] | null> => {
  const url = `${serverApiV1().replace(/\/api\/v1$/, '/api/v2')}${path}`;
  try {
    const res = await fetch(url, { next: { revalidate: 600 }, signal: AbortSignal.timeout(3000) });
    if (!res.ok) return null;
    const body = await res.json();
    return body?.data?.categories || body?.data?.subcategories || [];
  } catch {
    return null;
  }
};

/**
 * Title/description for /products/c/<category>[/<subcategory>]. `found` is
 * false when the catalogue says the slug does not exist, null when the
 * catalogue could not be reached (the page is then left indexable rather than
 * dropped from search over a transient outage).
 */
const categoryMetadata = async (categorySlug: string, subcategorySlug?: string) => {
  const categories = await fetchCatalog('/catalog/categories?withProductCounts=true');
  if (!categories) return { found: null as boolean | null, title: undefined, description: undefined, hasProducts: true };
  const category = categories.find((c) => c.slug === categorySlug);
  if (!category) return { found: false, title: undefined, description: undefined, hasProducts: false };

  let subcategory: CatalogEntry | undefined;
  if (subcategorySlug) {
    const subs = await fetchCatalog(
      `/catalog/subcategories?categoryId=${encodeURIComponent(category._id)}&withProductCounts=true`
    );
    if (!subs) return { found: null, title: undefined, description: undefined, hasProducts: true };
    subcategory = subs.find((s) => s.slug === subcategorySlug);
    if (!subcategory) return { found: false, title: undefined, description: undefined, hasProducts: false };
  }
  return { found: true, ...categoryPageMeta(category, subcategory) };
};

/**
 * Title/description/indexability for /locations[/<state>[/<city>[/<category>]]],
 * from the same API the page renders from. `found` as in categoryMetadata.
 */
type LocationData = {
  indexable?: boolean;
  state?: { path: string };
  city?: { path: string };
  category?: { path: string };
  [key: string]: unknown;
};
type LocationFetch = { status: 'ok'; data: LocationData } | { status: 'missing' } | { status: 'unavailable' };

// Shared by generateMetadata and the page (Next de-duplicates the request).
// Revalidates after a minute; the API itself drops its cache whenever a
// listing changes.
const fetchLocation = async (rest: string[]): Promise<LocationFetch> => {
  const url = `${serverApiV1()}/locations${rest.map((s) => `/${encodeURIComponent(s)}`).join('')}`;
  try {
    const res = await fetch(url, { next: { revalidate: 60 }, signal: AbortSignal.timeout(3000) });
    if (res.status === 404 || res.status === 400) return { status: 'missing' };
    if (!res.ok) return { status: 'unavailable' };
    const { data } = await res.json();
    return { status: 'ok', data };
  } catch {
    return { status: 'unavailable' };
  }
};

const locationMetadata = async (rest: string[]) => {
  const result = await fetchLocation(rest);
  if (result.status === 'missing') return { found: false, indexable: false };
  if (result.status === 'unavailable') return { found: null, indexable: true };
  const { data } = result;
  return { found: true, indexable: Boolean(data?.indexable), ...locationPageMeta(data, businessCategoryLabel) };
};

const isLocationPath = (segments: string[]) => segments[0] === 'locations' && segments.length >= 2 && segments.length <= 4;

const canonicalLocationPath = (data: LocationData): string | null =>
  data?.category?.path || data?.city?.path || data?.state?.path || null;

/**
 * /compare/<type>/<a>-vs-<b>[...]: the comparison from the same API the page
 * renders from. The API validates the items, applies the public visibility
 * rules and says whether the comparison may be indexed (only a bounded,
 * curated-by-rule set may; see bd/src/services/comparisonService.js).
 */
type ComparisonData = Parameters<typeof CompareServerView>[0]['comparison'];
type ComparisonFetch = { status: 'ok'; data: ComparisonData } | { status: 'missing' } | { status: 'unavailable' };

const isComparePath = (segments: string[]) =>
  segments[0] === 'compare' && segments.length === 3 && isComparisonType(segments[1]);

// Shared by generateMetadata and the page (Next de-duplicates the request).
const fetchComparison = async (type: string, segment: string): Promise<ComparisonFetch> => {
  const url = `${serverApiV1()}/compare/${encodeURIComponent(type)}/${encodeURIComponent(segment)}`;
  try {
    const res = await fetch(url, { next: { revalidate: 300 }, signal: AbortSignal.timeout(3000) });
    if (res.status === 404 || res.status === 400) return { status: 'missing' };
    if (!res.ok) return { status: 'unavailable' };
    const { data } = await res.json();
    return data?.canonicalPath ? { status: 'ok', data } : { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  }
};

/**
 * /shops/<id>, /products/<id>, /services/<id>: the listing's own title,
 * description and photo, so a link shared on Reddit, WhatsApp or anywhere
 * else previews as that shop or product rather than as the home page. Same
 * text and visibility rules as the page's own <Seo> (seo/entityMeta.js).
 */
type Listing = Record<string, unknown> & { _id?: string; shop?: unknown; images?: unknown };
type EntityMeta = { title: string; description: string; indexable: boolean; image?: { url: string; alt: string } };

const DETAIL_KINDS = new Set(['shops', 'products', 'services']);
const isDetailPath = (segments: string[]) =>
  segments.length === 2 && DETAIL_KINDS.has(segments[0]) && /^[a-f0-9]{24}$/i.test(segments[1]);

// The listing, null when the API says it does not exist, undefined when the
// API could not be reached.
const fetchListing = async (path: string, key: string): Promise<Listing | null | undefined> => {
  try {
    const res = await fetch(`${serverApiV1()}${path}`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(3000) });
    if (res.status === 404 || res.status === 400) return null;
    if (!res.ok) return undefined;
    const body = await res.json();
    return body?.data?.[key] || null;
  } catch {
    return undefined;
  }
};

// A listing that no longer exists keeps the route defaults but is not indexed.
const MISSING: EntityMeta = { title: '', description: '', indexable: false };

const detailMetadata = async (kind: string, id: string): Promise<EntityMeta | null> => {
  if (kind === 'shops') {
    const shop = await fetchListing(`/shops/${id}`, 'shop');
    if (!shop) return shop === null ? MISSING : null;
    const meta = shopPageMeta(shop, shop.businessCategory ? businessCategoryLabel(shop.businessCategory) : '');
    return { ...meta, indexable: isPublicShop(shop), image: ogImage(shop, meta.title) };
  }
  if (kind === 'products') {
    const product = await fetchListing(`/products/${id}`, 'product');
    if (!product) return product === null ? MISSING : null;
    const shopId = typeof product.shop === 'string' ? product.shop : (product.shop as Listing | null)?._id;
    const shop = shopId ? await fetchListing(`/shops/${shopId}`, 'shop') : null;
    if (!shop) return shop === null ? MISSING : null;
    const meta = productPageMeta(product, shop);
    return { ...meta, indexable: isPublicProduct(product, shop), image: ogImage(product, meta.title) };
  }
  const service = await fetchListing(`/services/${id}`, 'service');
  if (!service) return service === null ? MISSING : null;
  const shop = service.shop && typeof service.shop === 'object' ? (service.shop as Listing) : null;
  const meta = servicePageMeta(service, shop);
  return { ...meta, indexable: isPublicService(service, shop), image: ogImage(service, meta.title) };
};

// Server-rendered head tags for every route, so crawlers that do not run
// JavaScript (link-preview bots) still get page-specific tags for the static
// public pages and product category pages. Once the app loads, the <Seo>
// component keeps them current.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const segments = (slug || []).map((s) => decodeURIComponent(s));
  const pathname = `/${segments.join('/')}`;
  const page = (STATIC_PAGES as Record<string, { title: string; description: string }>)[pathname];
  let title = formatTitle(page?.title);
  let description = page?.description || DEFAULT_DESCRIPTION;
  let indexable = isIndexablePath(pathname);
  let canonicalPath = pathname;

  if (pathname === '/compare') {
    title = formatTitle('Compare Products, Services & Shops');
    description = 'Pick products, services or shops on Buyntra and compare them side by side.';
  }

  // /compare/<type>/<a>-vs-<b>[...]: indexable only when the API says so.
  if (isComparePath(segments)) {
    const result = await fetchComparison(segments[1], segments[2].toLowerCase());
    indexable = false;
    if (result.status === 'ok') {
      const meta = comparisonMeta(result.data);
      title = formatTitle(meta.title);
      description = meta.description;
      indexable = Boolean(result.data.indexable);
      canonicalPath = result.data.canonicalPath;
    } else {
      title = formatTitle(result.status === 'missing' ? 'Comparison not available' : 'Compare');
    }
  }

  // /products/c/<category>[/<subcategory>]
  if (segments[0] === 'products' && segments[1] === 'c' && segments[2] && segments.length <= 4) {
    const meta = await categoryMetadata(segments[2], segments[3]);
    if (meta.title) title = formatTitle(meta.title);
    if (meta.description) description = meta.description;
    if (meta.found === false || !meta.hasProducts) indexable = false;
  }

  // /locations[/<state>[/<city>[/<business-category>]]]
  if (segments[0] === 'locations' && segments.length <= 4) {
    // (A non-canonical location URL is redirected by the page; these tags only
    // matter for canonical ones.)
    const meta = await locationMetadata(segments.slice(1));
    if (meta.title) title = formatTitle(meta.title);
    if (meta.description) description = meta.description;
    if (!meta.indexable) indexable = false;
  }

  // /shops|products|services/<id>. When the API cannot be reached the route
  // defaults stand (and the page sets its own tags once it loads).
  let listingImage: { url: string; alt: string } | undefined;
  if (isDetailPath(segments)) {
    const meta = await detailMetadata(segments[0], segments[1]);
    if (meta) {
      if (meta.title) title = formatTitle(meta.title);
      if (meta.description) description = clampDescription(meta.description);
      indexable = meta.indexable;
      listingImage = meta.image;
    }
  }

  const url = canonicalUrl(canonicalPath);
  const image = listingImage || {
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
      card: listingImage ? 'summary_large_image' : 'summary',
      title,
      description,
      images: [{ url: image.url, alt: image.alt }],
    },
  };
}

export default async function CatchAllPage({ params }: Props) {
  // A location URL using a former name (/locations/karnataka/bangalore) or a
  // non-canonical spelling permanently redirects to the canonical page, so
  // links and rankings consolidate on one URL.
  const { slug } = await params;
  const segments = (slug || []).map((s) => decodeURIComponent(s));
  if (isLocationPath(segments)) {
    const result = await fetchLocation(segments.slice(1));
    const canonical = result.status === 'ok' ? canonicalLocationPath(result.data) : null;
    if (canonical && canonical !== `/${segments.map((s) => encodeURIComponent(s)).join('/')}`) {
      permanentRedirect(canonical);
    }
  }

  // A comparison: 404 when its items are not (or no longer) publicly
  // available, one canonical URL however the items were ordered or named, and
  // the table itself in the first response.
  if (isComparePath(segments)) {
    const result = await fetchComparison(segments[1], segments[2].toLowerCase());
    if (result.status === 'missing') notFound();
    if (result.status === 'ok') {
      if (result.data.canonicalPath !== `/${segments.map((s) => encodeURIComponent(s)).join('/')}`) {
        permanentRedirect(result.data.canonicalPath);
      }
      return <ClientApp ssrContent={<CompareServerView comparison={result.data} />} />;
    }
  }

  return <ClientApp />;
}
