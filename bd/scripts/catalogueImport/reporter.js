import fs from 'fs/promises';
import path from 'path';
import { BD_ROOT, MAX_PRODUCT_DOC_BYTES, REVIEW_REASONS, STATUS } from './config.js';

const rel = (p) => (p ? path.relative(BD_ROOT, p).split(path.sep).join('/') : null);

const countBy = (items, keyFn) =>
  items.reduce((acc, item) => {
    for (const key of [].concat(keyFn(item)).filter(Boolean)) acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

const imageRef = (img) => ({ imagePath: rel(img.galleryPath), imageHash: img.hash, sourcePdf: img.sourcePdf, pageNumber: img.pageNumber });

const productRow = (plan) => ({
  status: plan.status,
  action: plan.action,
  reasons: plan.reasons.map((r) => r.code),
  productName: plan.productName,
  modelNumber: plan.modelNumber,
  productCode: plan.productCode,
  brand: plan.brand?.name || null,
  brandAction: plan.brand?.action || null,
  category: plan.category?.name || null,
  subcategory: plan.subcategory?.name || null,
  categorySource: plan.categorySource || null,
  defaultPrice: plan.price?.defaultPrice ?? null,
  mrp: plan.price?.mrp ?? null,
  priceSource: plan.price?.priceSource ?? null,
  sources: plan.sources?.map((s) => `${s.sourcePdf}#${s.pageNumber}`) || [],
  duplicateCandidatesMerged: plan.duplicateCandidatesMerged || 0,
  imagesSelected: plan.images?.selected.length || 0,
  imagesOmitted: plan.images?.omitted.length || 0,
  estimatedDocBytes: plan.estimatedDocBytes,
  storedDocBytes: plan.result?.storedBytes ?? null,
  variants: plan.variants?.map((v) => v.variantName) || [],
  existingProductId: plan.existingProductId?.toString() || null,
  matchedBy: plan.matchedBy || null,
  productId: plan.result?.productId?.toString() || null,
  warnings: plan.warnings || [],
  error: plan.error || null,
});

const reviewEntries = (plans, imageEntries) => {
  const entries = [];
  for (const plan of plans) {
    if (plan.status === STATUS.REVIEW_REQUIRED) {
      entries.push({
        type: 'product',
        reasons: plan.reasons,
        productName: plan.productName,
        catalogueName: plan.catalogueName,
        modelNumber: plan.modelNumber,
        productCode: plan.productCode,
        brandName: plan.brand?.name || null,
        categoryName: plan.category?.name || null,
        subcategoryName: plan.subcategory?.name || null,
        sectionHeading: plan.sectionHeading,
        sources: plan.sources,
        attributes: plan.attributes,
        identifiers: plan.identifiers,
        pricesFound: plan.rawPrices,
        description: plan.description,
        variants: plan.variants,
        images: (plan.allImages || []).map(imageRef),
        existingProductId: plan.existingProductId?.toString() || null,
      });
    }
    if (plan.images?.omitted.length) {
      entries.push({
        type: 'image',
        reasons: [{ code: REVIEW_REASONS.IMAGE_TOO_LARGE, detail: `Only ${plan.images.selected.length} image(s) fit under the ${MAX_PRODUCT_DOC_BYTES} byte product budget` }],
        productName: plan.productName,
        modelNumber: plan.modelNumber,
        productStatus: plan.status,
        estimatedDocBytes: plan.estimatedDocBytes,
        omittedImages: plan.images.omitted.map(imageRef),
      });
    }
  }
  for (const entry of imageEntries.filter((e) => e.status === 'uncertain')) {
    entries.push({
      type: 'image',
      reasons: [{ code: REVIEW_REASONS.IMAGE_MAPPING_UNCERTAIN, detail: 'Two products are about equally close to this image' }],
      sourcePdf: entry.sourcePdf,
      pageNumber: entry.pageNumber,
      imagePath: entry.imagePath,
      imageHash: entry.imageHash,
      nearestProducts: entry.nearestProducts,
    });
  }
  return entries;
};

const csvCell = (value) => {
  const text = Array.isArray(value) ? value.join('; ') : value === null || value === undefined ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const CSV_COLUMNS = [
  'status', 'action', 'reasons', 'productName', 'modelNumber', 'productCode', 'brand', 'category', 'subcategory',
  'defaultPrice', 'mrp', 'priceSource', 'sources', 'imagesSelected', 'imagesOmitted', 'estimatedDocBytes',
  'variants', 'existingProductId', 'matchedBy', 'productId', 'error',
];

export const buildSummary = ({ inventory, extractions, candidateCount, plans, imageEntries, mode }) => {
  const byStatus = countBy(plans, (p) => p.status);
  const hashed = imageEntries.filter((e) => e.imageHash);
  const uniqueHashes = new Set(hashed.map((e) => e.imageHash));
  const imported = plans.filter((p) => p.status === STATUS.IMPORTED);

  return {
    mode,
    totalPdfs: inventory.length,
    processablePdfs: inventory.filter((p) => p.processable).length,
    totalPages: inventory.reduce((sum, p) => sum + (p.pageCount || 0), 0),
    pagesProcessed: extractions.reduce((sum, e) => sum + e.pages.processed, 0),
    pagesWithProducts: extractions.reduce((sum, e) => sum + e.pages.withProducts, 0),
    productCandidates: candidateCount,
    uniqueProducts: plans.length,
    readyForImport: byStatus[STATUS.READY_FOR_IMPORT] || 0,
    productsCreated: imported.filter((p) => p.action === 'create').length,
    productsUpdated: imported.filter((p) => p.action === 'update').length,
    productsSkipped: byStatus[STATUS.SKIPPED_DUPLICATE] || 0,
    productsRequiringReview: byStatus[STATUS.REVIEW_REQUIRED] || 0,
    failedProducts: byStatus[STATUS.ERROR] || 0,
    duplicateProducts: {
      candidatesMergedInRun: candidateCount - plans.length,
      alreadyInDatabase: plans.filter((p) => p.existingProductId).length,
    },
    statusCounts: byStatus,
    reviewReasonCounts: countBy(plans, (p) => p.reasons.map((r) => r.code)),
    imagesFoundInPdfs: imageEntries.length,
    imagesExtracted: uniqueHashes.size,
    imagesAttachedToProducts: new Set(hashed.filter((e) => e.status !== 'rejected' && e.status !== 'uncertain').map((e) => e.imageHash)).size,
    imagesToUpload: plans.filter((p) => p.status === STATUS.READY_FOR_IMPORT || p.status === STATUS.IMPORTED).reduce((s, p) => s + p.images.selected.length, 0),
    imagesUploaded: imported.reduce((s, p) => s + p.images.selected.length, 0),
    duplicateImages: {
      repeatedDrawsInPdfs: hashed.length - uniqueHashes.size,
      alreadyInDatabase: imageEntries.filter((e) => e.status === 'duplicate_existing').length,
    },
    imagesRejected: imageEntries.filter((e) => e.status === 'rejected').length,
    imagesRejectedByReason: countBy(imageEntries.filter((e) => e.status === 'rejected'), (e) => e.reason),
    imagesMappingUncertain: imageEntries.filter((e) => e.status === 'uncertain').length,
    imagesOmittedForSize: plans.reduce((s, p) => s + (p.images?.omitted.length || 0), 0),
    largestEstimatedDocBytes: Math.max(0, ...plans.map((p) => p.estimatedDocBytes || 0)),
    productDocBudgetBytes: MAX_PRODUCT_DOC_BYTES,
  };
};

export const writeReports = async ({ reportDir, run, inventory, extractions, summary, plans, imageEntries, errors }) => {
  await fs.mkdir(reportDir, { recursive: true });
  const rows = plans.map(productRow);

  const report = {
    run,
    summary,
    pdfs: inventory.map((pdf) => {
      const extraction = extractions.find((e) => e.sourcePdf === pdf.file);
      return { ...pdf, pages: extraction?.pages || null };
    }),
    products: rows,
  };

  const mapping = imageEntries.map(({ bbox, ...entry }) => ({ ...entry, imagePath: rel(entry.imagePath), bbox }));

  await Promise.all([
    fs.writeFile(path.join(reportDir, 'product-import-report.json'), JSON.stringify(report, null, 2)),
    fs.writeFile(
      path.join(reportDir, 'product-import-report.csv'),
      [CSV_COLUMNS.join(','), ...rows.map((row) => CSV_COLUMNS.map((c) => csvCell(row[c])).join(','))].join('\n')
    ),
    fs.writeFile(path.join(reportDir, 'image-mapping.json'), JSON.stringify(mapping, null, 2)),
    fs.writeFile(path.join(reportDir, 'import-review.json'), JSON.stringify(reviewEntries(plans, imageEntries), null, 2)),
    fs.writeFile(
      path.join(reportDir, 'import-errors.log'),
      errors.length ? `${errors.map((e) => `${e.at} [${e.scope}] ${e.message}`).join('\n')}\n` : ''
    ),
  ]);
};
