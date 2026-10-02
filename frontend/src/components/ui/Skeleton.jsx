import React, { useEffect } from 'react';
import { startLoading } from '../../utils/loadingTracker';

/**
 * Loading skeletons. A page that is fetching renders the shape of what it is
 * about to show, so the layout is on screen at once and nothing jumps when the
 * data arrives. Spinners (./Loader) are for waits with no shape to sketch.
 *
 * Primitives
 * - Skeleton        one shimmering block; size and shape it with classes
 * - SkeletonText    a paragraph of lines
 * - SkeletonCircle  an avatar or icon
 * - SkeletonScreen  wrap a whole page skeleton in this: it announces the wait
 *                   to screen readers and drives the top progress bar
 *
 * Pieces that mirror real components (keep them in step when those change)
 * - ProductCardSkeleton  components/product/ProductCard
 * - ServiceCardSkeleton  components/product/ServiceCard
 * - ShopCardSkeleton     the shop tiles on Home / AllShops
 * - PageHeaderSkeleton   ui/Page PageHeader
 * - StatGridSkeleton     ui/Page StatGrid + Stat
 * - FormSkeleton         ui/Page FormSection + Field
 *
 * Generic building blocks
 * - CardGridSkeleton, ListSkeleton, TableSkeleton, TabsSkeleton,
 *   FilterBarSkeleton, PanelSkeleton
 *
 * Whole-page presets (wrapped in SkeletonScreen already)
 * - CatalogPageSkeleton      browse/search pages: filters + card grid
 * - DetailPageSkeleton       product/service details: media + info
 * - ShopProfileSkeleton      a shop's public page: cover, identity, tabs, grid
 * - DashboardPageSkeleton    header + stats + panels (seller/admin home)
 * - ListPageSkeleton         header + filters + rows (orders, users, logs)
 * - TablePageSkeleton        header + filters + table
 * - FormPageSkeleton         header + form sections + action bar
 * - OrderDetailSkeleton      order status, items, totals
 * - ProfilePageSkeleton      account / profile screens
 * - ContentPageSkeleton      text pages (about, policies)
 */

const cx = (...classes) => classes.filter(Boolean).join(' ');

/* ── Primitives ─────────────────────────────────────────────────────────── */

export const Skeleton = ({ className = '', rounded = 'rounded-md', style }) => (
  <div aria-hidden="true" className={cx('skeleton', rounded, className)} style={style} />
);

export const SkeletonCircle = ({ className = 'h-10 w-10' }) => (
  <Skeleton rounded="rounded-full" className={cx('shrink-0', className)} />
);

const LINE_WIDTHS = ['w-full', 'w-11/12', 'w-10/12', 'w-full', 'w-9/12'];

export const SkeletonText = ({ lines = 3, className = '', lineClassName = 'h-3', lastWidth = 'w-2/3' }) => (
  <div aria-hidden="true" className={cx('space-y-2', className)}>
    {Array.from({ length: lines }).map((_, i) => (
      <Skeleton
        key={i}
        className={cx(lineClassName, i === lines - 1 && lines > 1 ? lastWidth : LINE_WIDTHS[i % LINE_WIDTHS.length])}
      />
    ))}
  </div>
);

/**
 * The outer wrapper for any page-level skeleton. Registers with the loading
 * tracker while mounted, so the top bar runs exactly as long as the skeleton
 * is on screen.
 */
export const SkeletonScreen = ({ label = 'Loading', className = '', children }) => {
  useEffect(() => startLoading(), []);

  return (
    <div role="status" aria-busy="true" aria-live="polite" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
};

/* ── Pieces that mirror real components ─────────────────────────────────── */

export const ProductCardSkeleton = ({ compact = false }) => (
  <div
    aria-hidden="true"
    className={cx(
      'flex h-full flex-col overflow-hidden rounded-2xl border border-secondary-100 bg-white shadow-sm',
      compact && 'w-40 flex-shrink-0 sm:w-48'
    )}
  >
    <Skeleton rounded="rounded-none" className="aspect-square w-full" />
    <div className="flex flex-1 flex-col gap-1.5 p-3">
      <Skeleton className="h-2.5 w-1/2" />
      <Skeleton className="h-3.5 w-full" />
      <Skeleton className="h-3.5 w-3/4" />
      <div className="mt-1 flex items-baseline gap-2">
        <Skeleton className="h-5 w-16" />
        <Skeleton className="h-3 w-10" />
      </div>
      <Skeleton rounded="rounded-xl" className="mt-auto h-8 w-full" />
    </div>
  </div>
);

export const ServiceCardSkeleton = ({ compact = false }) => (
  <div
    aria-hidden="true"
    className={cx(
      'flex h-full flex-col overflow-hidden rounded-2xl border border-secondary-100 bg-white shadow-sm',
      compact && 'w-40 flex-shrink-0 sm:w-48'
    )}
  >
    <Skeleton rounded="rounded-none" className="aspect-square w-full sm:aspect-[4/3]" />
    <div className="flex flex-1 flex-col gap-1.5 p-3">
      <Skeleton className="h-2 w-14" />
      <Skeleton className="h-3.5 w-full" />
      <Skeleton className="h-3.5 w-2/3" />
      <div className="mt-auto flex items-center justify-between pt-1">
        <Skeleton className="h-3 w-10" />
        <Skeleton className="h-4 w-14" />
      </div>
    </div>
  </div>
);

export const ShopCardSkeleton = ({ fixedWidth = false }) => (
  <div
    aria-hidden="true"
    className="overflow-hidden rounded-2xl border border-secondary-100 bg-white shadow-[0_2px_12px_rgba(0,0,0,0.06)]"
    style={fixedWidth ? { width: 200, flexShrink: 0 } : undefined}
  >
    <Skeleton rounded="rounded-none" className="h-36 w-full" />
    <div className="space-y-1.5 p-2.5">
      <Skeleton className="h-3.5 w-3/4" />
      <Skeleton className="h-2.5 w-1/2" />
      <Skeleton className="h-2.5 w-1/3" />
    </div>
  </div>
);

export const PageHeaderSkeleton = ({ back = false, subtitle = true, actions = 0 }) => (
  <div aria-hidden="true" className="mb-4 flex items-center gap-2 sm:mb-5">
    {back && <SkeletonCircle className="h-9 w-9" />}
    <div className="min-w-0 flex-1 space-y-1.5">
      <Skeleton className="h-6 w-40 sm:h-7 sm:w-56" />
      {subtitle && <Skeleton className="h-3 w-28 sm:w-40" />}
    </div>
    {Array.from({ length: actions }).map((_, i) => (
      <Skeleton key={i} rounded="rounded-xl" className="h-9 w-9 sm:w-28" />
    ))}
  </div>
);

export const StatGridSkeleton = ({ count = 4, columns = 4 }) => (
  <div
    aria-hidden="true"
    className={cx('grid grid-cols-2 gap-2 sm:grid-cols-3', columns >= 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4')}
  >
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="rounded-xl border border-secondary-200 bg-white p-3">
        <Skeleton className="h-2.5 w-16" />
        <Skeleton className="mt-2 h-6 w-20" />
      </div>
    ))}
  </div>
);

export const FormSkeleton = ({ sections = 2, fields = 3, columns = 1 }) => (
  <div aria-hidden="true" className="space-y-6">
    {Array.from({ length: sections }).map((_, s) => (
      <div key={s} className="space-y-3">
        <Skeleton className="h-2.5 w-24" />
        <div className={cx('grid gap-4', columns > 1 && 'sm:grid-cols-2')}>
          {Array.from({ length: fields }).map((__, f) => (
            <div key={f} className="space-y-1.5">
              <Skeleton className="h-3 w-24" />
              <Skeleton rounded="rounded-xl" className="h-11 w-full" />
            </div>
          ))}
        </div>
      </div>
    ))}
  </div>
);

/* ── Generic building blocks ────────────────────────────────────────────── */

const GRID_COLS = {
  products: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5',
  services: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5',
  shops: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
  cards: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
};

const CARD_BY_VARIANT = {
  products: ProductCardSkeleton,
  services: ServiceCardSkeleton,
  shops: ShopCardSkeleton,
};

const GenericCardSkeleton = () => (
  <div aria-hidden="true" className="rounded-2xl border border-secondary-100 bg-white p-4">
    <div className="flex items-center gap-3">
      <SkeletonCircle className="h-11 w-11" />
      <div className="flex-1 space-y-1.5">
        <Skeleton className="h-3.5 w-2/3" />
        <Skeleton className="h-2.5 w-1/3" />
      </div>
    </div>
    <SkeletonText lines={2} className="mt-4" />
    <div className="mt-4 flex gap-2">
      <Skeleton rounded="rounded-lg" className="h-8 flex-1" />
      <Skeleton rounded="rounded-lg" className="h-8 flex-1" />
    </div>
  </div>
);

/**
 * A grid of card skeletons. `variant` picks both the card and the column count
 * (products | services | shops | cards); pass `gridClassName` to match a page
 * whose grid differs, and `card` to supply a page-specific card.
 */
export const CardGridSkeleton = ({ count = 10, variant = 'products', gridClassName, card: Card }) => {
  const Item = Card || CARD_BY_VARIANT[variant] || GenericCardSkeleton;
  return (
    <div aria-hidden="true" className={cx('grid gap-3 sm:gap-4', gridClassName || GRID_COLS[variant] || GRID_COLS.cards)}>
      {Array.from({ length: count }).map((_, i) => <Item key={i} />)}
    </div>
  );
};

/** A horizontal strip of compact cards, as in the Home page carousels. */
export const CardRowSkeleton = ({ count = 6, variant = 'products' }) => {
  const Item = CARD_BY_VARIANT[variant] || ProductCardSkeleton;
  return (
    <div aria-hidden="true" className="flex gap-3 overflow-hidden pb-1">
      {Array.from({ length: count }).map((_, i) =>
        variant === 'shops' ? <ShopCardSkeleton key={i} fixedWidth /> : <Item key={i} compact />
      )}
    </div>
  );
};

/**
 * Rows of a list: orders, notifications, bookings, users. `media` shows a
 * thumbnail (square) or avatar (circle) on the left; `trailing` a badge or
 * amount on the right.
 */
export const ListSkeleton = ({ rows = 5, media = 'square', trailing = true, lines = 2, divided = false }) => (
  <div
    aria-hidden="true"
    className={cx(divided ? 'divide-y divide-secondary-100 rounded-2xl border border-secondary-100 bg-white' : 'space-y-3')}
  >
    {Array.from({ length: rows }).map((_, i) => (
      <div
        key={i}
        className={cx('flex items-center gap-3 p-3 sm:p-4', !divided && 'rounded-2xl border border-secondary-100 bg-white')}
      >
        {media === 'square' && <Skeleton rounded="rounded-xl" className="h-14 w-14 shrink-0" />}
        {media === 'circle' && <SkeletonCircle className="h-11 w-11" />}
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-3.5 w-1/2" />
          {lines > 1 && <Skeleton className="h-2.5 w-1/3" />}
          {lines > 2 && <Skeleton className="h-2.5 w-2/5" />}
        </div>
        {trailing && (
          <div className="flex shrink-0 flex-col items-end gap-2">
            <Skeleton rounded="rounded-full" className="h-5 w-16" />
            <Skeleton className="h-3 w-12" />
          </div>
        )}
      </div>
    ))}
  </div>
);

/** A data table. Collapses to stacked rows on phones, like the real tables do. */
export const TableSkeleton = ({ rows = 8, columns = 5 }) => (
  <div aria-hidden="true" className="overflow-hidden rounded-2xl border border-secondary-100 bg-white">
    <div className="hidden gap-4 border-b border-secondary-100 bg-secondary-50 px-4 py-3 md:grid" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {Array.from({ length: columns }).map((_, i) => (
        <Skeleton key={i} className="h-3 w-2/3" />
      ))}
    </div>
    <div className="divide-y divide-secondary-100">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="px-4 py-3.5">
          <div className="hidden items-center gap-4 md:grid" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
            {Array.from({ length: columns }).map((__, c) => (
              <Skeleton key={c} className={cx('h-3.5', c === 0 ? 'w-4/5' : c === columns - 1 ? 'w-1/2' : 'w-3/5')} />
            ))}
          </div>
          <div className="flex items-center gap-3 md:hidden">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-1/2" />
              <Skeleton className="h-2.5 w-1/3" />
            </div>
            <Skeleton rounded="rounded-full" className="h-5 w-14" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const TabsSkeleton = ({ count = 4 }) => (
  <div aria-hidden="true" className="flex gap-2 overflow-hidden">
    {Array.from({ length: count }).map((_, i) => (
      <Skeleton key={i} rounded="rounded-full" className="h-8 w-20 shrink-0 sm:w-24" />
    ))}
  </div>
);

export const FilterBarSkeleton = ({ chips = 4, search = true }) => (
  <div aria-hidden="true" className="space-y-3">
    {search && <Skeleton rounded="rounded-xl" className="h-11 w-full" />}
    {chips > 0 && <TabsSkeleton count={chips} />}
  </div>
);

/** A white card with a title row and some content: a dashboard panel. */
export const PanelSkeleton = ({ title = true, rows = 4, chart = false, className = '' }) => (
  <div aria-hidden="true" className={cx('rounded-2xl border border-secondary-100 bg-white p-4 sm:p-5', className)}>
    {title && (
      <div className="mb-4 flex items-center justify-between">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-3 w-14" />
      </div>
    )}
    {chart ? (
      <div className="flex h-48 items-end gap-2">
        {[45, 70, 55, 85, 40, 65, 90, 60].map((h, i) => (
          <Skeleton key={i} rounded="rounded-t-md" className="flex-1" style={{ height: `${h}%` }} />
        ))}
      </div>
    ) : (
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <SkeletonCircle className="h-8 w-8" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3 w-3/5" />
              <Skeleton className="h-2.5 w-2/5" />
            </div>
            <Skeleton className="h-3 w-12" />
          </div>
        ))}
      </div>
    )}
  </div>
);

/* ── Whole-page presets ─────────────────────────────────────────────────── */

/**
 * `inset` is for pages that render inside ShopLayout/AdminLayout, which already
 * pad the content area; public pages bring their own container.
 */
const PageShell = ({ inset, className = '', children }) =>
  inset ? (
    <div className={cx('space-y-4 sm:space-y-6', className)}>{children}</div>
  ) : (
    <div className={cx('min-h-screen bg-secondary-50', className)}>
      <div className="container-custom space-y-4 py-4 sm:space-y-6 sm:py-8">{children}</div>
    </div>
  );

export const CatalogPageSkeleton = ({ variant = 'products', count = 10, label = 'Loading', hero = false, inset = false }) => (
  <SkeletonScreen label={label}>
    <PageShell inset={inset}>
      {hero && <Skeleton rounded="rounded-3xl" className="h-40 w-full sm:h-56" />}
      <PageHeaderSkeleton />
      <FilterBarSkeleton chips={5} />
      <CardGridSkeleton variant={variant} count={count} />
    </PageShell>
  </SkeletonScreen>
);

export const DetailPageSkeleton = ({ label = 'Loading details', related = true, inset = false }) => (
  <SkeletonScreen label={label}>
    <PageShell inset={inset}>
      <Skeleton className="h-3 w-48" />
      <div className="grid gap-4 rounded-2xl bg-white p-4 sm:gap-8 sm:p-6 md:grid-cols-2">
        <div className="space-y-3">
          <Skeleton rounded="rounded-2xl" className="aspect-square w-full" />
          <div className="flex gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} rounded="rounded-xl" className="h-16 w-16" />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-4/5" />
          <Skeleton className="h-4 w-32" />
          <div className="flex items-baseline gap-3">
            <Skeleton className="h-8 w-28" />
            <Skeleton className="h-4 w-16" />
          </div>
          <SkeletonText lines={4} />
          <div className="flex gap-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} rounded="rounded-xl" className="h-10 w-20" />
            ))}
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-secondary-100 p-3">
            <SkeletonCircle className="h-11 w-11" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-1/2" />
              <Skeleton className="h-2.5 w-1/3" />
            </div>
          </div>
          <div className="flex gap-3">
            <Skeleton rounded="rounded-xl" className="h-12 flex-1" />
            <Skeleton rounded="rounded-xl" className="h-12 flex-1" />
          </div>
        </div>
      </div>
      {related && (
        <div className="space-y-3">
          <Skeleton className="h-5 w-40" />
          <CardRowSkeleton count={6} />
        </div>
      )}
    </PageShell>
  </SkeletonScreen>
);

export const ShopProfileSkeleton = ({ label = 'Loading shop', inset = false }) => (
  <SkeletonScreen label={label}>
    <div className={inset ? 'space-y-4 sm:space-y-6' : 'min-h-screen bg-secondary-50'}>
      <Skeleton rounded={inset ? 'rounded-2xl' : 'rounded-none'} className="h-44 w-full sm:h-64" />
      <div className={cx(!inset && 'container-custom', 'space-y-4 pb-8 sm:space-y-6')}>
        <div className="-mt-10 flex items-end gap-4 rounded-2xl border border-secondary-100 bg-white p-4 sm:-mt-14 sm:p-6">
          <Skeleton rounded="rounded-2xl" className="h-20 w-20 shrink-0 ring-4 ring-white sm:h-24 sm:w-24" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-6 w-3/5" />
            <Skeleton className="h-3 w-2/5" />
            <div className="flex gap-2 pt-1">
              <Skeleton rounded="rounded-full" className="h-6 w-16" />
              <Skeleton rounded="rounded-full" className="h-6 w-20" />
              <Skeleton rounded="rounded-full" className="h-6 w-14" />
            </div>
          </div>
          <Skeleton rounded="rounded-xl" className="hidden h-10 w-28 sm:block" />
        </div>
        <TabsSkeleton count={4} />
        <CardGridSkeleton variant="products" count={10} />
      </div>
    </div>
  </SkeletonScreen>
);

export const DashboardPageSkeleton = ({ label = 'Loading dashboard', stats = 4, panels = 2, chart = true, inset = true }) => (
  <SkeletonScreen label={label}>
    <PageShell inset={inset}>
      <PageHeaderSkeleton actions={1} />
      <StatGridSkeleton count={stats} columns={stats} />
      <div className="grid gap-4 lg:grid-cols-3">
        {chart && <PanelSkeleton chart className="lg:col-span-2" />}
        {Array.from({ length: Math.max(0, panels - (chart ? 1 : 0)) }).map((_, i) => (
          <PanelSkeleton key={i} />
        ))}
      </div>
      <PanelSkeleton rows={5} />
    </PageShell>
  </SkeletonScreen>
);

export const ListPageSkeleton = ({
  label = 'Loading',
  rows = 6,
  media = 'square',
  stats = 0,
  tabs = 4,
  search = true,
  back = false,
  inset = false,
}) => (
  <SkeletonScreen label={label}>
    <PageShell inset={inset}>
      <PageHeaderSkeleton back={back} />
      {stats > 0 && <StatGridSkeleton count={stats} columns={stats} />}
      {(search || tabs > 0) && <FilterBarSkeleton chips={tabs} search={search} />}
      <ListSkeleton rows={rows} media={media} />
    </PageShell>
  </SkeletonScreen>
);

export const TablePageSkeleton = ({ label = 'Loading', rows = 8, columns = 5, stats = 0, inset = true }) => (
  <SkeletonScreen label={label}>
    <PageShell inset={inset}>
      <PageHeaderSkeleton actions={1} />
      {stats > 0 && <StatGridSkeleton count={stats} columns={stats} />}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Skeleton rounded="rounded-xl" className="h-11 flex-1" />
        <Skeleton rounded="rounded-xl" className="h-11 w-full sm:w-40" />
        <Skeleton rounded="rounded-xl" className="h-11 w-full sm:w-40" />
      </div>
      <TableSkeleton rows={rows} columns={columns} />
    </PageShell>
  </SkeletonScreen>
);

export const FormPageSkeleton = ({ label = 'Loading form', sections = 3, fields = 3, columns = 2, media = false, inset = true }) => (
  <SkeletonScreen label={label}>
    <PageShell inset={inset}>
      <PageHeaderSkeleton back />
      <div className="space-y-6 rounded-2xl border border-secondary-100 bg-white p-4 sm:p-6">
        {media && (
          <div className="flex gap-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} rounded="rounded-xl" className="h-24 w-24" />
            ))}
          </div>
        )}
        <FormSkeleton sections={sections} fields={fields} columns={columns} />
      </div>
      <div className="flex justify-end gap-3">
        <Skeleton rounded="rounded-xl" className="h-11 w-24" />
        <Skeleton rounded="rounded-xl" className="h-11 w-36" />
      </div>
    </PageShell>
  </SkeletonScreen>
);

export const OrderDetailSkeleton = ({ label = 'Loading order', inset = false }) => (
  <SkeletonScreen label={label}>
    <PageShell inset={inset}>
      <PageHeaderSkeleton back />
      <div className="rounded-2xl border border-secondary-100 bg-white p-4 sm:p-6">
        <div className="flex items-center justify-between">
          {Array.from({ length: 4 }).map((_, i) => (
            <React.Fragment key={i}>
              <div className="flex flex-col items-center gap-2">
                <SkeletonCircle className="h-8 w-8" />
                <Skeleton className="h-2.5 w-12" />
              </div>
              {i < 3 && <Skeleton className="mx-2 h-1 flex-1" />}
            </React.Fragment>
          ))}
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-2xl border border-secondary-100 bg-white p-4 sm:p-6">
            <Skeleton className="mb-4 h-4 w-28" />
            <ListSkeleton rows={3} divided={false} />
          </div>
          <PanelSkeleton rows={2} />
        </div>
        <div className="space-y-4">
          <div className="space-y-3 rounded-2xl border border-secondary-100 bg-white p-4 sm:p-6">
            <Skeleton className="h-4 w-32" />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex justify-between">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-3 w-14" />
              </div>
            ))}
            <div className="flex justify-between border-t border-secondary-100 pt-3">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-20" />
            </div>
          </div>
          <Skeleton rounded="rounded-xl" className="h-12 w-full" />
        </div>
      </div>
    </PageShell>
  </SkeletonScreen>
);

export const ProfilePageSkeleton = ({ label = 'Loading profile', inset = false }) => (
  <SkeletonScreen label={label}>
    <PageShell inset={inset}>
      <div className="flex items-center gap-4 rounded-2xl border border-secondary-100 bg-white p-4 sm:p-6">
        <SkeletonCircle className="h-16 w-16 sm:h-20 sm:w-20" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-3 w-52" />
          <Skeleton rounded="rounded-full" className="h-5 w-20" />
        </div>
      </div>
      <TabsSkeleton count={3} />
      <div className="rounded-2xl border border-secondary-100 bg-white p-4 sm:p-6">
        <FormSkeleton sections={2} fields={4} columns={2} />
      </div>
    </PageShell>
  </SkeletonScreen>
);

export const ContentPageSkeleton = ({ label = 'Loading', inset = false }) => (
  <SkeletonScreen label={label}>
    <PageShell inset={inset}>
      <Skeleton rounded="rounded-3xl" className="h-36 w-full sm:h-48" />
      <div className="mx-auto max-w-3xl space-y-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="space-y-3">
            <Skeleton className="h-5 w-48" />
            <SkeletonText lines={4} />
          </div>
        ))}
      </div>
    </PageShell>
  </SkeletonScreen>
);

export default Skeleton;
