/**
 * Turns one page's layout lines into product candidates.
 *
 * A product is only detected where the catalogue prints an explicit model/code
 * label ("Model No: …", "Code: …") or a spec table with model codes in its header.
 * Pages without those (company intro, awards, BEE explainers, adverts) yield nothing.
 */
import {
  findCurrencyAmounts,
  looksLikeModelCode,
  matchLabel,
  parseBullet,
  parsePrice,
  parseSpecLine,
  splitList,
} from './specParser.js';
import { slugify } from '../../src/utils/catalog.js';
import { IMAGE_ASSOCIATION_MARGIN_PT } from './config.js';

const median = (values) => {
  if (!values.length) return 10;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

const PRICE_KEYS = new Set(['mrp', 'price']);
const IDENTITY_KEYS = new Set(['model-number', 'product-code']);

const findTableHeaders = (lines) =>
  lines
    .map((line, index) => ({ line, index }))
    .filter(({ line }) =>
      line.cells.length >= 3 &&
      ['model-number', 'product-code'].includes(matchLabel(line.cells[0].text)) &&
      line.cells.slice(1).filter((cell) => looksLikeModelCode(cell.text)).length >= 2
    );

/** Reads a spec table whose header row lists model codes; returns per-model spec patches. */
const readTable = (lines, headerIndex, source) => {
  const header = lines[headerIndex];
  const columns = header.cells.slice(1).map((cell) => ({
    model: cell.text.trim(),
    center: (cell.x0 + cell.x1) / 2,
  }));
  const spacing = columns.length > 1 ? Math.abs(columns[1].center - columns[0].center) : 80;
  const patches = [];
  const used = new Set([headerIndex]);
  let lastBottom = header.bottom;

  for (let i = headerIndex + 1; i < lines.length; i += 1) {
    const line = lines[i];
    if (line.top - lastBottom > line.fontSize * 2.5 || line.cells.length < 2) break;
    const label = line.cells[0].text.replace(/[:：]\s*$/, '').trim();
    const key = matchLabel(label) || slugify(label);
    for (const cell of line.cells.slice(1)) {
      const center = (cell.x0 + cell.x1) / 2;
      const column = columns.reduce((best, col) =>
        Math.abs(col.center - center) < Math.abs(best.center - center) ? col : best
      );
      if (Math.abs(column.center - center) <= spacing * 0.6) {
        patches.push({ model: column.model, key, label, value: cell.text.trim(), source });
      }
    }
    used.add(i);
    lastBottom = line.bottom;
  }

  return { patches, usedLineIndexes: used, models: columns.map((c) => c.model) };
};

const pickAnchors = (lines, parsed, excluded) => {
  const byKey = (key) =>
    lines
      .map((line, index) => ({ line, index, spec: parsed[index] }))
      .filter(({ index, spec }) => !excluded.has(index) && spec?.key === key && spec.value);
  // "Code" lines are only product anchors on pages that print no model numbers;
  // otherwise they are a spec of the model above them.
  const models = byKey('model-number');
  return models.length ? models : byKey('product-code');
};

const clusterColumns = (anchors) => {
  const columns = [];
  for (const anchor of [...anchors].sort((a, b) => a.line.x0 - b.line.x0)) {
    const column = columns.find((c) => Math.abs(c.x0 - anchor.line.x0) <= 40);
    if (column) column.anchors.push(anchor);
    else columns.push({ x0: anchor.line.x0, anchors: [anchor] });
  }
  return columns;
};

const columnFor = (columns, line) => {
  const candidates = columns.filter((c) => c.x0 <= line.x0 + 15);
  if (candidates.length) return candidates[candidates.length - 1];
  return columns.reduce((best, c) => (Math.abs(c.x0 - line.x0) < Math.abs(best.x0 - line.x0) ? c : best));
};

const findNameLine = (lines, parsed, anchor, excluded, headingIndexes) => {
  const maxGap = anchor.line.fontSize * 5;
  let fallback = null;
  for (let i = anchor.index - 1; i >= 0; i -= 1) {
    const line = lines[i];
    if (excluded.has(i)) continue;
    const gap = anchor.line.top - line.bottom;
    if (gap > maxGap) break;
    if (Math.abs(line.x0 - anchor.line.x0) > 40) continue;
    if (parsed[i] || parseBullet(line.text) || line.text.length < 2 || line.text.length > 200) continue;
    if (headingIndexes.has(i) && gap > anchor.line.fontSize * 3) continue;
    if (line.fontSize >= anchor.line.fontSize * 1.1) return i;
    if (!fallback && gap <= anchor.line.fontSize * 1.8) fallback = i;
  }
  return fallback;
};

const emptyCandidate = (sourcePdf, pageNumber) => ({
  sourcePdf,
  sources: [{ sourcePdf, pageNumber }],
  productName: null,
  modelNumber: null,
  productCode: null,
  specs: {}, // key → { label, value }
  conflicts: {}, // key → [values]
  features: [],
  descriptionLines: [],
  prices: { price: [], mrp: [], currency: [] },
  colours: [],
  sectionHeading: null,
  brandFromText: null,
  images: [],
  region: null,
});

export const addSpec = (candidate, key, label, value) => {
  const existing = candidate.specs[key];
  if (!existing) {
    candidate.specs[key] = { label, value };
    return;
  }
  const same = existing.value.toLowerCase().replace(/\s+/g, ' ') === value.toLowerCase().replace(/\s+/g, ' ');
  if (!same) {
    const values = candidate.conflicts[key] || [existing.value];
    if (!values.includes(value)) values.push(value);
    candidate.conflicts[key] = values;
  }
};

const applySpec = (candidate, spec) => {
  if (spec.key === 'model-number') {
    if (!candidate.modelNumber) candidate.modelNumber = spec.value;
    else if (candidate.modelNumber !== spec.value) addSpec(candidate, spec.key, spec.label, spec.value);
    return;
  }
  if (spec.key === 'product-code' && !candidate.productCode) {
    candidate.productCode = spec.value;
    return;
  }
  if (spec.key === 'brand') {
    candidate.brandFromText = candidate.brandFromText || spec.value;
    return;
  }
  if (PRICE_KEYS.has(spec.key)) {
    const amount = parsePrice(spec.value, { labelled: true });
    if (amount !== null) candidate.prices[spec.key].push(amount);
    return;
  }
  if (spec.key === 'colour') {
    for (const colour of splitList(spec.value)) {
      if (!candidate.colours.includes(colour)) candidate.colours.push(colour);
    }
    return;
  }
  if (spec.key === 'features') {
    candidate.features.push(...splitList(spec.value));
    return;
  }
  addSpec(candidate, spec.key, spec.label, spec.value);
};

const extendRegion = (region, line) =>
  region
    ? { x0: Math.min(region.x0, line.x0), y0: Math.min(region.y0, line.top), x1: Math.max(region.x1, line.x1), y1: Math.max(region.y1, line.bottom) }
    : { x0: line.x0, y0: line.top, x1: line.x1, y1: line.bottom };

/**
 * @returns {{ candidates, tablePatches, headings, bodyFontSize }}
 */
export const detectProducts = (page, { sourcePdf, carriedHeading }) => {
  const { lines, pageNumber } = page;
  const bodyFontSize = median(lines.map((l) => l.fontSize));
  const parsed = lines.map((line) => parseSpecLine(line));

  const headingIndexes = new Set(
    lines
      .map((line, index) => ({ line, index }))
      .filter(({ line, index }) => !parsed[index] && line.fontSize >= bodyFontSize * 1.35 && line.text.length >= 3 && line.text.length <= 80)
      .map(({ index }) => index)
  );

  const tablePatches = [];
  const tableLines = new Set();
  const source = { sourcePdf, pageNumber };
  for (const { index } of findTableHeaders(lines)) {
    if (tableLines.has(index)) continue;
    const table = readTable(lines, index, source);
    table.usedLineIndexes.forEach((i) => tableLines.add(i));
    tablePatches.push(...table.patches);
  }

  const anchors = pickAnchors(lines, parsed, tableLines);
  if (!anchors.length) {
    return { candidates: [], tablePatches, headings: [...headingIndexes].map((i) => lines[i].text), bodyFontSize };
  }

  const columns = clusterColumns(anchors);
  const blocks = anchors.map((anchor) => {
    const nameIndex = findNameLine(lines, parsed, anchor, tableLines, headingIndexes);
    const start = nameIndex !== null ? lines[nameIndex].top : anchor.line.top;
    return { anchor, nameIndex, start, lastBottom: null, closed: false, lineIndexes: [] };
  });
  const blockByAnchor = new Map(blocks.map((b) => [b.anchor.index, b]));
  const nameIndexes = new Set(blocks.map((b) => b.nameIndex).filter((i) => i !== null));

  lines.forEach((line, index) => {
    if (tableLines.has(index)) return;
    const column = columnFor(columns, line);
    const owner = column.anchors
      .map((a) => blockByAnchor.get(a.index))
      .filter((b) => b.start <= line.top + 1)
      .sort((a, b) => b.start - a.start)[0];
    if (!owner || owner.closed) return;

    const isOwnName = index === owner.nameIndex;
    if (!isOwnName && headingIndexes.has(index) && !nameIndexes.has(index)) {
      owner.closed = true; // a new heading ends the product's text block
      return;
    }
    if (owner.lastBottom !== null && line.top - owner.lastBottom > Math.max(line.fontSize, bodyFontSize) * 3) {
      owner.closed = true;
      return;
    }
    owner.lineIndexes.push(index);
    owner.lastBottom = line.bottom;
  });

  const headingsAbove = (top) =>
    [...headingIndexes].filter((i) => !nameIndexes.has(i) && lines[i].bottom <= top + 1).sort((a, b) => lines[b].top - lines[a].top);

  const candidates = blocks.map((block) => {
    const candidate = emptyCandidate(sourcePdf, pageNumber);
    if (block.nameIndex !== null) {
      candidate.productName = lines[block.nameIndex].text.trim();
      candidate.region = extendRegion(null, lines[block.nameIndex]);
    }
    const heading = headingsAbove(block.start)[0];
    candidate.sectionHeading = heading !== undefined ? lines[heading].text.trim() : carriedHeading || null;

    for (const index of block.lineIndexes) {
      const line = lines[index];
      candidate.region = extendRegion(candidate.region, line);
      if (index === block.nameIndex) continue;

      const spec = parsed[index];
      if (spec) {
        applySpec(candidate, spec);
        continue;
      }
      const bullet = parseBullet(line.text);
      if (bullet) {
        candidate.features.push(bullet);
        continue;
      }
      const amounts = findCurrencyAmounts(line.text);
      if (amounts.length) {
        candidate.prices.currency.push(...amounts);
        continue;
      }
      candidate.descriptionLines.push(line.text.trim());
    }
    return candidate;
  });

  const lastHeading = headingsAbove(Infinity)[0];
  return {
    candidates,
    tablePatches,
    headings: [...headingIndexes].map((i) => lines[i].text),
    carriedHeading: lastHeading !== undefined ? lines[lastHeading].text.trim() : carriedHeading,
    bodyFontSize,
  };
};

const distance = (a, b) => {
  const dx = Math.max(0, a.x0 - b.x1, b.x0 - a.x1);
  const dy = Math.max(0, a.y0 - b.y1, b.y0 - a.y1);
  return Math.hypot(dx, dy);
};

/**
 * Chooses the product an image belongs to. Returns { index } for a confident match,
 * { uncertain: true, nearest } when two products are about equally close.
 */
export const associateImage = (bbox, candidates) => {
  const withRegion = candidates.map((c, index) => ({ index, region: c.region })).filter((c) => c.region);
  if (!withRegion.length) return { index: null };
  if (withRegion.length === 1) return { index: withRegion[0].index };

  const ranked = withRegion
    .map((c) => ({ index: c.index, d: distance(bbox, { x0: c.region.x0, y0: c.region.y0, x1: c.region.x1, y1: c.region.y1 }) }))
    .sort((a, b) => a.d - b.d);
  if (ranked[1].d - ranked[0].d < IMAGE_ASSOCIATION_MARGIN_PT) {
    return { uncertain: true, nearest: ranked.slice(0, 2).map((r) => r.index) };
  }
  return { index: ranked[0].index };
};

export const isIdentityKey = (key) => IDENTITY_KEYS.has(key);
