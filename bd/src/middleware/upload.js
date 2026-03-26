import multer from 'multer';
import sharp from 'sharp';
import AppError from '../utils/AppError.js';

// Configure storage
const storage = multer.memoryStorage();

// File filter - accepts images and PDFs
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image') || file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new AppError('Please upload only images or PDF files.', 400), false);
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

// Process and optimize image
export const processImage = async (file, options = {}) => {
  try {
    const {
      width = 800,
      height = 800,
      fit = 'inside',
      format = 'jpeg',
      quality = 80,
    } = options;

    if (!file || !file.buffer) {
      throw new AppError('No image file provided', 400);
    }

    let pipeline = sharp(file.buffer);

    // Get metadata
    const metadata = await pipeline.metadata();

    // Resize if dimensions specified and image is larger
    if ((width || height) && (metadata.width > width || metadata.height > height)) {
      pipeline = pipeline.resize(width, height, {
        fit,
        withoutEnlargement: true,
      });
    }

    // Convert to specified format
    if (format === 'jpeg' || format === 'jpg') {
      pipeline = pipeline.jpeg({ 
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
    }

    const processedBuffer = await pipeline.toBuffer();

    return {
      buffer: processedBuffer,
      size: processedBuffer.length,
      mimetype: `image/${format}`,
      width: metadata.width,
      height: metadata.height,
    };
  } catch (error) {
    console.error('Image processing error:', error);
    throw new AppError(`Failed to process image: ${error.message}`, 500);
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

// Validate image dimensions
export const validateImageDimensions = async (buffer, options = {}) => {
  try {
    const {
      minWidth = 100,
      minHeight = 100,
      maxWidth = 5000,
      maxHeight = 5000,
    } = options;

    const image = sharp(buffer);
    const metadata = await image.metadata();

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

    // Generate thumbnail
    if (thumbnail) {
      const thumbnailBuffer = await sharp(file.buffer)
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
      const mediumBuffer = await sharp(file.buffer)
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
      const largeBuffer = await sharp(file.buffer)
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