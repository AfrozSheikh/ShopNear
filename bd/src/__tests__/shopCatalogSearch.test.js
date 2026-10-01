import { buildProductSearchFilter } from '../services/catalog/shopCatalogService.js';

const nameBranch = (filter) => filter.$or[0].$and.map((clause) => clause.normalizedName);
const matchesName = (filter, name) =>
  nameBranch(filter).every((regex) => regex.test(name.toLowerCase()));

describe('buildProductSearchFilter', () => {
  it('keeps category and subcategory filters with no search term', () => {
    expect(buildProductSearchFilter({ categoryId: 'c1', subcategoryId: 's1' })).toEqual({
      isActive: true,
      categoryId: 'c1',
      subcategoryId: 's1',
    });
  });

  it('matches every token anywhere in the name, in any order', () => {
    const filter = buildProductSearchFilter({ q: '  basmati   rice ' });
    expect(nameBranch(filter)).toHaveLength(2);
    expect(matchesName(filter, 'India Gate Basmati Rice 5 kg')).toBe(true);
    expect(matchesName(filter, 'Rice Flour Basmati Blend')).toBe(true);
    expect(matchesName(filter, 'India Gate Basmati Atta')).toBe(false);
  });

  it('escapes regex characters in tokens', () => {
    const filter = buildProductSearchFilter({ q: 'c++ (pro)' });
    expect(matchesName(filter, 'Learn C++ (Pro) Edition')).toBe(true);
    expect(matchesName(filter, 'Learn Cxx pro Edition')).toBe(false);
  });

  it('keeps SKU/barcode prefix and keyword branches as alternatives', () => {
    const filter = buildProductSearchFilter({ q: 'AB12' });
    const [, sku, barcode, tags, aliases, keywords] = filter.$or;
    expect(sku['identifiers.sku'].test('ab12-500')).toBe(true);
    expect(sku['identifiers.sku'].test('X-AB12')).toBe(false);
    expect(barcode['identifiers.barcode'].test('AB12999')).toBe(true);
    expect(tags.tags.test('promo-ab12')).toBe(true);
    expect(aliases.aliases.test('ab12')).toBe(true);
    expect(keywords.searchKeywords.test('xab12x')).toBe(true);
  });
});
