import type { Metadata } from 'next';
import type { ComponentType } from 'react';
import { notFound, permanentRedirect } from 'next/navigation';
import ClientApp from './ClientApp';
import CompareServerView from './CompareServerView';
import LocationServerView, { type LocationData as LocationViewData } from './LocationServerView';
import CategoryServerView from './CategoryServerView';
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
import { ogImage, productPageSchema, servicePageSchema, shopPageSchema, staticPageSchema } from '../../seo/schema';
import JsonLdJs from '../../components/seo/JsonLd';
import FaqServerView from './FaqServerView';
import { comparisonMeta } from '../../utils/comparison';
import { isComparisonType } from '../../config/comparison';

type Props = { params: Promise<{ slug?: string[] }> };

// Plain-JS component: TypeScript misreads its JSDoc as prop types.
const JsonLd = JsonLdJs as ComponentType<{ data: unknown }>;

type CatalogEntry = { _id: string; slug?: string; name: string; description?: string; productCount?: number; indexable?: boolean };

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

// found: true with the entries, false when the slug does not exist, null when
// the catalogue could not be reached.
type CategoryResolution = {
  found: boolean | null;
  category?: CatalogEntry;
  subcategory?: CatalogEntry;
  subcategories?: CatalogEntry[];
};

const isCategoryPath = (segments: string[]) =>
  segments[0] === 'products' && segments[1] === 'c' && Boolean(segments[2]) && segments.length <= 4;

/**
 * /products/c/<category>[/<subcategory>] from the catalogue (Next de-duplicates
 * the requests between generateMetadata and the page). `found` is false when
 * the catalogue says the slug does not exist, null when it could not be
 * reached (the page is then left as it is rather than dropped from search over
 * a transient outage).
 */
const resolveCategory = async (categorySlug: string, subcategorySlug?: string): Promise<CategoryResolution> => {
  const categories = await fetchCatalog('/catalog/categories?withProductCounts=true');
  if (!categories) return { found: null };
  const category = categories.find((c) => c.slug === categorySlug);
  if (!category) return { found: false };
  const subcategories = await fetchCatalog(
    `/catalog/subcategories?categoryId=${encodeURIComponent(category._id)}&withProductCounts=true`
  );
  if (!subcategories) return { found: null };
  if (!subcategorySlug) return { found: true, category, subcategories };
  const subcategory = subcategories.find((s) => s.slug === subcategorySlug);
  return subcategory ? { found: true, category, subcategory, subcategories } : { found: false };
};

// A category with nothing listed has no page to offer (404 rather than an
// empty, noindexed shell).
const isEmptyCategory = (r: CategoryResolution) =>
  r.found === true && (r.subcategory || r.category)?.productCount === 0;

/** First page of a category's products, newest first, as the app lists them. */
const fetchCategoryProducts = async (category: CatalogEntry, subcategory?: CatalogEntry) => {
  const params = new URLSearchParams({ categoryId: category._id, page: '1', limit: '20', sortBy: 'createdAt', sortOrder: '-1' });
  if (subcategory) params.set('subcategoryId', subcategory._id);
  try {
    const res = await fetch(`${serverApiV1()}/products?${params}`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(3000) });
    if (!res.ok) return null;
    const { data } = await res.json();
    return { products: data?.products || [], total: data?.pagination?.total || 0 };
  } catch {
    return null;
  }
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
  if (result.status === 'missing') return { found: false, indexable: false, title: undefined, description: undefined };
  if (result.status === 'unavailable') return { found: null, indexable: true, title: undefined, description: undefined };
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
type EntityMeta = {
  title: string;
  description: string;
  indexable: boolean;
  image?: { url: string; alt: string };
  /** Structured data for an indexable listing (seo/schema.js), from the same data. */
  schema?: unknown;
};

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
    const label = shop.businessCategory ? businessCategoryLabel(shop.businessCategory) : '';
    const meta = shopPageMeta(shop, label);
    const indexable = isPublicShop(shop);
    return { ...meta, indexable, image: ogImage(shop, meta.title), schema: indexable ? shopPageSchema(shop, label) : undefined };
  }
  if (kind === 'products') {
    const product = await fetchListing(`/products/${id}`, 'product');
    if (!product) return product === null ? MISSING : null;
    const shopId = typeof product.shop === 'string' ? product.shop : (product.shop as Listing | null)?._id;
    const shop = shopId ? await fetchListing(`/shops/${shopId}`, 'shop') : null;
    if (!shop) return shop === null ? MISSING : null;
    const meta = productPageMeta(product, shop);
    const indexable = isPublicProduct(product, shop);
    let schema;
    if (indexable) {
      // The catalogue entries behind the product's breadcrumb, as the page
      // resolves them (cached; the category list is shared with category pages).
      const productMeta = (product.meta || {}) as Record<string, unknown>;
      const categories = productMeta.catalogCategoryId ? await fetchCatalog('/catalog/categories?withProductCounts=true') : null;
      const category = categories?.find((c) => c._id === String(productMeta.catalogCategoryId)) || null;
      const subcategories = category && productMeta.catalogSubcategoryId
        ? await fetchCatalog(`/catalog/subcategories?categoryId=${encodeURIComponent(category._id)}&withProductCounts=true`)
        : null;
      const subcategory = subcategories?.find((sub) => sub._id === String(productMeta.catalogSubcategoryId)) || null;
      schema = productPageSchema(product, shop, category, subcategory);
    }
    return { ...meta, indexable, image: ogImage(product, meta.title), schema };
  }
  const service = await fetchListing(`/services/${id}`, 'service');
  if (!service) return service === null ? MISSING : null;
  const shop = service.shop && typeof service.shop === 'object' ? (service.shop as Listing) : null;
  const meta = servicePageMeta(service, shop);
  const indexable = isPublicService(service, shop);
  return { ...meta, indexable, image: ogImage(service, meta.title), schema: indexable ? servicePageSchema(service, shop) : undefined };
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

  // /products/c/<category>[/<subcategory>]: indexable when the API says so
  // (enough products; a subcategory that is not just its parent's list).
  if (isCategoryPath(segments)) {
    const result = await resolveCategory(segments[2], segments[3]);
    if (result.found === true) {
      const meta = categoryPageMeta(result.category!, result.subcategory);
      title = formatTitle(meta.title);
      description = meta.description;
      if (!meta.indexable) indexable = false;
    } else if (result.found === false) {
      indexable = false;
    }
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
  const requested = `/${segments.map((s) => encodeURIComponent(s)).join('/')}`;

  // Location and category slugs are lower case: /products/c/Electricals is the
  // same page as /products/c/electricals, so it gets one URL.
  if ((isLocationPath(segments) || isCategoryPath(segments)) && segments.some((s) => s !== s.toLowerCase())) {
    permanentRedirect(`/${segments.map((s) => encodeURIComponent(s.toLowerCase())).join('/')}`);
  }

  // /locations[/<state>[/<city>[/<category>]]]: 404 when nothing is listed
  // there, the page's content in the first response otherwise.
  if (segments[0] === 'locations' && segments.length <= 4) {
    const result = await fetchLocation(segments.slice(1));
    if (result.status === 'missing') notFound();
    if (result.status === 'ok') {
      const canonical = canonicalLocationPath(result.data) || '/locations';
      if (canonical !== requested) permanentRedirect(canonical);
      return <ClientApp ssrContent={<LocationServerView data={result.data as LocationViewData} />} />;
    }
  }

  // /products/c/<category>[/<subcategory>]: 404 for an unknown or empty
  // category, the first page of its products in the first response otherwise.
  if (isCategoryPath(segments)) {
    const result = await resolveCategory(segments[2], segments[3]);
    if (result.found === false || isEmptyCategory(result)) notFound();
    if (result.found === true) {
      const listing = await fetchCategoryProducts(result.category!, result.subcategory);
      if (listing) {
        return (
          <ClientApp
            ssrContent={(
              <CategoryServerView
                category={result.category!}
                subcategory={result.subcategory}
                subcategories={result.subcategories || []}
                products={listing.products}
                total={listing.total}
              />
            )}
          />
        );
      }
    }
  }

  // A shop, product or service: 404 when it does not exist (or no longer
  // does), its structured data in the first response when it is public.
  if (isDetailPath(segments)) {
    const meta = await detailMetadata(segments[0], segments[1]);
    if (meta === MISSING) notFound();
    if (meta?.schema) {
      return (
        <>
          <JsonLd data={meta.schema} />
          <ClientApp />
        </>
      );
    }
  }

  // The FAQ: every question and answer, and its FAQPage data, in the first response.
  if (requested === '/faq') return <ClientApp ssrContent={<FaqServerView />} />;

  // Home and the other static pages: their WebPage (and, on the home page,
  // Organization / WebSite) structured data.
  const staticSchema = staticPageSchema(requested);
  if (staticSchema && isIndexablePath(requested)) {
    return (
      <>
        <JsonLd data={staticSchema} />
        <ClientApp />
      </>
    );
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
