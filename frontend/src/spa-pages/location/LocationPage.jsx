import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useLocation as useRouterLocation } from 'react-router-dom';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { MagnifyingGlassIcon, BuildingStorefrontIcon } from '@heroicons/react/24/outline';
import Seo from '../../components/seo/Seo';
import Breadcrumbs from '../../components/seo/Breadcrumbs';
import ShopCard from '../../components/shop/ShopCard';
import ProductCard from '../../components/product/ProductCard';
import ServiceCard from '../../components/product/ServiceCard';
import { pageSchema } from '../../seo/schema';
import { locationHeading, locationPageMeta } from '../../seo/config';
import { locationsApi } from '../../api/locations';
import { researchApi } from '../../api/research';
import RelatedResearch from '../../components/research/RelatedResearch';
import AiContentBlock from '../../components/content/AiContentBlock';
import { usePublishedContent } from '../../api/aiContent';
import { businessCategoryLabel } from '../../utils/locationUrls';
import { useLocation } from '../../context/LocationContext';

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const chip = 'inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[13px] font-semibold border border-secondary-200 bg-white text-secondary-700 hover:border-primary-300 hover:text-primary-700 transition-colors';

const Section = ({ title, children, id }) => (
  <section aria-labelledby={id} className="mb-10">
    <h2 id={id} className="text-xl font-extrabold text-secondary-900 mb-4">{title}</h2>
    {children}
  </section>
);

/**
 * /locations/<state>, /locations/<state>/<city> and
 * /locations/<state>/<city>/<business-category>. Everything shown comes from
 * the listings in that place; the API decides whether the page has enough of
 * its own content to be indexed.
 */
const LocationPage = () => {
  const { stateSlug, citySlug, categorySlug } = useParams();
  const navigate = useNavigate();
  const { setManualLocation } = useLocation();
  const [searchTerm, setSearchTerm] = useState('');

  const fetchPage = ({ pageParam = 1 }) => {
    if (categorySlug) return locationsApi.getCategory(stateSlug, citySlug, categorySlug, pageParam);
    if (citySlug) return locationsApi.getCity(stateSlug, citySlug, pageParam);
    return locationsApi.getState(stateSlug, pageParam);
  };

  const { data, isLoading, isError, error, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ['location-page', stateSlug, citySlug || null, categorySlug || null],
    queryFn: fetchPage,
    initialPageParam: 1,
    getNextPageParam: (last) => {
      const p = last?.data?.pagination;
      return p && p.page < p.pages ? p.page + 1 : undefined;
    },
    retry: (count, err) => err?.response?.status !== 404 && err?.response?.status !== 400 && count < 1,
    staleTime: 5 * 60 * 1000,
  });

  // Published research about this place (same lookup as the server view).
  const { data: research = [] } = useQuery({
    queryKey: ['research-about', stateSlug, citySlug || null],
    queryFn: () => researchApi.list(citySlug ? { city: citySlug } : { state: stateSlug }).then((res) => res.data.reports),
    staleTime: 5 * 60 * 1000,
  });

  // Published, reviewed AI-assisted introduction (city and city + category pages).
  const aiIntro = usePublishedContent('location', citySlug ? [stateSlug, citySlug, categorySlug].filter(Boolean).join('/') : null, 'location-intro');

  const status = error?.response?.status;
  useEffect(() => {
    if (status === 404 || status === 400) navigate('/404', { replace: true });
  }, [status, navigate]);

  const page = data?.pages?.[0]?.data;
  const shops = (data?.pages || []).flatMap((p) => p.data.shops || []);

  // A former name or another spelling in the URL (/locations/karnataka/bangalore)
  // resolves to the canonical place; show it at its canonical address.
  const routerLocation = useRouterLocation();
  const canonicalPagePath = page ? (page.category?.path || page.city?.path || page.state?.path) : null;
  useEffect(() => {
    if (canonicalPagePath && canonicalPagePath !== routerLocation.pathname) {
      navigate(canonicalPagePath + routerLocation.search, { replace: true });
    }
  }, [canonicalPagePath, routerLocation.pathname, routerLocation.search, navigate]);

  if (isLoading || status === 404 || status === 400) {
    return (
      <div className="min-h-screen bg-secondary-50">
        <div className="container-custom py-10 space-y-4">
          <div className="h-5 w-64 rounded bg-secondary-200 animate-pulse" />
          <div className="h-9 w-80 max-w-full rounded bg-secondary-200 animate-pulse" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-44 rounded-2xl bg-white border border-secondary-100 animate-pulse" />)}
          </div>
        </div>
      </div>
    );
  }

  if (isError || !page) {
    return (
      <div className="min-h-screen bg-secondary-50 flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-secondary-600 mb-4">This location page could not be loaded right now.</p>
          <div className="flex justify-center gap-3">
            <button onClick={() => refetch()} className="btn-primary">Try again</button>
            <Link to="/locations" className="btn-outline">All locations</Link>
          </div>
        </div>
      </div>
    );
  }

  const { level, state, city, category, counts = {} } = page;
  const categoryLabel = category ? businessCategoryLabel(category.value) : null;
  const canonicalPath = category?.path || city?.path || state.path;
  const meta = locationPageMeta(page, businessCategoryLabel);
  const heading = locationHeading(page, businessCategoryLabel);
  const placeName = city?.name || state.name;

  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Locations', path: '/locations' },
    { name: state.name, path: state.path },
    ...(city ? [{ name: city.name, path: city.path }] : []),
    ...(category ? [{ name: categoryLabel, path: category.path }] : []),
  ];

  // Search within this city through the existing search page: the city's
  // centre becomes the visitor's chosen location (they can change it any time).
  const searchHere = (e) => {
    e.preventDefault();
    if (!city?.centroid) return;
    setManualLocation(city.centroid.lat, city.centroid.lng, `${city.name}, ${state.name}`);
    navigate(searchTerm.trim() ? `/search?q=${encodeURIComponent(searchTerm.trim())}` : '/search');
  };

  const facts = [
    counts.shops ? plural(counts.shops, 'shop') : null,
    counts.products ? plural(counts.products, 'product') : null,
    counts.services ? plural(counts.services, 'service') : null,
    level === 'state' && counts.cities ? plural(counts.cities, 'city', 'cities') : null,
  ].filter(Boolean);

  return (
    <>
      <Seo
        title={meta.title}
        description={aiIntro?.fields.metaDescription || meta.description}
        path={canonicalPath}
        noindex={!page.indexable}
        jsonLd={page.indexable ? pageSchema({
          path: canonicalPath,
          name: heading,
          description: meta.description,
          pageType: 'CollectionPage',
          breadcrumbs: crumbs,
          itemList: { items: shops, itemPath: (s) => `/shops/${s._id}` },
        }) : undefined}
      />
      <div className="min-h-screen bg-secondary-50">
        <div className="bg-white border-b border-secondary-100">
          <div className="container-custom py-8">
            <Breadcrumbs items={crumbs} className="mb-4" />
            <h1 className="text-2xl sm:text-3xl font-extrabold text-secondary-900">{heading}</h1>
            <p className="text-secondary-600 text-sm mt-1 max-w-2xl">{meta.description}</p>
            {aiIntro && <AiContentBlock item={aiIntro} className="mt-3 max-w-3xl" renderLink={(href, children, className) => <Link to={href} className={className}>{children}</Link>} />}
            {facts.length > 0 && (
              <ul className="flex flex-wrap gap-2 mt-4" aria-label="On this page">
                {facts.map((f) => (
                  <li key={f} className="px-3 py-1 rounded-full bg-secondary-100 text-secondary-700 text-xs font-semibold">{f}</li>
                ))}
              </ul>
            )}

            {level === 'city' && city.centroid && (
              <form onSubmit={searchHere} className="mt-5 flex flex-col sm:flex-row gap-2 sm:max-w-xl">
                <label htmlFor="city-search" className="sr-only">Search in {city.name}</label>
                <div className="relative flex-1">
                  <input
                    id="city-search"
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={`Search products and shops in ${city.name}…`}
                    className="w-full px-4 py-2.5 pl-10 border border-secondary-200 rounded-xl text-sm bg-secondary-50 focus:outline-none focus:ring-2 focus:ring-primary-400 focus:bg-white transition-all"
                  />
                  <MagnifyingGlassIcon className="absolute left-3 top-2.5 h-5 w-5 text-secondary-400" aria-hidden="true" />
                </div>
                <button type="submit" className="btn-primary whitespace-nowrap">Search in {city.name}</button>
              </form>
            )}
            {level === 'city' && city.centroid && (
              <p className="text-xs text-secondary-500 mt-2">Searching here sets your location to {city.name}; you can change it any time from the location button.</p>
            )}
          </div>
        </div>

        <div className="container-custom py-8">
          {/* Cities in a state */}
          {level === 'state' && page.cities?.length > 0 && (
            <Section title={`Cities in ${state.name}`} id="loc-cities">
              <ul className="flex flex-wrap gap-2">
                {page.cities.map((c) => (
                  <li key={c.slug}>
                    <Link to={c.path} className={chip}>
                      {c.name} <span className="text-[11px] font-medium opacity-60">({c.shopCount + c.serviceCount})</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {/* Business categories */}
          {level === 'city' && page.categories?.length > 0 && (
            <Section title={`Shop categories in ${city.name}`} id="loc-categories">
              <ul className="flex flex-wrap gap-2">
                {page.categories.map((c) => (
                  <li key={c.value}>
                    <Link to={c.path} className={chip}>
                      {businessCategoryLabel(c.value)} <span className="text-[11px] font-medium opacity-60">({c.shopCount})</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          )}
          {level === 'state' && page.categories?.length > 0 && (
            <Section title={`Shop categories in ${state.name}`} id="loc-categories">
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {page.categories.map((c) => (
                  <li key={c.value} className="bg-white rounded-xl border border-secondary-100 p-3">
                    <p className="font-semibold text-sm text-secondary-900">
                      {businessCategoryLabel(c.value)} <span className="font-normal text-secondary-500">· {plural(c.shopCount, 'shop')}</span>
                    </p>
                    <p className="text-xs text-secondary-500 mt-1">
                      {c.cities.map((cc, i) => (
                        <React.Fragment key={cc.path}>
                          {i > 0 && ', '}
                          <Link to={cc.path} className="text-primary-600 hover:underline">{cc.name}</Link>
                        </React.Fragment>
                      ))}
                    </p>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {/* Shops */}
          <Section title={level === 'category' ? `${categoryLabel} shops in ${placeName}` : `Shops in ${placeName}`} id="loc-shops">
            {shops.length ? (
              <>
                <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                  {shops.map((s) => (
                    <li key={s._id}>
                      <ShopCard shop={s} subtitle={level !== 'category' && s.businessCategory ? businessCategoryLabel(s.businessCategory) : null} />
                    </li>
                  ))}
                </ul>
                {hasNextPage && (
                  <div className="text-center mt-6">
                    <button
                      onClick={() => fetchNextPage()}
                      disabled={isFetchingNextPage}
                      className="px-8 py-2.5 bg-white border-2 border-primary-300 text-primary-700 font-bold rounded-2xl hover:bg-primary-50 transition-all disabled:opacity-50"
                    >
                      {isFetchingNextPage ? 'Loading…' : `Show more shops (${page.pagination.total - shops.length} more)`}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <p className="text-secondary-500 text-sm">No shops are listed here right now.</p>
            )}
          </Section>

          {/* Products */}
          <Section title={level === 'category' ? `Products from ${categoryLabel} shops in ${placeName}` : `Products from shops in ${placeName}`} id="loc-products">
            {page.products?.length ? (
              <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3 sm:gap-4">
                {page.products.map((p) => (
                  <li key={p._id}><ProductCard product={p} /></li>
                ))}
              </ul>
            ) : (
              <div className="bg-white rounded-2xl border border-secondary-100 p-5 text-sm text-secondary-600">
                <p>No products are listed by these shops yet.</p>
                {level === 'category' && page.relatedCategories?.length > 0 && (
                  <p className="mt-2">
                    Try other categories in {city.name}:{' '}
                    {page.relatedCategories.map((c, i) => (
                      <React.Fragment key={c.value}>
                        {i > 0 && ', '}
                        <Link to={c.path} className="text-primary-600 hover:underline">{businessCategoryLabel(c.value)}</Link>
                      </React.Fragment>
                    ))}
                  </p>
                )}
              </div>
            )}
            {counts.products > (page.products?.length || 0) && (
              <p className="text-xs text-secondary-500 mt-3">
                Showing the {page.products.length} most recently updated of {counts.products}. Each shop page lists everything it sells.
              </p>
            )}
          </Section>

          {/* Services */}
          {page.services?.length > 0 && (
            <Section title={`Services in ${placeName}`} id="loc-services">
              <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {page.services.map((s) => (
                  <li key={s._id}><ServiceCard service={s} /></li>
                ))}
              </ul>
            </Section>
          )}

          <RelatedResearch reports={research} about={placeName} renderLink={(href, children, className) => <Link to={href} className={className}>{children}</Link>} />

          {/* Related locations / categories */}
          {level === 'category' && page.relatedCategories?.length > 0 && (
            <Section title={`Other shop categories in ${city.name}`} id="loc-related-categories">
              <ul className="flex flex-wrap gap-2">
                {page.relatedCategories.map((c) => (
                  <li key={c.value}>
                    <Link to={c.path} className={chip}>{businessCategoryLabel(c.value)} <span className="text-[11px] font-medium opacity-60">({c.shopCount})</span></Link>
                  </li>
                ))}
              </ul>
            </Section>
          )}
          {level === 'category' && page.otherCities?.length > 0 && (
            <Section title={`${categoryLabel} in other cities`} id="loc-other-cities">
              <ul className="flex flex-wrap gap-2">
                {page.otherCities.map((c) => (
                  <li key={c.path}>
                    <Link to={c.path} className={chip}>
                      {c.name}, {c.stateName}
                      {c.distanceKm != null && <span className="text-[11px] font-medium opacity-60">~{c.distanceKm} km</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          )}
          {level === 'city' && page.nearbyCities?.length > 0 && (
            <Section title="Other cities on Buyntra" id="loc-other-cities">
              <ul className="flex flex-wrap gap-2">
                {page.nearbyCities.map((c) => (
                  <li key={c.path}>
                    <Link to={c.path} className={chip}>
                      {c.name}, {c.stateName}
                      {c.distanceKm != null && <span className="text-[11px] font-medium opacity-60">~{c.distanceKm} km</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          )}
          {level === 'state' && page.otherStates?.length > 0 && (
            <Section title="Other states" id="loc-other-states">
              <ul className="flex flex-wrap gap-2">
                {page.otherStates.map((s) => (
                  <li key={s.path}><Link to={s.path} className={chip}>{s.name}</Link></li>
                ))}
              </ul>
            </Section>
          )}

          <p className="text-sm text-secondary-500">
            <BuildingStorefrontIcon className="inline h-4 w-4 mr-1 -mt-0.5" aria-hidden="true" />
            Looking somewhere else? <Link to="/locations" className="text-primary-600 font-semibold hover:underline">See all locations</Link>
          </p>
        </div>
      </div>
    </>
  );
};

export default LocationPage;
