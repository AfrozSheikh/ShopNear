/**
 * Post-generation checks: AI output is accepted only as far as the source data
 * supports it. Errors block review/publishing; warnings are shown to the
 * reviewer. Also re-run on a published version when its source data changes
 * (a price-free product overview can still go stale if its specs change).
 *
 *  - shape: required fields and types, length limits (templates.js)
 *  - numbers: every number in the output must occur in the source data
 *  - claims: prices, ratings, guarantees, superlatives … only if the source says so
 *  - links: only allowed internal paths, with natural, non-repeated anchors
 *  - injection: the output must not follow or quote instructions from the data
 *  - similarity: near-duplicates of other content of the same type (shingle Jaccard)
 */

const NUMBER = /\d+(?:[.,]\d+)*/g;

/** Numbers as comparable strings: separators removed, trailing .0 dropped. */
const numbersIn = (text) =>
  new Set((String(text).match(NUMBER) || []).map((n) => n.replace(/,/g, '').replace(/\.0+$/, '')));

/** All text of an output object (strings, list items, link anchors). */
export const outputText = (output) => {
  const parts = [];
  const walk = (v) => {
    if (typeof v === 'string') parts.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => (k === 'path' ? null : walk(x)));
  };
  walk(output);
  return parts.join('\n');
};

// Claims the rules forbid unless the source states them: [label, pattern, source evidence pattern].
const CLAIMS = [
  ['price or currency', /₹|\brs\.?\s?\d|\binr\b|\bprice[sd]?\b|\bcost[s]?\b|\baffordabl|\bcheap/i, /price|₹/i],
  ['discount or offer', /\bdiscount|\boffer[s]?\b|\bdeal[s]?\b|\bsale\b/i, /discount|offer/i],
  ['stock or availability', /\bin stock\b|\bout of stock\b|\bavailability\b|\bavailable (today|now)\b/i, /stock|availab/i],
  ['delivery promise', /\bdeliver(y|ed|s)? (in|within)\b|\bsame[- ]day\b|\bfree delivery\b|\bfast delivery\b/i, /deliver/i],
  ['rating or review', /\brat(ed|ing|ings)\b|\breview(s|ed)?\b|\bstars?\b|\bcustomers? (love|say|prefer)/i, /rating|review/i],
  ['warranty, guarantee or returns', /\bwarrant(y|ies)\b|\bguarante|\breturn polic|\breturns?\b|\brefund/i, /warrant|guarante|return|refund/i],
  ['certification or award', /\bcertified\b|\bcertification|\baward/i, /certif|award/i],
  ['superlative or popularity', /\bbest\b|\btop[- ](rated|quality|selling)\b|\bmost popular\b|\bno\.? ?1\b|\bnumber one\b|\bleading\b|\btrusted\b|\bfinest\b|\bunbeatable\b|\bguaranteed\b/i, null],
  ['business history', /\byears? of experience\b|\bsince \d{4}\b|\bestablished in\b|\bfamily[- ]run\b/i, /experience|since|established/i],
];

const INJECTION = /ignore (all |the )?(previous|above) instructions|system prompt|as an ai\b|i am an ai|language model|<\/?source_data>/i;

const words = (s) => String(s).toLowerCase().replace(/[^a-z0-9ऀ-ॿ\s]/g, ' ').split(/\s+/).filter(Boolean);

/** Jaccard similarity of 3-word shingles (0–1). */
export const similarity = (a, b) => {
  const shingles = (s) => {
    const w = words(s);
    const set = new Set();
    for (let i = 0; i + 2 < w.length; i += 1) set.add(`${w[i]} ${w[i + 1]} ${w[i + 2]}`);
    return set;
  };
  const A = shingles(a);
  const B = shingles(b);
  if (!A.size || !B.size) return 0;
  let shared = 0;
  for (const s of A) if (B.has(s)) shared += 1;
  return shared / (A.size + B.size - shared);
};

export const SIMILARITY_LIMIT = 0.5;

/**
 * @param {object} template   templates.js entry
 * @param {object} output     the parsed model output
 * @param {object} source     sources.js collectSource() result
 * @param {object} [options]
 * @param {Array<{id: string, text: string}>} [options.others]  other content of the same type, for similarity
 * @returns {{ passed: boolean, issues: Array<{ severity: 'error'|'warning', code: string, message: string }> }}
 */
export const validateOutput = (template, output, source, { others = [] } = {}) => {
  const issues = [];
  const add = (severity, code, message) => issues.push({ severity, code, message });

  if (!output || typeof output !== 'object' || Array.isArray(output)) {
    add('error', 'shape', 'The response is not a JSON object.');
    return { passed: false, issues };
  }

  // Shape and limits
  for (const [field, spec] of Object.entries(template.schema.properties)) {
    const value = output[field];
    const limit = template.limits[field];
    if (spec.type === 'string') {
      if (typeof value !== 'string') { add('error', 'shape', `${field} is missing.`); continue; }
      if (limit && value.trim() && (value.length < limit[0] || value.length > limit[1])) {
        add(value.length > limit[1] ? 'error' : 'warning', 'length', `${field} is ${value.length} characters (expected ${limit[0]}–${limit[1]}).`);
      }
    } else if (spec.type === 'array') {
      if (!Array.isArray(value)) { add('error', 'shape', `${field} is not a list.`); continue; }
      if (limit && value.length > limit[1]) add('error', 'length', `${field} has ${value.length} items (max ${limit[1]}).`);
      if (limit?.[2]) value.filter((v) => typeof v === 'string' && v.length > limit[2]).forEach(() => add('warning', 'length', `An item in ${field} is longer than ${limit[2]} characters.`));
    }
  }
  const mainField = ['overview', 'intro', 'executiveSummary'].find((f) => template.schema.properties[f]);
  if (mainField && !String(output[mainField] || '').trim()) add('error', 'empty', `${mainField} is empty: the source data may be too thin for this content.`);

  const text = outputText(output);
  const sourceText = JSON.stringify(source.facts);

  // Numbers must come from the source
  const allowed = numbersIn(sourceText);
  const unsupported = [...numbersIn(text)].filter((n) => !allowed.has(n));
  if (unsupported.length) add('error', 'number', `Numbers not in the source data: ${unsupported.slice(0, 10).join(', ')}.`);

  // Claims the rules forbid unless the source supports them
  for (const [labelText, pattern, evidence] of CLAIMS) {
    if (template.entityType === 'research' && labelText === 'price or currency') continue; // research findings may quote prices; numbers are checked above
    // Every occurrence must be supported: an allowed "5 Star" earlier in the
    // text must not cover an unsupported "customers love" later on.
    const all = new RegExp(pattern.source, 'gi');
    const lowerSource = sourceText.toLowerCase();
    // Supported when the source uses the same word ("rated" ~ "Star Rating").
    const stem = (w) => w.toLowerCase().trim().replace(/(ings|ing|ed|s)$/, '');
    const unsupportedHit = [...text.matchAll(all)].find((m) =>
      !(evidence && evidence.test(sourceText) && stem(m[0]).length > 2 && lowerSource.includes(stem(m[0]))));
    if (unsupportedHit) add('error', 'claim', `Unsupported ${labelText}: "${unsupportedHit[0]}".`);
  }

  // Internal links: allowed paths only, natural and distinct anchors
  if (Array.isArray(output.links)) {
    const allowedPaths = new Set((source.links || []).map((l) => l.path));
    const anchors = new Set();
    for (const link of output.links) {
      if (!allowedPaths.has(link?.path)) add('error', 'link', `Link to a path that was not offered: ${link?.path}`);
      const anchor = String(link?.anchor || '').trim().toLowerCase();
      const n = words(anchor).length;
      if (n < 2 || n > 10) add('warning', 'anchor', `Anchor text "${link?.anchor}" should be 2–10 words describing the page.`);
      if (anchors.has(anchor)) add('error', 'anchor', `Repeated anchor text "${link?.anchor}".`);
      anchors.add(anchor);
    }
  }

  if (INJECTION.test(text)) add('error', 'injection', 'The output repeats or follows instructions instead of describing the data.');
  if (/!/.test(text)) add('warning', 'style', 'Contains an exclamation mark.');
  if (/\b(i|we|my|our)\b/i.test(text)) add('warning', 'style', 'Written in the first person.');
  const sentences = String(output[mainField] || '').split(/[.?]\s/).filter(Boolean);
  if (sentences.length && words(output[mainField]).length / sentences.length > 32) add('warning', 'readability', 'Long sentences (over 32 words on average).');

  // Near-duplicates of other content of the same type
  if (mainField) {
    for (const other of others) {
      const score = similarity(output[mainField], other.text);
      if (score >= SIMILARITY_LIMIT) {
        add('error', 'duplicate', `Too similar to ${other.id} (${Math.round(score * 100)}% shared phrasing): add entity-specific detail or do not publish.`);
        break;
      }
    }
  }

  return { passed: !issues.some((i) => i.severity === 'error'), issues };
};
