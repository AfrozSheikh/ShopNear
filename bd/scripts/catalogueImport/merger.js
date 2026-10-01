/**
 * Resolves brand/category context and merges candidates that describe the same
 * product (across pages and across PDFs) into one record.
 */
import fs from 'fs/promises';
import path from 'path';
import { normalizeName } from '../../src/utils/catalog.js';
import { addSpec } from './productDetector.js';
import { splitList } from './specParser.js';

/**
 * Optional operator-supplied manifest (<catalogues>/catalogue-manifest.json).
 * It is the only source for context a catalogue prints as artwork rather than text
 * (brand logo on the cover, section names), so nothing has to be guessed.
 */
export const loadManifest = async (dir, name) => {
  const file = path.join(dir, name);
  try {
    const manifest = JSON.parse(await fs.readFile(file, 'utf8'));
    return { found: true, file, defaults: manifest.defaults || {}, files: manifest.files || {} };
  } catch (error) {
    if (error.code === 'ENOENT') return { found: false, file, defaults: {}, files: {} };
    throw new Error(`Invalid manifest ${name}: ${error.message}`);
  }
};

export const fileConfigFor = (manifest, sourcePdf) => ({ ...manifest.defaults, ...(manifest.files[sourcePdf] || {}) });

const lookupHeading = (map = {}, heading) => {
  if (!heading) return null;
  const wanted = normalizeName(heading);
  const hit = Object.entries(map).find(([key]) => normalizeName(key) === wanted);
  return hit ? hit[1] : null;
};

const resolveContext = (candidate, fileConfig) => {
  const brandName = candidate.brandFromText || fileConfig.brand || null;
  const headingSub = lookupHeading(fileConfig.subcategoryByHeading, candidate.sectionHeading);
  return {
    brandName,
    brandSource: candidate.brandFromText ? 'catalogue_text' : brandName ? 'manifest' : null,
    categoryName: fileConfig.category || null,
    subcategoryName: headingSub || fileConfig.subcategory || null,
    categorySource: fileConfig.category ? 'manifest' : null,
  };
};

const identityKey = (brandName, candidate) => {
  const brand = normalizeName(brandName || '');
  const code = candidate.modelNumber || candidate.productCode;
  if (code) return `${brand}|code:${normalizeName(code).replace(/\s+/g, '')}`;
  if (candidate.productName) return `${brand}|name:${normalizeName(candidate.productName)}`;
  return null;
};

const pushConflict = (product, field, a, b) => {
  const values = product.conflicts[field] || [a];
  if (!values.includes(b)) values.push(b);
  product.conflicts[field] = values;
};

const mergeInto = (target, source) => {
  target.sources.push(...source.sources);
  target.duplicateCandidates += 1;

  if (!target.productName) target.productName = source.productName;
  else if (source.productName && normalizeName(source.productName) !== normalizeName(target.productName)) {
    if (!target.aliases.includes(source.productName)) target.aliases.push(source.productName);
  }
  if (!target.modelNumber) target.modelNumber = source.modelNumber;
  if (!target.productCode) target.productCode = source.productCode;

  for (const [key, spec] of Object.entries(source.specs)) addSpec(target, key, spec.label, spec.value);
  for (const [key, values] of Object.entries(source.conflicts)) {
    values.forEach((value) => pushConflict(target, key, target.specs[key]?.value ?? values[0], value));
  }
  for (const feature of source.features) if (!target.features.includes(feature)) target.features.push(feature);
  for (const line of source.descriptionLines) if (!target.descriptionLines.includes(line)) target.descriptionLines.push(line);
  for (const tier of Object.keys(target.prices)) target.prices[tier].push(...source.prices[tier]);
  for (const colour of source.colours) if (!target.colours.includes(colour)) target.colours.push(colour);
  for (const image of source.images) if (!target.images.some((img) => img.hash === image.hash)) target.images.push(image);

  target.sectionHeading = target.sectionHeading || source.sectionHeading;
  for (const field of ['brandName', 'categoryName', 'subcategoryName']) {
    if (!target[field]) target[field] = source[field];
    else if (source[field] && normalizeName(source[field]) !== normalizeName(target[field])) {
      pushConflict(target, field, target[field], source[field]);
    }
  }
};

const applyPatch = (product, patch) => {
  if (patch.key === 'model-number' || patch.key === 'product-code') return;
  if (patch.key === 'mrp' || patch.key === 'price') {
    const amount = Number(String(patch.value).replace(/[^0-9.]/g, ''));
    if (amount > 0) product.prices[patch.key].push(amount);
    return;
  }
  if (patch.key === 'colour') {
    splitList(patch.value).forEach((c) => !product.colours.includes(c) && product.colours.push(c));
    return;
  }
  addSpec(product, patch.key, patch.label, patch.value);
  if (!product.sources.some((s) => s.sourcePdf === patch.source.sourcePdf && s.pageNumber === patch.source.pageNumber)) {
    product.sources.push(patch.source);
  }
};

/**
 * @param extractions results of extractPdf(), one per PDF
 * @returns {{ products, unkeyed, candidateCount }}
 */
export const mergeCandidates = (extractions, manifest) => {
  const byKey = new Map();
  const unkeyed = [];
  let candidateCount = 0;

  for (const extraction of extractions) {
    const fileConfig = fileConfigFor(manifest, extraction.sourcePdf);
    for (const candidate of extraction.candidates) {
      candidateCount += 1;
      const context = resolveContext(candidate, fileConfig);
      const record = { ...candidate, ...context, aliases: [], duplicateCandidates: 0 };
      const key = identityKey(context.brandName, candidate);
      if (!key) {
        unkeyed.push(record);
        continue;
      }
      if (byKey.has(key)) mergeInto(byKey.get(key), record);
      else byKey.set(key, { ...record, identityKey: key });
    }
  }

  for (const extraction of extractions) {
    const fileConfig = fileConfigFor(manifest, extraction.sourcePdf);
    for (const patch of extraction.tablePatches) {
      const key = `${normalizeName(fileConfig.brand || '')}|code:${normalizeName(patch.model).replace(/\s+/g, '')}`;
      if (!byKey.has(key)) {
        byKey.set(key, {
          sourcePdf: extraction.sourcePdf,
          sources: [patch.source],
          productName: null,
          modelNumber: patch.model,
          productCode: null,
          specs: {},
          conflicts: {},
          features: [],
          descriptionLines: [],
          prices: { price: [], mrp: [], currency: [] },
          colours: [],
          sectionHeading: null,
          brandFromText: null,
          images: [],
          aliases: [],
          duplicateCandidates: 0,
          identityKey: key,
          ...resolveContext({ brandFromText: null, sectionHeading: null }, fileConfig),
          fromTableOnly: true,
        });
      }
      applyPatch(byKey.get(key), patch);
    }
  }

  return { products: [...byKey.values()], unkeyed, candidateCount };
};
