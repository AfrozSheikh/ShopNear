import React, { useMemo } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ScaleIcon, CheckCircleIcon, InformationCircleIcon } from '@heroicons/react/24/outline';
import Seo from '../../components/seo/Seo';
import Breadcrumbs from '../../components/seo/Breadcrumbs';
import ComparisonTable from '../../components/compare/ComparisonTable';
import { comparisonMeta } from '../../seo/metadata';
import AiContentSection, { useAiContent } from '../../components/ai/AiContentSection';
import { Spinner } from '../../components/ui/Loader';
import { compareApi } from '../../api/compare';
import { useCompare } from '../../context/CompareContext';
import { ROW_BUILDERS, commonRows } from '../../utils/comparison';
import { getProductImage, getServiceImage, getShopImage } from '../../utils/imageUrl';
import {
  COMPARISON_MIN_ITEMS,
  COMPARISON_TYPES,
  comparisonPath,
  parseComparisonIds,
} from '../../config/comparison';

const IMAGE_OF = { products: getProductImage, services: getServiceImage, shops: getShopImage };

const listNames = (names) =>
  names.length <= 2 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

/* ── /compare — what the visitor has picked so far ── */
const CompareSelections = () => {
  const { selected } = useCompare();
  const types = Object.entries(COMPARISON_TYPES);
  return (
    <div className="container-custom py-10 max-w-3xl space-y-6">
      <Seo title="Compare" noindex />
      <h1 className="text-2xl sm:text-3xl font-extrabold text-secondary-900 flex items-center gap-2">
        <ScaleIcon className="h-7 w-7 text-primary-600" aria-hidden="true" /> Compare
      </h1>
      <p className="text-secondary-600">
        Use the <strong>Compare</strong> button on a product, service or shop page to add it here. Pick at least {COMPARISON_MIN_ITEMS} of the same kind.
      </p>
      <ul className="grid gap-3 sm:grid-cols-3">
        {types.map(([type, cfg]) => {
          const items = selected[type] || [];
          return (
            <li key={type} className="bg-white rounded-2xl border border-secondary-100 p-4">
              <p className="font-semibold text-secondary-900">{cfg.label}</p>
              <p className="text-sm text-secondary-500">{items.length ? items.map((i) => i.name).join(', ') : 'None selected'}</p>
              {items.length >= COMPARISON_MIN_ITEMS ? (
                <Link to={comparisonPath(type, items.map((i) => i.id))} className="mt-3 inline-block text-sm font-semibold text-primary-600 hover:underline">
                  Compare {items.length} {cfg.label.toLowerCase()} →
                </Link>
              ) : (
                <Link to={`/${type}`} className="mt-3 inline-block text-sm font-semibold text-primary-600 hover:underline">
                  Browse {cfg.label.toLowerCase()} →
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

const Message = ({ title, children }) => (
  <div className="container-custom py-16 max-w-lg text-center space-y-4">
    <Seo title={title} noindex />
    <h1 className="text-2xl font-extrabold text-secondary-900">{title}</h1>
    {children}
  </div>
);

/* ── /compare/:type/:ids ── */
const ComparisonView = ({ type, ids }) => {
  const navigate = useNavigate();
  const cfg = COMPARISON_TYPES[type];

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['compare', type, ids.join(',')],
    queryFn: async () => (await compareApi.compare(type, ids)).data,
    staleTime: 60 * 1000,
    retry: (count, err) => count < 2 && !(err?.response?.status < 500),
  });
  // Reviewed explanation of the differences, if one was published for this exact comparison.
  const ai = useAiContent('comparison', `${type}:${ids.join('-vs-')}`);

  const items = data?.items || [];
  const rows = useMemo(() => (items.length ? ROW_BUILDERS[type](items) : []), [items, type]);

  if (isLoading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center" role="status" aria-label="Loading comparison">
        <Spinner size="lg" />
      </div>
    );
  }
  if (error) {
    const invalid = error?.response?.status === 400;
    return (
      <Message title={invalid ? 'This comparison link is not valid' : 'Unable to load comparison'}>
        <p className="text-secondary-500">{invalid ? 'Pick the items again to build a new comparison.' : 'Please try again.'}</p>
        <div className="flex justify-center gap-3">
          {!invalid && <button type="button" onClick={() => refetch()} className="btn-primary">Try again</button>}
          <Link to="/compare" className="btn-outline">Your selections</Link>
        </div>
      </Message>
    );
  }

  const unavailableCount = data.unavailable.length;
  if (items.length < COMPARISON_MIN_ITEMS) {
    return (
      <Message title="Not enough items to compare">
        <p className="text-secondary-500">
          {unavailableCount > 0 && `${unavailableCount === 1 ? 'One item is' : `${unavailableCount} items are`} no longer available for comparison. `}
          Select at least {COMPARISON_MIN_ITEMS} {cfg.label.toLowerCase()} to compare.
        </p>
        {items[0] && (
          <p><Link to={cfg.detailPath(items[0]._id)} className="text-primary-600 font-semibold hover:underline">View {items[0].name}</Link></p>
        )}
        <Link to={`/${type}`} className="btn-primary">Browse {cfg.label.toLowerCase()}</Link>
      </Message>
    );
  }

  const names = items.map((i) => i.name);
  const columns = items.map((i) => ({ id: String(i._id), name: i.name, href: cfg.detailPath(i._id), image: IMAGE_OF[type](i) }));
  const common = commonRows(rows);
  const cities = new Set(items.map((i) => (i.shop?.address?.city || i.address?.city || '').toLowerCase()).filter(Boolean));
  const categories = type === 'products' ? new Set(items.map((i) => i.meta?.catalogCategoryName).filter(Boolean)) : new Set();
  const path = comparisonPath(type, items.map((i) => String(i._id)));

  const removeColumn = (id) => navigate(comparisonPath(type, items.map((i) => String(i._id)).filter((x) => x !== id)));

  return (
    <div className="min-h-screen bg-secondary-50">
      {/* Visitor-built combinations are useful to the visitor but not as search
          results, so they stay out of the index and the sitemap. */}
      <Seo {...comparisonMeta({ names, aspects: rows.map((r) => r.label.toLowerCase()), path })} />
      <div className="bg-white border-b border-secondary-100">
        <div className="container-custom py-6 space-y-3">
          <Breadcrumbs items={[{ name: 'Home', to: '/' }, { name: 'Compare', to: '/compare' }, { name: `${cfg.label}` }]} />
          <h1 className="text-2xl sm:text-3xl font-extrabold text-secondary-900 text-balance break-words">{names.join(' vs ')}</h1>
          <p className="text-secondary-500 text-sm sm:text-base max-w-3xl">
            Compare these {items.length} {cfg.label.toLowerCase()} using the details each listing provides. Values a listing doesn&apos;t give are marked “Not specified”.
          </p>
          {(unavailableCount > 0 || categories.size > 1 || cities.size > 1) && (
            <ul className="space-y-1.5 text-sm">
              {unavailableCount > 0 && (
                <li className="flex items-start gap-2 text-amber-800"><InformationCircleIcon className="h-4 w-4 mt-0.5 shrink-0" />
                  {unavailableCount === 1 ? 'One item' : `${unavailableCount} items`} from this comparison {unavailableCount === 1 ? 'is' : 'are'} no longer available and {unavailableCount === 1 ? 'is' : 'are'} not shown.
                </li>
              )}
              {categories.size > 1 && (
                <li className="flex items-start gap-2 text-secondary-600"><InformationCircleIcon className="h-4 w-4 mt-0.5 shrink-0" />
                  These products are in different categories ({[...categories].join(', ')}), so fewer details line up.
                </li>
              )}
              {cities.size > 1 && (
                <li className="flex items-start gap-2 text-secondary-600"><InformationCircleIcon className="h-4 w-4 mt-0.5 shrink-0" />
                  These are in different cities — check delivery before ordering.
                </li>
              )}
            </ul>
          )}
        </div>
      </div>

      <div className="container-custom py-8 space-y-8">
        <ComparisonTable caption={`Comparison of ${listNames(names)}`} columns={columns} rows={rows} onRemove={removeColumn} />

        <AiContentSection data={ai.data} title="The differences explained" className="max-w-3xl" />

        {common.length > 0 && (
          <section aria-labelledby="common-heading" className="bg-white rounded-2xl border border-secondary-100 p-4 sm:p-5">
            <h2 id="common-heading" className="text-base font-extrabold text-secondary-900">What they have in common</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {common.map((r) => (
                <li key={r.key} className="flex items-start gap-2 text-sm text-secondary-700">
                  <CheckCircleIcon className="h-4 w-4 mt-0.5 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span><span className="font-semibold">{r.label}:</span> {r.values[0].text}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {data.suggestions?.length > 0 && (
          <section aria-labelledby="related-compare-heading" className="space-y-3">
            <h2 id="related-compare-heading" className="text-base font-extrabold text-secondary-900">Compare {items[0].name} with similar products</h2>
            <ul className="flex flex-wrap gap-2">
              {data.suggestions.map((s) => (
                <li key={s._id}>
                  <Link
                    to={comparisonPath(type, [String(items[0]._id), String(s._id)])}
                    className="inline-flex px-3.5 py-1.5 rounded-full border border-secondary-200 bg-white text-sm text-secondary-700 hover:border-primary-300 hover:text-primary-700"
                  >
                    {items[0].name} vs {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
};

const ComparePage = () => {
  const { type, ids: segment } = useParams();
  if (!type) return <CompareSelections />;

  const ids = COMPARISON_TYPES[type] ? parseComparisonIds(segment) : null;
  if (!ids) {
    return (
      <Message title="This comparison link is not valid">
        <Link to="/compare" className="btn-primary">Your selections</Link>
      </Message>
    );
  }
  if (new Set(ids).size < COMPARISON_MIN_ITEMS) {
    return (
      <Message title="Select at least 2 different items">
        <p className="text-secondary-500">A comparison needs {COMPARISON_MIN_ITEMS} or more different {COMPARISON_TYPES[type].label.toLowerCase()}.</p>
        <Link to={`/${type}`} className="btn-primary">Browse {COMPARISON_TYPES[type].label.toLowerCase()}</Link>
      </Message>
    );
  }
  // One URL per comparison: send other orderings and duplicates to it.
  const canonical = comparisonPath(type, ids);
  if (canonical !== `/compare/${type}/${segment}`) return <Navigate to={canonical} replace />;

  return <ComparisonView type={type} ids={ids} />;
};

export default ComparePage;
