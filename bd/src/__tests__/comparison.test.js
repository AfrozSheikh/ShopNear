import {
  attributeRows,
  canonicalComparisonSegment,
  comparisonCandidateKeys,
  comparisonSegmentReadings,
  isValidComparisonSegment,
  mergeListingOptions,
  priceRange,
  topPairsPerGroup,
} from '../utils/comparison.js';

describe('canonicalComparisonSegment', () => {
  it('gives the same segment whatever order items were picked in', () => {
    expect(canonicalComparisonSegment(['zeta-phone', 'alpha-phone'])).toBe('alpha-phone-vs-zeta-phone');
    expect(canonicalComparisonSegment(['alpha-phone', 'zeta-phone'])).toBe('alpha-phone-vs-zeta-phone');
  });

  it('drops duplicates', () => {
    expect(canonicalComparisonSegment(['a', 'b', 'a'])).toBe('a-vs-b');
  });
});

describe('isValidComparisonSegment', () => {
  it('accepts slugs and ids only', () => {
    expect(isValidComparisonSegment('a-vs-b', 600)).toBe(true);
    expect(isValidComparisonSegment('64ab12cd34ef56ab78cd90ef-vs-64ab12cd34ef56ab78cd90aa', 600)).toBe(true);
  });

  it('rejects injection attempts, uppercase and over-long input', () => {
    expect(isValidComparisonSegment('a-vs-{"$ne":null}', 600)).toBe(false);
    expect(isValidComparisonSegment('A-vs-B', 600)).toBe(false);
    expect(isValidComparisonSegment('a--vs-b', 600)).toBe(false);
    expect(isValidComparisonSegment('a'.repeat(601), 600)).toBe(false);
    expect(isValidComparisonSegment(['a-vs-b'], 600)).toBe(false);
  });
});

describe('comparisonSegmentReadings', () => {
  it('reads a plain segment as its parts, most keys first', () => {
    const readings = comparisonSegmentReadings('a-vs-b-vs-c');
    expect(readings[0]).toEqual(['a', 'b', 'c']);
    expect(readings).toContainEqual(['a-vs-b', 'c']);
    expect(readings).toContainEqual(['a', 'b-vs-c']);
  });

  it('never yields fewer than 2 or more than 4 keys', () => {
    const readings = comparisonSegmentReadings('a-vs-b-vs-c-vs-d-vs-e');
    expect(readings.every((r) => r.length >= 2 && r.length <= 4)).toBe(true);
    expect(comparisonSegmentReadings('single-slug')).toEqual([]);
  });

  it('lists every candidate key for one batched lookup', () => {
    const keys = comparisonCandidateKeys(comparisonSegmentReadings('a-vs-b-vs-c'));
    expect(keys.sort()).toEqual(['a', 'a-vs-b', 'b', 'b-vs-c', 'c'].sort());
  });
});

describe('attributeRows', () => {
  it('normalizes keys so differently cased labels share a row', () => {
    const rows = attributeRows({ Weight: '1.2 kg', weight: '9 kg', 'Pack Size': '5 pcs' });
    expect(rows).toEqual([
      { key: 'weight', label: 'Weight', value: '1.2 kg' },
      { key: 'pack_size', label: 'Pack Size', value: '5 pcs' },
    ]);
  });

  it('drops empty values instead of inventing them', () => {
    expect(attributeRows(new Map([['Colour', ''], ['Size', null], ['Tags', []], ['Material', 'Cotton']])))
      .toEqual([{ key: 'material', label: 'Material', value: 'Cotton' }]);
  });
});

describe('mergeListingOptions', () => {
  it('unions option values across listings by normalized key', () => {
    const merged = mergeListingOptions([
      { options: [{ key: 'size', label: 'Size', values: ['M', 'L'] }] },
      { options: [{ key: 'Size', label: 'Size', values: ['L', 'XL'] }, { key: 'colour', label: 'Colour', values: [] }] },
    ]);
    expect(merged).toEqual([{ key: 'size', label: 'Size', values: ['M', 'L', 'XL'] }]);
  });
});

describe('priceRange', () => {
  it('returns the lowest and highest listed price', () => {
    expect(priceRange([{ price: 650 }, { price: 500 }, { price: 575 }])).toEqual({ min: 500, max: 650 });
  });

  it('returns null when nothing has a price', () => {
    expect(priceRange([])).toBeNull();
    expect(priceRange([{ price: undefined }])).toBeNull();
  });
});

describe('topPairsPerGroup', () => {
  const rows = [
    { group: 'shirts', id: 'a', weight: 9, name: 'A' },
    { group: 'shirts', id: 'b', weight: 7, name: 'B' },
    { group: 'shirts', id: 'c', weight: 5, name: 'C' },
    { group: 'shirts', id: 'd', weight: 1, name: 'D' },
    { group: 'rice', id: 'r1', weight: 2, name: 'R1' },
  ];

  it('pairs only the top items of each group, so the count stays bounded', () => {
    const pairs = topPairsPerGroup(rows, 3);
    expect(pairs.filter((p) => p.group === 'shirts')).toHaveLength(3);
    expect(pairs.some((p) => p.ids.includes('d'))).toBe(false);
  });

  it('makes no pair from a group with a single item', () => {
    expect(topPairsPerGroup(rows, 3).some((p) => p.group === 'rice')).toBe(false);
  });
});
