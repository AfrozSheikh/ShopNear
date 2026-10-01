import AppError from './AppError.js';
import { humanizeSpecificationKey, specificationKey } from './catalog.js';

// Customer-selectable choices on a listing ("Size: S / M / L", "Storage: 64GB /
// 128GB"). Unlike specifications, which describe the item, each option asks the
// customer to pick exactly one value when ordering, and that pick is copied onto
// the order line.
export const MAX_PRODUCT_OPTIONS = 5;
export const MAX_OPTION_VALUES = 30;
// Upper bound on per-combination stock rows (e.g. 10 sizes x 20 colors). Keeps
// the stock document small and the owner's combination table usable.
export const MAX_VARIANT_COMBINATIONS = 200;
const MAX_OPTION_LABEL_LENGTH = 40;
const MAX_OPTION_VALUE_LENGTH = 60;

const toValueList = (values) => {
  if (Array.isArray(values)) return values;
  if (typeof values === 'string') return values.split(',');
  return [];
};

// Normalizes whatever the dashboard posted into storable {key, label, values,
// required} rows: blank labels and values dropped, duplicate values
// (case-insensitive) collapsed, later duplicates of a key overwrite earlier ones,
// and everything capped. Options are required unless explicitly marked
// otherwise, which is how every option behaved before the flag existed.
// Multipart forms send the list as a JSON string, so that is accepted too.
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
    const required = !(row.required === false || row.required === 'false');
    byKey.set(key, { key, label, values: values.slice(0, MAX_OPTION_VALUES), required });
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

  const selected = [];
  options.forEach((option) => {
    const optionKey = option.key || specificationKey(option.label);
    const label = option.label || humanizeSpecificationKey(optionKey);
    const picked = picks.get(optionKey);

    if (!picked) {
      if (option.required === false) return;
      throw new AppError(`Please choose ${label} for ${productName}`, 400);
    }

    const match = (option.values || []).find(
      (value) => value.toLowerCase() === picked.toLowerCase()
    );
    if (!match) {
      throw new AppError(`"${picked}" is not an available ${label} for ${productName}`, 400);
    }

    picks.delete(optionKey);
    selected.push({ key: optionKey, label, value: match });
  });

  if (picks.size > 0) {
    throw new AppError(`${productName} has no option called "${humanizeSpecificationKey([...picks.keys()][0])}"`, 400);
  }

  return selected;
};

// Stable identity for "same product, same picks" — used to merge duplicate cart lines.
export const variantSignature = (variants = []) =>
  variants.map((variant) => `${variant.key}=${variant.value.toLowerCase()}`).join('|');

// Every combination of the listing's option values, as per-combination stock
// rows. A row whose signature already exists keeps its counts, price and
// on/off state, so renaming the listing or adding a value never wipes stock
// the owner already entered; new combinations start at zero.
export const buildCombinationMatrix = (options = [], existing = []) => {
  const list = Array.isArray(options) ? options : [];
  if (!list.length) return [];

  const total = list.reduce((count, option) => count * (option.values?.length || 0), 1);
  if (total > MAX_VARIANT_COMBINATIONS) {
    throw new AppError(
      `These attributes make ${total} combinations; stock can be tracked for at most ${MAX_VARIANT_COMBINATIONS}. Remove some values or turn off per-combination stock.`,
      400
    );
  }

  let selections = [[]];
  list.forEach((option) => {
    const next = [];
    selections.forEach((partial) => {
      (option.values || []).forEach((value) => {
        next.push([...partial, { key: option.key, label: option.label, value }]);
      });
    });
    selections = next;
  });

  const bySignature = new Map((existing || []).map((row) => [row.signature, row]));

  return selections.map((selection) => {
    const signature = variantSignature(selection);
    const previous = bySignature.get(signature);
    const stockQuantity = previous?.stockQuantity || 0;
    const reservedQuantity = previous?.reservedQuantity || 0;
    return {
      signature,
      selection,
      stockQuantity,
      reservedQuantity,
      availableQuantity: Math.max(0, stockQuantity - reservedQuantity),
      price: previous?.price ?? undefined,
      isActive: previous ? previous.isActive !== false : true,
    };
  });
};

// The stock row for the customer's resolved picks, or null.
export const findCombination = (variantStock = [], variants = []) => {
  const signature = variantSignature(variants);
  return (variantStock || []).find((row) => row.signature === signature) || null;
};

// Parent totals for a listing tracked per combination. Switched-off
// combinations still hold their counts but are not sellable.
export const sumCombinationStock = (variantStock = []) =>
  (variantStock || []).reduce(
    (totals, row) => ({
      stockQuantity: totals.stockQuantity + (row.stockQuantity || 0),
      reservedQuantity: totals.reservedQuantity + (row.reservedQuantity || 0),
      availableQuantity: totals.availableQuantity + (row.isActive === false
        ? 0
        : Math.max(0, (row.stockQuantity || 0) - (row.reservedQuantity || 0))),
    }),
    { stockQuantity: 0, reservedQuantity: 0, availableQuantity: 0 }
  );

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
