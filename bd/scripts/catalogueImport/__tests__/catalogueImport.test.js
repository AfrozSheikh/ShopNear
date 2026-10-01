import { parsePrice, parseSpecLine, looksLikeModelCode } from '../specParser.js';
import { associateImage, detectProducts } from '../productDetector.js';
import { disambiguateNames, Planner, resolvePrice } from '../planner.js';
import { MAX_PRODUCT_DOC_BYTES } from '../config.js';
import { dataUrlLength } from '../imageProcessor.js';

const line = (text, { top = 100, x0 = 50, fontSize = 10, cells } = {}) => ({
  text,
  top,
  bottom: top + fontSize,
  x0,
  x1: x0 + text.length * fontSize * 0.5,
  fontSize,
  cells: cells || [{ text, x0, x1: x0 + text.length * fontSize * 0.5 }],
});

describe('parseSpecLine', () => {
  test('maps known labels in colon form', () => {
    expect(parseSpecLine(line('Model No: AF-1200'))).toMatchObject({ key: 'model-number', value: 'AF-1200' });
    expect(parseSpecLine(line('Air Delivery : 230 CMM'))).toMatchObject({ key: 'air-delivery', value: '230 CMM' });
  });

  test('keeps unknown colon labels under a slug key', () => {
    expect(parseSpecLine(line('Blade Pitch: 12°'))).toMatchObject({ key: 'blade-pitch', unknownLabel: true });
  });

  test('does not read prose as a spec', () => {
    expect(parseSpecLine(line('Light up your room with elegant style'))).toBeNull();
  });

  test('reads label/value split across cells', () => {
    const cells = [{ text: 'Sweep', x0: 50, x1: 80 }, { text: '1200 mm', x0: 200, x1: 240 }];
    expect(parseSpecLine(line('Sweep 1200 mm', { cells }))).toMatchObject({ key: 'sweep-size', value: '1200 mm' });
  });
});

describe('prices', () => {
  test('parses printed rupee amounts', () => {
    expect(parsePrice('₹ 3,490', { labelled: true })).toBe(3490);
    expect(parsePrice('Rs. 2,150/-', { labelled: true })).toBe(2150);
    expect(parsePrice('1200 mm', { labelled: false })).toBeNull();
  });

  test('never derives a price that is not printed', () => {
    expect(resolvePrice({ price: [], mrp: [], currency: [] }).defaultPrice).toBeUndefined();
  });

  test('prefers explicit price over MRP and flags ambiguity', () => {
    expect(resolvePrice({ price: [2799], mrp: [3490], currency: [] })).toMatchObject({ defaultPrice: 2799, mrp: 3490, problems: [] });
    expect(resolvePrice({ price: [100, 200], mrp: [], currency: [] }).problems).toHaveLength(1);
    expect(resolvePrice({ price: [500], mrp: [400], currency: [] }).problems[0]).toMatch(/MRP 400 is below/);
  });
});

describe('detectProducts', () => {
  test('ignores pages without model labels', () => {
    const page = { pageNumber: 1, lines: [line('About us', { fontSize: 24 }), line('Founded in 1985, our factory…', { top: 140 })] };
    expect(detectProducts(page, { sourcePdf: 'a.pdf' }).candidates).toHaveLength(0);
  });

  test('splits two stacked products and picks their names', () => {
    const page = {
      pageNumber: 2,
      lines: [
        line('Ceiling Fans', { top: 60, fontSize: 22 }),
        line('Breeze Plus', { top: 120, fontSize: 15 }),
        line('Model No: AF-1200', { top: 140 }),
        line('Sweep: 1200 mm', { top: 155 }),
        line('Blade Lite', { top: 400, fontSize: 15 }),
        line('Model No: BL-900', { top: 420 }),
        line('Sweep: 900 mm', { top: 435 }),
      ],
    };
    const { candidates } = detectProducts(page, { sourcePdf: 'a.pdf' });
    expect(candidates.map((c) => [c.productName, c.modelNumber, c.specs['sweep-size'].value, c.sectionHeading])).toEqual([
      ['Breeze Plus', 'AF-1200', '1200 mm', 'Ceiling Fans'],
      ['Blade Lite', 'BL-900', '900 mm', 'Ceiling Fans'],
    ]);
  });

  test('model code heuristic', () => {
    expect(looksLikeModelCode('AF-1200')).toBe(true);
    expect(looksLikeModelCode('Dimensions')).toBe(false);
  });
});

describe('associateImage', () => {
  const candidate = (y0) => ({ region: { x0: 250, y0, x1: 500, y1: y0 + 100 } });

  test('assigns to the clearly nearest product', () => {
    expect(associateImage({ x0: 40, y0: 100, x1: 240, y1: 200 }, [candidate(100), candidate(500)])).toEqual({ index: 0 });
  });

  test('reports uncertainty when two products are equally close', () => {
    expect(associateImage({ x0: 250, y0: 250, x1: 500, y1: 350 }, [candidate(100), candidate(400)]).uncertain).toBe(true);
  });
});

describe('Planner.fitImages', () => {
  const image = (bytes) => ({ galleryBytes: bytes, primaryBytes: bytes / 2, hash: String(Math.random()) });

  test('keeps everything that fits and reports the rest as omitted', () => {
    const big = 2 * 1024 * 1024;
    const fit = Planner.fitImages({ baseBytes: 10000, images: [image(big), image(big), image(big), image(big)], needPrimary: true, altLength: 10 });
    expect(fit.selected.length + fit.omitted.length).toBe(4);
    expect(fit.omitted.length).toBeGreaterThan(0);
    expect(fit.estimatedBytes).toBeLessThanOrEqual(MAX_PRODUCT_DOC_BYTES);
    expect(fit.selected[0].asPrimary).toBe(true);
  });

  test('accounts for base64 growth', () => {
    expect(dataUrlLength(3000)).toBe('data:image/jpeg;base64,'.length + 4000);
  });
});

describe('disambiguateNames', () => {
  test('appends the model only when names collide', () => {
    const products = [
      { productName: 'Hurricane', brandName: 'A', modelNumber: 'HC-1200' },
      { productName: 'Hurricane', brandName: 'A', modelNumber: 'HC-1400' },
      { productName: 'Breeze', brandName: 'A', modelNumber: 'BR-1' },
    ];
    disambiguateNames(products);
    expect(products.map((p) => p.productName)).toEqual(['Hurricane (HC-1200)', 'Hurricane (HC-1400)', 'Breeze']);
  });

  test('flags a collision it cannot resolve', () => {
    const products = [{ productName: 'Hurricane', brandName: 'A' }, { productName: 'Hurricane', brandName: 'A', modelNumber: 'X1' }];
    disambiguateNames(products);
    expect(products[0].duplicateNameConflict).toBe(true);
  });
});
