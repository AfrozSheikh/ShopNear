import React, { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Squares2X2Icon, TagIcon } from '@heroicons/react/24/outline';
import Seo from '../../components/seo/Seo';
import { breadcrumbSchema, itemListSchema } from '../../seo/schema';
import { catalogMeta } from '../../seo/metadata';
import { seoPagesApi } from '../../api/seoPages';
import { productsApi } from '../../api/products';
import ProductCard from '../../components/product/ProductCard';
import { Spinner } from '../../components/ui/Loader';
import { formatCurrency } from '../../utils/helpers';
import { BUSINESS_CATEGORIES } from '../../utils/constants';
import { hasProductOptions } from '../../utils/productOptions';
import { useCart } from '../../context/CartContext';
import { useCustomerAction } from '../../hooks/useCustomerAction';
import { LocationHeader, LocationLoading, LinkChips, RelatedBlock } from '../../components/location/LocationShell';
import RelatedResearch from '../../components/research/RelatedResearch';
import AiContentSection, { useAiContent } from '../../components/ai/AiContentSection';

const PAGE_SIZE = 20;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const categoryLabel = (value) => BUSINESS_CATEGORIES.find((c) => c.value === value)?.label || value;

/**
 * Programmatic catalog pages, all from real listings (backend:
 * bd/src/services/programmaticSeoService.js):
 *   /products/c/:category               a catalog category
 *   /products/c/:category/:subcategory  a subcategory
 *   /brands/:brand                      a catalog brand
 * Each page is indexed only when it passes the thresholds in
 * bd/src/utils/programmaticSeo.js; otherwise it stays available but noindex.
 */
const CatalogPage = ({ kind }) => {
  const { category, subcategory, brand } = useParams();
  // Category and subcategory pages can have reviewed AI-assisted content; brand pages cannot.
  const aiKey = kind === 'brand' ? null : subcategory ? `${category}/${subcategory}` : category;
  const ai = useAiContent(aiKey && 'category', aiKey);
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { requireCustomer } = useCustomerAction();

  const { data: page, isLoading, error, refetch } = useQuery({
    queryKey: ['seo-page', kind, category || brand, subcategory || ''],
    queryFn: async () => (kind === 'brand' ? await seoPagesApi.getBrand(brand) : await seoPagesApi.getCategory(category, subcategory)).data,
    staleTime: 5 * 60 * 1000,
    retry: (count, err) => count < 2 && !(err?.response?.status < 500),
  });

  const products = useInfiniteQuery({
    queryKey: ['seo-page-products', page?.path],
    queryFn: async ({ pageParam }) => (await productsApi.getAllProducts({ ...page.filter, page: pageParam, limit: PAGE_SIZE })).data,
    initialPageParam: 1,
    getNextPageParam: (last) => (last.pagination && last.pagination.page < last.pagination.pages ? last.pagination.page + 1 : undefined),
    enabled: Boolean(page?.filter),
    staleTime: 5 * 60 * 1000,
  });
  const items = useMemo(() => products.data?.pages.flatMap((p) => p.products || []) || [], [products.data]);

  if (isLoading) return <LocationLoading />;
  if (error || !page) {
    const missing = error?.response?.status === 404 || error?.response?.status === 400;
    return (
      <div className="container-custom py-16 max-w-lg text-center space-y-4">
        <Seo title={missing ? 'Page not found' : 'Page unavailable'} noindex />
        <h1 className="text-2xl font-extrabold text-secondary-900">{missing ? 'No products listed here' : 'Could not load this page'}</h1>
        <p className="text-secondary-500">{missing ? 'Nothing is listed under this name right now, or the address has changed.' : 'Please try again.'}</p>
        <div className="flex justify-center gap-3">
          {!missing && <button type="button" onClick={() => refetch()} className="btn-primary">Try again</button>}
          <Link to="/products" className={missing ? 'btn-primary' : 'btn-outline'}>Browse all products</Link>
        </div>
      </div>
    );
  }

  const { counts, priceRange, cities = [], shops = [] } = page;
  const price = priceRange && priceRange.max > 0
    ? (priceRange.min === priceRange.max ? formatCurrency(priceRange.min) : `${formatCurrency(priceRange.min)} – ${formatCurrency(priceRange.max)}`)
    : null;
  const summary = [
    `${plural(counts.products, 'product')} from ${plural(counts.shops, 'shop')}`,
    cities.length ? `in ${cities.length === 1 ? cities[0].name : `${cities.length} cities`}` : null,
  ].filter(Boolean).join(' ');

  const name = page.name;
  const crumbs = [
    { name: 'Home', to: '/' },
    { name: 'Products', to: '/products' },
    page.parent && { name: page.parent.name, to: page.parent.path },
    { name },
  ].filter(Boolean);

  const title = kind === 'brand'
    ? `${name} Products at Local Shops`
    : page.parent ? `${name} (${page.parent.name}) – Local Shops & Prices` : `${name} – Products from Local Shops`;

  const chips = (list) => (list || []).map((x) => ({ key: x.path || x.name, name: x.name, count: x.products, to: x.path }));
  const handleAddToCart = (product) => {
    if (!requireCustomer('Please login to add to cart')) return;
    if (hasProductOptions(product)) { navigate(`/products/${product._id}`); return; }
    addToCart(product, product.shop?._id || product.shop);
  };
  const firstProducts = products.data?.pages[0]?.products || [];

  return (
    <div className="min-h-screen bg-secondary-50">
      <Seo
        pageType="CollectionPage"
        {...catalogMeta({ page, kind, ai: ai.data })}
        jsonLd={page.indexable ? [
          breadcrumbSchema(crumbs, page.path),
          firstProducts.length > 0 && itemListSchema(name, firstProducts.slice(0, 20).map((p) => ({ name: p.name, path: `/products/${p._id}` })), page.path, 'products'),
        ] : undefined}
      />

      <LocationHeader
        icon={kind === 'brand' ? TagIcon : Squares2X2Icon}
        breadcrumbs={crumbs}
        title={name}
        subtitle={`${summary}.${price ? ` Listed prices ${price}.` : ''}`}
      >
        {kind === 'catalogCategory' && page.subcategories?.length > 0 && (
          <div className="pt-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-secondary-400 mb-2">In {name}</p>
            <LinkChips items={chips(page.subcategories)} label={`${name} subcategories`} />
          </div>
        )}
        {kind === 'catalogSubcategory' && page.siblings?.length > 0 && (
          <div className="pt-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-secondary-400 mb-2">Also in {page.parent.name}</p>
            <LinkChips items={chips(page.siblings)} label={`Other ${page.parent.name} subcategories`} />
          </div>
        )}
        {kind === 'brand' && page.categories?.length > 0 && (
          <div className="pt-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-secondary-400 mb-2">{name} by category</p>
            <LinkChips items={chips(page.categories)} label={`${name} categories`} />
          </div>
        )}
      </LocationHeader>

      <div className="container-custom py-8 space-y-10">
        <section aria-labelledby="catalog-products" className="space-y-4">
          <h2 id="catalog-products" className="text-lg sm:text-xl font-extrabold text-secondary-900">
            {kind === 'brand' ? `${name} products` : name} <span className="text-secondary-400 font-semibold text-base tabular-nums">({counts.products})</span>
          </h2>
          {products.isLoading ? (
            <div className="py-8 flex justify-center"><Spinner size="md" /></div>
          ) : products.isError ? (
            <p className="text-sm text-secondary-500">Could not load products. <button type="button" onClick={() => products.refetch()} className="text-primary-600 font-semibold hover:underline">Try again</button></p>
          ) : items.length === 0 ? (
            <p className="text-sm text-secondary-500 bg-white rounded-xl px-4 py-6 text-center">No products are listed here right now.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {items.map((p) => <ProductCard key={p._id} product={p} onAddToCart={handleAddToCart} size="compact" />)}
            </div>
          )}
          {products.hasNextPage && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => products.fetchNextPage()}
                disabled={products.isFetchingNextPage}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl border border-secondary-200 text-sm font-semibold text-secondary-700 hover:border-primary-300 hover:text-primary-700 disabled:opacity-60"
              >
                {products.isFetchingNextPage && <Spinner size="xs" />} Load more products
              </button>
            </div>
          )}
        </section>

        {shops.length > 0 && (
          <section aria-labelledby="catalog-shops" className="space-y-3">
            <h2 id="catalog-shops" className="text-lg font-extrabold text-secondary-900">Shops selling {name}</h2>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {shops.map((s) => (
                <li key={s._id}>
                  <Link to={`/shops/${s._id}`} className="block bg-white rounded-xl border border-secondary-100 px-4 py-3 hover:border-primary-200">
                    <span className="block font-semibold text-sm text-secondary-900 truncate">{s.name}</span>
                    <span className="block text-xs text-secondary-500 truncate">{[categoryLabel(s.businessCategory), s.address?.city].filter(Boolean).join(' · ')}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {page.indexable && <AiContentSection data={ai.data} title={`About ${name} on Buyntra`} className="max-w-3xl" />}

        <div className="grid gap-8 md:grid-cols-2">
          <RelatedBlock
            title={`Where to find ${name}`}
            items={cities.map((c) => ({ key: c.path, name: c.name, to: c.path, count: c.shops }))}
          />
          {kind !== 'brand' && (
            <RelatedBlock title={`Brands in ${name}`} items={chips(page.brands).filter((b) => b.to)} />
          )}
        </div>

        {kind === 'catalogCategory' && <RelatedResearch category={category} title={`Research about ${name}`} />}
      </div>
    </div>
  );
};

export default CatalogPage;
