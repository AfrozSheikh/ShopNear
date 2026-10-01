/**
 * Extraction pass: one PDF at a time, pages in batches. Only compact product
 * candidates and image metadata are kept; page text is discarded after each page.
 */
import path from 'path';
import { openPdf, readPage } from './pdfReader.js';
import { associateImage, detectProducts } from './productDetector.js';
import { geometricRejection } from './imageProcessor.js';
import { IMAGE_FILTERS } from './config.js';

const excerpt = (text, max = 80) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

export const extractPdf = async ({ filePath, pageCount, fileConfig, imageStore, batchSize, maxPages, log }) => {
  const sourcePdf = path.basename(filePath);
  const skipPages = new Set(fileConfig?.skipPages || []);
  const lastPage = maxPages ? Math.min(pageCount, maxPages) : pageCount;

  const result = {
    sourcePdf,
    candidates: [],
    tablePatches: [],
    imageEntries: [],
    pages: { processed: 0, withProducts: 0, withoutText: [], withoutProducts: [], skippedByManifest: [] },
  };

  let carriedHeading = null;
  const doc = await openPdf(filePath);
  try {
    for (let start = 1; start <= lastPage; start += batchSize) {
      const end = Math.min(start + batchSize - 1, lastPage);
      log(`  ${sourcePdf}: pages ${start}-${end} of ${pageCount}`);

      for (let pageNumber = start; pageNumber <= end; pageNumber += 1) {
        if (skipPages.has(pageNumber)) {
          result.pages.skippedByManifest.push(pageNumber);
          continue;
        }
        const page = await readPage(doc, pageNumber);
        result.pages.processed += 1;

        if (!page.lines.length) result.pages.withoutText.push(pageNumber);

        const detection = detectProducts(page, { sourcePdf, carriedHeading });
        carriedHeading = detection.carriedHeading ?? carriedHeading;
        result.tablePatches.push(...detection.tablePatches);

        if (detection.candidates.length) result.pages.withProducts += 1;
        else if (page.lines.length && !detection.tablePatches.length) {
          result.pages.withoutProducts.push({ page: pageNumber, firstText: excerpt(detection.headings[0] || page.lines[0].text) });
        }

        for (const image of page.images) {
          const entry = {
            sourcePdf,
            pageNumber,
            productName: null,
            modelNumber: null,
            imagePath: null,
            imageHash: null,
            status: 'rejected',
            reason: null,
            bbox: Object.fromEntries(Object.entries(image.bbox).map(([k, v]) => [k, Math.round(v)])),
            pixelWidth: image.width,
            pixelHeight: image.height,
          };
          result.imageEntries.push(entry);

          entry.reason = geometricRejection(image, page);
          if (entry.reason) continue;
          if (!detection.candidates.length) {
            entry.reason = 'no_product_on_page';
            continue;
          }

          const processed = await imageStore.process(image);
          if (processed.rejected) {
            entry.reason = processed.rejected;
            continue;
          }
          entry.imageHash = processed.hash;
          entry.imagePath = processed.galleryPath;

          const owner = associateImage(image.bbox, detection.candidates);
          if (owner.uncertain) {
            entry.status = 'uncertain';
            entry.reason = 'IMAGE_MAPPING_UNCERTAIN';
            entry.nearestProducts = owner.nearest.map((i) => ({
              productName: detection.candidates[i].productName,
              modelNumber: detection.candidates[i].modelNumber || detection.candidates[i].productCode,
            }));
            continue;
          }
          if (owner.index === null) {
            entry.reason = 'no_product_text_region';
            continue;
          }

          const candidate = detection.candidates[owner.index];
          const area = (image.bbox.x1 - image.bbox.x0) * (image.bbox.y1 - image.bbox.y0);
          if (!candidate.images.some((img) => img.hash === processed.hash)) {
            candidate.images.push({ ...processed, area, sourcePdf, pageNumber, entry });
          }
          entry.status = 'attached';
          entry.reason = null;
          entry.productName = candidate.productName;
          entry.modelNumber = candidate.modelNumber || candidate.productCode;
        }

        // image pixel buffers are released with `page` here
        result.candidates.push(...detection.candidates.map(({ region, ...rest }) => rest));
      }
    }
  } finally {
    await doc.destroy();
  }

  // An image repeated on many pages of the same catalogue is a logo/decoration.
  const pagesByHash = new Map();
  for (const entry of result.imageEntries) {
    if (!entry.imageHash) continue;
    if (!pagesByHash.has(entry.imageHash)) pagesByHash.set(entry.imageHash, new Set());
    pagesByHash.get(entry.imageHash).add(entry.pageNumber);
  }
  const repeated = new Set(
    [...pagesByHash].filter(([, pages]) => pages.size >= IMAGE_FILTERS.repeatedPageThreshold).map(([hash]) => hash)
  );
  if (repeated.size) {
    for (const entry of result.imageEntries) {
      if (repeated.has(entry.imageHash)) {
        Object.assign(entry, { status: 'rejected', reason: 'repeated_across_pages', productName: null, modelNumber: null });
      }
    }
    for (const candidate of result.candidates) {
      candidate.images = candidate.images.filter((img) => !repeated.has(img.hash));
    }
  }

  return result;
};
