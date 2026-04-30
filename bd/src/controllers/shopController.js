import catchAsync from '../utils/catchAsync.js';
import AppError from '../utils/AppError.js';
import ShopService from '../services/shopService.js';
import Shop from '../models/Shop.js';
import { sanitizeObject } from '../utils/validators.js';
import { SHOP_STATUS } from '../config/constants.js';
import { processImage, imageToBase64 } from '../middleware/upload.js';

export const createShop = catchAsync(async (req, res, next) => {

    try {
      const shopData = sanitizeObject(req.body);
      
      // Process shop images if uploaded
      let processedImages = [];
      const imageFiles = req.files?.images || [];
      if (imageFiles.length > 0) {
        for (const file of imageFiles) {
          const processed = await processImage(file, {
            width: 800,
            height: 600,
            format: 'jpeg',
            quality: 80,
          });
          processedImages.push(processed);
        }
        shopData.images = processedImages.map((img, index) => ({
          url: imageToBase64(img.buffer, img.mimetype),
          contentType: img.mimetype,
          isPrimary: index === 0,
        }));
      }

      // Process government ID (mandatory)
      const govIdFiles = req.files?.governmentId || [];
      if (govIdFiles.length > 0) {
        const govFile = govIdFiles[0];
        if (govFile.mimetype === 'application/pdf') {
          // Store PDF as base64
          shopData.governmentId = {
            url: `data:application/pdf;base64,${govFile.buffer.toString('base64')}`,
            contentType: 'application/pdf',
            fileName: govFile.originalname,
          };
        } else {
          // Process image
          const processed = await processImage(govFile, {
            width: 1200,
            height: 1200,
            format: 'jpeg',
            quality: 90,
          });
          shopData.governmentId = {
            url: imageToBase64(processed.buffer, processed.mimetype),
            contentType: processed.mimetype,
            fileName: govFile.originalname,
          };
        }
      } else {
        return next(new AppError('Government ID document is required', 400));
      }

      const shop = await ShopService.createShop(req.user.id, shopData);

      res.status(201).json({
        status: 'success',
        message: 'Shop created successfully. Pending admin approval.',
        data: { shop },
      });
    } catch (error) {
      next(error);
    }
});

export const getMyShops = catchAsync(async (req, res, next) => {
  const result = await ShopService.getShopsByOwner(req.user.id, req.query);

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const getShop = catchAsync(async (req, res, next) => {
  const shop = await ShopService.getShopById(req.params.id, true);

  res.status(200).json({
    status: 'success',
    data: { shop },
  });
});

export const updateShop = catchAsync(async (req, res, next) => {

    try {
      const updateData = sanitizeObject(req.body);
      
      // Process new images if uploaded
      const imageFiles = req.files?.images || [];
      if (imageFiles.length > 0) {
        const processedImages = [];
        for (const file of imageFiles) {
          const processed = await processImage(file, {
            width: 800,
            height: 600,
            format: 'jpeg',
            quality: 80,
          });
          processedImages.push(processed);
        }
        updateData.images = processedImages.map((img, index) => ({
          url: imageToBase64(img.buffer, img.mimetype),
          contentType: img.mimetype,
          isPrimary: index === 0,
        }));
      }

      // Process government ID if uploaded
      const govIdFiles = req.files?.governmentId || [];
      if (govIdFiles.length > 0) {
        const govFile = govIdFiles[0];
        if (govFile.mimetype === 'application/pdf') {
          updateData.governmentId = {
            url: `data:application/pdf;base64,${govFile.buffer.toString('base64')}`,
            contentType: 'application/pdf',
            fileName: govFile.originalname,
          };
        } else {
          const processed = await processImage(govFile, {
            width: 1200,
            height: 1200,
            format: 'jpeg',
            quality: 90,
          });
          updateData.governmentId = {
            url: imageToBase64(processed.buffer, processed.mimetype),
            contentType: processed.mimetype,
            fileName: govFile.originalname,
          };
        }
      }

      const shop = await ShopService.updateShop(
        req.params.id,
        req.user.id,
        updateData,
        req.user.role === 'admin'
      );

      res.status(200).json({
        status: 'success',
        message: 'Shop updated successfully',
        data: { shop },
      });
    } catch (error) {
      next(error);
    }
});

export const deleteShop = catchAsync(async (req, res, next) => {
  await ShopService.deleteShop(
    req.params.id,
    req.user.id,
    req.user.role === 'admin'
  );

  res.status(200).json({
    status: 'success',
    message: 'Shop deleted successfully',
  });
});

export const searchNearbyShops = catchAsync(async (req, res, next) => {
  const { lat, lng, radius = 10 } = req.query;

  if (!lat || !lng) {
    return next(new AppError('Please provide latitude and longitude', 400));
  }

  const result = await ShopService.searchNearbyShops(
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

export const getShopStatistics = catchAsync(async (req, res, next) => {
  const statistics = await ShopService.getShopStatistics(req.params.id);

  res.status(200).json({
    status: 'success',
    data: { statistics },
  });
});

export const getShopPendingSummary = catchAsync(async (req, res, next) => {
  const summary = await ShopService.getShopPendingSummary(req.params.id);

  res.status(200).json({
    status: 'success',
    data: { summary },
  });
});

export const verifyShop = catchAsync(async (req, res, next) => {
  const { status, reason } = req.body;

  if (!status || ![SHOP_STATUS.APPROVED, SHOP_STATUS.REJECTED].includes(status)) {
    return next(new AppError('Please provide valid status (approved/rejected)', 400));
  }

  const shop = await ShopService.verifyShop(req.params.id, req.user.id, status, reason);

  res.status(200).json({
    status: 'success',
    message: `Shop ${status} successfully`,
    data: { shop },
  });
});

export const getPendingShops = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (page - 1) * limit;

  const shops = await Shop.find({ status: SHOP_STATUS.PENDING })
    .populate('owner', 'fullName email phone')
    .sort({ createdAt: 1 })
    .skip(skip)
    .limit(parseInt(limit))
    .lean();

  const total = await Shop.countDocuments({ status: SHOP_STATUS.PENDING });

  res.status(200).json({
    status: 'success',
    data: {
      shops,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
});
