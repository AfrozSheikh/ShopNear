import catchAsync from '../utils/catchAsync.js';
import AppError from '../utils/AppError.js';
import ProductService from '../services/productService.js';
import { sanitizeObject } from '../utils/validators.js';
import { uploadMultiple, processImage } from '../middleware/upload.js';

export const createProduct = catchAsync(async (req, res, next) => {
  uploadMultiple(req, res, async (err) => {
    if (err) {
      return next(new AppError(err.message, 400));
    }

    try {
      const productData = sanitizeObject(req.body);
      const { shopId } = req.params;

      // Process images if uploaded
      let processedImages = [];
      if (req.files && req.files.length > 0) {
        for (const file of req.files) {
          const processed = await processImage(file, {
            width: 500,
            height: 500,
            format: 'jpeg',
            quality: 80,
          });
          processedImages.push(processed);
        }
      }

      const product = await ProductService.createProduct(
        shopId,
        req.user.id,
        productData,
        processedImages
      );

      res.status(201).json({
        status: 'success',
        message: 'Product created successfully',
        data: { product },
      });
    } catch (error) {
      next(error);
    }
  });
});

export const getShopProducts = catchAsync(async (req, res, next) => {
  const { shopId } = req.params;
  const result = await ProductService.getProductsByShop(shopId, req.query);

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const getProduct = catchAsync(async (req, res, next) => {
  const product = await ProductService.getProductById(req.params.id, true);

  res.status(200).json({
    status: 'success',
    data: { product },
  });
});

export const updateProduct = catchAsync(async (req, res, next) => {
  uploadMultiple(req, res, async (err) => {
    if (err) {
      return next(new AppError(err.message, 400));
    }

    try {
      const updateData = sanitizeObject(req.body);
      
      // Process new images if uploaded
      let processedImages = [];
      if (req.files && req.files.length > 0) {
        for (const file of req.files) {
          const processed = await processImage(file, {
            width: 500,
            height: 500,
            format: 'jpeg',
            quality: 80,
          });
          processedImages.push(processed);
        }
      }

      const product = await ProductService.updateProduct(
        req.params.id,
        req.user.id,
        updateData,
        processedImages
      );

      res.status(200).json({
        status: 'success',
        message: 'Product updated successfully',
        data: { product },
      });
    } catch (error) {
      next(error);
    }
  });
});

export const deleteProduct = catchAsync(async (req, res, next) => {
  await ProductService.deleteProduct(req.params.id, req.user.id);

  res.status(200).json({
    status: 'success',
    message: 'Product deleted successfully',
  });
});

export const bulkUpsertProducts = catchAsync(async (req, res, next) => {
  const { shopId } = req.params;
  const { products } = req.body;

  if (!products || !Array.isArray(products)) {
    return next(new AppError('Please provide an array of products', 400));
  }

  const results = await ProductService.bulkUpsertProducts(
    shopId,
    req.user.id,
    products
  );

  res.status(200).json({
    status: 'success',
    message: 'Bulk operation completed',
    data: results,
  });
});

export const searchProducts = catchAsync(async (req, res, next) => {
  const { q, lat, lng, radius = 10 } = req.query;

  // q is optional for discovery near a location

  if (!lat || !lng) {
    return next(new AppError('Please provide latitude and longitude', 400));
  }

  const result = await ProductService.searchProducts(
    q,
    parseFloat(lat),
    parseFloat(lng),
    parseFloat(radius),
    req.query
  );

  res.status(200).json({
    status: 'success',
    data: result,
  });
});