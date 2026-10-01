import catchAsync from '../utils/catchAsync.js';
import AppError from '../utils/AppError.js';
import { getMedia, MEDIA_FILE_PATTERN, MEDIA_WIDTHS } from '../services/mediaService.js';

// Closest allowed width at or above the request, so arbitrary ?w= values cannot
// be used to fill storage with variants.
const pickWidth = (raw) => {
  const requested = parseInt(raw, 10);
  if (!Number.isFinite(requested) || requested <= 0) return null;
  return MEDIA_WIDTHS.find((w) => w >= requested) || MEDIA_WIDTHS[MEDIA_WIDTHS.length - 1];
};

/**
 * GET /media/:file[?w=480]
 * Serves an image by content hash. The URL changes whenever the bytes do, so
 * responses can be cached for a year without ever going stale.
 */
export const getMediaFile = catchAsync(async (req, res, next) => {
  const match = MEDIA_FILE_PATTERN.exec(req.params.file || '');
  if (!match) return next(new AppError('Not found', 404));

  const [, hash] = match;
  const width = pickWidth(req.query.w);
  const etag = `"${hash}${width ? `-w${width}` : ''}"`;

  res.set('Cache-Control', 'public, max-age=31536000, immutable');
  res.set('ETag', etag);
  if (req.get('If-None-Match') === etag) return res.status(304).end();

  const media = await getMedia(hash, width);
  if (!media) return next(new AppError('Not found', 404));

  res.set('Content-Type', media.mime);
  res.set('Content-Length', String(media.data.length));
  if (media.mime === 'image/svg+xml') {
    // An SVG opened directly must not be able to run script on this origin.
    res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
  }
  return res.end(media.data);
});
