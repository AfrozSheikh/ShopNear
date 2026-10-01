import AppError from './AppError.js';
import { humanizeSpecificationKey, specificationKey } from './catalog.js';

// Customer-selectable choices on a listing ("Size: S / M / L", "Storage: 64GB /
// 128GB"). Unlike specifications, which describe the item, each option asks the
// customer to pick exactly one value when ordering, and that pick is copied onto
// the order line.
export const MAX_PRODUCT_OPTIONS = 5;
export const MAX_OPTION_VALUES = 30;
const MAX_OPTION_LABEL_LENGTH = 40;
const MAX_OPTION_VALUE_LENGTH = 60;

const toValueList = (values) => {
  if (Array.isArray(values)) return values;
  if (typeof values === 'string') return values.split(',');
  return [];
};

// Normalizes whatever the dashboard posted into storable {key, label, values}
// rows: blank labels and values dropped, duplicate values (case-insensitive)
// collapsed, later duplicates of a key overwrite earlier ones, and everything
// capped. Multipart forms send the list as a JSON string, so that is accepted too.
export const normalizeProductOptions = (input) => {
  let rows = input;
  if (typeof rows === 'string') {
    try {
      rows = JSON.parse(rows);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(rows)) return [];

  const byKey = new Map();

  rows.forEach((row) => {
    if (!row || typeof row !== 'object') return;

    const label = String(row.label ?? row.name ?? '').trim().slice(0, MAX_OPTION_LABEL_LENGTH);
    const key = specificationKey(label);
    if (!key) return;

    const seen = new Set();
    const values = [];
    toValueList(row.values).forEach((raw) => {
      const value = String(raw ?? '').trim().slice(0, MAX_OPTION_VALUE_LENGTH);
      const dedupeKey = value.toLowerCase();
      if (!value || seen.has(dedupeKey)) return;
      seen.add(dedupeKey);
      values.push(value);
    });

    if (!values.length) return;
    byKey.set(key, { key, label, values: values.slice(0, MAX_OPTION_VALUES) });
  });

  return Array.from(byKey.values()).slice(0, MAX_PRODUCT_OPTIONS);
};

// Checks the customer's picks against the options configured on the product and
// returns the order-line snapshot: one {key, label, value} per option, in the
// product's option order, using the product's own spelling of each value.
// Every configured option must be answered, and nothing else may be sent.
export const resolveSelectedVariants = (productOptions = [], requested, productName = 'this product') => {
  const options = Array.isArray(productOptions) ? productOptions : [];

  if (requested !== undefined && requested !== null
    && (typeof requested !== 'object' || Array.isArray(requested))) {
    throw new AppError(`Invalid options selected for ${productName}`, 400);
  }

  // Keys are matched on their normalized form, so "Size" and "size" agree.
  const picks = new Map();
  Object.entries(requested || {}).forEach(([rawKey, rawValue]) => {
    const key = specificationKey(rawKey);
    const value = typeof rawValue === 'string' || typeof rawValue === 'number'
      ? String(rawValue).trim()
      : '';
    if (key && value) picks.set(key, value);
  });

  const selected = options.map((option) => {
    const optionKey = option.key || specificationKey(option.label);
    const label = option.label || humanizeSpecificationKey(optionKey);
    const picked = picks.get(optionKey);

    if (!picked) {
      throw new AppError(`Please choose ${label} for ${productName}`, 400);
    }

    const match = (option.values || []).find(
      (value) => value.toLowerCase() === picked.toLowerCase()
    );
    if (!match) {
      throw new AppError(`"${picked}" is not an available ${label} for ${productName}`, 400);
    }

    picks.delete(optionKey);
    return { key: optionKey, label, value: match };
  });

  if (picks.size > 0) {
    throw new AppError(`${productName} has no option called "${humanizeSpecificationKey([...picks.keys()][0])}"`, 400);
  }

  return selected;
};

// Stable identity for "same product, same picks" — used to merge duplicate cart lines.
export const variantSignature = (variants = []) =>
  variants.map((variant) => `${variant.key}=${variant.value.toLowerCase()}`).join('|');

export const MIN_DELIVERY_MINUTES = 5;
export const MAX_DELIVERY_MINUTES = 7 * 24 * 60;

// The shop owner may send a duration ("60 minutes from now") or a wall-clock
// time ("tomorrow 11:00"). Either way the order stores both the duration as
// quoted and the absolute time the customer should expect it.
export const computeDeliveryEstimate = ({ estimatedMinutes, expectedAt } = {}, now = new Date()) => {
  const hasMinutes = estimatedMinutes !== undefined && estimatedMinutes !== null && estimatedMinutes !== '';
  const hasExpectedAt = expectedAt !== undefined && expectedAt !== null && expectedAt !== '';

  if (hasMinutes === hasExpectedAt) {
    throw new AppError('Provide either estimated minutes or an expected delivery time', 400);
  }

  let minutes;
  let expected;

  if (hasMinutes) {
    minutes = Number(estimatedMinutes);
    if (!Number.isInteger(minutes)) {
      throw new AppError('Estimated minutes must be a whole number', 400);
    }
    expected = new Date(now.getTime() + minutes * 60 * 1000);
  } else {
    expected = new Date(expectedAt);
    if (Number.isNaN(expected.getTime())) {
      throw new AppError('Expected delivery time is not a valid date', 400);
    }
    minutes = Math.round((expected.getTime() - now.getTime()) / 60000);
  }

  if (minutes < MIN_DELIVERY_MINUTES) {
    throw new AppError(`Expected delivery must be at least ${MIN_DELIVERY_MINUTES} minutes from now`, 400);
  }
  if (minutes > MAX_DELIVERY_MINUTES) {
    throw new AppError('Expected delivery cannot be more than 7 days away', 400);
  }

  return { estimatedMinutes: minutes, expectedAt: expected };
};
