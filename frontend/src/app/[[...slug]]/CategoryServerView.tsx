import React from 'react';
import ServerPageShell, { Crumb, ServerLink, ServerSection, chipClass } from './ServerPageShell';
import { categoryPageMeta as categoryPageMetaJs } from '../../seo/config';
import { pageSchema as pageSchemaJs } from '../../seo/schema';
import { categoryPathFor as categoryPathForJs } from '../../utils/catalogUrls';
import { plainText } from '../../seo/entityMeta';
import RelatedResearchJs from '../../components/research/RelatedResearch';
import AiContentBlockJs from '../../components/content/AiContentBlock';

/**
 * Server-rendered product category page (/products/c/<category>[/<subcategory>]):
 * the heading, description and first page of products that
 * spa-pages/product/AllProducts shows, in the first response. Filters, sorting
 * and further pages stay in the app (and never change the canonical URL).
 */

export type CatalogEntry = {
  _id: string;
  slug?: string;
  name: string;
  description?: string;
  productCount?: number;
  indexable?: boolean;
};
type Product = {
  _id: string;
  name: string;
  price?: number;
  isInStock?: boolean;
  shop?: { name?: string; address?: { city?: string } } | string;
};

// Plain-JS helpers: TypeScript misreads their JSDoc as parameter types.
/* eslint-disable @typescript-eslint/no-explicit-any */
const categoryPageMeta = categoryPageMetaJs as (c: CatalogEntry, s?: CatalogEntry) => { title: string; description: string; indexable: boolean };
const pageSchema = pageSchemaJs as (options: Record<string, any>) => unknown;
const RelatedResearch = RelatedResearchJs as React.ComponentType<any>;
const AiContentBlock = AiContentBlockJs as React.ComponentType<any>;
const categoryPath = categoryPathForJs as (category: CatalogEntry, subcategory?: CatalogEntry) => string;
/* eslint-enable @typescript-eslint/no-explicit-any */

const rupees = (n?: number) =>
  typeof n === 'number' && Number.isFinite(n)
    ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)
    : null;

export default function CategoryServerView({
  category,
  subcategory,
  subcategories,
  products,
  total,
  research = [],
  aiIntro = null,
}: {
  category: CatalogEntry;
  subcategory?: CatalogEntry;
  subcategories: CatalogEntry[];
  products: Product[];
  total: number;
  research?: Array<{ slug: string; title: string }>;
  aiIntro?: unknown;
}) {
  const meta = categoryPageMeta(category, subcategory);
  const heading = subcategory?.name || category.name;
  const path = categoryPath(category, subcategory);
  const crumbs: Crumb[] = [
    { name: 'Home', path: '/' },
    { name: 'Products', path: '/products' },
    { name: category.name, path: categoryPath(category) },
    ...(subcategory ? [{ name: subcategory.name, path }] : []),
  ];
  // Only subcategories a visitor would find something in.
  const otherSubcategories = subcategories.filter((s) => s.slug && s._id !== subcategory?._id && (s.productCount || 0) > 0);
  // Same input as the app page (AllProducts), so the graph is identical once
  // the app takes over.
  const schema = meta.indexable
    ? pageSchema({
      path,
      name: heading,
      description: meta.description,
      pageType: 'CollectionPage',
      breadcrumbs: crumbs,
      itemList: products.length ? { items: products } : undefined,
    })
    : null;

  return (
    <ServerPageShell crumbs={crumbs} schema={schema}>
      <header className="space-y-2">
        <h1 className="text-2xl font-extrabold text-secondary-900 sm:text-3xl">{heading}</h1>
        <p className="max-w-2xl text-sm text-secondary-600">{meta.description}</p>
        <AiContentBlock item={aiIntro} className="max-w-3xl pt-2" renderLink={(href: string, children: React.ReactNode, className?: string) => <ServerLink href={href} className={className}>{children}</ServerLink>} />
      </header>

      {otherSubcategories.length > 0 && (
        <ServerSection title={subcategory ? `More in ${category.name}` : `${category.name} by type`} id="cat-subcategories">
          <ul className="flex flex-wrap gap-2">
            {otherSubcategories.map((s) => (
              <li key={s._id}>
                <ServerLink href={categoryPath(category, s)} className={chipClass}>{s.name} ({s.productCount})</ServerLink>
              </li>
            ))}
          </ul>
        </ServerSection>
      )}

      <ServerSection title={`${heading} from local shops`} id="cat-products">
        {products.length ? (
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => {
              const shop = typeof p.shop === 'object' ? p.shop : null;
              return (
                <li key={p._id} className="rounded-xl border border-secondary-100 bg-white p-3 text-sm">
                  <ServerLink href={`/products/${p._id}`} className="font-semibold text-secondary-900 hover:text-primary-600">{plainText(p.name)}</ServerLink>
                  <p className="text-xs text-secondary-500">
                    {[
                      rupees(p.price),
                      shop?.name ? `${plainText(shop.name)}${shop.address?.city ? `, ${plainText(shop.address.city)}` : ''}` : null,
                      p.isInStock === false ? 'Out of stock' : null,
                    ].filter(Boolean).join(' · ')}
                  </p>
                </li>
              );
            })}
          </ul>
        ) : <p className="text-sm text-secondary-500">No products are listed in this category right now.</p>}
        {total > products.length && (
          <p className="text-xs text-secondary-500">Showing the {products.length} newest of {total}.</p>
        )}
      </ServerSection>
      <RelatedResearch reports={research} about={category.name} renderLink={(href: string, children: React.ReactNode, className?: string) => <ServerLink href={href} className={className}>{children}</ServerLink>} />
    </ServerPageShell>
  );
}
