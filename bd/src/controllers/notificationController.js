import catchAsync from '../utils/catchAsync.js';
import AppError from '../utils/AppError.js';
import NotificationService from '../services/notificationService.js';

export const getNotifications = catchAsync(async (req, res, next) => {
  const result = await NotificationService.list(req.user.id, req.query);

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const getUnreadCount = catchAsync(async (req, res, next) => {
  const unreadCount = await NotificationService.unreadCount(req.user.id);

  res.status(200).json({
    status: 'success',
    data: { unreadCount },
  });
});

export const markAsRead = catchAsync(async (req, res, next) => {
  const notification = await NotificationService.markRead(req.params.id, req.user.id);

  if (!notification) {
    return next(new AppError('Notification not found', 404));
  }

  res.status(200).json({
    status: 'success',
    data: { notification },
  });
});

export const markAllAsRead = catchAsync(async (req, res, next) => {
  const result = await NotificationService.markAllRead(req.user.id);

  res.status(200).json({
    status: 'success',
    message: 'All notifications marked as read',
    data: { modifiedCount: result.modifiedCount || 0 },
  });
});

export const clearAll = catchAsync(async (req, res, next) => {
  const result = await NotificationService.clearAll(req.user.id);

  res.status(200).json({
    status: 'success',
    message: 'Notifications cleared',
    data: { deletedCount: result.deletedCount || 0 },
  });
});
