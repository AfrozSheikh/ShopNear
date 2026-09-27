import {
  computeDeliveryEstimate,
  normalizeProductOptions,
  resolveSelectedVariants,
  variantSignature,
} from '../utils/productOptions.js';

const SHIRT_OPTIONS = [
  { key: 'size', label: 'Size', values: ['S', 'M', 'L', 'XL'] },
  { key: 'color', label: 'Color', values: ['White', 'Blue'] },
];

describe('normalizeProductOptions', () => {
  it('builds keyed options, trimming and de-duplicating values', () => {
    expect(normalizeProductOptions([
      { label: ' Size ', values: ['S', ' m ', 'M', '', 'L'] },
    ])).toEqual([{ key: 'size', label: 'Size', values: ['S', 'm', 'L'] }]);
  });

  it('accepts comma-separated values and a JSON string from multipart forms', () => {
    const json = JSON.stringify([{ label: 'Storage', values: '64GB, 128GB' }]);
    expect(normalizeProductOptions(json)).toEqual([
      { key: 'storage', label: 'Storage', values: ['64GB', '128GB'] },
    ]);
  });

  it('drops options without a name or without values, and caps the count', () => {
    const many = Array.from({ length: 8 }, (_, index) => ({ label: `Opt ${index}`, values: ['a'] }));
    expect(normalizeProductOptions([{ label: '', values: ['x'] }, { label: 'Empty', values: [] }])).toEqual([]);
    expect(normalizeProductOptions(many)).toHaveLength(5);
    expect(normalizeProductOptions('not json')).toEqual([]);
    expect(normalizeProductOptions(null)).toEqual([]);
  });
});

describe('resolveSelectedVariants', () => {
  it('returns nothing for a product without options', () => {
    expect(resolveSelectedVariants([], undefined, 'Rice')).toEqual([]);
    expect(resolveSelectedVariants(undefined, {}, 'Rice')).toEqual([]);
  });

  it('rejects options sent for a product that has none', () => {
    expect(() => resolveSelectedVariants([], { size: 'XL' }, 'Rice')).toThrow('Rice has no option called "Size"');
  });

  it('snapshots one speciality with the product spelling', () => {
    const options = [{ key: 'color', label: 'Color', values: ['Black'] }];
    expect(resolveSelectedVariants(options, { color: 'black' }, 'Mug')).toEqual([
      { key: 'color', label: 'Color', value: 'Black' },
    ]);
  });

  it('snapshots several specialities in the product option order', () => {
    expect(resolveSelectedVariants(SHIRT_OPTIONS, { Color: 'white', size: 'xl' }, 'Shirt')).toEqual([
      { key: 'size', label: 'Size', value: 'XL' },
      { key: 'color', label: 'Color', value: 'White' },
    ]);
  });

  it('requires every option to be chosen', () => {
    expect(() => resolveSelectedVariants(SHIRT_OPTIONS, { size: 'M' }, 'Shirt'))
      .toThrow('Please choose Color for Shirt');
  });

  it('rejects a value the product does not offer', () => {
    expect(() => resolveSelectedVariants(SHIRT_OPTIONS, { size: 'XXXL', color: 'Blue' }, 'Shirt'))
      .toThrow('"XXXL" is not an available Size for Shirt');
  });

  it('rejects unknown option keys and malformed input', () => {
    expect(() => resolveSelectedVariants(SHIRT_OPTIONS, { size: 'M', color: 'Blue', fabric: 'Silk' }, 'Shirt'))
      .toThrow('has no option called "Fabric"');
    expect(() => resolveSelectedVariants(SHIRT_OPTIONS, ['M'], 'Shirt')).toThrow('Invalid options');
    expect(() => resolveSelectedVariants(SHIRT_OPTIONS, { size: { $gt: '' }, color: 'Blue' }, 'Shirt'))
      .toThrow('Please choose Size');
  });

  it('gives the same signature for the same picks and different ones otherwise', () => {
    const blueM = resolveSelectedVariants(SHIRT_OPTIONS, { size: 'M', color: 'Blue' }, 'Shirt');
    const blueMAgain = resolveSelectedVariants(SHIRT_OPTIONS, { color: 'blue', size: 'm' }, 'Shirt');
    const whiteXl = resolveSelectedVariants(SHIRT_OPTIONS, { size: 'XL', color: 'White' }, 'Shirt');
    expect(variantSignature(blueM)).toBe(variantSignature(blueMAgain));
    expect(variantSignature(blueM)).not.toBe(variantSignature(whiteXl));
  });
});

describe('computeDeliveryEstimate', () => {
  const now = new Date('2026-09-27T12:00:00.000Z');

  it('turns minutes into an absolute expected time', () => {
    const estimate = computeDeliveryEstimate({ estimatedMinutes: 60 }, now);
    expect(estimate.estimatedMinutes).toBe(60);
    expect(estimate.expectedAt.toISOString()).toBe('2026-09-27T13:00:00.000Z');
  });

  it('turns an absolute time into minutes', () => {
    const estimate = computeDeliveryEstimate({ expectedAt: '2026-09-28T06:30:00.000Z' }, now);
    expect(estimate.estimatedMinutes).toBe(18 * 60 + 30);
  });

  it('rejects past, too-far, ambiguous and malformed input', () => {
    expect(() => computeDeliveryEstimate({ estimatedMinutes: 2 }, now)).toThrow('at least 5 minutes');
    expect(() => computeDeliveryEstimate({ expectedAt: '2026-09-27T11:00:00.000Z' }, now)).toThrow('at least 5 minutes');
    expect(() => computeDeliveryEstimate({ estimatedMinutes: 8 * 24 * 60 }, now)).toThrow('7 days');
    expect(() => computeDeliveryEstimate({ estimatedMinutes: 30, expectedAt: '2026-09-27T13:00:00Z' }, now)).toThrow('either');
    expect(() => computeDeliveryEstimate({}, now)).toThrow('either');
    expect(() => computeDeliveryEstimate({ estimatedMinutes: 12.5 }, now)).toThrow('whole number');
    expect(() => computeDeliveryEstimate({ expectedAt: 'soon' }, now)).toThrow('not a valid date');
  });
});
