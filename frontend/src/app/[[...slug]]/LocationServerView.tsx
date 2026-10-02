import React from 'react';
import ServerPageShell, { Crumb, ServerLink, ServerSection, chipClass } from './ServerPageShell';
import { locationHeading as locationHeadingJs, locationPageMeta as locationPageMetaJs } from '../../seo/config';
import { pageSchema as pageSchemaJs } from '../../seo/schema';
import { businessCategoryLabel as businessCategoryLabelJs } from '../../utils/locationUrls';
import { plainText } from '../../seo/entityMeta';
import RelatedResearchJs from '../../components/research/RelatedResearch';
import AiContentBlockJs from '../../components/content/AiContentBlock';

/**
 * Server-rendered location page (/locations[/<state>[/<city>[/<category>]]]):
 * the same heading, facts, listings and related links as
 * spa-pages/location/LocationPage, from the same API payload, in the first
 * response. Structured data only on pages the API marks indexable.
 */

type Named = { name: string; path: string };
type Count = { value: string; path: string; shopCount: number };
type Listing = { _id: string; name: string; businessCategory?: string; price?: number; shopDetails?: { name?: string | null } };
export type LocationData = {
  level?: 'state' | 'city' | 'category';
  indexable?: boolean;
  state?: Named;
  city?: Named;
  category?: { value: string; path: string };
  counts?: Record<string, number>;
  states?: Array<Named & { cities: Array<Named & { shopCount: number; serviceCount: number }> }>;
  cities?: Array<Named & { slug: string; shopCount: number; serviceCount: number }>;
  categories?: Count[];
  relatedCategories?: Count[];
  shops?: Listing[];
  products?: Listing[];
  services?: Listing[];
  nearbyCities?: Array<Named & { stateName: string }>;
  otherCities?: Array<Named & { stateName: string }>;
  otherStates?: Named[];
};

// Plain-JS helpers: TypeScript misreads their JSDoc as parameter types.
/* eslint-disable @typescript-eslint/no-explicit-any */
const locationHeading = locationHeadingJs as (data: unknown, labelFor: (v: string) => string) => string;
const locationPageMeta = locationPageMetaJs as (data: unknown, labelFor: (v: string) => string) => { title: string; description: string };
const pageSchema = pageSchemaJs as (options: Record<string, any>) => unknown;
const label = businessCategoryLabelJs as (value: string) => string;
const RelatedResearch = RelatedResearchJs as React.ComponentType<any>;
const AiContentBlock = AiContentBlockJs as React.ComponentType<any>;
/* eslint-enable @typescript-eslint/no-explicit-any */

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const rupees = (n?: number) =>
  typeof n === 'number' && Number.isFinite(n)
    ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)
    : null;

const Chips = ({ items }: { items: Array<{ key: string; href: string; text: string }> }) => (
  <ul className="flex flex-wrap gap-2">
    {items.map((i) => (
      <li key={i.key}><ServerLink href={i.href} className={chipClass}>{i.text}</ServerLink></li>
    ))}
  </ul>
);

export default function LocationServerView({ data, research = [], aiIntro = null }: { data: LocationData; research?: Array<{ slug: string; title: string }>; aiIntro?: unknown }) {
  const { level, state, city, category, counts = {} } = data;
  const heading = locationHeading(data, label);
  const meta = locationPageMeta(data, label);
  const crumbs: Crumb[] = [
    { name: 'Home', path: '/' },
    { name: 'Locations', path: '/locations' },
    ...(state ? [{ name: state.name, path: state.path }] : []),
    ...(city ? [{ name: city.name, path: city.path }] : []),
    ...(category ? [{ name: label(category.value), path: category.path }] : []),
  ];
  const canonicalPath = crumbs[crumbs.length - 1].path;
  const placeName = city?.name || state?.name || '';
  const shops = data.shops || [];
  const facts = [
    counts.shops ? plural(counts.shops, 'shop') : null,
    counts.products ? plural(counts.products, 'product') : null,
    counts.services ? plural(counts.services, 'service') : null,
    level === 'state' && counts.cities ? plural(counts.cities, 'city', 'cities') : null,
  ].filter(Boolean) as string[];

  // Same input as the app pages (LocationPage / LocationsIndex), so the graph
  // is identical once the app takes over.
  const schema = data.indexable
    ? pageSchema({
      path: canonicalPath,
      name: heading,
      description: meta.description,
      pageType: 'CollectionPage',
      breadcrumbs: crumbs,
      itemList: level
        ? { items: shops, itemPath: (s: Listing) => `/shops/${s._id}` }
        : { items: (data.states || []).flatMap((s) => s.cities), itemPath: (c: Named) => c.path },
    })
    : null;

  return (
    <ServerPageShell crumbs={crumbs} schema={schema}>
      <header className="space-y-2">
        <h1 className="text-2xl font-extrabold text-secondary-900 sm:text-3xl">{heading}</h1>
        <p className="max-w-2xl text-sm text-secondary-600">{meta.description}</p>
        <AiContentBlock item={aiIntro} className="max-w-3xl pt-2" renderLink={(href: string, children: React.ReactNode, className?: string) => <ServerLink href={href} className={className}>{children}</ServerLink>} />
        {facts.length > 0 && (
          <ul className="flex flex-wrap gap-2 pt-2" aria-label="On this page">
            {facts.map((f) => <li key={f} className="rounded-full bg-secondary-100 px-3 py-1 text-xs font-semibold text-secondary-700">{f}</li>)}
          </ul>
        )}
      </header>

      {/* /locations: every state and its cities */}
      {!level && (data.states || []).map((s) => (
        <ServerSection key={s.path} title={s.name} id={`loc-${s.path}`}>
          <Chips items={s.cities.map((c) => ({ key: c.path, href: c.path, text: `${c.name} (${c.shopCount + c.serviceCount})` }))} />
        </ServerSection>
      ))}

      {level === 'state' && data.cities?.length ? (
        <ServerSection title={`Cities in ${state?.name}`} id="loc-cities">
          <Chips items={data.cities.map((c) => ({ key: c.path, href: c.path, text: `${c.name} (${c.shopCount + c.serviceCount})` }))} />
        </ServerSection>
      ) : null}

      {level === 'city' && data.categories?.length ? (
        <ServerSection title={`Shop categories in ${city?.name}`} id="loc-categories">
          <Chips items={data.categories.map((c) => ({ key: c.path, href: c.path, text: `${label(c.value)} (${c.shopCount})` }))} />
        </ServerSection>
      ) : null}

      {level && (
        <ServerSection title={level === 'category' ? `${label(category!.value)} shops in ${placeName}` : `Shops in ${placeName}`} id="loc-shops">
          {shops.length ? (
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {shops.map((s) => (
                <li key={s._id} className="rounded-xl border border-secondary-100 bg-white p-3">
                  <ServerLink href={`/shops/${s._id}`} className="font-semibold text-secondary-900 hover:text-primary-600">{plainText(s.name)}</ServerLink>
                  {level !== 'category' && s.businessCategory && <p className="text-xs text-secondary-500">{label(s.businessCategory)}</p>}
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-secondary-500">No shops are listed here right now.</p>}
        </ServerSection>
      )}

      {level && data.products?.length ? (
        <ServerSection
          title={level === 'category' ? `Products from ${label(category!.value)} shops in ${placeName}` : `Products from shops in ${placeName}`}
          id="loc-products"
        >
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {data.products.map((p) => (
              <li key={p._id} className="rounded-xl border border-secondary-100 bg-white p-3 text-sm">
                <ServerLink href={`/products/${p._id}`} className="font-semibold text-secondary-900 hover:text-primary-600">{plainText(p.name)}</ServerLink>
                <p className="text-xs text-secondary-500">
                  {[rupees(p.price), p.shopDetails?.name ? plainText(p.shopDetails.name) : null].filter(Boolean).join(' · ')}
                </p>
              </li>
            ))}
          </ul>
          {(counts.products || 0) > data.products.length && (
            <p className="text-xs text-secondary-500">Showing {data.products.length} of {counts.products}. Each shop page lists everything it sells.</p>
          )}
        </ServerSection>
      ) : null}

      {level && data.services?.length ? (
        <ServerSection title={`Services in ${placeName}`} id="loc-services">
          <Chips items={data.services.map((s) => ({ key: s._id, href: `/services/${s._id}`, text: plainText(s.name) }))} />
        </ServerSection>
      ) : null}

      <RelatedResearch reports={research} about={placeName} renderLink={(href: string, children: React.ReactNode, className?: string) => <ServerLink href={href} className={className}>{children}</ServerLink>} />

      {level === 'category' && data.relatedCategories?.length ? (
        <ServerSection title={`Other shop categories in ${city?.name}`} id="loc-related-categories">
          <Chips items={data.relatedCategories.map((c) => ({ key: c.path, href: c.path, text: `${label(c.value)} (${c.shopCount})` }))} />
        </ServerSection>
      ) : null}

      {(level === 'category' ? data.otherCities : level === 'city' ? data.nearbyCities : null)?.length ? (
        <ServerSection title={level === 'category' ? `${label(category!.value)} in other cities` : 'Other cities on Buyntra'} id="loc-other-cities">
          <Chips items={(level === 'category' ? data.otherCities! : data.nearbyCities!).map((c) => ({ key: c.path, href: c.path, text: `${c.name}, ${c.stateName}` }))} />
        </ServerSection>
      ) : null}

      {level === 'state' && data.otherStates?.length ? (
        <ServerSection title="Other states" id="loc-other-states">
          <Chips items={data.otherStates.map((s) => ({ key: s.path, href: s.path, text: s.name }))} />
        </ServerSection>
      ) : null}
    </ServerPageShell>
  );
}
