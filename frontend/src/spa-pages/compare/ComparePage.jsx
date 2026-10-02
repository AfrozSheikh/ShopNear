import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowPathIcon, ArrowsRightLeftIcon, InformationCircleIcon, XMarkIcon } from '@heroicons/react/24/outline';
import Seo from '../../components/seo/Seo';
import Breadcrumbs from '../../components/seo/Breadcrumbs';
import ComparisonTable from '../../components/compare/ComparisonTable';
import ComparisonSummary from '../../components/compare/ComparisonSummary';
import RelatedComparisons from '../../components/compare/RelatedComparisons';
import { Skeleton, SkeletonScreen } from '../../components/ui/Skeleton';
import { compareApi } from '../../api/compare';
import { useCompare } from '../../context/CompareContext';
import { COMPARISON_MIN_ITEMS, COMPARISON_TYPES, isComparisonType } from '../../config/comparison';
import { comparisonMeta, normalizeComparisonData } from '../../utils/comparison';
import { categoryPath } from '../../utils/catalogUrls';
import { pageSchema } from '../../seo/schema';
import { cleanPlaceName } from '../../utils/locationUrls';

const routerLink = (href, children, className) => (
  <Link to={href} className={className}>{children}</Link>
);

const ROOT_CRUMBS = [
  { name: 'Home', path: '/' },
  { name: 'Compare', path: '/compare' },
];

/* ── States ─────────────────────────────────────────────────────────────── */

const CompareSkeleton = () => (
  <SkeletonScreen label="Loading comparison">
    <div className="container-custom space-y-4 py-6 sm:py-8">
      <Skeleton className="h-3 w-40" />
      <Skeleton className="h-8 w-3/4 max-w-xl" />
      <Skeleton className="h-4 w-full max-w-2xl" />
      <div className="overflow-hidden rounded-2xl border border-secondary-200 bg-white">
        <div className="grid grid-cols-[8rem_1fr_1fr] gap-4 border-b border-secondary-200 p-4 sm:grid-cols-[11rem_1fr_1fr]">
          <span />
          {[0, 1].map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton rounded="rounded-xl" className="aspect-square w-full max-w-[9rem]" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ))}
        </div>
        {Array.from({ length: 7 }).map((_, r) => (
          <div key={r} className="grid grid-cols-[8rem_1fr_1fr] gap-4 border-b border-secondary-100 p-4 last:border-0 sm:grid-cols-[11rem_1fr_1fr]">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-3.5 w-2/3" />
            <Skeleton className="h-3.5 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  </SkeletonScreen>
);

const StateMessage = ({ title, body, children }) => (
  <div className="container-custom py-12 sm:py-16">
    <div className="mx-auto max-w-md rounded-2xl border border-secondary-200 bg-white p-6 text-center sm:p-8">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
        <ArrowsRightLeftIcon className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="text-xl font-bold text-secondary-900">{title}</h1>
      {body && <p className="mt-2 text-sm text-secondary-500">{body}</p>}
      {children && <div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  </div>
);

const BrowseLinks = () => (
  <>
    {Object.values(COMPARISON_TYPES).map((t) => (
      <Link
        key={t.browsePath}
        to={t.browsePath}
        className="rounded-xl border border-secondary-200 px-4 py-2 text-sm font-semibold text-secondary-700 hover:border-primary-300 hover:text-primary-700"
      >
        Browse {t.plural}
      </Link>
    ))}
  </>
);

/* ── /compare — what is in the tray ─────────────────────────────────────── */

const CompareLanding = () => {
  const navigate = useNavigate();
  const { type, items, canCompare, comparePath, remove } = useCompare();
  const seo = (
    <Seo
      title="Compare Products, Services & Shops"
      description="Pick products, services or shops on Buyntra and compare them side by side."
      path="/compare"
      noindex
    />
  );

  if (!items.length) {
    return (
      <>
        {seo}
        <StateMessage
          title={`Select at least ${COMPARISON_MIN_ITEMS} items to compare`}
          body="Tap “Compare” on any product, service or shop to add it here, then compare them side by side."
        >
          <BrowseLinks />
        </StateMessage>
      </>
    );
  }

  const meta = COMPARISON_TYPES[type];
  return (
    <>
      {seo}
      <div className="container-custom max-w-2xl py-8">
        <h1 className="text-2xl font-bold text-secondary-900">Compare {meta.plural}</h1>
        <ul className="mt-5 space-y-2">
          {items.map((item) => (
            <li key={item.key} className="flex items-center justify-between gap-3 rounded-xl border border-secondary-200 bg-white px-4 py-3">
              <span className="min-w-0 truncate text-sm font-medium text-secondary-800">{item.name}</span>
              <button
                type="button"
                onClick={() => remove(item.key)}
                aria-label={`Remove ${item.name} from comparison`}
                className="rounded-full p-1.5 text-secondary-500 hover:bg-secondary-100 hover:text-secondary-800"
              >
                <XMarkIcon className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!canCompare}
            onClick={() => comparePath && navigate(comparePath)}
            className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-3 text-sm font-bold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-secondary-200 disabled:text-secondary-500"
          >
            <ArrowsRightLeftIcon className="h-4 w-4" aria-hidden="true" />
            Compare now
          </button>
          {!canCompare && (
            <p className="text-sm text-secondary-500">
              Add {COMPARISON_MIN_ITEMS - items.length} more {meta.singular} from{' '}
              <Link to={meta.browsePath} className="font-semibold text-primary-700 hover:underline">{meta.plural}</Link>.
            </p>
          )}
        </div>
      </div>
    </>
  );
};

/* ── /compare/:type/:segment ────────────────────────────────────────────── */

const ComparisonView = ({ type, segment }) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const queryClient = useQueryClient();
  const { replaceWith } = useCompare();
  const [onlyDifferences, setOnlyDifferences] = useState(false);

  const { data, error, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['comparison', type, segment],
    queryFn: () => compareApi.getComparison(type, segment),
    retry: (count, err) => count < 1 && !err?.response,
    staleTime: 60 * 1000,
  });

  // One URL per comparison: picks made in any order (or by listing id) settle
  // on the canonical, slug-based path.
  useEffect(() => {
    if (data?.canonicalPath && decodeURIComponent(pathname) !== data.canonicalPath) {
      // Seed the canonical URL's cache entry so the redirect does not refetch.
      queryClient.setQueryData(['comparison', type, data.canonicalPath.split('/').pop()], data);
      navigate(data.canonicalPath, { replace: true });
    }
  }, [data, pathname, navigate, queryClient, type]);

  const rows = useMemo(() => (data ? normalizeComparisonData(data.type, data.items) : []), [data]);

  if (isLoading) return <CompareSkeleton />;

  if (error || !data) {
    const status = error?.response?.status;
    if (status === 404 || status === 400) {
      return (
        <>
          <Seo title="Comparison not available" path={pathname} noindex />
          <StateMessage
            title="These items are no longer available for comparison"
            body={error?.response?.data?.message || 'One or more of them may have been removed or is no longer listed.'}
          >
            <BrowseLinks />
          </StateMessage>
        </>
      );
    }
    return (
      <>
        <Seo title="Comparison" path={pathname} noindex />
        <StateMessage title="Unable to load comparison" body="Please check your connection and try again.">
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2 text-sm font-bold text-white hover:bg-primary-700"
          >
            <ArrowPathIcon className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
            Try again
          </button>
        </StateMessage>
      </>
    );
  }

  const meta = comparisonMeta(data);
  const { items, context = {} } = data;
  const crumbs = [...ROOT_CRUMBS, { name: meta.heading, path: data.canonicalPath }];
  const categoryLink = context.subcategory && context.category
    ? categoryPath(context.category.slug, context.subcategory.slug)
    : null;
  const tableId = 'comparison-table';

  return (
    <div className="bg-secondary-50 pb-28 md:pb-12">
      <Seo
        title={meta.title}
        description={meta.description}
        path={data.canonicalPath}
        noindex={!data.indexable}
        jsonLd={data.indexable ? pageSchema({
          path: data.canonicalPath,
          name: meta.heading,
          description: meta.description,
          breadcrumbs: crumbs,
          itemList: { items, itemPath: (item) => item.href },
        }) : undefined}
      />
      <div className="container-custom space-y-5 py-5 sm:space-y-6 sm:py-8">
        <Breadcrumbs items={crumbs} />

        <header className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-primary-600">
            Compare {COMPARISON_TYPES[type].plural}
            {context.city ? ` in ${cleanPlaceName(context.city)}` : ''}
          </p>
          <h1 className="text-2xl font-bold leading-tight text-secondary-900 sm:text-3xl">{meta.heading}</h1>
          <p className="max-w-3xl text-sm text-secondary-600 sm:text-base">{meta.intro}</p>
        </header>

        {data.unavailableCount > 0 && (
          <p role="status" className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <InformationCircleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {data.unavailableCount === 1 ? 'One item' : `${data.unavailableCount} items`} in this comparison
            {data.unavailableCount === 1 ? ' is' : ' are'} no longer available and {data.unavailableCount === 1 ? 'was' : 'were'} left out.
          </p>
        )}
        {type === 'products' && !context.sameSubcategory && (
          <p className="flex items-start gap-2 rounded-xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-600">
            <InformationCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-secondary-400" aria-hidden="true" />
            These products are from different categories, so some details apply to only one of them.
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-secondary-700">
            <input
              type="checkbox"
              checked={onlyDifferences}
              onChange={(e) => setOnlyDifferences(e.target.checked)}
              aria-controls={tableId}
              className="h-4 w-4 rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
            />
            Show only differences
          </label>
          <button
            type="button"
            onClick={() => {
              // Back into the tray, then to the listing so items can be added or removed.
              replaceWith(type, items.map((i) => ({ key: i.id, name: i.name, image: i.image })));
              navigate(COMPARISON_TYPES[type].browsePath);
            }}
            className="text-sm font-semibold text-primary-700 hover:underline"
          >
            Edit this comparison
          </button>
        </div>

        <ComparisonTable
          id={tableId}
          caption={`${meta.heading}: side-by-side comparison`}
          items={items}
          rows={rows}
          showOnlyDifferences={onlyDifferences}
          renderLink={routerLink}
        />

        <ComparisonSummary items={items} rows={rows} />

        <nav aria-label="Compared items" className="flex flex-wrap gap-2">
          {items.map((item) => (
            <Link
              key={item.key}
              to={item.href}
              className="rounded-xl border border-secondary-200 bg-white px-3 py-2 text-sm font-medium text-secondary-700 hover:border-primary-300 hover:text-primary-700"
            >
              View {item.name}
            </Link>
          ))}
          {categoryLink && (
            <Link
              to={categoryLink}
              className="rounded-xl border border-secondary-200 bg-white px-3 py-2 text-sm font-medium text-secondary-700 hover:border-primary-300 hover:text-primary-700"
            >
              More in {context.subcategory.name}
            </Link>
          )}
        </nav>

        <RelatedComparisons comparisons={data.related} renderLink={routerLink} />
      </div>
    </div>
  );
};

const ComparePage = () => {
  const { type, segment } = useParams();
  if (!type && !segment) return <CompareLanding />;
  if (!isComparisonType(type) || !segment) {
    return (
      <>
        <Seo title="Comparison not available" noindex />
        <StateMessage title="This comparison link is not valid">
          <BrowseLinks />
        </StateMessage>
      </>
    );
  }
  return <ComparisonView key={`${type}/${segment}`} type={type} segment={segment.toLowerCase()} />;
};

export default ComparePage;
