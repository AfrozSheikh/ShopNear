import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowPathIcon,
  DocumentMagnifyingGlassIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';
import { adminApi } from '../../api/admin';
import registry from '../../content/content-registry.json';
import ProgrammaticSeoReport from '../../components/admin/ProgrammaticSeoReport';
import toast from 'react-hot-toast';

const DAY = 24 * 60 * 60 * 1000;

const formatDate = (value) =>
  value ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value)) : '—';

// Same rules as `npm run content:report`, minus the git checks a browser can't do.
const pageStatus = (page) => {
  const rule = registry.reviewRules[page.type] || { reviewEveryDays: 180 };
  const next = new Date(new Date(`${page.lastReviewed}T00:00:00Z`).getTime() + rule.reviewEveryDays * DAY);
  const issues = page.issues || [];
  if (issues.some((i) => i.severity === 'needs-update')) return { label: 'Needs update', tone: 'red', next };
  if (issues.length || Date.now() > next.getTime()) return { label: 'Needs review', tone: 'amber', next };
  return { label: 'Fresh', tone: 'green', next };
};

const TONES = {
  red: 'bg-red-50 text-red-700 border-red-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const ISSUE_LABELS = {
  missingDescription: 'No description',
  thinDescription: 'Very short description',
  missingImages: 'No images',
  notEditedRecently: 'Not edited in over a year (review, may still be accurate)',
};

// Where an admin can look at (or follow up on) each kind of listing.
const LINKS = {
  shops: (item) => ({ to: `/admin/shops/${item._id}`, label: item.name }),
  products: (item) => ({ to: `/products/${item._id}`, label: item.name, shopTo: item.shop ? `/admin/shops/${item.shop}` : null }),
  services: (item) => ({ to: `/services/${item._id}`, label: item.name }),
};

const IssueList = ({ kind, issueKey, issue }) => {
  if (!issue?.count) return null;
  return (
    <div className="mb-4">
      <h4 className="text-sm font-semibold text-secondary-800 mb-2">
        {ISSUE_LABELS[issueKey]} <span className="text-secondary-500 font-normal">({issue.count})</span>
      </h4>
      <ul className="divide-y divide-secondary-100 border border-secondary-100 rounded-lg bg-white">
        {issue.items.map((item) => {
          const link = LINKS[kind](item);
          return (
            <li key={item._id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
              <Link to={link.to} className="font-medium text-primary-700 hover:underline break-all">{link.label}</Link>
              <span className="text-xs text-secondary-500">
                {issueKey === 'thinDescription' && `${item.descriptionLength} chars · `}
                edited {formatDate(item.updatedAt)}
                {link.shopTo && (<> · <Link to={link.shopTo} className="text-primary-600 hover:underline">shop</Link></>)}
              </span>
            </li>
          );
        })}
      </ul>
      {issue.count > issue.items.length && (
        <p className="text-xs text-secondary-500 mt-1">Showing the {issue.items.length} most recently edited of {issue.count}.</p>
      )}
    </div>
  );
};

const CollectionSection = ({ title, kind, data }) => {
  if (!data) return null;
  const issueEntries = Object.entries(data.issues).filter(([, v]) => v.count > 0);
  const flagged = issueEntries.reduce((n, [, v]) => n + v.count, 0);
  return (
    <section className="card p-4 sm:p-6 mb-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <h3 className="text-lg font-bold text-secondary-900">{title}</h3>
        <p className="text-sm text-secondary-500">{data.total} public · {flagged} findings · {data.duplicateDescriptions.length} duplicate texts</p>
      </div>
      {!issueEntries.length && !data.duplicateDescriptions.length && (
        <p className="flex items-center gap-2 text-sm text-emerald-700"><CheckCircleIcon className="h-5 w-5" /> Nothing to follow up.</p>
      )}
      {issueEntries.map(([key, issue]) => <IssueList key={key} kind={kind} issueKey={key} issue={issue} />)}
      {data.duplicateDescriptions.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-secondary-800 mb-2">Same description on differently named listings</h4>
          <ul className="space-y-2">
            {data.duplicateDescriptions.map((group, i) => (
              <li key={i} className="border border-secondary-100 rounded-lg bg-white px-3 py-2 text-sm">
                <p className="text-secondary-700 italic mb-1">“{group.description}”</p>
                <p className="text-xs text-secondary-500">
                  {group.count} listings:{' '}
                  {group.items.map((item, j) => {
                    const link = LINKS[kind](item);
                    return (
                      <React.Fragment key={item._id}>
                        {j > 0 && ', '}
                        <Link to={link.to} className="text-primary-600 hover:underline">{link.label}</Link>
                      </React.Fragment>
                    );
                  })}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};

const ContentHealth = () => {
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const { data: report, isLoading, isError } = useQuery({
    queryKey: ['admin-content-health'],
    queryFn: () => adminApi.getContentHealth().then((res) => res.data),
    staleTime: 5 * 60 * 1000,
  });

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await adminApi.getContentHealth({ refresh: true });
      queryClient.setQueryData(['admin-content-health'], res.data);
    } catch {
      toast.error('Could not rebuild the content report');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="min-h-screen bg-secondary-50 py-8 sm:py-12">
      <div className="container-custom">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap justify-between items-start gap-4 mb-5 sm:mb-8">
            <div>
              <h1 className="text-3xl font-bold mb-2">Content Health</h1>
              <p className="text-secondary-600 max-w-2xl">
                Public listings and site pages whose content is missing, thin, duplicated or due for a check.
                An old date means “look at it”, not “it is wrong”. Fixes happen in the usual edit screens.
              </p>
            </div>
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              <ArrowPathIcon className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>

          {/* Hand-written site pages (content/content-registry.json) */}
          <section className="card p-4 sm:p-6 mb-6">
            <div className="flex items-center gap-2 mb-1">
              <DocumentMagnifyingGlassIcon className="h-5 w-5 text-primary-600" />
              <h2 className="text-lg font-bold text-secondary-900">Site pages</h2>
            </div>
            <p className="text-sm text-secondary-500 mb-4">
              Policies, FAQ and other hand-written pages. Review intervals depend on the kind of page.
            </p>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-secondary-500 border-b border-secondary-100">
                    <th className="py-2 pr-4">Page</th>
                    <th className="py-2 pr-4">Type</th>
                    <th className="py-2 pr-4">Last updated</th>
                    <th className="py-2 pr-4">Last reviewed</th>
                    <th className="py-2 pr-4">Next review</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-secondary-100">
                  {registry.pages.map((page) => {
                    const status = pageStatus(page);
                    return (
                      <React.Fragment key={page.path}>
                        <tr className="align-top">
                          <td className="py-2 pr-4 font-medium text-secondary-900 whitespace-nowrap">
                            {page.path.startsWith('/') && !page.path.includes('.')
                              ? <Link to={page.path} className="text-primary-700 hover:underline">{page.title}</Link>
                              : page.title}
                          </td>
                          <td className="py-2 pr-4 text-secondary-600">{page.type}</td>
                          <td className="py-2 pr-4 text-secondary-600 whitespace-nowrap">{formatDate(page.lastUpdated)}</td>
                          <td className="py-2 pr-4 text-secondary-600 whitespace-nowrap">{formatDate(page.lastReviewed)}</td>
                          <td className="py-2 pr-4 text-secondary-600 whitespace-nowrap">{formatDate(status.next)}</td>
                          <td className="py-2">
                            <span className={`inline-block px-2 py-0.5 rounded-full border text-xs font-semibold whitespace-nowrap ${TONES[status.tone]}`}>{status.label}</span>
                          </td>
                        </tr>
                        {(page.issues || []).length > 0 && (
                          <tr>
                            <td colSpan={6} className="pb-3 pt-0">
                              <ul className="space-y-1">
                                {page.issues.map((issue, i) => (
                                  <li key={i} className="flex gap-2 text-xs text-secondary-600">
                                    <ExclamationTriangleIcon className={`h-4 w-4 flex-shrink-0 ${issue.severity === 'needs-update' ? 'text-red-500' : 'text-amber-500'}`} />
                                    <span>{issue.text}</span>
                                  </li>
                                ))}
                              </ul>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <ProgrammaticSeoReport />

          {isLoading && <div className="card p-6 text-secondary-500">Checking listings…</div>}
          {isError && <div className="card p-6 text-red-600">Could not load the listings report.</div>}
          {report && (
            <>
              <p className="text-xs text-secondary-500 mb-4">
                Listings checked {formatDate(report.generatedAt)} · “very short” means under {report.thresholds.thinDescriptionChars} characters ·
                review flag after {report.thresholds.reviewAfterDays} days without an edit.
              </p>

              <section className="card p-4 sm:p-6 mb-6">
                <h3 className="text-lg font-bold text-secondary-900 mb-1">Product categories</h3>
                <p className="text-sm text-secondary-500 mb-3">
                  Categories with their own page but no description; the page then shows generic text. Add one in the Catalog.
                </p>
                {report.categories.withoutDescription.length ? (
                  <ul className="divide-y divide-secondary-100 border border-secondary-100 rounded-lg bg-white">
                    {report.categories.withoutDescription.map((c) => (
                      <li key={c._id} className="flex items-center justify-between px-3 py-2 text-sm">
                        <span className="font-medium text-secondary-900">{c.name}</span>
                        <span className="text-xs text-secondary-500">
                          {c.productCount} products · <Link to="/admin/catalog" className="text-primary-600 hover:underline">edit in Catalog</Link>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="flex items-center gap-2 text-sm text-emerald-700"><CheckCircleIcon className="h-5 w-5" /> Every category with products has a description.</p>
                )}
              </section>

              {report.locations && (
                <section className="card p-4 sm:p-6 mb-6">
                  <h3 className="text-lg font-bold text-secondary-900 mb-1">Location pages</h3>
                  <p className="text-sm text-secondary-500 mb-3">
                    Built from approved shop and service addresses (state → city → shop category).
                    A page is indexed only when it lists enough of its own content
                    (at least {report.locations.rules.minListingsToIndex} businesses, or one shop with {report.locations.rules.minProductsToIndex}+ products).{' '}
                    <Link to="/locations" className="text-primary-600 hover:underline">View locations</Link>
                  </p>
                  <div className="grid grid-cols-3 gap-3 mb-4 text-center">
                    {[
                      ['States', report.locations.states, report.locations.indexable.states],
                      ['Cities', report.locations.cities, report.locations.indexable.cities],
                      ['City + category', report.locations.categoryPages, report.locations.indexable.categoryPages],
                    ].map(([label, total, indexed]) => (
                      <div key={label} className="rounded-lg border border-secondary-100 bg-white p-3">
                        <p className="text-2xl font-bold text-secondary-900">{total}</p>
                        <p className="text-xs text-secondary-500">{label} · {indexed} indexed</p>
                      </div>
                    ))}
                  </div>
                  {report.locations.variants.length > 0 ? (
                    <div>
                      <h4 className="text-sm font-semibold text-secondary-800 mb-2">Spellings merged into one page</h4>
                      <ul className="space-y-1 text-sm text-secondary-600">
                        {report.locations.variants.map((v) => (
                          <li key={`${v.level}-${v.slug}`}>
                            <span className="font-medium">/{v.slug}</span>: {v.spellings.map((s) => `“${s}”`).join(', ')}
                          </li>
                        ))}
                      </ul>
                      <p className="text-xs text-secondary-500 mt-2">
                        Different spellings of the same place (e.g. Bangalore / Bengaluru) are not merged automatically — correct them on the shop’s address.
                      </p>
                    </div>
                  ) : (
                    <p className="flex items-center gap-2 text-sm text-emerald-700"><CheckCircleIcon className="h-5 w-5" /> No conflicting spellings of the same city or state.</p>
                  )}
                  {(report.locations.skipped.shopsWithoutCityOrState > 0 || report.locations.skipped.servicesWithoutLocation > 0) && (
                    <p className="text-xs text-amber-700 mt-3">
                      Left out (no usable city/state): {report.locations.skipped.shopsWithoutCityOrState} shops, {report.locations.skipped.servicesWithoutLocation} services.
                    </p>
                  )}
                </section>
              )}

              <CollectionSection title="Shops" kind="shops" data={report.shops} />
              <CollectionSection title="Products" kind="products" data={report.products} />
              <CollectionSection title="Services" kind="services" data={report.services} />
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ContentHealth;
