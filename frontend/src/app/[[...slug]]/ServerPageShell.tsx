import React, { ReactNode } from 'react';
import Link from 'next/link';
import JsonLdJs from '../../components/seo/JsonLd';

/**
 * Frame for the server-rendered versions of data-generated pages (locations,
 * product categories, FAQ): brand bar, breadcrumb trail and structured data,
 * sent in the first response so crawlers and slow connections get the page's
 * real content without running the app. The app replaces it once it loads
 * (see ClientApp's ssrContent), structured data included.
 */

export type Crumb = { name: string; path: string };

// Plain-JS component: TypeScript misreads its JSDoc as prop types.
const JsonLd = JsonLdJs as React.ComponentType<{ data: unknown }>;

export const ServerLink = ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => (
  <Link href={href} className={className} prefetch={false}>{children}</Link>
);

export const ServerSection = ({ title, id, children }: { title: string; id: string; children: ReactNode }) => (
  <section aria-labelledby={id} className="space-y-3">
    <h2 id={id} className="text-xl font-extrabold text-secondary-900">{title}</h2>
    {children}
  </section>
);

export const chipClass = 'inline-flex items-center gap-1 rounded-full border border-secondary-200 bg-white px-3 py-1.5 text-[13px] font-semibold text-secondary-700';

export default function ServerPageShell({
  crumbs,
  schema = null,
  children,
}: {
  /** The visible trail; none on pages that show no breadcrumbs. */
  crumbs?: Crumb[];
  /** The page's structured data (seo/schema.js pageSchema()), or null on a noindexed page. */
  schema?: unknown;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-secondary-50">
      <JsonLd data={schema} />

      <div className="border-b border-secondary-200 bg-white">
        <div className="container-custom flex h-14 items-center">
          <ServerLink href="/" className="text-lg font-extrabold text-primary-600">Buyntra</ServerLink>
        </div>
      </div>

      <main className="container-custom space-y-8 py-5 sm:py-8">
        {crumbs && crumbs.length > 1 && (
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1 text-xs text-secondary-500 sm:text-sm">
              {crumbs.map((crumb, i) => (
                <li key={crumb.path} className="flex items-center gap-1">
                  {i > 0 && <span aria-hidden="true" className="text-secondary-300">›</span>}
                  {i === crumbs.length - 1 ? (
                    <span aria-current="page" className="font-medium text-secondary-700">{crumb.name}</span>
                  ) : (
                    <ServerLink href={crumb.path} className="hover:text-primary-600">{crumb.name}</ServerLink>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        {children}
      </main>
    </div>
  );
}
