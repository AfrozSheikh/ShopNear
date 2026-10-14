import React, { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { DocumentCheckIcon, ArrowTopRightOnSquareIcon, ArrowPathIcon } from '@heroicons/react/24/outline';
import { adminApi } from '../../api/admin';
import {
  CONTENT_PAGES,
  REVIEW_STATUS_LABELS,
  reviewStatus,
  defaultNextReview,
} from '../../content/pages';
import { Spinner } from '../../components/ui/Loader';

const STATUS_STYLES = {
  fresh: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  review_due: 'bg-amber-50 text-amber-700 border-amber-100',
  needs_update: 'bg-red-50 text-red-700 border-red-100',
  not_reviewed: 'bg-gray-50 text-gray-600 border-gray-200',
};

// Most urgent first.
const STATUS_ORDER = ['needs_update', 'review_due', 'not_reviewed', 'fresh'];

const TYPE_LABELS = {
  legal: 'Legal',
  policy: 'Policy',
  help: 'Help',
  marketing: 'Marketing',
  company: 'Company',
};

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const toInputDate = (date) => (date ? new Date(date).toISOString().slice(0, 10) : '');

const StatusChip = ({ status }) => (
  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-semibold whitespace-nowrap ${STATUS_STYLES[status]}`}>
    {REVIEW_STATUS_LABELS[status]}
  </span>
);

/* ── One page row with its review form ── */
const PageReviewRow = ({ page, review, status }) => {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState(review?.notes || '');
  const [nextReviewAt, setNextReviewAt] = useState(toInputDate(defaultNextReview(page)));

  const save = useMutation({
    mutationFn: (outcome) =>
      adminApi.saveContentReview({
        pageKey: page.path,
        status: outcome,
        notes: notes.trim(),
        nextReviewAt: outcome === 'fresh' && nextReviewAt ? nextReviewAt : null,
      }),
    onSuccess: (_, outcome) => {
      toast.success(outcome === 'fresh' ? `${page.title} marked as reviewed` : `${page.title} flagged for an update`);
      queryClient.invalidateQueries({ queryKey: ['admin-content-reviews'] });
      setOpen(false);
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Could not save the review'),
  });

  return (
    <li className="p-4 sm:p-5 border-b border-gray-100 last:border-b-0">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-gray-900">{page.title}</h3>
            <StatusChip status={status} />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">{TYPE_LABELS[page.type]}</span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            <Link to={page.path} target="_blank" className="inline-flex items-center gap-1 text-primary-600 hover:underline">
              {page.path} <ArrowTopRightOnSquareIcon className="h-3 w-3" />
            </Link>
            <span className="mx-2 text-gray-300">·</span>
            Copy last changed {formatDate(page.contentUpdatedAt)}
            <span className="mx-2 text-gray-300">·</span>
            Last reviewed {formatDate(review?.lastReviewedAt)}
            {review?.reviewedBy?.fullName && ` by ${review.reviewedBy.fullName}`}
            {review?.nextReviewAt && <> <span className="mx-2 text-gray-300">·</span>Next check {formatDate(review.nextReviewAt)}</>}
          </p>
          <p className="text-xs text-gray-500 mt-1">Review {page.reviewWhen.charAt(0).toLowerCase() + page.reviewWhen.slice(1)}</p>
          {review?.notes && (
            <p className="text-sm text-gray-700 mt-2 bg-gray-50 rounded-lg px-3 py-2 whitespace-pre-line break-words">{review.notes}</p>
          )}
          {page.openIssues.length > 0 && (
            <ul className="mt-2 space-y-1">
              {page.openIssues.map((issue) => (
                <li key={issue} className="text-xs text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-3 py-1.5">{issue}</li>
              ))}
            </ul>
          )}
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="shrink-0 px-3 py-2 text-xs font-semibold rounded-xl border border-gray-200 text-gray-700 hover:border-primary-300 hover:text-primary-700 transition-colors"
          aria-expanded={open}
        >
          {open ? 'Close' : 'Record review'}
        </button>
      </div>

      {open && (
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] items-end bg-gray-50 rounded-xl p-3 sm:p-4">
          <div className="grid gap-3">
            <label className="grid gap-1 text-xs font-semibold text-gray-600" htmlFor={`notes-${page.path}`}>
              What did you check, and what needs changing?
              <textarea
                id={`notes-${page.path}`}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={1000}
                rows={3}
                className="w-full px-3 py-2 text-sm font-normal border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary-400"
                placeholder="e.g. Checked the refund answers against checkout — all accurate."
              />
            </label>
            {page.reviewEveryDays && (
              <label className="grid gap-1 text-xs font-semibold text-gray-600 sm:max-w-xs" htmlFor={`next-${page.path}`}>
                Next scheduled check (if still accurate)
                <input
                  id={`next-${page.path}`}
                  type="date"
                  value={nextReviewAt}
                  onChange={(e) => setNextReviewAt(e.target.value)}
                  className="px-3 py-2 text-sm font-normal border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary-400"
                />
              </label>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={save.isPending}
              onClick={() => save.mutate('fresh')}
              className="px-4 py-2 text-sm font-semibold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              Still accurate
            </button>
            <button
              type="button"
              disabled={save.isPending || !notes.trim()}
              title={notes.trim() ? undefined : 'Describe what needs updating first'}
              onClick={() => save.mutate('needs_update')}
              className="px-4 py-2 text-sm font-semibold rounded-xl bg-white border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              Needs update
            </button>
          </div>
        </div>
      )}
    </li>
  );
};

/* ── Listing quality (shops / products / services) ── */
const ISSUE_LABELS = {
  missingDescription: 'No description',
  shortDescription: 'Very short description',
  noImages: 'No photo',
};

const ENTITY_PATHS = { shops: '/shops', products: '/products', services: '/services' };

const HealthCard = ({ kind, data, thresholds }) => {
  const [openIssue, setOpenIssue] = useState(null);
  const label = kind.charAt(0).toUpperCase() + kind.slice(1);
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-5 min-w-0">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-base font-semibold text-gray-900">{label}</h3>
        <span className="text-xs text-gray-500">{data.total} public</span>
      </div>
      <ul className="mt-3 space-y-1.5">
        {Object.entries(data.issues).map(([key, issue]) => (
          <li key={key}>
            <button
              type="button"
              onClick={() => setOpenIssue(openIssue === key ? null : key)}
              disabled={issue.count === 0}
              className="w-full flex items-center justify-between gap-2 text-sm px-2 py-1.5 rounded-lg hover:bg-gray-50 disabled:hover:bg-transparent disabled:cursor-default"
            >
              <span className="text-gray-600">
                {ISSUE_LABELS[key]}
                {key === 'shortDescription' && <span className="text-gray-400"> (&lt;{thresholds.shortDescriptionChars} chars)</span>}
              </span>
              <span className={`font-bold tabular-nums ${issue.count ? 'text-amber-700' : 'text-emerald-600'}`}>{issue.count}</span>
            </button>
            {openIssue === key && issue.sample.length > 0 && (
              <ul className="ml-2 mt-1 mb-2 border-l-2 border-gray-100 pl-3 space-y-1">
                {issue.sample.map((item) => (
                  <li key={item._id} className="text-xs flex justify-between gap-2">
                    <Link to={`${ENTITY_PATHS[kind]}/${item._id}`} target="_blank" className="text-primary-600 hover:underline truncate">{item.name}</Link>
                    <span className="text-gray-400 shrink-0">edited {formatDate(item.updatedAt)}</span>
                  </li>
                ))}
                {issue.count > issue.sample.length && (
                  <li className="text-xs text-gray-400">…and {issue.count - issue.sample.length} more (oldest edits shown first)</li>
                )}
              </ul>
            )}
          </li>
        ))}
      </ul>
      {data.duplicateDescriptions.length > 0 && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <p className="text-xs font-semibold text-gray-600 mb-1.5">Same description on {thresholds.duplicateMinCount}+ listings</p>
          <ul className="space-y-1">
            {data.duplicateDescriptions.map((d) => (
              <li key={d.description} className="text-xs text-gray-600 flex justify-between gap-2">
                <span className="truncate italic">"{d.description}"</span>
                <span className="font-bold tabular-nums text-amber-700 shrink-0">×{d.count}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default function ContentReview() {
  const { data: reviewData, isLoading: reviewsLoading } = useQuery({
    queryKey: ['admin-content-reviews'],
    queryFn: async () => (await adminApi.getContentReviews()).data.reviews,
  });

  // The listing report scans every public listing, so it is only fetched on
  // request and kept for the session.
  const [showHealth, setShowHealth] = useState(false);
  const { data: health, isFetching: healthLoading, refetch: refetchHealth, error: healthError } = useQuery({
    queryKey: ['admin-content-health'],
    queryFn: async () => (await adminApi.getContentHealth()).data,
    enabled: showHealth,
    staleTime: Infinity,
  });

  const rows = useMemo(() => {
    const byKey = Object.fromEntries((reviewData || []).map((r) => [r.pageKey, r]));
    return CONTENT_PAGES
      .map((page) => ({ page, review: byKey[page.path], status: reviewStatus(page, byKey[page.path]) }))
      .sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status));
  }, [reviewData]);

  const counts = useMemo(
    () => rows.reduce((acc, r) => ({ ...acc, [r.status]: (acc[r.status] || 0) + 1 }), {}),
    [rows]
  );

  return (
    <div className="space-y-5 pb-10">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <DocumentCheckIcon className="h-7 w-7 text-primary-600" /> Content Review
        </h1>
        <p className="text-gray-500 text-sm mt-1 max-w-3xl">
          Check that each hand-written page still matches how Buyntra works. A page being old is not a problem on its own —
          record "Still accurate" when it checks out, or "Needs update" with what is wrong. Page text is changed in the code;
          edit <code className="text-xs bg-gray-100 px-1 rounded">src/content/pages.js</code> when it is.
        </p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {STATUS_ORDER.map((s) => (
            <div key={s} className="p-3 rounded-xl border bg-white border-gray-100">
              <p className="text-lg font-black text-gray-900 tabular-nums">{reviewsLoading ? '–' : counts[s] || 0}</p>
              <p className="text-[11px] font-semibold text-gray-500">{REVIEW_STATUS_LABELS[s]}</p>
            </div>
          ))}
        </div>
      </motion.div>

      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden" aria-labelledby="pages-heading">
        <h2 id="pages-heading" className="px-4 sm:px-5 pt-4 text-base font-semibold text-gray-900">Hand-written pages</h2>
        {reviewsLoading ? (
          <div className="p-8 flex justify-center"><Spinner size="md" /></div>
        ) : (
          <ul>
            {rows.map(({ page, review, status }) => (
              <PageReviewRow key={page.path} page={page} review={review} status={status} />
            ))}
          </ul>
        )}
      </motion.section>

      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} aria-labelledby="health-heading">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 id="health-heading" className="text-base font-semibold text-gray-900">Listing quality</h2>
            <p className="text-xs text-gray-500">Public shop, product and service pages with missing or thin details. Owners edit these from their dashboards.</p>
          </div>
          <button
            type="button"
            onClick={() => (showHealth ? refetchHealth() : setShowHealth(true))}
            disabled={healthLoading}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-60"
          >
            {healthLoading ? <Spinner size="xs" /> : <ArrowPathIcon className="h-4 w-4" />}
            {showHealth ? 'Re-run check' : 'Run check'}
          </button>
        </div>
        {healthError && <p className="text-sm text-red-600">Could not run the check. Try again.</p>}
        {health && (
          <>
            <div className="grid gap-3 md:grid-cols-3">
              {['shops', 'products', 'services'].map((kind) => (
                <HealthCard key={kind} kind={kind} data={health[kind]} thresholds={health.thresholds} />
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-2">Checked {new Date(health.generatedAt).toLocaleString('en-IN')}</p>
          </>
        )}
      </motion.section>
    </div>
  );
}
