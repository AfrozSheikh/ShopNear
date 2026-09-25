import multer from 'multer';
import sharp from 'sharp';
import AppError from '../utils/AppError.js';

// Configure storage
const storage = multer.memoryStorage();

// File filter — accept all image formats (jpeg, png, webp, gif, bmp, tiff, svg, heic,
// heif, avif, ico, etc.) and PDFs. Some browsers/devices send odd mimetypes (e.g.
// "image/heic-sequence", "image/x-png"), so we accept the whole "image/*" family
// plus a small extension fallback for cases where mimetype is missing/wrong.
const IMAGE_EXTENSIONS = /\.(jpe?g|png|gif|webp|bmp|tiff?|svg|heic|heif|avif|ico|jfif|pjpeg|pjp|apng)$/i;
const fileFilter = (req, file, cb) => {
  const mime = (file.mimetype || '').toLowerCase();
  const isImageMime = mime.startsWith('image/');
  const isPdf = mime === 'application/pdf';
  const looksLikeImageByName = IMAGE_EXTENSIONS.test(file.originalname || '');
  if (isImageMime || isPdf || looksLikeImageByName) {
    cb(null, true);
  } else {
    cb(new AppError('Please upload an image or PDF file.', 400), false);
  }
};

// Multer upload middleware
export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
});

// Process and optimize image. Accepts every format sharp can read (JPEG, PNG, WEBP,
// GIF, AVIF, HEIC/HEIF if libvips is built with HEIF, TIFF, BMP, SVG). SVGs and
// animated GIFs are passed through unchanged so we don't break vector content or
// animations. Any format sharp can't decode is passed through as-is rather than
// rejected — keeps "all image formats" working even when transcoding fails.
export const processImage = async (file, options = {}) => {
  if (!file || !file.buffer) {
    throw new AppError('No image file provided', 400);
  }

  const {
    width = 1600,
    height = 1600,
    fit = 'inside',
    format = 'jpeg',
    quality = 80,
  } = options;

  const incomingMime = (file.mimetype || '').toLowerCase();

  // SVG: vector — never raster-transcode. Just return as-is.
  if (incomingMime === 'image/svg+xml' || /\.svg$/i.test(file.originalname || '')) {
    return {
      buffer: file.buffer,
      size: file.buffer.length,
      mimetype: 'image/svg+xml',
      width: null,
      height: null,
    };
  }

  try {
    let pipeline = sharp(file.buffer, { failOn: 'none', animated: true });
    const metadata = await pipeline.metadata();

    // Animated formats (GIF, animated WebP/AVIF) — preserve animation, just return
    // the original buffer rather than collapsing to a single JPEG frame.
    if (metadata.pages && metadata.pages > 1) {
      return {
        buffer: file.buffer,
        size: file.buffer.length,
        mimetype: incomingMime || `image/${metadata.format || 'gif'}`,
        width: metadata.width || null,
        height: metadata.height || null,
      };
    }

    if ((width || height) && metadata.width && metadata.height &&
        (metadata.width > width || metadata.height > height)) {
      pipeline = pipeline.resize(width, height, {
        fit,
        withoutEnlargement: true,
      });
    }

    if (format === 'jpeg' || format === 'jpg') {
      pipeline = pipeline.flatten({ background: '#ffffff' }).jpeg({
        quality,
        mozjpeg: true,
        progressive: true,
      });
    } else if (format === 'png') {
      pipeline = pipeline.png({
        quality,
        compressionLevel: 9,
        palette: true,
      });
    } else if (format === 'webp') {
      pipeline = pipeline.webp({
        quality,
        alphaQuality: quality,
      });
    } else if (format === 'avif') {
      pipeline = pipeline.avif({ quality });
    }

    const processedBuffer = await pipeline.toBuffer();

    return {
      buffer: processedBuffer,
      size: processedBuffer.length,
      mimetype: `image/${format}`,
      width: metadata.width || null,
      height: metadata.height || null,
    };
  } catch (error) {
    // Fall back to original bytes if sharp can't transcode (rare formats, exotic
    // encodings). Better to store the user's file than reject the upload outright.
    return {
      buffer: file.buffer,
      size: file.buffer.length,
      mimetype: incomingMime || 'application/octet-stream',
      width: null,
      height: null,
    };
  }
};

// Like processImage, but always returns a JPEG. Used where images are stored
// inline (base64) in a document, so SVG/animated/undecodable files can't be
// stored raw. Formats sharp can't read at all (e.g. HEIC without HEIF support)
// get a clear 400 instead of being saved in a form browsers can't display.
export const processImageAsJpeg = async (file, { width = 800, height = 800, quality = 80 } = {}) => {
  const processed = await processImage(file, { width, height, format: 'jpeg', quality });
  if (processed.mimetype === 'image/jpeg') return processed;
  try {
    const buffer = await sharp(file.buffer, { failOn: 'none', animated: false })
      .resize(width, height, { fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality, mozjpeg: true })
      .toBuffer();
    return { buffer, size: buffer.length, mimetype: 'image/jpeg', width: null, height: null };
  } catch {
    throw new AppError(
      `Unsupported image format for "${file.originalname}". Please upload JPG, PNG or WEBP.`,
      400
    );
  }
};

// Upload multiple images
export const uploadMultiple = upload.array('images', 5); // Max 5 images

// Upload shop images + government ID
export const uploadShopFields = upload.fields([
  { name: 'images', maxCount: 5 },
  { name: 'governmentId', maxCount: 1 },
]);

// Upload single image
export const uploadSingle = upload.single('image');

// Convert image to base64 for MongoDB storage
export const imageToBase64 = (buffer, mimetype) => {
  if (!buffer || !mimetype) {
    throw new AppError('Invalid image data', 400);
  }
  return `data:${mimetype};base64,${buffer.toString('base64')}`;
};

// Convert base64 to buffer
export const base64ToImage = (base64String) => {
  try {
    const matches = base64String.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
    
    if (!matches || matches.length !== 3) {
      throw new AppError('Invalid base64 string', 400);
    }

    return {
      mimetype: matches[1],
      buffer: Buffer.from(matches[2], 'base64'),
    };
  } catch (error) {
    throw new AppError('Failed to parse base64 image', 400);
  }
};

// Validate image dimensions. Defaults are intentionally loose — most user phones
// produce small or huge images, and we'd rather resize than reject.
export const validateImageDimensions = async (buffer, options = {}) => {
  try {
    const {
      minWidth = 50,
      minHeight = 50,
      maxWidth = 12000,
      maxHeight = 12000,
    } = options;

    const image = sharp(buffer, { failOn: 'none' });
    const metadata = await image.metadata();

    // If sharp can't determine dimensions (SVG, exotic formats), skip the check.
    if (!metadata.width || !metadata.height) {
      return metadata;
    }

    if (metadata.width < minWidth || metadata.height < minHeight) {
      throw new AppError(`Image dimensions too small. Minimum: ${minWidth}x${minHeight}`, 400);
    }

    if (metadata.width > maxWidth || metadata.height > maxHeight) {
      throw new AppError(`Image dimensions too large. Maximum: ${maxWidth}x${maxHeight}`, 400);
    }

    return metadata;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Failed to validate image dimensions', 400);
  }
};



// Generate image variants (thumbnail, medium, large)
export const generateImageVariants = async (file, options = {}) => {
  try {
    const variants = {};
    const {
      thumbnail = { width: 150, height: 150, fit: 'cover' },
      medium = { width: 400, height: 400, fit: 'inside' },
      large = { width: 800, height: 800, fit: 'inside' },
    } = options;

    const mime = (file.mimetype || '').toLowerCase();
    // Vector formats can't be variant-rasterized meaningfully — return source for
    // every requested variant so callers don't blow up on SVG uploads.
    if (mime === 'image/svg+xml' || /\.svg$/i.test(file.originalname || '')) {
      const passthrough = {
        buffer: file.buffer,
        width: null,
        height: null,
        size: file.buffer.length,
      };
      if (thumbnail) variants.thumbnail = passthrough;
      if (medium) variants.medium = passthrough;
      if (large) variants.large = passthrough;
      return variants;
    }

    // Generate thumbnail
    if (thumbnail) {
      const thumbnailBuffer = await sharp(file.buffer, { failOn: 'none' })
        .resize(thumbnail.width, thumbnail.height, { fit: thumbnail.fit })
        .jpeg({ quality: 70 })
        .toBuffer();
      
      variants.thumbnail = {
        buffer: thumbnailBuffer,
        width: thumbnail.width,
        height: thumbnail.height,
        size: thumbnailBuffer.length,
      };
    }

    // Generate medium
    if (medium) {
      const mediumBuffer = await sharp(file.buffer, { failOn: 'none' })
        .resize(medium.width, medium.height, { fit: medium.fit })
        .jpeg({ quality: 80 })
        .toBuffer();
      
      variants.medium = {
        buffer: mediumBuffer,
        width: medium.width,
        height: medium.height,
        size: mediumBuffer.length,
      };
    }

    // Generate large
    if (large) {
      const largeBuffer = await sharp(file.buffer, { failOn: 'none' })
        .resize(large.width, large.height, { fit: large.fit })
        .jpeg({ quality: 85 })
        .toBuffer();
      
      variants.large = {
        buffer: largeBuffer,
        width: large.width,
        height: large.height,
        size: largeBuffer.length,
      };
    }

    return variants;
  } catch (error) {
    console.error('Error generating image variants:', error);
    throw new AppError('Failed to generate image variants', 500);
  }
};

// Extract dominant colors from image
export const extractDominantColors = async (buffer, count = 5) => {
  try {
    const image = sharp(buffer);
    const { dominant } = await image.stats();
    
    // Get colors from histogram
    const colors = [];
    for (let i = 0; i < Math.min(count, dominant.length); i++) {
      if (dominant[i]) {
        colors.push({
          r: dominant[i].r,
          g: dominant[i].g,
          b: dominant[i].b,
          hex: `#${dominant[i].r.toString(16).padStart(2, '0')}${dominant[i].g.toString(16).padStart(2, '0')}${dominant[i].b.toString(16).padStart(2, '0')}`,
        });
      }
    }

    return colors;
  } catch (error) {
    console.error('Error extracting colors:', error);
    return [];
  }
};

export default {
  upload,
  uploadMultiple,
  uploadSingle,
  processImage,
  imageToBase64,
  base64ToImage,
  validateImageDimensions,
  generateImageVariants,
  extractDominantColors,
};