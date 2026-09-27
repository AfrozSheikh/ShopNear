/**
 * Converts images drawn on a PDF page into the same JPEG renditions the admin
 * catalog upload produces (via the app's processImage()), filters out non-product
 * graphics, hashes them and stores them on disk so no image bytes stay in memory.
 */
import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import { processImage } from '../../src/middleware/upload.js';
import { IMAGE_FILTERS, IMAGE_SETTINGS } from './config.js';

// pdfjs ImageKind
const GRAYSCALE_1BPP = 1;
const RGB_24BPP = 2;
const RGBA_32BPP = 3;

/** Rejections decidable from position/size alone (no pixel work). */
export const geometricRejection = (image, page) => {
  const { bbox } = image;
  const renderedW = bbox.x1 - bbox.x0;
  const renderedH = bbox.y1 - bbox.y0;
  if (renderedW <= 0 || renderedH <= 0) return 'not_visible';
  if ((renderedW * renderedH) / (page.width * page.height) >= IMAGE_FILTERS.fullPageAreaRatio) {
    return 'full_page_background_or_scan';
  }
  if (renderedW < IMAGE_FILTERS.minRenderedPt || renderedH < IMAGE_FILTERS.minRenderedPt) return 'too_small_on_page';
  if (image.width && image.height && (image.width < IMAGE_FILTERS.minPixels || image.height < IMAGE_FILTERS.minPixels)) {
    return 'too_few_pixels';
  }
  const aspect = Math.max(renderedW / renderedH, renderedH / renderedW);
  if (aspect > IMAGE_FILTERS.maxAspectRatio) return 'banner_or_logo_aspect_ratio';
  if (image.hasBitmapOnly || !image.data) return 'unsupported_image_encoding';
  return null;
};

const toSharpInput = (image) => {
  const { width, height, kind, data } = image;
  if (kind === RGB_24BPP) return sharp(Buffer.from(data.buffer, data.byteOffset, data.byteLength), { raw: { width, height, channels: 3 } });
  if (kind === RGBA_32BPP) return sharp(Buffer.from(data.buffer, data.byteOffset, data.byteLength), { raw: { width, height, channels: 4 } });
  if (kind === GRAYSCALE_1BPP) {
    const rowBytes = Math.ceil(width / 8);
    const gray = Buffer.alloc(width * height);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const bit = (data[y * rowBytes + (x >> 3)] >> (7 - (x & 7))) & 1;
        gray[y * width + x] = bit ? 255 : 0;
      }
    }
    return sharp(gray, { raw: { width, height, channels: 1 } });
  }
  return null;
};

export class ImageStore {
  constructor(dir) {
    this.dir = dir;
    this.byRawHash = new Map(); // raw pixel hash → processed result (repeats across pages)
  }

  async init() {
    await fs.rm(this.dir, { recursive: true, force: true });
    await fs.mkdir(this.dir, { recursive: true });
  }

  /** @returns {Promise<{rejected?: string, hash?, galleryPath?, primaryPath?, galleryBytes?, primaryBytes?}>} */
  async process(image) {
    const rawHash = crypto
      .createHash('sha1')
      .update(`${image.width}x${image.height}:${image.kind}:`)
      .update(image.data)
      .digest('hex');
    if (this.byRawHash.has(rawHash)) return this.byRawHash.get(rawHash);

    const result = await this.#processNew(image);
    this.byRawHash.set(rawHash, result);
    return result;
  }

  async #processNew(image) {
    const input = toSharpInput(image);
    if (!input) return { rejected: 'unsupported_pixel_format' };

    const png = await input.png().toBuffer();
    const stats = await sharp(png).stats();
    const colourChannels = stats.channels.slice(0, Math.min(3, stats.channels.length));
    if (Math.max(...colourChannels.map((c) => c.stdev)) < IMAGE_FILTERS.minChannelStdDev) {
      return { rejected: 'blank_or_uniform' };
    }

    const file = { buffer: png, mimetype: 'image/png', originalname: 'catalogue-image.png' };
    const gallery = await processImage(file, IMAGE_SETTINGS.gallery);
    const primary = await processImage(file, IMAGE_SETTINGS.primary);
    if (gallery.mimetype !== 'image/jpeg' || primary.mimetype !== 'image/jpeg') {
      return { rejected: 'image_processing_failed' };
    }

    const hash = crypto.createHash('sha256').update(gallery.buffer).digest('hex');
    const galleryPath = path.join(this.dir, `${hash}.jpg`);
    const primaryPath = path.join(this.dir, `${hash}.primary.jpg`);
    await fs.writeFile(galleryPath, gallery.buffer);
    await fs.writeFile(primaryPath, primary.buffer);

    return {
      hash,
      galleryPath,
      primaryPath,
      galleryBytes: gallery.buffer.length,
      primaryBytes: primary.buffer.length,
      pixelWidth: image.width,
      pixelHeight: image.height,
    };
  }
}

/** base64 data-URL length for a byte count (what MongoDB will actually store). */
export const dataUrlLength = (bytes) => 'data:image/jpeg;base64,'.length + Math.ceil(bytes / 3) * 4;

export const hashDataUrl = (url) => {
  const match = typeof url === 'string' && url.match(/^data:[^;]+;base64,(.+)$/);
  if (!match) return null;
  return crypto.createHash('sha256').update(Buffer.from(match[1], 'base64')).digest('hex');
};
