import crypto from 'crypto';
import mongoose from 'mongoose';
import sharp from 'sharp';
import logger from '../utils/logger.js';

// Uploaded images are stored inline in their documents as base64 data URIs.
// Sending them that way made every list response carry megabytes of text (the
// home page's shop search alone was ~400 KB) and left the browser unable to
// cache, lazy-load or resize a single image. This service gives each inline
// image a stable, content-addressed URL instead:
//
//   /media/<sha256-prefix>.<ext>[?w=<width>]
//
// The bytes are copied once into `media_blobs` (binary, not base64) the first
// time a response carries them, so nothing about how documents are stored has
// to change and no migration is needed. Blobs are immutable and never deleted:
// a URL handed out once keeps working, including after it is saved back into a
// document by an edit form.

const BLOBS = 'media_blobs';
const VARIANTS = 'media_variants';

export const MEDIA_PATH = '/media';
export const MEDIA_WIDTHS = [160, 320, 480, 640, 800, 1200];

const DATA_URI = /^data:(image\/[a-z0-9.+-]+);base64,/i;
// Tiny inline images (icons, placeholders) are cheaper left inline.
const MIN_INLINE_LENGTH = 2048;

const EXT_BY_MIME = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'image/svg+xml': 'svg',
};
const MIME_BY_EXT = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
  svg: 'image/svg+xml',
};

export const MEDIA_FILE_PATTERN = /^([a-f0-9]{32})\.(jpg|png|webp|gif|avif|svg)$/;

// Hashes already confirmed to be in media_blobs, so a busy list endpoint does
// not re-check the same images on every request.
const KNOWN_LIMIT = 20000;
const known = new Set();
const remember = (hash) => {
  if (known.size >= KNOWN_LIMIT) known.clear();
  known.add(hash);
};

// Small in-process cache for the bytes of hot images and variants.
const CACHE_BYTES_LIMIT = 64 * 1024 * 1024;
const cache = new Map();
let cacheBytes = 0;
const cacheGet = (key) => {
  const hit = cache.get(key);
  if (!hit) return null;
  cache.delete(key);
  cache.set(key, hit); // most recently used last
  return hit;
};
const cacheSet = (key, value) => {
  if (value.data.length > CACHE_BYTES_LIMIT / 8) return;
  cache.set(key, value);
  cacheBytes += value.data.length;
  for (const [oldKey, old] of cache) {
    if (cacheBytes <= CACHE_BYTES_LIMIT) break;
    cache.delete(oldKey);
    cacheBytes -= old.data.length;
  }
};

const collection = (name) => mongoose.connection.db.collection(name);

/**
 * If `value` is a large inline base64 image, return its media URL and record it
 * in `found` for persisting; otherwise return null.
 */
export const toMediaUrl = (value, found) => {
  if (typeof value !== 'string' || value.length < MIN_INLINE_LENGTH) return null;
  const match = DATA_URI.exec(value);
  if (!match) return null;

  const mime = match[1].toLowerCase();
  const ext = EXT_BY_MIME[mime];
  if (!ext) return null;

  const hash = crypto.createHash('sha256').update(value).digest('hex').slice(0, 32);
  if (!known.has(hash) && !found.has(hash)) {
    found.set(hash, { mime: MIME_BY_EXT[ext], base64: value.slice(match[0].length) });
  }
  return `${MEDIA_PATH}/${hash}.${ext}`;
};

/** Make sure every image in `found` exists in media_blobs. */
export const persistMedia = async (found) => {
  if (!found.size) return;
  const hashes = [...found.keys()];
  const existing = await collection(BLOBS)
    .find({ _id: { $in: hashes } }, { projection: { _id: 1 } })
    .toArray();
  const have = new Set(existing.map((doc) => doc._id));

  const inserts = hashes
    .filter((hash) => !have.has(hash))
    .map((hash) => {
      const { mime, base64 } = found.get(hash);
      const data = Buffer.from(base64, 'base64');
      return {
        updateOne: {
          filter: { _id: hash },
          update: { $setOnInsert: { _id: hash, mime, data, size: data.length, createdAt: new Date() } },
          upsert: true,
        },
      };
    });

  if (inserts.length) {
    await collection(BLOBS).bulkWrite(inserts, { ordered: false });
  }
  hashes.forEach(remember);
};

const resizable = (mime) => !['image/svg+xml', 'image/gif'].includes(mime);

/**
 * Bytes for a media file, optionally resized to one of MEDIA_WIDTHS (as WebP).
 * Returns null when the file is unknown.
 */
export const getMedia = async (hash, width) => {
  const blobKey = hash;
  let blob = cacheGet(blobKey);

  if (!blob) {
    const doc = await collection(BLOBS).findOne({ _id: hash });
    if (!doc) return null;
    blob = { mime: doc.mime, data: Buffer.from(doc.data.buffer ?? doc.data) };
    cacheSet(blobKey, blob);
  }

  if (!width || !resizable(blob.mime)) return blob;

  const variantKey = `${hash}_w${width}`;
  const cached = cacheGet(variantKey);
  if (cached) return cached;

  const stored = await collection(VARIANTS).findOne({ _id: variantKey });
  if (stored) {
    const variant = { mime: stored.mime, data: Buffer.from(stored.data.buffer ?? stored.data) };
    cacheSet(variantKey, variant);
    return variant;
  }

  try {
    const data = await sharp(blob.data, { failOn: 'none' })
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 72 })
      .toBuffer();
    // A "smaller" variant that came out bigger than the original is pointless.
    const variant = data.length < blob.data.length ? { mime: 'image/webp', data } : blob;
    if (variant !== blob) {
      await collection(VARIANTS).updateOne(
        { _id: variantKey },
        { $setOnInsert: { _id: variantKey, mime: variant.mime, data: variant.data, createdAt: new Date() } },
        { upsert: true }
      );
    }
    cacheSet(variantKey, variant);
    return variant;
  } catch (error) {
    logger.warn(`[media] Could not resize ${hash} to ${width}px: ${error.message}`);
    return blob;
  }
};
