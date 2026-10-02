import {
  applyThresholds,
  change,
  completeMonths,
  percentage,
  previousPeriod,
  quantile,
  summarizePrices,
} from '../utils/researchStats.js';
import { qualityChecks } from '../services/research/researchService.js';
import { RESEARCH_THRESHOLDS, RESEARCH_TOPICS } from '../config/research.js';

describe('summarizePrices', () => {
  it('matches spreadsheet quartiles (PERCENTILE.INC)', () => {
    expect(summarizePrices([10, 20, 30, 40, 50])).toEqual({ n: 5, min: 10, p25: 20, median: 30, p75: 40, max: 50, mean: 30 });
    expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
  });

  it('drops missing, zero and non-numeric prices instead of counting them', () => {
    expect(summarizePrices([null, 0, -5, 'abc', 100]).n).toBe(1);
    expect(summarizePrices([])).toEqual({ n: 0 });
  });
});

describe('percentage and change', () => {
  it('never divides by zero', () => {
    expect(percentage(3, 0)).toBeNull();
    expect(percentage(1, 3)).toBe(33.3);
  });

  it('reports absolute change but no percentage from a zero or missing baseline', () => {
    expect(change(0, 12)).toEqual({ previous: 0, current: 12, absolute: 12, percent: null });
    expect(change(undefined, 12).absolute).toBeNull();
    expect(change(40, 30)).toEqual({ previous: 40, current: 30, absolute: -10, percent: -25 });
  });
});

describe('periods', () => {
  it('uses only complete months that are over', () => {
    const now = new Date('2026-07-15T00:00:00Z');
    expect(completeMonths('2026-01-01T00:00:00Z', '2026-06-30T23:59:59Z', now)).toEqual(['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06']);
    // Starts mid-month and runs into the current month: both cut months are dropped.
    expect(completeMonths('2026-03-10T00:00:00Z', '2026-07-31T23:59:59Z', now)).toEqual(['2026-04', '2026-05', '2026-06']);
  });

  it('compares with the period of the same length just before', () => {
    const prev = previousPeriod('2026-04-01T00:00:00Z', '2026-06-30T23:59:59.999Z');
    expect(prev.end.toISOString()).toBe('2026-03-31T23:59:59.999Z');
    expect(new Date('2026-06-30T23:59:59.999Z') - new Date('2026-04-01T00:00:00Z')).toBe(prev.end - prev.start);
  });
});

describe('applyThresholds', () => {
  it('suppresses small groups with a reason and no figures', () => {
    const { visible, suppressed } = applyThresholds(
      [{ key: 'a', label: 'A', orders: 40, customers: 12 }, { key: 'b', label: 'B', orders: 40, customers: 2 }],
      [{ field: 'orders', min: 10, reason: 'few orders' }, { field: 'customers', min: 5, reason: 'few customers' }]
    );
    expect(visible.map((g) => g.key)).toEqual(['a']);
    expect(suppressed).toEqual([{ key: 'b', label: 'B', reason: 'few customers' }]);
  });
});

describe('qualityChecks', () => {
  const version = (rows) => ({
    dataEnd: new Date(),
    result: { rows, suppressed: [], findings: ['x'], methodology: ['m'], sources: [{ key: 'listings' }], limitations: ['l'] },
  });
  const report = { topic: 'listed-prices', title: 'Listed prices', summary: 'What shops list.' };

  it('passes a complete report with enough groups', () => {
    expect(qualityChecks(report, version([{ key: 1 }, { key: 2 }])).passed).toBe(true);
  });

  it('blocks publishing below the group minimum, without a summary, or as a duplicate', () => {
    expect(RESEARCH_THRESHOLDS.minVisibleGroups).toBeGreaterThan(1);
    expect(qualityChecks(report, version([{ key: 1 }])).passed).toBe(false);
    expect(qualityChecks({ ...report, summary: '' }, version([{ key: 1 }, { key: 2 }])).passed).toBe(false);
    expect(qualityChecks(report, version([{ key: 1 }, { key: 2 }]), { duplicateOf: 'other' }).passed).toBe(false);
  });

  it('blocks a period report whose period is not over', () => {
    const r = { ...report, topic: 'order-demand', periodEnd: new Date(Date.now() + 86400000) };
    expect(qualityChecks(r, version([{ key: 1 }, { key: 2 }])).passed).toBe(false);
  });

  it('lists the topics that cannot be produced, with the reason', () => {
    expect(RESEARCH_TOPICS['search-demand']).toMatchObject({ available: false });
    expect(RESEARCH_TOPICS['search-demand'].missing).toMatch(/not recorded/);
  });
});
