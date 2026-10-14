import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Seo from '../../components/seo/Seo';
import { breadcrumbSchema, itemListSchema } from '../../seo/schema';
import { stateMeta } from '../../seo/metadata';
import { locationsApi } from '../../api/locations';
import { BUSINESS_CATEGORIES } from '../../utils/constants';
import LocationListings from '../../components/location/LocationListings';
import {
  LocationHeader,
  LocationLoading,
  LocationNotFound,
  RelatedBlock,
  LinkChips,
  describeCounts,
} from '../../components/location/LocationShell';

const categoryLabel = (value) => BUSINESS_CATEGORIES.find((c) => c.value === value)?.label || value;

/**
 * /locations/:state — the cities in a state that have listings, its shop
 * categories, and its shops, products and services. Indexed only when it
 * covers two or more indexable cities (otherwise it would repeat one city page).
 */
const StateLocation = () => {
  const { state } = useParams();
  const [firstShops, setFirstShops] = useState([]);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['location-page', state],
    queryFn: async () => (await locationsApi.getState(state)).data,
    staleTime: 5 * 60 * 1000,
    retry: (count, err) => count < 2 && !(err?.response?.status < 500),
  });

  if (isLoading) return <LocationLoading />;
  if (error || !data) return <LocationNotFound error={error} onRetry={refetch} />;

  const { state: st, counts, cities, categories } = data;

  return (
    <div className="min-h-screen bg-secondary-50">
      <Seo
        pageType="CollectionPage"
        {...stateMeta({ data })}
        jsonLd={st.indexable ? [
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Locations', path: '/locations' },
            { name: st.name, path: st.path },
          ]),
          itemListSchema(`Cities in ${st.name}`, cities.map((c) => ({ name: c.name, path: c.path })), st.path, 'cities'),
          firstShops.length > 0 && itemListSchema(`Shops in ${st.name}`, firstShops.map((s) => ({ name: s.name, path: `/shops/${s._id}` })), st.path, 'shops'),
        ] : undefined}
      />

      <LocationHeader
        breadcrumbs={[{ name: 'Home', to: '/' }, { name: 'Locations', to: '/locations' }, { name: st.name }]}
        title={`Shops and services in ${st.name}`}
        subtitle={`${describeCounts(counts)} from local businesses in ${cities.length} ${cities.length === 1 ? 'city' : 'cities'}.`}
      >
        <div className="pt-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-secondary-400 mb-2">Cities in {st.name}</p>
          <LinkChips
            label={`Cities in ${st.name}`}
            items={cities.map((c) => ({ key: c.slug, name: c.name, to: c.path, count: c.shopCount + c.serviceCount }))}
          />
        </div>
      </LocationHeader>

      <div className="container-custom py-8 space-y-10">
        {categories.length > 0 && (
          <section className="space-y-3" aria-labelledby="state-categories">
            <h2 id="state-categories" className="text-lg sm:text-xl font-extrabold text-secondary-900">Shop categories in {st.name}</h2>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((c) => (
                <li key={c.value} className="bg-white rounded-xl border border-secondary-100 px-4 py-3 min-w-0">
                  <p className="font-semibold text-secondary-900 text-sm">
                    {categoryLabel(c.value)} <span className="text-secondary-400 font-normal tabular-nums">· {c.shopCount} {c.shopCount === 1 ? 'shop' : 'shops'}</span>
                  </p>
                  {c.cityPages.length > 0 && (
                    <p className="text-xs text-secondary-500 mt-1">
                      {c.cityPages.map((p, i) => (
                        <React.Fragment key={p.path}>
                          {i > 0 && ', '}
                          <Link to={p.path} className="text-primary-600 hover:underline">
                            {categoryLabel(c.value)} in {p.name}
                          </Link>
                        </React.Fragment>
                      ))}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        <LocationListings scope={{ state: st.slug }} type="shops" title="Shops" initialTotal={counts.shops} onFirstPage={setFirstShops} />
        {counts.products > 0 && <LocationListings scope={{ state: st.slug }} type="products" title="Products" searchable />}
        {counts.services > 0 && <LocationListings scope={{ state: st.slug }} type="services" title="Services" />}

        <RelatedBlock
          title="Other states"
          items={(data.otherStates || []).map((s) => ({ name: s.name, to: s.path }))}
        />
      </div>
    </div>
  );
};

export default StateLocation;
