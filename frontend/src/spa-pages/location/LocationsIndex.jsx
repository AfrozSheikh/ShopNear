import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MapPinIcon, MagnifyingGlassIcon, BuildingStorefrontIcon } from '@heroicons/react/24/outline';
import Seo from '../../components/seo/Seo';
import Breadcrumbs from '../../components/seo/Breadcrumbs';
import { pageSchema } from '../../seo/schema';
import { locationPageMeta } from '../../seo/config';
import { locationsApi } from '../../api/locations';
import { locationSlug } from '../../utils/locationUrls';
import { useLocation } from '../../context/LocationContext';

const CRUMBS = [
  { name: 'Home', path: '/' },
  { name: 'Locations', path: '/locations' },
];

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const distanceKm = (a, b) => {
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

/**
 * /locations — every state and city that has shops or services on Buyntra,
 * with a city finder and an optional "closest to me" shortcut that uses the
 * visitor's own location only in the browser.
 */
const LocationsIndex = () => {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['locations-overview'],
    queryFn: () => locationsApi.getOverview().then((res) => res.data),
    staleTime: 5 * 60 * 1000,
  });
  const { location: userLocation, getCurrentLocation, loading: locating } = useLocation();
  const [filter, setFilter] = useState('');

  const states = useMemo(() => data?.states || [], [data]);
  const allCities = useMemo(
    () => states.flatMap((s) => s.cities.map((c) => ({ ...c, stateName: s.name, stateSlug: s.slug }))),
    [states]
  );

  // Matches on the normalised name, so "pune", "PUNE" and "Pune" all find Pune.
  const needle = locationSlug(filter);
  const matches = needle
    ? allCities.filter((c) => c.slug.includes(needle) || locationSlug(c.stateName).includes(needle)).slice(0, 8)
    : [];

  const nearest = useMemo(() => {
    if (!userLocation?.lat || !allCities.length) return null;
    return allCities
      .filter((c) => c.centroid)
      .map((c) => ({ city: c, km: distanceKm(userLocation, c.centroid) }))
      .sort((a, b) => a.km - b.km)[0] || null;
  }, [userLocation, allCities]);

  const meta = locationPageMeta(data);
  const cityCount = allCities.length;

  return (
    <>
      <Seo
        title={meta.title}
        description={meta.description}
        path="/locations"
        noindex={!isLoading && !states.length}
        jsonLd={states.length ? pageSchema({
          path: '/locations',
          name: 'Shops & Services by Location',
          description: meta.description,
          pageType: 'CollectionPage',
          breadcrumbs: CRUMBS,
          itemList: { items: allCities, itemPath: (c) => c.path },
        }) : undefined}
      />
      <div className="min-h-screen bg-secondary-50">
        <div className="bg-white border-b border-secondary-100">
          <div className="container-custom py-8">
            <Breadcrumbs items={CRUMBS} className="mb-4" />
            <h1 className="text-2xl sm:text-3xl font-extrabold text-secondary-900">Shops &amp; Services by Location</h1>
            <p className="text-secondary-600 text-sm mt-1 max-w-2xl">
              {cityCount
                ? `Browse the ${plural(cityCount, 'city', 'cities')} where shops and services are listed on Buyntra, grouped by state.`
                : 'Browse local shops and services on Buyntra by state and city.'}
            </p>

            {/* City finder + closest city */}
            {cityCount > 0 && (
              <div className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
                <div className="relative">
                  <label htmlFor="city-finder" className="sr-only">Find a city</label>
                  <input
                    id="city-finder"
                    type="search"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    placeholder="Find a city or state…"
                    autoComplete="off"
                    className="w-full px-4 py-2.5 pl-10 border border-secondary-200 rounded-xl text-sm bg-secondary-50 focus:outline-none focus:ring-2 focus:ring-primary-400 focus:bg-white transition-all"
                  />
                  <MagnifyingGlassIcon className="absolute left-3 top-2.5 h-5 w-5 text-secondary-400" aria-hidden="true" />
                  {needle && (
                    <ul className="mt-2 bg-white border border-secondary-100 rounded-xl shadow-sm divide-y divide-secondary-100">
                      {matches.length ? matches.map((c) => (
                        <li key={c.path}>
                          <Link to={c.path} className="flex items-center justify-between px-4 py-2.5 text-sm hover:bg-secondary-50">
                            <span className="font-semibold text-secondary-900">{c.name}, <span className="font-normal text-secondary-500">{c.stateName}</span></span>
                            <span className="text-xs text-secondary-500">{plural(c.shopCount, 'shop')}</span>
                          </Link>
                        </li>
                      )) : (
                        <li className="px-4 py-2.5 text-sm text-secondary-500">No listed city matches “{filter}”.</li>
                      )}
                    </ul>
                  )}
                </div>
                <div className="text-sm">
                  {nearest ? (
                    <p className="text-secondary-600">
                      Closest to you:{' '}
                      <Link to={nearest.city.path} className="font-semibold text-primary-600 hover:text-primary-700">
                        {nearest.city.name}, {nearest.city.stateName}
                      </Link>{' '}
                      <span className="text-secondary-400">(~{Math.round(nearest.km)} km)</span>
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => getCurrentLocation()}
                      disabled={locating}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-secondary-200 bg-white font-semibold text-secondary-700 hover:border-primary-300 hover:text-primary-700 disabled:opacity-60 transition-colors"
                    >
                      <MapPinIcon className="h-4 w-4" aria-hidden="true" />
                      {locating ? 'Finding you…' : 'Use my location'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="container-custom py-8">
          {isLoading && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-36 rounded-2xl bg-white border border-secondary-100 animate-pulse" />
              ))}
            </div>
          )}

          {isError && (
            <div className="text-center py-16">
              <p className="text-secondary-600 mb-4">Locations could not be loaded right now.</p>
              <button onClick={() => refetch()} className="btn-primary">Try again</button>
            </div>
          )}

          {!isLoading && !isError && !states.length && (
            <div className="text-center py-16">
              <BuildingStorefrontIcon className="h-12 w-12 mx-auto text-secondary-300 mb-3" />
              <p className="text-secondary-600 mb-4">No shops are listed by location yet.</p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link to="/shops" className="btn-primary">Browse shops near you</Link>
                <Link to="/sell" className="btn-outline">List your shop</Link>
              </div>
            </div>
          )}

          {states.length > 0 && (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {states.map((state) => (
                <li key={state.slug} className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-5">
                  <h2 className="text-lg font-extrabold text-secondary-900">
                    <Link to={state.path} className="hover:text-primary-600 transition-colors">{state.name}</Link>
                  </h2>
                  <p className="text-xs text-secondary-500 mt-0.5 mb-3">
                    {plural(state.shopCount, 'shop')}
                    {state.serviceCount ? ` · ${plural(state.serviceCount, 'service')}` : ''}
                    {state.productCount ? ` · ${plural(state.productCount, 'product')}` : ''}
                  </p>
                  <ul className="flex flex-wrap gap-2">
                    {state.cities.map((city) => (
                      <li key={city.slug}>
                        <Link
                          to={city.path}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[13px] font-semibold border border-secondary-200 bg-white text-secondary-700 hover:border-primary-300 hover:text-primary-700 transition-colors"
                        >
                          {city.name}
                          <span className="text-[11px] font-medium opacity-60">({city.shopCount + city.serviceCount})</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
};

export default LocationsIndex;
