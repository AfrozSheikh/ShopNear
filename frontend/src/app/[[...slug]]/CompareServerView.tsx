import React, { ReactNode } from 'react';
import Link from 'next/link';
import ComparisonTableJs from '../../components/compare/ComparisonTable';
import ComparisonSummaryJs from '../../components/compare/ComparisonSummary';
import RelatedComparisonsJs from '../../components/compare/RelatedComparisons';
import { comparisonMeta, normalizeComparisonData } from '../../utils/comparison';
import { categoryPath } from '../../utils/catalogUrls';
import { cleanPlaceName } from '../../utils/locationUrls';
import { pageSchema as pageSchemaJs } from '../../seo/schema';
import JsonLdJs from '../../components/seo/JsonLd';
import { COMPARISON_TYPES } from '../../config/comparison';

/**
 * Server-rendered comparison, sent in the first response so crawlers and slow
 * connections get the real table (headings, values, links) without running
 * the app. The client page (spa-pages/compare/ComparePage) replaces it once the
 * app loads; both build their rows with the same utils/comparison.js, so the
 * content matches.
 */

type Comparison = {
  type: keyof typeof COMPARISON_TYPES;
  canonicalPath: string;
  indexable: boolean;
  unavailableCount: number;
  context?: {
    city?: string | null;
    sameSubcategory?: boolean;
    subcategory?: { name: string; slug: string } | null;
    category?: { name: string; slug: string } | null;
  };
  items: Array<{ key: string; id: string; name: string; image?: string | null; href: string }>;
  related: Array<{ path: string; names: string[] }>;
};

// Plain-JS components and helpers: TypeScript misreads their JSDoc as prop types.
/* eslint-disable @typescript-eslint/no-explicit-any */
const ComparisonTable = ComparisonTableJs as React.ComponentType<any>;
const ComparisonSummary = ComparisonSummaryJs as React.ComponentType<any>;
const RelatedComparisons = RelatedComparisonsJs as React.ComponentType<any>;
const pageSchema = pageSchemaJs as (options: Record<string, unknown>) => unknown;
const JsonLd = JsonLdJs as React.ComponentType<{ data: unknown }>;
/* eslint-enable @typescript-eslint/no-explicit-any */

const nextLink = (href: string, children: ReactNode, className?: string) => (
  <Link href={href} className={className} prefetch={false}>
    {children}
  </Link>
);

export default function CompareServerView({ comparison }: { comparison: Comparison }) {
  const meta = comparisonMeta(comparison);
  const rows = normalizeComparisonData(comparison.type, comparison.items);
  const { items, context = {} } = comparison;
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Compare', path: '/compare' },
    { name: meta.heading, path: comparison.canonicalPath },
  ];
  const categoryLink = context.subcategory && context.category
    ? categoryPath(context.category.slug, context.subcategory.slug)
    : null;
  // Same input as the app page (ComparePage). A comparison is a WebPage listing
  // the compared items; schema.org has no comparison type, and the items'
  // offers are on their own pages.
  const schema = comparison.indexable
    ? pageSchema({
      path: comparison.canonicalPath,
      name: meta.heading,
      description: meta.description,
      breadcrumbs: crumbs,
      itemList: { items, itemPath: (item: { href: string }) => item.href },
    })
    : null;

  return (
    <div className="min-h-screen bg-secondary-50">
      <JsonLd data={schema} />

      <div className="border-b border-secondary-200 bg-white">
        <div className="container-custom flex h-14 items-center">
          <Link href="/" className="text-lg font-extrabold text-primary-600" prefetch={false}>
            Buyntra
          </Link>
        </div>
      </div>

      <main className="container-custom space-y-5 py-5 sm:space-y-6 sm:py-8">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1 text-xs text-secondary-500 sm:text-sm">
            {crumbs.map((crumb, i) => (
              <li key={crumb.path} className="flex items-center gap-1">
                {i > 0 && <span aria-hidden="true" className="text-secondary-300">›</span>}
                {i === crumbs.length - 1 ? (
                  <span aria-current="page" className="font-medium text-secondary-700">{crumb.name}</span>
                ) : (
                  <Link href={crumb.path} className="hover:text-primary-600" prefetch={false}>{crumb.name}</Link>
                )}
              </li>
            ))}
          </ol>
        </nav>

        <header className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-primary-600">
            Compare {COMPARISON_TYPES[comparison.type].plural}
            {context.city ? ` in ${cleanPlaceName(context.city)}` : ''}
          </p>
          <h1 className="text-2xl font-bold leading-tight text-secondary-900 sm:text-3xl">{meta.heading}</h1>
          <p className="max-w-3xl text-sm text-secondary-600 sm:text-base">{meta.intro}</p>
        </header>

        <ComparisonTable
          caption={`${meta.heading}: side-by-side comparison`}
          items={items}
          rows={rows}
          renderLink={nextLink}
        />

        <ComparisonSummary items={items} rows={rows} />

        <nav aria-label="Compared items" className="flex flex-wrap gap-2">
          {items.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              prefetch={false}
              className="rounded-xl border border-secondary-200 bg-white px-3 py-2 text-sm font-medium text-secondary-700"
            >
              View {item.name}
            </Link>
          ))}
          {categoryLink && context.subcategory && (
            <Link
              href={categoryLink}
              prefetch={false}
              className="rounded-xl border border-secondary-200 bg-white px-3 py-2 text-sm font-medium text-secondary-700"
            >
              More in {context.subcategory.name}
            </Link>
          )}
        </nav>

        <RelatedComparisons comparisons={comparison.related} renderLink={nextLink} />
      </main>
    </div>
  );
}
