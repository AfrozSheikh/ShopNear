import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Seo from '../../components/seo/Seo';
import { breadcrumbSchema, itemListSchema } from '../../seo/schema';
import { cityMeta } from '../../seo/metadata';
import { locationsApi } from '../../api/locations';
import { BUSINESS_CATEGORIES } from '../../utils/constants';
import LocationListings from '../../components/location/LocationListings';
import RelatedResearch from '../../components/research/RelatedResearch';
import AiContentSection, { useAiContent } from '../../components/ai/AiContentSection';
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
 * /locations/:state/:city and /locations/:state/:city/:category
 *
 * Everything shown comes from approved listings in that city. A city page is
 * indexed only when it has enough listings to be more than a copy of one shop
 * page; category pages exist only when they do (see bd/src/utils/locations.js).
 */
const CityLocation = () => {
  const { state, city, category } = useParams();
  const ai = useAiContent('location', [state, city, category].filter(Boolean).join('/'));
  const [firstShops, setFirstShops] = useState([]);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['location-page', state, city, category || ''],
    queryFn: async () =>
      (category ? await locationsApi.getCategory(state, city, category) : await locationsApi.getCity(state, city)).data,
    staleTime: 5 * 60 * 1000,
    retry: (count, err) => count < 2 && !(err?.response?.status < 500),
  });

  if (isLoading) return <LocationLoading />;
  if (error || !data) return <LocationNotFound error={error} onRetry={refetch} />;

  const { state: st, city: ct, counts } = data;
  const cat = data.category;
  const label = cat ? categoryLabel(cat.value) : null;
  const path = cat ? `${ct.path}/${cat.slug}` : ct.path;
  const indexable = cat ? data.indexable : ct.indexable;
  const scope = { state: st.slug, city: ct.slug, ...(cat && { category: cat.slug }) };

  const crumbs = [
    { name: 'Home', to: '/' },
    { name: 'Locations', to: '/locations' },
    { name: st.name, to: st.path },
    { name: ct.name, to: ct.path },
    cat && { name: label },
  ].filter(Boolean);

  const title = cat ? `${label} shops in ${ct.name}, ${st.name}` : `Shops, products and services in ${ct.name}, ${st.name}`;

  const categoryChips = (cat ? data.otherCategories : data.categories || []).map((c) => ({
    key: c.value,
    name: categoryLabel(c.value),
    count: c.shopCount,
    to: c.path,
  }));

  return (
    <div className="min-h-screen bg-secondary-50">
      <Seo
        pageType="CollectionPage"
        {...cityMeta({ data, ai: ai.data })}
        jsonLd={indexable ? [
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Locations', path: '/locations' },
            { name: st.name, path: st.path },
            { name: ct.name, path: ct.path },
            ...(cat ? [{ name: label, path }] : []),
          ]),
          firstShops.length > 0 && itemListSchema(title, firstShops.map((s) => ({ name: s.name, path: `/shops/${s._id}` })), path, 'shops'),
        ] : undefined}
      />

      <LocationHeader
        breadcrumbs={crumbs}
        title={cat ? `${label} shops in ${ct.name}` : `Shops, products and services in ${ct.name}`}
        subtitle={cat
          ? `${cat.shopCount} ${label.toLowerCase()} shops in ${ct.name}, ${st.name} on Buyntra.`
          : `${describeCounts(counts)} from local businesses in ${ct.name}, ${st.name}.`}
      >
        {categoryChips.length > 0 && (
          <div className="pt-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-secondary-400 mb-2">
              {cat ? `Other categories in ${ct.name}` : `Shop categories in ${ct.name}`}
            </p>
            <LinkChips items={categoryChips} label="Shop categories" />
          </div>
        )}
      </LocationHeader>

      <div className="container-custom py-8 space-y-10">
        <LocationListings
          scope={scope}
          type="shops"
          title={cat ? `${label} shops` : 'Shops'}
          initialTotal={cat ? cat.shopCount : counts.shops}
          onFirstPage={setFirstShops}
        />
        {(cat || counts.products > 0) && (
          <LocationListings scope={scope} type="products" title={cat ? `Products from these shops` : 'Products'} searchable hideWhenEmpty={Boolean(cat)} />
        )}
        {(cat || counts.services > 0) && (
          <LocationListings scope={scope} type="services" title="Services" hideWhenEmpty={Boolean(cat)} />
        )}

        {indexable && <AiContentSection data={ai.data} title={cat ? `About ${label.toLowerCase()} shops in ${ct.name}` : `About Buyntra in ${ct.name}`} className="max-w-3xl" />}

        <div className="grid gap-8 md:grid-cols-2">
          {cat ? (
            <RelatedBlock
              title={`${label} in other cities`}
              items={(data.sameCategoryElsewhere || []).map((c) => ({ name: `${c.name}, ${c.stateName}`, to: c.path, count: c.shopCount }))}
            />
          ) : (
            <RelatedBlock
              title={`Places near ${ct.name}`}
              items={(data.nearby || []).map((n) => ({ name: `${n.name} · ${n.km} km`, to: n.path }))}
            />
          )}
          {!cat && (
            <RelatedBlock
              title={`Other cities in ${st.name}`}
              items={(data.otherCities || []).map((c) => ({ name: c.name, to: c.path }))}
            />
          )}
        </div>

        {!cat && <RelatedResearch state={st.slug} city={ct.slug} title={`Research about ${ct.name}`} />}
      </div>
    </div>
  );
};

export default CityLocation;
