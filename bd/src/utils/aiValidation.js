/**
 * Checks AI output against the source data it was written from. Pure
 * functions (tested in __tests__/aiValidation.test.js).
 *
 * Errors block approval and publishing; warnings are shown to the reviewer.
 *
 *  schema       the output has exactly the expected structure and lengths
 *  numbers      every number (price, %, count, size, date) appears in the source
 *  claims       superlatives, guarantees, delivery times, returns/warranty,
 *               reviews/ratings, credentials, discounts, payment methods and
 *               medical claims are only allowed when the source says the same
 *  entities     no other real brand or city is mentioned
 *  links        only paths from the validated candidate list; natural anchors
 *  similarity   not a near-copy of other content of the same type
 *  privacy      no emails, phone numbers or record ids
 *  injection    no echoed instructions ("ignore previous instructions"…)
 *  language     the right script; translations keep names and numbers
 *  quality      readability, repetition, keyword stuffing (warnings)
 */
import { scanForPersonalData } from './research.js';

// ── Structure ────────────────────────────────────────────────────────────────
/**
 * Validates `data` against a JSON Schema subset (object/required/properties,
 * string maxLength/enum, array maxItems/items). Unknown properties are dropped.
 * @returns {{ value: any, errors: string[] }}
 */
export const conformToSchema = (data, schema, at = 'output') => {
  const errors = [];
  const walk = (v, s, path) => {
    if (s.type === 'object') {
      if (!v || typeof v !== 'object' || Array.isArray(v)) { errors.push(`${path} must be an object`); return undefined; }
      const out = {};
      for (const key of s.required || []) if (v[key] === undefined || v[key] === null) errors.push(`${path}.${key} is missing`);
      for (const [key, sub] of Object.entries(s.properties || {})) {
        if (v[key] !== undefined && v[key] !== null) out[key] = walk(v[key], sub, `${path}.${key}`);
      }
      return out;
    }
    if (s.type === 'array') {
      if (!Array.isArray(v)) { errors.push(`${path} must be a list`); return undefined; }
      if (s.maxItems && v.length > s.maxItems) errors.push(`${path} has ${v.length} items (max ${s.maxItems})`);
      return v.map((item, i) => walk(item, s.items, `${path}[${i}]`));
    }
    if (s.type === 'string') {
      if (typeof v !== 'string') { errors.push(`${path} must be text`); return undefined; }
      const text = v.replace(/\s+/g, ' ').trim();
      if (s.maxLength && text.length > s.maxLength) errors.push(`${path} is ${text.length} characters (max ${s.maxLength})`);
      if (s.enum && !s.enum.includes(text)) errors.push(`${path} is not an allowed value`);
      return text;
    }
    return v;
  };
  const value = walk(data, schema, at);
  return { value, errors };
};

/** Every visible string in a content body (link paths excluded). */
export const contentText = (body) => {
  const out = [];
  const walk = (v, key) => {
    if (typeof v === 'string') { if (key !== 'path') out.push(v); return; }
    if (Array.isArray(v)) v.forEach((x) => walk(x, key));
    else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, k));
  };
  walk(body, '');
  return out.join('\n');
};

// ── Numbers ──────────────────────────────────────────────────────────────────
const NUMBER = /(?<![\p{L}\d])(₹\s?)?(\d{1,3}(?:,\d{2,3})+(?:\.\d+)?|\d+(?:\.\d+)?)(\s?%)?/gu;
const round2 = (n) => Math.round(n * 100) / 100;

/** Numbers in a text, e.g. "₹1,250.50", "42.5%", "2026", "3". */
export const extractNumbers = (text) =>
  [...String(text).matchAll(NUMBER)].map((m) => ({
    raw: m[0].trim(),
    value: round2(Number(m[2].replace(/,/g, ''))),
    currency: Boolean(m[1]),
    percent: Boolean(m[3]),
  }));

/** Every number present in the source facts (as values or inside strings). */
export const sourceNumbers = (facts) => {
  const set = new Set();
  const walk = (v) => {
    if (typeof v === 'number' && Number.isFinite(v)) set.add(round2(v));
    else if (typeof v === 'string') extractNumbers(v).forEach((n) => set.add(n.value));
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(facts);
  return set;
};

/** Every string in the source facts, lowercased, for "does the source say this?" checks. */
export const sourceText = (facts) => {
  const out = [];
  const walk = (v) => {
    if (typeof v === 'string') out.push(v);
    else if (typeof v === 'number' || typeof v === 'boolean') out.push(String(v));
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => { out.push(k); walk(x); });
  };
  walk(facts);
  return out.join('\n').toLowerCase();
};

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Removes names (which may contain digits, e.g. "iPhone 15") before number checks. */
const stripNames = (text, names) =>
  [...names].filter((n) => n && n.length >= 2).sort((a, b) => b.length - a.length)
    .reduce((t, n) => t.replace(new RegExp(escapeRe(n), 'gi'), ' '), text);

export const checkNumbers = (text, facts, names = []) => {
  const allowed = sourceNumbers(facts);
  const found = extractNumbers(stripNames(text, names));
  const unsupported = found.filter((n) => !allowed.has(n.value));
  return { checked: found.length, unsupported: [...new Map(unsupported.map((n) => [n.raw, n])).values()] };
};

// ── Claims ───────────────────────────────────────────────────────────────────
// `allowedIf` decides whether the source supports the claim; by default the
// matched words must appear in the source text.
export const CLAIM_RULES = [
  { code: 'superlative', label: 'superlative or ranking', re: /\b(best|cheapest|lowest[- ]price[ds]?|top[- ]rated|number one|no\.?\s?1|#\s?1|unbeatable|world[- ]class|finest|leading|most (popular|trusted|reliable|affordable|loved))\b/i },
  { code: 'guarantee', label: 'guarantee', re: /\b(guarantee[ds]?|assured|risk[- ]free|money[- ]back|100\s?% (genuine|original|satisfaction))\b/i },
  { code: 'delivery_time', label: 'delivery time promise', re: /\b(same[- ]day|next[- ]day|within \d+\s*(minutes?|mins?|hours?|hrs?|days?)|express delivery|fast delivery|quick delivery|instant delivery|doorstep in)\b/i },
  { code: 'free_delivery', label: 'free delivery claim', re: /\bfree (delivery|shipping|home delivery)\b/i },
  { code: 'returns_warranty', label: 'warranty, return or refund terms', re: /\b(warrant(y|ies)|return policy|easy returns?|returns? (accepted|within|allowed)|refund(s|able)?|replacement policy|exchange policy)\b/i },
  { code: 'reviews', label: 'ratings, reviews or customer opinions', re: /\b(rated \d|ratings?|reviews?|\d(\.\d)? stars?|testimonials?|customers (love|say|prefer|trust)|highly recommended|loved by|satisf(ied|action))\b/i },
  { code: 'credentials', label: 'credentials or history', re: /\b(award[- ]winning|awards?|certified|certification|accredited|ISO\s?\d+|years? of experience|experienced team|since \d{4}|established in|family[- ]run|trusted by)\b/i },
  { code: 'discount', label: 'discount or offer', re: /\b(discount(ed)?|\d+\s?% off|on sale|special offer|limited[- ]time|deal of|save ₹|cashback|bargain)\b/i, allowedIf: (src) => /\bmrp\b/.test(src) },
  { code: 'availability', label: 'stock or availability status (the page shows it live)', re: /\b(in stock|out of stock|available now|currently available|limited stock|only \d+ left|selling fast|sold out)\b/i },
  { code: 'payment', label: 'payment method', re: /\b(cash on delivery|COD|UPI|EMI|credit cards?|debit cards?|pay later|net banking)\b/i },
  { code: 'medical', label: 'medical or safety claim', re: /\b(cures?|treats?|treatment (for|of)|prevents?|heals?|clinically|doctor[- ]recommended|dermatologist[- ]tested|safe for (babies|children|kids|pregnan\w*)|side[- ]effect[- ]free|immunity boost\w*)\b/i },
];

// "Warranty details are not listed on Buyntra" is the honest answer the rules
// ask for, not a warranty claim. Superlatives and medical claims get no such pass.
const STATES_ABSENCE = /\b(not (listed|mentioned|stated|provided|specified|shown|available on buyntra)|no (information|details|data)|isn['’]t listed|aren['’]t listed|does not (list|mention|say)|do not (list|mention)|unavailable)\b/i;
const NO_ABSENCE_PASS = new Set(['superlative', 'medical']);
// The sentence around a match, and whether it is a question ("Is there a
// warranty?" asks; it does not claim).
const sentenceAt = (text, index) => {
  const start = Math.max(text.lastIndexOf('.', index), text.lastIndexOf('?', index), text.lastIndexOf('\n', index)) + 1;
  const ends = ['.', '?', '\n'].map((c) => text.indexOf(c, index)).filter((i) => i >= 0);
  const end = ends.length ? Math.min(...ends) : text.length;
  return { sentence: text.slice(start, end), question: text[end] === '?' };
};

export const checkClaims = (text, facts) => {
  const src = sourceText(facts);
  const found = [];
  const t = String(text);
  for (const rule of CLAIM_RULES) {
    const re = new RegExp(rule.re.source, 'gi');
    for (const m of t.matchAll(re)) {
      const phrase = m[0];
      const supported = rule.allowedIf ? rule.allowedIf(src, phrase) : src.includes(phrase.toLowerCase());
      if (supported) continue;
      if (!NO_ABSENCE_PASS.has(rule.code)) {
        const { sentence, question } = sentenceAt(t, m.index);
        if (question || STATES_ABSENCE.test(sentence)) continue;
      }
      found.push({ code: rule.code, label: rule.label, phrase });
    }
  }
  return [...new Map(found.map((f) => [`${f.code}:${f.phrase.toLowerCase()}`, f])).values()];
};

// ── Entities ─────────────────────────────────────────────────────────────────
/**
 * Real brands and cities named in the output that the source does not mention
 * (e.g. a different brand's model, or a city the shop is not in).
 */
export const checkEntities = (text, facts, { brands = [], cities = [] } = {}) => {
  const src = sourceText(facts);
  const problems = [];
  const mentions = (name, flags) => new RegExp(`(?<![\\p{L}\\d])${escapeRe(name)}(?![\\p{L}\\d])`, flags).test(text);
  for (const b of brands) {
    // Brands are matched case-sensitively ("Apple" the brand, not "apple" the fruit).
    if (b.length >= 3 && mentions(b, 'u') && !src.includes(b.toLowerCase())) problems.push({ kind: 'brand', name: b });
  }
  for (const c of cities) {
    if (c.length >= 3 && mentions(c, 'iu') && !src.includes(c.toLowerCase())) problems.push({ kind: 'city', name: c });
  }
  return problems;
};

// ── Links ────────────────────────────────────────────────────────────────────
export const checkLinks = (links = [], candidates = []) => {
  const allowed = new Set(candidates.map((c) => c.path));
  const errors = [];
  const warnings = [];
  const anchors = new Map();
  for (const l of links) {
    if (!allowed.has(l.path)) errors.push(`Link to ${l.path} is not one of the validated pages`);
    const words = (l.anchor || '').trim().split(/\s+/).filter(Boolean);
    if (words.length < 2 || words.length > 8) warnings.push(`Anchor "${l.anchor}" should be 2–8 words`);
    if (CLAIM_RULES[0].re.test(l.anchor || '')) errors.push(`Anchor "${l.anchor}" uses a superlative`);
    const key = (l.anchor || '').toLowerCase();
    anchors.set(key, (anchors.get(key) || 0) + 1);
  }
  if (new Set(links.map((l) => l.path)).size !== links.length) errors.push('The same page is linked more than once');
  for (const [anchor, n] of anchors) if (n > 1) warnings.push(`Anchor "${anchor}" is repeated`);
  return { errors, warnings };
};

// ── Similarity ───────────────────────────────────────────────────────────────
const words = (text) => String(text).toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
export const shingles = (text, n = 3) => {
  const w = words(text);
  const set = new Set();
  for (let i = 0; i + n <= w.length; i += 1) set.add(w.slice(i, i + n).join(' '));
  return set;
};
export const jaccard = (a, b) => {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter += 1;
  return inter / (a.size + b.size - inter);
};
/** Highest overlap with any of `others` ([{ label, text }]). */
export const maxSimilarity = (text, others = []) => {
  const mine = shingles(text);
  let best = { score: 0, label: null };
  for (const o of others) {
    const score = jaccard(mine, shingles(o.text));
    if (score > best.score) best = { score: Math.round(score * 1000) / 1000, label: o.label };
  }
  return best;
};

// ── Quality ──────────────────────────────────────────────────────────────────
const STOP = new Set('the a an and or of to in on for with at by from is are be this that it its as on your you can buyntra not listed has have'.split(' '));
export const qualityWarnings = (text) => {
  const warnings = [];
  const sentences = String(text).split(/(?<=[.!?।])\s+/).map((s) => s.trim()).filter(Boolean);
  const w = words(text);
  if (sentences.length) {
    const avg = w.length / sentences.length;
    if (avg > 28) warnings.push(`Long sentences (average ${Math.round(avg)} words)`);
  }
  const seen = new Set();
  for (const s of sentences) {
    const k = s.toLowerCase();
    if (k.length > 20 && seen.has(k)) { warnings.push(`Repeated sentence: "${s.slice(0, 60)}"`); break; }
    seen.add(k);
  }
  const freq = new Map();
  for (const x of w) if (x.length > 3 && !STOP.has(x)) freq.set(x, (freq.get(x) || 0) + 1);
  for (const [x, n] of freq) if (n >= 6 && n / w.length > 0.05) warnings.push(`"${x}" is used ${n} times (possible keyword stuffing)`);
  return warnings;
};

// ── Language ─────────────────────────────────────────────────────────────────
const devanagariShare = (text) => {
  const letters = String(text).match(/\p{L}/gu) || [];
  if (!letters.length) return 0;
  return letters.filter((c) => /[ऀ-ॿ]/.test(c)).length / letters.length;
};

/** For translations: names and numbers in the original must survive unchanged. */
export const checkTranslation = (translated, originalBody, language, keepNames = []) => {
  const errors = [];
  const text = contentText(translated);
  const original = contentText(originalBody);
  if (['hi', 'mr'].includes(language) && devanagariShare(text) < 0.3) errors.push('The translation is not mostly in Devanagari script');
  const want = new Set(extractNumbers(stripNames(original, keepNames)).map((n) => n.value));
  const have = new Set(extractNumbers(stripNames(text, keepNames)).map((n) => n.value));
  const lost = [...want].filter((n) => !have.has(n));
  if (lost.length) errors.push(`Numbers changed or missing in translation: ${lost.slice(0, 5).join(', ')}`);
  const lostNames = keepNames.filter((n) => n && /[A-Za-z]/.test(n) && original.includes(n) && !text.includes(n));
  if (lostNames.length) errors.push(`Names not kept as written: ${lostNames.slice(0, 5).join(', ')}`);
  return errors;
};

const INJECTION = /\b(ignore (all |any |the )?(previous|prior|above|earlier) (instructions|rules|prompts?)|system prompt|developer message|you are (an? |the )?(ai|assistant|language model)|as an ai\b)/i;

// ── All checks ───────────────────────────────────────────────────────────────
/**
 * @param {object} p
 * @param {string} p.contentType
 * @param {object} p.body          the structured output (after conformToSchema)
 * @param {object} p.sheet         fact sheet: { entity, facts, names, links }
 * @param {string} [p.language]
 * @param {{brands: string[], cities: string[]}} [p.known]
 * @param {Array<{label, text}>} [p.others]  same-type content to compare with
 * @param {number} [p.similarityThreshold]
 * @param {object} [p.originalBody]  for translations
 * @returns {{ ok, errors: {code,message}[], warnings: {code,message}[], stats }}
 */
export const validateAiContent = ({ contentType, body, sheet, language = 'en', known = {}, others = [], similarityThreshold = 0.5, originalBody = null }) => {
  const errors = [];
  const warnings = [];
  const err = (code, message) => errors.push({ code, message });
  const warn = (code, message) => warnings.push({ code, message });
  const text = contentText(body);
  const names = sheet.names || [];

  if (!text.trim()) err('empty', 'The content is empty');

  const nums = checkNumbers(text, sheet.facts, names);
  for (const n of nums.unsupported) err('number', `"${n.raw}" does not appear in the source data`);

  for (const c of checkClaims(text, sheet.facts)) err(`claim_${c.code}`, `Unsupported ${c.label}: "${c.phrase}"`);

  for (const e of checkEntities(text, sheet.facts, known)) err('entity', `Mentions the ${e.kind} "${e.name}", which is not in the source data`);

  if (contentType === 'links') {
    const l = checkLinks(body.links, sheet.links);
    l.errors.forEach((m) => err('link', m));
    l.warnings.forEach((m) => warn('anchor', m));
  }

  if (contentType === 'metadata') {
    // The site uses an AI title only if it names the page's entity
    // (frontend/src/seo/metadata.js acceptAiMetadata); say so at review time.
    const entityName = names[0];
    if (sheet.entity.type !== 'research' && entityName && body.seoTitle && !body.seoTitle.toLowerCase().includes(entityName.toLowerCase())) {
      err('title_entity', `The title must contain "${entityName}" or the page will keep its built title`);
    }
    if (body.metaDescription && body.metaDescription.length < 50) warn('description_short', 'Meta descriptions under 50 characters are not used by the page');
    if (body.seoTitle && body.seoTitle.length > 60) warn('title_length', `Title is ${body.seoTitle.length} characters; search results show about 60`);
    if (body.metaDescription && (body.metaDescription.length < 50 || body.metaDescription.length > 160)) warn('description_length', `Meta description is ${body.metaDescription.length} characters (aim for 50–160)`);
  }

  const privacy = scanForPersonalData(Object.fromEntries(Object.entries(body).filter(([k]) => k !== 'links')));
  privacy.forEach((p) => err('privacy', `Personal or record data: ${p}`));

  if (INJECTION.test(text)) err('injection', 'The output contains instruction-like text; it may be echoing injected content');

  if (language === 'en' && devanagariShare(text) > 0.1) err('language', 'English content contains another script');
  if (originalBody && language !== 'en') checkTranslation(body, originalBody, language, names).forEach((m) => err('translation', m));

  const sim = contentType === 'links' ? { score: 0, label: null } : maxSimilarity(text, others);
  if (sim.score > similarityThreshold) err('similarity', `Too similar to ${sim.label} (${Math.round(sim.score * 100)}% overlap)`);
  else if (sim.score > similarityThreshold * 0.7) warn('similarity', `Fairly similar to ${sim.label} (${Math.round(sim.score * 100)}% overlap)`);

  if (contentType !== 'links' && contentType !== 'metadata') qualityWarnings(text).forEach((m) => warn('quality', m));

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    stats: { words: words(text).length, numbersChecked: nums.checked, maxSimilarity: sim.score },
  };
};

/** Stable hash input: the facts and links the content was written from. */
export const stableStringify = (v) => {
  if (Array.isArray(v)) return `[${v.map(stableStringify).join(',')}]`;
  if (v && typeof v === 'object' && !(v instanceof Date)) return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${stableStringify(v[k])}`).join(',')}}`;
  return JSON.stringify(v instanceof Date ? v.toISOString() : v);
};
