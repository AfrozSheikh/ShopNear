import {
  resolvePeriod,
  previousPeriod,
  zonedMidnight,
  percentChange,
  share,
  quantile,
  priceStats,
  missingMinimums,
  suppressSmallGroups,
  scanForPersonalData,
  buildOrderDemand,
  buildListedPrices,
  buildShopLandscape,
  buildServiceBookings,
  qualityChecks,
  blockingChecks,
  snapshotToCsv,
} from '../utils/research.js';

const T = {
  minCustomersPerGroup: 10,
  minShopsPerGroup: 3,
  minOrdersPerGroup: 20,
  minOrdersPerReport: 100,
  minBookingsPerGroup: 20,
  minBookingsPerReport: 100,
  minListingsPerGroup: 10,
  minShopsPerReport: 10,
  minPeriodDays: 28,
  minMonthsForTrend: 3,
  minMonthsForSeasonality: 24,
};

const ids = (prefix, n) => new Set(Array.from({ length: n }, (_, i) => `${prefix}${i}`));
/** An order group: `orders` orders from `customers` customers at `shops` shops. */
const group = (key, { orders, customers = orders, shops = 3, units = orders, value = orders * 100 }) => ({
  key, label: key, orders: ids(`${key}-o`, orders), customers: ids(`${key}-c`, customers), shops: ids(`${key}-s`, shops), units, value,
});
const NOW = new Date('2026-10-14T10:00:00Z');

describe('periods', () => {
  test('presets are complete calendar months before the current month', () => {
    const p = resolvePeriod({ preset: 'last_quarter' }, NOW);
    expect(p.start).toBe('2026-07-01');
    expect(p.end).toBe('2026-09-30');
    expect(p.months).toEqual(['2026-07', '2026-08', '2026-09']);
    expect(p.label).toBe('July 2026 – September 2026');
    const m = resolvePeriod({ preset: 'last_month' }, NOW);
    expect([m.start, m.end, m.days]).toEqual(['2026-09-01', '2026-09-30', 30]);
    expect(resolvePeriod({ preset: 'last_12_months' }, NOW).months).toHaveLength(12);
    expect(resolvePeriod({ preset: 'last_6_months' }, NOW).start).toBe('2026-04-01');
  });

  test('month boundaries are midnight in India time', () => {
    expect(zonedMidnight('2026-07-01').toISOString()).toBe('2026-06-30T18:30:00.000Z');
    expect(resolvePeriod({ preset: 'last_month' }, NOW).endAt.toISOString()).toBe('2026-09-30T18:30:00.000Z');
  });

  test('custom periods: whole months, ending before the current month', () => {
    const p = resolvePeriod({ preset: 'custom', start: '2025-11', end: '2026-02' }, NOW);
    expect([p.start, p.end, p.months.length]).toEqual(['2025-11-01', '2026-02-28', 4]);
    expect(() => resolvePeriod({ preset: 'custom', start: '2026-09', end: '2026-10' }, NOW)).toThrow(/current month/);
    expect(() => resolvePeriod({ preset: 'custom', start: '2026-05', end: '2026-03' }, NOW)).toThrow(/ends before/);
    expect(() => resolvePeriod({ preset: 'custom', start: 'x', end: '2026-03' }, NOW)).toThrow(/YYYY-MM/);
    expect(() => resolvePeriod({ preset: 'weekly' }, NOW)).toThrow(/Unknown/);
  });

  test('the previous period has the same length and ends where the period starts', () => {
    const p = resolvePeriod({ preset: 'last_quarter' }, NOW);
    const prev = previousPeriod(p);
    expect(prev.months).toEqual(['2026-04', '2026-05', '2026-06']);
    expect(prev.endAt.getTime()).toBe(p.startAt.getTime());
    // Across a year boundary.
    expect(previousPeriod(resolvePeriod({ preset: 'custom', start: '2026-01', end: '2026-02' }, NOW)).months).toEqual(['2025-11', '2025-12']);
  });
});

describe('arithmetic', () => {
  test('percent change handles zero and missing values', () => {
    expect(percentChange(200, 250)).toMatchObject({ absolute: 50, percent: 25, note: null });
    expect(percentChange(250, 200)).toMatchObject({ absolute: -50, percent: -20 });
    expect(percentChange(0, 5)).toMatchObject({ absolute: 5, percent: null });
    expect(percentChange(0, 5).note).toMatch(/previous period/);
    expect(percentChange(0, 0)).toMatchObject({ absolute: 0, percent: null, note: 'No activity in either period.' });
    expect(percentChange(null, 5)).toMatchObject({ absolute: null, percent: null });
    expect(percentChange(undefined, undefined).percent).toBeNull();
  });

  test('share is null without a total', () => {
    expect(share(42, 100)).toBe(42);
    expect(share(1, 3)).toBe(33.3);
    expect(share(5, 0)).toBeNull();
    expect(share(5, null)).toBeNull();
  });

  test('quantiles interpolate; price stats ignore zero/invalid prices and resist outliers', () => {
    expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
    expect(quantile([], 0.5)).toBeNull();
    const s = priceStats([100, 0, -5, null, 'abc', 120, 110, 100000]);
    expect(s.count).toBe(4);
    expect(s.median).toBe(115);
    expect(s.min).toBe(100);
    expect(s.max).toBe(100000);
    expect(priceStats([]).median).toBeNull();
  });
});

describe('small-group protection', () => {
  const counts = (g) => ({ customers: g.customers.size, shops: g.shops.size, orders: g.orders.size });
  const rules = { customers: 10, shops: 3, orders: 20 };
  const merge = (a, b) => ({ key: 'other', label: 'Other', orders: new Set([...a.orders, ...b.orders]), customers: new Set([...a.customers, ...b.customers]), shops: new Set([...a.shops, ...b.shops]), units: a.units + b.units, value: 0 });

  test('names the minimums a group misses', () => {
    expect(missingMinimums({ customers: 9, shops: 3, orders: 50 }, rules)).toEqual(['fewer than 10 customers']);
    expect(missingMinimums({ customers: 10, shops: 3, orders: 20 }, rules)).toEqual([]);
  });

  test('small groups merge into Other when Other is big enough', () => {
    const r = suppressSmallGroups({ groups: [group('a', { orders: 50 }), group('b', { orders: 12, shops: 2 }), group('c', { orders: 12, shops: 2 })], counts, rules, merge, size: (g) => g.units });
    expect(r.shown.map((g) => g.key)).toEqual(['a']);
    expect(r.other.orders.size).toBe(24);
    expect(r.mergedCount).toBe(2);
    expect(r.secondary).toBe(0);
  });

  test('a lone small group is never derivable from the total: the smallest shown group joins it', () => {
    const r = suppressSmallGroups({ groups: [group('a', { orders: 80 }), group('b', { orders: 30 }), group('c', { orders: 5, customers: 2, shops: 1 })], counts, rules, merge, size: (g) => g.units });
    expect(r.shown.map((g) => g.key)).toEqual(['a']);
    expect(r.secondary).toBe(1);
    expect(r.other.orders.size).toBe(35);
  });

  test('if even everything merged is too small, nothing is shown', () => {
    const r = suppressSmallGroups({ groups: [group('a', { orders: 5, customers: 2, shops: 1 })], counts, rules, merge, size: (g) => g.units });
    expect(r.shown).toEqual([]);
    expect(r.other).toBeNull();
    expect(r.hiddenEntirely).toBe(true);
  });
});

describe('privacy scan', () => {
  test('flags personal-data keys, emails, phone numbers and record ids', () => {
    expect(scanForPersonalData({ tables: [{ rows: [{ label: 'Grocery', units: 5 }] }] })).toEqual([]);
    expect(scanForPersonalData({ rows: [{ customerId: 'x' }] })[0]).toMatch(/customerId/);
    expect(scanForPersonalData({ note: 'mail a@b.com' })[0]).toMatch(/email/);
    expect(scanForPersonalData({ note: 'call 9876543210' })[0]).toMatch(/phone/);
    expect(scanForPersonalData({ label: '6ab7ed48d6ccffdde9c7fcc2' })[0]).toMatch(/record id/);
    // Large numbers and money are not phone numbers.
    expect(scanForPersonalData({ value: 9876543210, label: '₹1,23,456' })).toEqual([]);
  });
});

describe('order demand', () => {
  const period = resolvePeriod({ preset: 'last_quarter' }, NOW);
  const previous = previousPeriod(period);
  const monthly = period.months.map((month, i) => ({ month, ...group(`m${i}`, { orders: 40 + i * 10, units: 60 + i * 10 }) }));

  test('totals, shares and comparison come straight from the groups', () => {
    const r = buildOrderDemand({
      period, previous,
      current: [group('Grocery', { orders: 90, units: 150 }), group('Dairy', { orders: 60, units: 50 })],
      prior: [group('Grocery', { orders: 80, units: 100 }), group('Dairy', { orders: 40, units: 50 })],
      monthly, scopeLabel: ' in Pune',
    }, T);
    expect(r.meetsMinimums).toBe(true);
    const rows = r.tables[0].rows;
    expect(rows.map((x) => [x.label, x.units, x.unitShare])).toEqual([['Grocery', 150, 75], ['Dairy', 50, 25]]);
    expect(rows[0]).toMatchObject({ unitsPrevious: 100, unitsChange: 50 });
    expect(r.comparison.rows[0]).toMatchObject({ metric: 'Orders', previous: 120, current: 150, absolute: 30, percent: 25 });
    expect(r.findings[0]).toMatch(/150 accepted orders in Pune containing 200 units/);
    expect(r.findings[1]).toBe('Grocery accounted for 75% of units ordered (150 of 200).');
    expect(r.findings.some((f) => /Largest month-to-month increase/.test(f))).toBe(true);
    expect(r.tables.find((tb) => tb.key === 'monthly').rows).toHaveLength(3);
    expect(r.charts.map((c) => c.table)).toEqual(['groups', 'monthly']);
    // Observed statements only.
    expect(r.findings.join(' ')).not.toMatch(/prefer|popular|best|trend/i);
  });

  test('too little activity: nothing published, reasons given', () => {
    const r = buildOrderDemand({ period, previous, current: [group('Grocery', { orders: 30 })], prior: [], monthly: [] }, T);
    expect(r.meetsMinimums).toBe(false);
    expect(r.minimumReasons).toEqual(['fewer than 100 orders']);
    expect(r.findings).toEqual([]);
    expect(r.tables[0].rows).toEqual([]);
    expect(r.sample).toEqual([]);
  });

  test('previous period too small: no comparison claimed', () => {
    const r = buildOrderDemand({ period, previous, current: [group('Grocery', { orders: 120 })], prior: [group('Grocery', { orders: 15 })], monthly, }, T);
    expect(r.comparison).toBeNull();
    expect(r.tables[0].rows[0].unitsChange).toBeNull();
    expect(r.limitations.join(' ')).toMatch(/previous period did not have enough activity/);
  });

  test('one thin month withholds the whole monthly series', () => {
    const thin = monthly.map((m, i) => (i === 1 ? { month: m.month, ...group('thin', { orders: 4, customers: 3, shops: 1 }) } : m));
    const r = buildOrderDemand({ period, previous, current: [group('Grocery', { orders: 120 })], prior: [], monthly: thin }, T);
    expect(r.tables.some((tb) => tb.key === 'monthly')).toBe(false);
    expect(r.findings.some((f) => /month-to-month/.test(f))).toBe(false);
    expect(r.limitations.join(' ')).toMatch(/month-by-month breakdown is not shown/);
  });

  test('without two years of history nothing is called seasonal', () => {
    const r = buildOrderDemand({ period, previous, current: [group('Grocery', { orders: 120 })], prior: [], monthly, historyMonths: 6 }, T);
    expect(r.limitations.join(' ')).toMatch(/no month is described as seasonal/);
    const r2 = buildOrderDemand({ period, previous, current: [group('Grocery', { orders: 120 })], prior: [], monthly, historyMonths: 30 }, T);
    expect(r2.limitations.join(' ')).not.toMatch(/seasonal/);
  });

  test('a single shop never gets its own row', () => {
    const r = buildOrderDemand({ period, previous, current: [group('Grocery', { orders: 120 }), group('Bakery', { orders: 60, shops: 1 })], prior: [], monthly }, T);
    const labels = r.tables[0].rows.map((x) => x.label);
    expect(labels).not.toContain('Bakery');
    expect(r.tables[0].rows.every((x) => x.shops >= 3)).toBe(true);
    // Bakery alone would be derivable from the total, so Grocery joins "Other" and the table says why.
    expect(labels).toEqual(['Other categories (2 combined)']);
    expect(r.tables[0].notes.join(' ')).toMatch(/cannot be worked out by subtracting/);
  });
});

describe('listed prices', () => {
  const g = (label, prices, shops, inStock) => ({ key: label, label, prices, shops: ids(label, shops), inStock, listings: prices.length });
  test('median and quartiles per group; thin groups left out', () => {
    const r = buildListedPrices({
      groups: [g('Rice', [50, 60, 70, 80, 90, 100, 110, 120, 130, 140], 4, 8), g('Ghee', [500, 520], 2, 2)],
      asOf: '2026-10-14',
    }, T);
    expect(r.meetsMinimums).toBe(true);
    expect(r.tables[0].rows).toHaveLength(1);
    expect(r.tables[0].rows[0]).toMatchObject({ label: 'Rice', median: 95, min: 50, max: 140, inStockShare: 80 });
    expect(r.tables[0].notes[0]).toMatch(/1 did not qualify/);
    expect(r.findings[0]).toMatch(/On 14 October 2026, the median listed price of Rice products was ₹95/);
    expect(r.limitations[0]).toMatch(/says nothing about price changes over time/);
  });
  test('one shop\'s prices are never presented as the market', () => {
    const r = buildListedPrices({ groups: [g('Rice', Array(20).fill(50), 1, 20)], asOf: '2026-10-14' }, T);
    expect(r.meetsMinimums).toBe(false);
    expect(r.findings).toEqual([]);
  });
});

describe('shop landscape', () => {
  const period = resolvePeriod({ preset: 'last_quarter' }, NOW);
  test('counts per category and joins per month', () => {
    const shops = [
      ...Array(6).fill({ category: 'grocery', joinedMonth: '2026-08' }),
      ...Array(4).fill({ category: 'salon', joinedMonth: '2025-01' }),
    ];
    const r = buildShopLandscape({ shops, period }, T);
    expect(r.tables[0].rows[0]).toEqual({ label: 'Grocery', shops: 6, shopShare: 60, joinedInPeriod: 6 });
    expect(r.tables[1].rows.map((m) => m.joined)).toEqual([0, 6, 0]);
    expect(r.findings[2]).toBe('6 of these shops joined Buyntra between 1 July 2026 and 30 September 2026.');
  });
  test('fewer shops than the minimum: not publishable', () => {
    expect(buildShopLandscape({ shops: [{ category: 'grocery', joinedMonth: '2026-08' }], period }, T).meetsMinimums).toBe(false);
  });
});

describe('service bookings', () => {
  const period = resolvePeriod({ preset: 'last_quarter' }, NOW);
  const previous = previousPeriod(period);
  const b = (key, n, byStatus) => ({ key, label: key, bookings: ids(`${key}b`, n), customers: ids(`${key}c`, n), shops: ids(`${key}s`, 4), byStatus });
  test('outcome shares add up and status not updated is shown separately', () => {
    const r = buildServiceBookings({ period, previous, current: [b('Salon', 100, { completed: 70, cancelled: 10, no_show: 5, pending: 15 })], prior: [], monthly: [] }, T);
    expect(r.tables[0].rows[0]).toMatchObject({ bookings: 100, completed: 70, cancelled: 10, noShow: 5, open: 15 });
    expect(r.findings[0]).toMatch(/70% were marked completed, 10% cancelled and 5% as no-shows/);
  });
});

describe('quality checks', () => {
  const period = resolvePeriod({ preset: 'last_quarter' }, NOW);
  const result = buildOrderDemand({ period, previous: previousPeriod(period), current: [group('Grocery', { orders: 120 })], prior: [], monthly: [] }, T);
  const report = { title: 'Grocery demand in Pune, Q3 2026', summary: 'How many grocery orders Buyntra recorded in Pune between July and September 2026.', researchQuestion: 'How much grocery demand?' };
  const snapshot = { version: 1, period: { start: period.start, end: period.end }, sources: [{ name: 'Buyntra order records', type: 'first_party', description: 'Orders' }], result };

  test('a complete report passes every required check', () => {
    expect(blockingChecks(qualityChecks({ report, snapshot, t: T }))).toEqual([]);
  });
  test('missing calculation, duplicates, thin data and personal data block publishing', () => {
    expect(blockingChecks(qualityChecks({ report, snapshot: null, t: T })).map((c) => c.key)).toEqual(['snapshot']);
    expect(blockingChecks(qualityChecks({ report, snapshot, duplicates: [{ slug: 'x' }], t: T })).map((c) => c.key)).toEqual(['duplicate']);
    const leaky = { ...snapshot, result: { ...result, findings: [...result.findings, 'Top buyer: a@b.com'] } };
    expect(blockingChecks(qualityChecks({ report, snapshot: leaky, t: T })).map((c) => c.key)).toEqual(['privacy']);
    const thin = { ...snapshot, result: buildOrderDemand({ period, previous: previousPeriod(period), current: [group('G', { orders: 5 })], prior: [], monthly: [] }, T) };
    expect(blockingChecks(qualityChecks({ report, snapshot: thin, t: T })).map((c) => c.key)).toEqual(['sample', 'findings']);
    expect(blockingChecks(qualityChecks({ report: { ...report, summary: 'short' }, snapshot, t: T })).map((c) => c.key)).toEqual(['summary']);
  });
});

describe('CSV export', () => {
  test('includes source and period, escapes cells and blocks spreadsheet formulas', () => {
    const csv = snapshotToCsv({
      title: 'Test, "quoted"',
      url: 'https://www.buyntra.in/research/test',
      snapshot: {
        version: 2, methodologyVersion: 1, generatedAt: '2026-10-01T00:00:00Z',
        period: { start: '2026-07-01', end: '2026-09-30' },
        sources: [{ name: 'Buyntra order records', type: 'first_party' }],
        result: { tables: [{ title: 'T', columns: [{ key: 'label', label: 'Category' }, { key: 'v', label: 'Units', unit: 'units' }], rows: [{ label: '=HYPERLINK("x")', v: -3 }, { label: 'A', v: null }], notes: ['n'] }] },
      },
    });
    expect(csv).toContain('Report,"Test, ""quoted"""');
    expect(csv).toContain('Data period,2026-07-01 to 2026-09-30');
    expect(csv).toContain('Source,Buyntra order records (Buyntra first-party data)');
    expect(csv).toContain('Category,Units (units)');
    expect(csv).toContain(`"'=HYPERLINK(""x"")",-3`);
    expect(csv).toContain('A,\r\n');
  });
});
