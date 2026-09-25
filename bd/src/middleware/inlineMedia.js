import { persistMedia, toMediaUrl } from '../services/mediaService.js';
import logger from '../utils/logger.js';

// Identity documents stay inline: they are only ever sent to the shop owner and
// admins, and must never be given a shareable URL.
const PRIVATE_KEYS = new Set(['governmentId']);

/**
 * Replaces large inline base64 images in JSON responses with /media URLs (see
 * mediaService). Responses without inline images are sent exactly as before.
 */
const inlineMedia = (req, res, next) => {
  const originalJson = res.json.bind(res);

  res.json = (body) => {
    const found = new Map();
    const privateHolders = new WeakSet();
    let replaced = false;

    let json;
    try {
      json = JSON.stringify(body, function replacer(key, value) {
        if (privateHolders.has(this) || PRIVATE_KEYS.has(key)) {
          if (value && typeof value === 'object') privateHolders.add(value);
          return value;
        }
        const url = toMediaUrl(value, found);
        if (url) {
          replaced = true;
          return url;
        }
        return value;
      });
    } catch (error) {
      logger.error(`[media] Could not rewrite response for ${req.originalUrl}: ${error.message}`);
      return originalJson(body);
    }

    if (!replaced) return originalJson(body);

    const send = () => {
      if (!res.get('Content-Type')) res.set('Content-Type', 'application/json; charset=utf-8');
      return res.send(json);
    };

    persistMedia(found)
      .then(send)
      .catch((error) => {
        // Never fail a request over this: fall back to the inline images.
        logger.error(`[media] Could not store images for ${req.originalUrl}: ${error.message}`);
        originalJson(body);
      });

    return res;
  };

  next();
};

export default inlineMedia;
