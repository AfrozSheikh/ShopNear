import sharp from 'sharp';
import catchAsync from '../utils/catchAsync.js';
import AppError from '../utils/AppError.js';
import ServiceService from '../services/serviceService.js';
import { processImage, imageToBase64 } from '../middleware/upload.js';
import { sanitizeObject } from '../utils/validators.js';
import Service from '../models/Service.js';
import Shop from '../models/Shop.js';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, SERVICE_STATUS } from '../config/constants.js';

// Services store images inline (base64) in the document, so every image is
// forced to a resized JPEG and the total is capped well under MongoDB's 16 MB
// document limit. processImage passes SVG/animated/undecodable files through
// untouched; those get one more attempt as a flat JPEG, else a clear 400.
const MAX_TOTAL_IMAGE_BASE64 = 12 * 1024 * 1024;

async function toServiceJpeg(file) {
  const processed = await processImage(file, { width: 800, height: 600, format: 'jpeg', quality: 80 });
  if (processed.mimetype === 'image/jpeg') return processed;
  try {
    const buffer = await sharp(file.buffer, { failOn: 'none', animated: false })
      .resize(800, 600, { fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 80, mozjpeg: true })
      .toBuffer();
    return { buffer, mimetype: 'image/jpeg' };
  } catch {
    throw new AppError(`Unsupported image format for "${file.originalname}". Please upload JPG, PNG or WEBP.`, 400);
  }
}

async function processUploadedImages(files) {
  const images = [];
  let totalSize = 0;
  for (const file of files) {
    const img = await toServiceJpeg(file);
    const url = imageToBase64(img.buffer, img.mimetype);
    totalSize += url.length;
    if (totalSize > MAX_TOTAL_IMAGE_BASE64) {
      throw new AppError('Images are too large in total. Please upload fewer or smaller photos.', 400);
    }
    images.push({ url, contentType: img.mimetype });
  }
  return images;
}

export const getAllServices = catchAsync(async (req, res) => {
  const {
    page = 1,
    limit = DEFAULT_PAGE_SIZE,
    category,
    serviceType,
    search,
    minPrice,
    maxPrice,
    sortBy = 'createdAt',
    sortOrder = '-1',
  } = req.query;

  const skip = (parseInt(page) - 1) * Math.min(parseInt(limit), MAX_PAGE_SIZE);
  const filter = { isActive: true, status: SERVICE_STATUS.APPROVED };

  if (category) filter.category = category;
  if (serviceType) filter.serviceType = serviceType;
  if (minPrice || maxPrice) {
    filter.basePrice = {};
    if (minPrice) filter.basePrice.$gte = parseFloat(minPrice);
    if (maxPrice) filter.basePrice.$lte = parseFloat(maxPrice);
  }
  if (search) filter.$text = { $search: search };

  // Shop-linked services are only public while their shop is active and
  // approved. Exclude the others in the query itself (not after paginating) so
  // the page contents and total/pages agree. $nin still matches shop: null.
  const hiddenShopIds = await Shop.find({
    $or: [{ isActive: false }, { status: { $ne: 'approved' } }],
  }).distinct('_id');
  if (hiddenShopIds.length) filter.shop = { $nin: hiddenShopIds };

  const sort = { [sortBy]: parseInt(sortOrder) };

  const [services, total] = await Promise.all([
    Service.find(filter)
      .populate('shop', 'name address contactNumber images rating businessType isActive status')
      .populate('owner', 'fullName')
      .populate('categoryDetails')
      .sort(sort)
      .skip(skip)
      .limit(Math.min(parseInt(limit), MAX_PAGE_SIZE))
      .lean(),
    Service.countDocuments(filter),
  ]);

  res.status(200).json({
    status: 'success',
    data: {
      services,
      pagination: {
        page: parseInt(page),
        limit: Math.min(parseInt(limit), MAX_PAGE_SIZE),
        total,
        pages: Math.ceil(total / Math.min(parseInt(limit), MAX_PAGE_SIZE)),
      },
    },
  });
});

// GET /services/owner/me — all services for the logged-in owner
export const getMyServices = catchAsync(async (req, res) => {
  const result = await ServiceService.getServicesByOwner(req.user.id, req.query);
  res.status(200).json({ status: 'success', data: result });
});

// POST /services — standalone service (no shop required)
export const createStandaloneService = catchAsync(async (req, res) => {
  const serviceData = sanitizeObject(req.body);
  if (req.files?.length > 0) {
    serviceData.images = await processUploadedImages(req.files);
  }
  const service = await ServiceService.createService(req.user.id, serviceData, null);
  res.status(201).json({
    status: 'success',
    message: 'Service created successfully',
    data: { service },
  });
});

// POST /services/shop/:shopId — service linked to a specific shop (legacy, kept for compat)
export const createService = catchAsync(async (req, res) => {
  const serviceData = sanitizeObject(req.body);
  if (req.files?.length > 0) {
    serviceData.images = await processUploadedImages(req.files);
  }
  const service = await ServiceService.createService(req.user.id, serviceData, req.params.shopId);
  res.status(201).json({
    status: 'success',
    message: 'Service created successfully',
    data: { service },
  });
});

export const getShopServices = catchAsync(async (req, res) => {
  const result = await ServiceService.getServicesByShop(
    req.params.shopId,
    req.query,
    req.user?.id,
    req.user?.role === 'admin'
  );
  res.status(200).json({ status: 'success', data: result });
});

export const getService = catchAsync(async (req, res, next) => {
  const service = await ServiceService.getServiceById(req.params.id);
  
  if (service.status !== SERVICE_STATUS.APPROVED) {
    const isOwner = req.user && (
      (service.owner && (service.owner._id || service.owner).toString() === req.user.id) ||
      (service.shop && (service.shop.owner?._id || service.shop.owner)?.toString() === req.user.id)
    );
    const isAdmin = req.user?.role === 'admin';
    if (!isOwner && !isAdmin) {
      return next(new AppError('Service not found or not approved', 404));
    }
  }

  res.status(200).json({ status: 'success', data: { service } });
});

export const updateService = catchAsync(async (req, res) => {
  const updateData = sanitizeObject(req.body);
  if (req.files?.length > 0) {
    updateData.images = await processUploadedImages(req.files);
  }
  const service = await ServiceService.updateService(req.params.id, req.user.id, updateData);
  res.status(200).json({
    status: 'success',
    message: 'Service updated successfully',
    data: { service },
  });
});

export const deleteService = catchAsync(async (req, res) => {
  await ServiceService.deleteService(req.params.id, req.user.id);
  res.status(200).json({ status: 'success', message: 'Service deleted successfully' });
});

export const verifyService = catchAsync(async (req, res, next) => {
  const { status, reason } = req.body;

  if (!status || ![SERVICE_STATUS.APPROVED, SERVICE_STATUS.REJECTED].includes(status)) {
    return next(new AppError('Please provide valid status (approved/rejected)', 400));
  }

  const service = await ServiceService.verifyService(req.params.id, req.user.id, status, reason);

  res.status(200).json({
    status: 'success',
    message: `Service ${status} successfully`,
    data: { service },
  });
});

export const getAvailableSlots = catchAsync(async (req, res, next) => {
  const { date } = req.query;
  if (!date) return next(new AppError('Please provide a date', 400));
  const result = await ServiceService.getAvailableSlots(
    req.params.shopId || null,
    req.params.serviceId,
    date
  );
  res.status(200).json({ status: 'success', data: result });
});

export const getCategories = catchAsync(async (req, res) => {
  const categories = await ServiceService.getCategories();
  res.status(200).json({ status: 'success', data: { categories } });
});

export const getAdminCategories = catchAsync(async (req, res) => {
  const categories = await ServiceService.getAdminCategories();
  res.status(200).json({ status: 'success', data: { categories } });
});

export const createCategory = catchAsync(async (req, res) => {
  const category = await ServiceService.createCategory(req.body);
  res.status(201).json({
    status: 'success',
    message: 'Category created successfully',
    data: { category },
  });
});

export const updateCategory = catchAsync(async (req, res) => {
  const category = await ServiceService.updateCategory(req.params.id, req.body);
  res.status(200).json({
    status: 'success',
    message: 'Category updated successfully',
    data: { category },
  });
});

export const deleteCategory = catchAsync(async (req, res) => {
  await ServiceService.deleteCategory(req.params.id);
  res.status(200).json({
    status: 'success',
    message: 'Category deleted successfully',
  });
});
