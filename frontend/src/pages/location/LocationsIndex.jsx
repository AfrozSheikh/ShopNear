import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MagnifyingGlassIcon, MapPinIcon } from '@heroicons/react/24/outline';
import Seo from '../../components/seo/Seo';
import { breadcrumbSchema, itemListSchema } from '../../seo/schema';
import { locationsIndexMeta } from '../../seo/metadata';
import { useLocation as useUserLocation } from '../../context/LocationContext';
import { useLocationIndex, locationKey } from '../../hooks/useCityPage';
import { calculateDistance } from '../../utils/helpers';
import { LocationHeader, LocationLoading, LocationNotFound, describeCounts } from '../../components/location/LocationShell';

/**
 * /locations — every state and city with approved listings on Buyntra.
 * "Nearest to you" is worked out in the browser from the visitor's location;
 * their coordinates are never sent anywhere by this page.
 */
const LocationsIndex = () => {
  const { data, isLoading, error, refetch } = useLocationIndex();
  const { location: userLocation } = useUserLocation();
  const [query, setQuery] = useState('');

  const cities = useMemo(
    () => (data?.states || []).flatMap((s) => s.cities.map((c) => ({ ...c, stateName: s.name }))),
    [data]
  );

  const matches = useMemo(() => {
    const q = locationKey(query);
    if (!q) return [];
    return cities
      .filter((c) => locationKey(c.name).includes(q) || locationKey(c.stateName).includes(q) || c.keys.some((k) => k.includes(q)))
      .slice(0, 8);
  }, [cities, query]);

  const nearest = useMemo(() => {
    if (!userLocation?.lat || !userLocation?.lng) return [];
    return cities
      .filter((c) => c.centroid)
      .map((c) => ({ ...c, km: Number(calculateDistance(userLocation.lat, userLocation.lng, c.centroid.lat, c.centroid.lng)) }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 3);
  }, [cities, userLocation]);

  if (isLoading) return <LocationLoading />;
  if (error || !data) return <LocationNotFound error={error} onRetry={refetch} />;

  const totals = data.states.reduce(
    (t, s) => ({ shops: t.shops + s.shopCount, products: t.products + s.productCount, services: t.services + s.serviceCount }),
    { shops: 0, products: 0, services: 0 }
  );

  return (
    <div className="min-h-screen bg-secondary-50">
      <Seo
        pageType="CollectionPage"
        {...locationsIndexMeta({ data })}
        jsonLd={data.indexable ? [
          breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Locations', path: '/locations' }]),
          itemListSchema('Cities on Buyntra', cities.filter((c) => c.indexable).map((c) => ({ name: `${c.name}, ${c.stateName}`, path: c.path })), '/locations', 'cities'),
        ] : undefined}
      />

      <LocationHeader
        breadcrumbs={[{ name: 'Home', to: '/' }, { name: 'Locations' }]}
        title="Browse by location"
        subtitle={`${describeCounts(totals)} from local businesses in ${cities.length} ${cities.length === 1 ? 'city' : 'cities'}. Pick a city to see what is available there.`}
      >
        <div className="relative max-w-md pt-1">
          <label htmlFor="location-search" className="sr-only">Search for a city or state</label>
          <input
            id="location-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a city or state…"
            autoComplete="off"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-secondary-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-400"
          />
          <MagnifyingGlassIcon className="absolute left-3.5 top-4 h-4 w-4 text-secondary-400" aria-hidden="true" />
          {query && (
            <ul className="absolute z-20 mt-1 w-full bg-white border border-secondary-100 rounded-xl shadow-lg overflow-hidden" aria-label="Matching locations">
              {matches.length === 0 ? (
                <li className="px-4 py-3 text-sm text-secondary-500">No listings in a place matching “{query}” yet.</li>
              ) : (
                matches.map((c) => (
                  <li key={c.path}>
                    <Link to={c.path} className="flex justify-between gap-3 px-4 py-2.5 text-sm hover:bg-secondary-50">
                      <span className="text-secondary-900">{c.name}, <span className="text-secondary-500">{c.stateName}</span></span>
                      <span className="text-secondary-400 tabular-nums">{c.shopCount + c.serviceCount}</span>
                    </Link>
                  </li>
                ))
              )}
            </ul>
          )}
        </div>
      </LocationHeader>

      <div className="container-custom py-8 space-y-8">
        {nearest.length > 0 && (
          <section aria-labelledby="nearest-heading" className="bg-white rounded-2xl border border-secondary-100 p-4 sm:p-5">
            <h2 id="nearest-heading" className="text-base font-extrabold text-secondary-900 flex items-center gap-2">
              <MapPinIcon className="h-5 w-5 text-primary-600" aria-hidden="true" /> Closest to your location
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {nearest.map((c) => (
                <li key={c.path}>
                  <Link to={c.path} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary-50 text-primary-700 text-sm font-semibold hover:bg-primary-100">
                    {c.name} <span className="font-normal text-primary-600/70">{Math.round(c.km)} km</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="states-heading" className="space-y-4">
          <h2 id="states-heading" className="text-lg sm:text-xl font-extrabold text-secondary-900">States and cities</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.states.map((s) => (
              <li key={s.slug} className="bg-white rounded-2xl border border-secondary-100 p-4 sm:p-5 min-w-0">
                <Link to={s.path} className="font-bold text-secondary-900 hover:text-primary-600">{s.name}</Link>
                <p className="text-xs text-secondary-500 mt-0.5">{describeCounts({ shops: s.shopCount, products: s.productCount, services: s.serviceCount })}</p>
                <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
                  {s.cities.map((c) => (
                    <li key={c.slug}>
                      <Link to={c.path} className="text-sm text-primary-600 hover:text-primary-700 hover:underline">
                        {c.name} <span className="text-secondary-400 tabular-nums">({c.shopCount + c.serviceCount})</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
};

export default LocationsIndex;
