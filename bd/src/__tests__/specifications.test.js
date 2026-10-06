import { normalizeSpecifications } from '../utils/catalog.js';
import { buildSpecificationState } from '../services/projections/productProjectionService.js';

const masterProduct = {
  attributes: { sweep_size: '1200 mm', colour: 'White', warranty: '2 years' },
};

const build = (specifications) =>
  buildSpecificationState({ inventory: { specifications }, masterProduct, productVariant: null });

describe('normalizeSpecifications', () => {
  it('keeps the hidden flag only when it is set', () => {
    expect(normalizeSpecifications([
      { label: 'Colour', value: 'White', hidden: true },
      { label: 'Warranty', value: '3 years', hidden: false },
    ])).toEqual([
      { key: 'colour', label: 'Colour', value: 'White', hidden: true },
      { key: 'warranty', label: 'Warranty', value: '3 years' },
    ]);
  });
});

describe('buildSpecificationState', () => {
  it('shows the catalog sheet unchanged when the shop adds nothing', () => {
    expect(build([]).specifications.map((spec) => [spec.label, spec.value])).toEqual([
      ['Sweep Size', '1200 mm'],
      ['Colour', 'White'],
      ['Warranty', '2 years'],
    ]);
  });

  it('never projects importer bookkeeping, even when a shop copied it', () => {
    const { specifications, catalogAttributes } = buildSpecificationState({
      inventory: { specifications: [{ key: 'source_page', label: 'Source Page', value: '9' }] },
      masterProduct: { attributes: { Sweep: '1200 mm', 'Source Catalogue': 'deck.pdf', 'Source Page': '2', 'Source ID': 'PROD-3' } },
      productVariant: null,
    });

    expect(specifications.map((spec) => spec.label)).toEqual(['Sweep']);
    expect(catalogAttributes).toEqual({ Sweep: '1200 mm' });
  });

  it('applies edits in place, appends shop rows and drops hidden rows', () => {
    const { specifications, catalogAttributes } = build([
      { key: 'warranty', label: 'Warranty', value: '3 years' },
      { key: 'colour', label: 'Colour', value: 'White', hidden: true },
      { key: 'installation', label: 'Installation', value: 'Free' },
    ]);

    expect(specifications.map((spec) => [spec.label, spec.value, spec.source])).toEqual([
      ['Sweep Size', '1200 mm', 'catalog'],
      ['Warranty', '3 years', 'shop'],
      ['Installation', 'Free', 'shop'],
    ]);
    expect(catalogAttributes).toEqual({
      sweep_size: '1200 mm',
      warranty: '3 years',
      installation: 'Free',
    });
  });
});
