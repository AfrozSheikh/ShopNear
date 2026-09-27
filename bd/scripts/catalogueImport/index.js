#!/usr/bin/env node
/**
 * Catalogue PDF → master catalog importer. See scripts/catalogueImport/README.md.
 *
 *   npm run import:catalogues -- --dry-run
 *   npm run import:catalogues -- --confirm-production
 */
import fs from 'fs/promises';
import path from 'path';
import { DEFAULTS, parseArgs, STATUS, SYSTEM_UNIT, USAGE, REVIEW_REASONS } from './config.js';
import { closeImporterDb, connectImporterDb, loadEnv } from './db.js';
import { inspectPdf, openPdf, readPage } from './pdfReader.js';
import { ImageStore } from './imageProcessor.js';
import { extractPdf } from './extractor.js';
import { fileConfigFor, loadManifest, mergeCandidates } from './merger.js';
import { buildSummary, writeReports } from './reporter.js';

const log = (message) => console.log(message);
const errors = [];
const recordError = (scope, error) => {
  const message = error instanceof Error ? error.message : String(error);
  errors.push({ at: new Date().toISOString(), scope, message });
  console.error(`  ERROR [${scope}] ${message}`);
};

const listPdfs = async (dir, only) => {
  let names;
  try {
    names = await fs.readdir(dir);
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error(`Catalogue folder not found: ${dir} — create it and add the PDFs`);
    throw error;
  }
  const pdfs = names.filter((n) => n.toLowerCase().endsWith('.pdf')).sort((a, b) => a.localeCompare(b));
  if (only) {
    if (!pdfs.includes(only)) throw new Error(`--file ${only} not found in ${dir}`);
    return [only];
  }
  return pdfs;
};

const printInventory = (inventory) => {
  log(`\nFound ${inventory.length} PDF(s):`);
  for (const pdf of inventory) {
    log(
      `  ${pdf.file}  ${(pdf.sizeBytes / 1024 / 1024).toFixed(1)} MB  pages=${pdf.pageCount ?? '?'}  ` +
      `text=${pdf.textExtractable ? 'yes' : 'no'}  images=${pdf.hasEmbeddedImages ? 'yes' : 'no'}  ` +
      `${pdf.processable ? 'PROCESSABLE' : `NOT PROCESSABLE: ${pdf.problem}`}`
    );
  }
};

const debugPage = async (dir, { file, pageNumber }) => {
  const doc = await openPdf(path.join(dir, file));
  try {
    const page = await readPage(doc, pageNumber, { withPixels: false });
    log(`${file} page ${pageNumber} (${Math.round(page.width)}x${Math.round(page.height)} pt)`);
    for (const line of page.lines) {
      log(`  y=${Math.round(line.top).toString().padStart(4)} x=${Math.round(line.x0).toString().padStart(4)} size=${line.fontSize.toFixed(1).padStart(5)}  ${line.cells.map((c) => c.text).join('  |  ')}`);
    }
    for (const image of page.images) {
      const b = image.bbox;
      log(`  [image ${image.width}x${image.height}px at x=${Math.round(b.x0)} y=${Math.round(b.y0)} w=${Math.round(b.x1 - b.x0)} h=${Math.round(b.y1 - b.y0)}]`);
    }
  } finally {
    await doc.destroy();
  }
};

const validateSchema = async () => {
  const { default: MasterProduct } = await import('../../src/models/catalog/MasterProduct.js');
  const { default: ProductVariant } = await import('../../src/models/catalog/ProductVariant.js');
  const required = {
    MasterProduct: [MasterProduct, ['productName', 'categoryId', 'subcategoryId', 'brandId', 'attributes', 'productImage.primaryUrl',
      'productImage.gallery', 'pricing.defaultPrice', 'pricing.mrp', 'unit.type', 'unit.value', 'identifiers.sku',
      'identifiers.barcode', 'duplicateKey', 'catalogQuality.notes', 'createdBy']],
    ProductVariant: [ProductVariant, ['masterProductId', 'variantName', 'attributes', 'image.url', 'duplicateKey']],
  };
  for (const [name, [Model, paths]] of Object.entries(required)) {
    const missing = paths.filter((p) => !Model.schema.path(p) && !Model.schema.pathType(p).startsWith('nested'));
    if (missing.length) throw new Error(`${name} schema is missing expected fields: ${missing.join(', ')}`);
  }
  if (!MasterProduct.schema.path('unit.type').enumValues.includes(SYSTEM_UNIT.unitType)) {
    throw new Error(`MasterProduct unit.type no longer accepts "${SYSTEM_UNIT.unitType}"`);
  }

  // Indexes are not auto-built in production (autoIndex is off outside development),
  // so warn when the unique keys the duplicate logic relies on are absent.
  const warnings = [];
  for (const Model of [MasterProduct, ProductVariant]) {
    try {
      const indexes = await Model.collection.indexes();
      const unique = indexes.filter((i) => i.unique).map((i) => Object.keys(i.key).join('+'));
      if (!unique.includes('duplicateKey')) warnings.push(`${Model.collection.name}: no unique index on duplicateKey`);
    } catch (error) {
      if (error.codeName === 'NamespaceNotFound' || error.code === 26) warnings.push(`${Model.collection.name}: collection does not exist yet`);
      else throw error;
    }
  }
  return warnings;
};

const loadImportUser = async () => {
  const email = process.env.IMPORT_CREATED_BY_EMAIL?.trim().toLowerCase();
  if (!email) throw new Error('IMPORT_CREATED_BY_EMAIL is not set (add it to bd/.env)');
  const { default: User } = await import('../../src/models/User.js');
  const user = await User.findOne({ email, role: 'admin', isActive: true }).select('_id email role').lean();
  if (!user) throw new Error(`No active admin user with IMPORT_CREATED_BY_EMAIL=${email} — the importer never creates users`);
  return user;
};

const reviewPlanForUnkeyed = (candidate) => ({
  status: STATUS.REVIEW_REQUIRED,
  action: null,
  reasons: [{ code: REVIEW_REASONS.REQUIRED_FIELD_MISSING, detail: 'Neither a product name nor a model number was found' }],
  warnings: [],
  productName: candidate.productName,
  modelNumber: candidate.modelNumber,
  sources: candidate.sources,
  attributes: Object.fromEntries(Object.entries(candidate.specs).map(([k, s]) => [k, s.value])),
  rawPrices: candidate.prices,
  allImages: candidate.images,
  images: { selected: [], omitted: [] },
  variants: [],
});

const finalizeImageEntries = (plans) => {
  for (const plan of plans) {
    const selected = new Set(plan.images?.selected.map((i) => i.hash));
    const omitted = new Set(plan.images?.omitted.map((i) => i.hash));
    for (const image of plan.allImages || []) {
      const { entry } = image;
      if (!entry || entry.status !== 'attached') continue;
      if (plan.status === STATUS.REVIEW_REQUIRED || plan.status === STATUS.ERROR) entry.status = 'held_for_review';
      else if (omitted.has(image.hash)) Object.assign(entry, { status: 'omitted_size', reason: REVIEW_REASONS.IMAGE_TOO_LARGE });
      else if (selected.has(image.hash)) entry.status = plan.status === STATUS.IMPORTED ? 'uploaded' : 'ready_to_upload';
      else entry.status = 'duplicate_existing';
    }
  }
};

const main = async () => {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    log(USAGE);
    return;
  }
  loadEnv();

  if (options.debugPage) {
    await debugPage(options.dir, options.debugPage);
    return;
  }

  const mode = options.confirmProduction ? 'production' : options.inspectOnly ? 'inspect-only' : options.offline ? 'dry-run (offline)' : 'dry-run';
  const run = { mode, startedAt: new Date().toISOString(), cataloguesDir: options.dir, batchSize: options.batchSize, maxPages: options.maxPages };
  log(`Catalogue import — mode: ${mode.toUpperCase()}`);

  const pdfNames = await listPdfs(options.dir, options.file);
  const inventory = [];
  for (const file of pdfNames) {
    inventory.push({ file, ...(await inspectPdf(path.join(options.dir, file))) });
  }
  printInventory(inventory);
  if (!inventory.length) throw new Error(`No PDF files in ${options.dir}`);

  if (options.inspectOnly) {
    await writeReports({ reportDir: options.reportDir, run, inventory, extractions: [], summary: { mode, totalPdfs: inventory.length }, plans: [], imageEntries: [], errors });
    log(`\nInventory written to ${path.join(options.reportDir, 'product-import-report.json')}`);
    return;
  }

  let user = null;
  if (!options.offline) {
    const target = await connectImporterDb({ dryRun: !options.confirmProduction });
    run.database = target;
    log(`\nConnected to MongoDB database "${target.dbName}" (${target.location})${options.confirmProduction ? '' : ' — writes blocked (dry run)'}`);
    run.schemaWarnings = await validateSchema();
    run.schemaWarnings.forEach((w) => log(`  schema warning: ${w}`));
    user = await loadImportUser();
    log(`  createdBy: ${user.email}`);
  }

  const manifest = await loadManifest(options.dir, DEFAULTS.manifestName);
  log(manifest.found ? `  manifest: ${path.basename(manifest.file)}` : `  manifest: none (${DEFAULTS.manifestName} not found — brand/category only from catalogue text${options.offline ? '' : ' and existing subcategories'})`);

  const imageStore = new ImageStore(path.join(options.reportDir, 'catalogue-images'));
  await imageStore.init();

  log('\nExtracting (one PDF at a time):');
  const extractions = [];
  for (const pdf of inventory.filter((p) => p.processable)) {
    try {
      extractions.push(await extractPdf({
        filePath: path.join(options.dir, pdf.file),
        pageCount: pdf.pageCount,
        fileConfig: fileConfigFor(manifest, pdf.file),
        imageStore,
        batchSize: options.batchSize,
        maxPages: options.maxPages,
        log,
      }));
    } catch (error) {
      recordError(`extract ${pdf.file}`, error);
    }
  }
  for (const pdf of inventory.filter((p) => !p.processable)) recordError(`inspect ${pdf.file}`, pdf.problem);

  const { products, unkeyed, candidateCount } = mergeCandidates(extractions, manifest);
  const { Planner, disambiguateNames } = await import('./planner.js');
  disambiguateNames(products);
  log(`\nPlanning ${products.length} unique product(s) from ${candidateCount} candidate(s)...`);

  const planner = new Planner({ offline: options.offline, user });
  const plans = [];
  for (const product of products) {
    try {
      plans.push(await planner.plan(product));
    } catch (error) {
      recordError(`plan ${product.productName || product.modelNumber}`, error);
      plans.push({ ...reviewPlanForUnkeyed(product), status: STATUS.ERROR, reasons: [], productName: product.productName, error: error.message });
    }
  }
  plans.push(...unkeyed.map(reviewPlanForUnkeyed));

  if (options.confirmProduction) {
    const { Writer } = await import('./writer.js');
    const writer = new Writer({ user, log });
    const ready = plans.filter((p) => p.status === STATUS.READY_FOR_IMPORT);
    log(`\nWriting ${ready.length} product(s) to MongoDB...`);
    for (const plan of ready) {
      try {
        plan.result = plan.action === 'create' ? await writer.create(plan) : await writer.update(plan);
        plan.status = STATUS.IMPORTED;
        log(`  ${plan.action === 'create' ? 'created' : 'updated'} ${plan.productName} (${plan.result.productId})`);
      } catch (error) {
        plan.status = STATUS.ERROR;
        plan.error = error.message;
        recordError(`write ${plan.productName}`, error);
      }
    }
    run.createdReferences = writer.created;
  }

  const imageEntries = extractions.flatMap((e) => e.imageEntries);
  finalizeImageEntries(plans);
  run.finishedAt = new Date().toISOString();

  const summary = buildSummary({ inventory, extractions, candidateCount, plans, imageEntries, mode });
  await writeReports({ reportDir: options.reportDir, run, inventory, extractions, summary, plans, imageEntries, errors });

  log('\nSummary:');
  for (const [key, value] of Object.entries(summary)) {
    log(`  ${key}: ${typeof value === 'object' ? JSON.stringify(value) : value}`);
  }
  log(`\nReports written to ${options.reportDir}`);
};

main()
  .then(() => closeImporterDb())
  .catch(async (error) => {
    console.error(`\nImport aborted: ${error.message}`);
    if (/^(Choose exactly|Unknown option|--)/.test(error.message)) console.error(USAGE);
    await closeImporterDb();
    process.exitCode = 1;
  });
