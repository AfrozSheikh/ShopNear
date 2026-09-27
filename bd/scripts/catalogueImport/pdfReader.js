/**
 * PDF access via pdfjs-dist. Reads straight from the filesystem and hands back one
 * page at a time; nothing about a page is retained after the caller is done with it.
 */
import fs from 'fs/promises';
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';

const INSPECT_SAMPLE_PAGES = 10;

export const openPdf = async (filePath) => {
  const data = new Uint8Array(await fs.readFile(filePath));
  return getDocument({
    data,
    verbosity: 0,
    isEvalSupported: false,
    isOffscreenCanvasSupported: false, // force raw pixel data instead of ImageBitmap
    disableFontFace: true,
    useSystemFonts: false,
  }).promise;
};

const multiply = (a, b) => [
  a[0] * b[0] + a[2] * b[1],
  a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3],
  a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4],
  a[1] * b[4] + a[3] * b[5] + a[5],
];

/** Groups positioned text items into lines, and each line into cells split at wide gaps. */
const buildLines = (items, viewport) => {
  const fragments = [];
  for (const item of items) {
    const text = item.str?.replace(/\s+/g, ' ');
    if (!text || !text.trim()) continue;
    const [x, y] = viewport.convertToViewportPoint(item.transform[4], item.transform[5]);
    const fontSize = Math.hypot(item.transform[2], item.transform[3]) || item.height || 10;
    fragments.push({ text, x0: x, x1: x + (item.width || 0), baseline: y, fontSize });
  }

  fragments.sort((a, b) => a.baseline - b.baseline || a.x0 - b.x0);

  const lines = [];
  for (const fragment of fragments) {
    const line = lines.find(
      (candidate) => Math.abs(candidate.baseline - fragment.baseline) <= Math.max(candidate.fontSize, fragment.fontSize) * 0.4
    );
    if (line) {
      line.fragments.push(fragment);
      line.fontSize = Math.max(line.fontSize, fragment.fontSize);
    } else {
      lines.push({ baseline: fragment.baseline, fontSize: fragment.fontSize, fragments: [fragment] });
    }
  }

  return lines
    .map((line) => {
      line.fragments.sort((a, b) => a.x0 - b.x0);
      const cells = [];
      for (const fragment of line.fragments) {
        const last = cells[cells.length - 1];
        const gap = last ? fragment.x0 - last.x1 : Infinity;
        if (last && gap < Math.max(line.fontSize * 1.2, 6)) {
          last.text += (gap > line.fontSize * 0.15 && !last.text.endsWith(' ') ? ' ' : '') + fragment.text;
          last.x1 = Math.max(last.x1, fragment.x1);
        } else {
          cells.push({ text: fragment.text, x0: fragment.x0, x1: fragment.x1 });
        }
      }
      for (const cell of cells) cell.text = cell.text.trim();
      const kept = cells.filter((cell) => cell.text);
      return {
        top: line.baseline - line.fontSize,
        bottom: line.baseline,
        x0: Math.min(...kept.map((c) => c.x0)),
        x1: Math.max(...kept.map((c) => c.x1)),
        fontSize: line.fontSize,
        cells: kept,
        text: kept.map((c) => c.text).join(' '),
      };
    })
    .filter((line) => line.cells.length)
    .sort((a, b) => a.top - b.top || a.x0 - b.x0);
};

const getImageObject = async (page, name) => {
  const store = name.startsWith('g_') ? page.commonObjs : page.objs;
  if (store.has(name)) return store.get(name);
  return new Promise((resolve) => store.get(name, resolve));
};

/** Walks the operator list tracking the transform matrix to locate every drawn image. */
const collectImages = async (page, viewport, { withPixels }) => {
  const opList = await page.getOperatorList();
  const images = [];
  let ctm = [1, 0, 0, 1, 0, 0];
  const stack = [];

  for (let i = 0; i < opList.fnArray.length; i += 1) {
    const fn = opList.fnArray[i];
    const args = opList.argsArray[i];

    if (fn === OPS.save) stack.push(ctm);
    else if (fn === OPS.restore) ctm = stack.pop() || [1, 0, 0, 1, 0, 0];
    else if (fn === OPS.transform) ctm = multiply(ctm, args);
    else if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject) {
      const corners = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) =>
        viewport.convertToViewportPoint(ctm[0] * u + ctm[2] * v + ctm[4], ctm[1] * u + ctm[3] * v + ctm[5])
      );
      const xs = corners.map((c) => c[0]);
      const ys = corners.map((c) => c[1]);
      const bbox = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };

      let object = null;
      if (withPixels) {
        object = fn === OPS.paintInlineImageXObject ? args[0] : await getImageObject(page, args[0]);
      }
      images.push({
        bbox,
        width: object?.width ?? args[1] ?? null,
        height: object?.height ?? args[2] ?? null,
        kind: object?.kind ?? null,
        data: object?.data ?? null,
        hasBitmapOnly: Boolean(object?.bitmap && !object?.data),
      });
    }
  }

  return images;
};

export const readPage = async (doc, pageNumber, { withPixels = true } = {}) => {
  const page = await doc.getPage(pageNumber);
  try {
    const viewport = page.getViewport({ scale: 1 });
    const text = await page.getTextContent();
    const lines = buildLines(text.items, viewport);
    const images = await collectImages(page, viewport, { withPixels });
    return { pageNumber, width: viewport.width, height: viewport.height, lines, images };
  } finally {
    page.cleanup();
  }
};

/** Cheap per-file inventory: size, pages, and whether text/images exist on a page sample. */
export const inspectPdf = async (filePath) => {
  const stat = await fs.stat(filePath);
  const result = {
    sizeBytes: stat.size,
    pageCount: null,
    sampledPages: [],
    textExtractable: false,
    hasEmbeddedImages: false,
    processable: false,
    problem: null,
  };

  let doc;
  try {
    doc = await openPdf(filePath);
    result.pageCount = doc.numPages;

    const step = Math.max(1, Math.floor(doc.numPages / INSPECT_SAMPLE_PAGES));
    for (let n = 1; n <= doc.numPages && result.sampledPages.length < INSPECT_SAMPLE_PAGES; n += step) {
      const page = await readPage(doc, n, { withPixels: false });
      const chars = page.lines.reduce((sum, line) => sum + line.text.length, 0);
      result.sampledPages.push({ page: n, textChars: chars, images: page.images.length });
      if (chars >= 20) result.textExtractable = true;
      if (page.images.length) result.hasEmbeddedImages = true;
    }

    result.processable = result.textExtractable;
    if (!result.textExtractable) {
      result.problem = 'No extractable text on sampled pages (scanned PDF?) — OCR is not supported';
    }
  } catch (error) {
    result.problem = error.name === 'PasswordException' ? 'PDF is password protected' : `Cannot open PDF: ${error.message}`;
  } finally {
    await doc?.destroy();
  }

  return result;
};
