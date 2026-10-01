/**
 * Maps printed specification labels to MasterProduct.attributes keys.
 * Values are kept exactly as printed (units included) — nothing is converted or derived.
 */
import { slugify } from '../../src/utils/catalog.js';

// key → label patterns (matched against the whole label, case-insensitive).
const LABELS = [
  ['model-number', ['model', 'model no\\.?', 'model number', 'model #', 'model code']],
  ['product-code', ['product code', 'item code', 'code', 'art\\.? ?no\\.?', 'article no\\.?', 'cat\\.? ?no\\.?', 'catalogue no\\.?']],
  ['sku', ['sku', 'sku code']],
  ['barcode', ['barcode', 'ean', 'ean code', 'upc']],
  ['brand', ['brand']],
  ['sweep-size', ['sweep', 'sweep size', 'blade sweep', 'size']],
  ['wattage', ['power', 'wattage', 'watts?', 'power consumption', 'rated power', 'input power']],
  ['rpm', ['speed', 'rpm', 'speed \\(rpm\\)', 'motor speed']],
  ['air-delivery', ['air delivery', 'air flow', 'airflow']],
  ['star-rating', ['star rating', 'bee rating', 'bee star rating', 'energy rating']],
  ['technology', ['technology']],
  ['motor-type', ['motor', 'motor type']],
  ['remote', ['remote', 'remote control']],
  ['light', ['light', 'led light', 'lighting', 'underlight']],
  ['warranty', ['warranty']],
  ['dimensions', ['dimensions?', 'dimensions? \\(.{1,15}\\)', 'overall dimensions?']],
  ['material', ['material', 'body material', 'blade material']],
  ['colour', ['colou?rs?', 'available colou?rs?', 'colou?r options?', 'shades?']],
  ['finish', ['finish', 'finishes']],
  ['voltage', ['voltage', 'rated voltage', 'operating voltage']],
  ['blades', ['no\\.? of blades', 'number of blades', 'blades']],
  ['features', ['features', 'key features']],
  ['mrp', ['m\\.?r\\.?p\\.?', 'maximum retail price']],
  ['price', ['price', 'selling price', 'offer price', 'retail price']],
];

const LABEL_MATCHERS = LABELS.map(([key, patterns]) => ({
  key,
  whole: new RegExp(`^(?:${patterns.join('|')})$`, 'i'),
  prefix: new RegExp(`^(${patterns.join('|')})(?:\\s*[:：]\\s*|\\s+)(.+)$`, 'i'),
}));

const cleanLabel = (label) => label.replace(/\s+/g, ' ').replace(/[\s:：.-]+$/, '').trim();

export const matchLabel = (label) => {
  const cleaned = cleanLabel(label);
  return LABEL_MATCHERS.find((matcher) => matcher.whole.test(cleaned))?.key || null;
};

// "Label: value" with a real colon. Unknown labels are allowed here only.
const COLON_FORM = /^([A-Za-z][A-Za-z0-9 .()/#&'-]{0,40}?)\s*[:：]\s*(.+)$/;

/**
 * Parses one layout line into a { key, label, value } spec, or null.
 * Unknown labels are only accepted in explicit "Label: value" form.
 */
export const parseSpecLine = (line) => {
  const text = line.text.trim();

  if (line.cells.length >= 2) {
    const key = matchLabel(line.cells[0].text);
    if (key) {
      return { key, label: cleanLabel(line.cells[0].text), value: line.cells.slice(1).map((c) => c.text).join(' ').replace(/^[:：]\s*/, '').trim() };
    }
  }

  const colon = text.match(COLON_FORM);
  if (colon) {
    const label = cleanLabel(colon[1]);
    const value = colon[2].trim();
    if (!value) return null;
    const key = matchLabel(label);
    if (key) return { key, label, value };
    if (label.split(' ').length <= 4) {
      return { key: slugify(label), label, value, unknownLabel: true };
    }
    return null;
  }

  // "Sweep 1200 mm" without a colon: only short values, so prose such as
  // "Light up your room with…" is not mistaken for a spec.
  for (const matcher of LABEL_MATCHERS) {
    const prefix = text.match(matcher.prefix);
    if (prefix && prefix[2].trim() && prefix[2].trim().split(/\s+/).length <= 4 && /\d|^(yes|no)$/i.test(prefix[2].trim())) {
      return { key: matcher.key, label: cleanLabel(prefix[1]), value: prefix[2].trim() };
    }
  }

  return null;
};

const MONEY = /(?:₹|rs\.?|inr|`)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)(?:\s*\/-)?/i;
const BARE_NUMBER = /^([0-9][0-9,]*(?:\.[0-9]{1,2})?)(?:\s*\/-)?$/;

/** Returns a number for a printed price value, or null when it is not clearly a price. */
export const parsePrice = (value, { labelled }) => {
  const money = value.match(MONEY);
  const raw = money?.[1] ?? (labelled ? value.trim().match(BARE_NUMBER)?.[1] : null);
  if (!raw) return null;
  const amount = Number(raw.replace(/,/g, ''));
  return Number.isFinite(amount) && amount > 0 ? amount : null;
};

/** Unlabelled currency amounts inside a line, e.g. "₹ 3,490". */
export const findCurrencyAmounts = (text) => {
  const amounts = [];
  const pattern = new RegExp(MONEY.source, 'gi');
  let match;
  while ((match = pattern.exec(text))) {
    const amount = Number(match[1].replace(/,/g, ''));
    if (Number.isFinite(amount) && amount > 0) amounts.push(amount);
  }
  return amounts;
};

export const splitList = (value) =>
  value
    .split(/\s*(?:,|\/|&|\|| and )\s*/i)
    .map((part) => part.trim())
    .filter(Boolean);

// Codes printed in spec-table headers: 2–25 chars, at least one digit, few spaces.
export const looksLikeModelCode = (text) =>
  /^[A-Za-z0-9][A-Za-z0-9\-/.+ ]{1,24}$/.test(text) && /\d/.test(text) && (text.match(/ /g) || []).length <= 2;

const BULLET = /^[•●▪■◆►✓✔\-–*]\s*(.+)$/;
export const parseBullet = (text) => text.match(BULLET)?.[1]?.trim() || null;
