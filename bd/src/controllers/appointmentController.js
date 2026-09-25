import catchAsync from '../utils/catchAsync.js';
import AppError from '../utils/AppError.js';
import AppointmentService from '../services/appointmentService.js';

export const createAppointment = catchAsync(async (req, res, next) => {
  const appointment = await AppointmentService.createAppointment(req.user.id, req.body);

  res.status(201).json({
    status: 'success',
    message: 'Appointment booked successfully',
    data: { appointment },
  });
});

export const getMyAppointments = catchAsync(async (req, res, next) => {
  const result = await AppointmentService.getCustomerAppointments(req.user.id, req.query);

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const getOwnerAppointments = catchAsync(async (req, res, next) => {
  const result = await AppointmentService.getOwnerAppointments(req.user.id, req.query);
  res.status(200).json({ status: 'success', data: result });
});

// GET /appointments/owner-pending-count — bookings waiting for the provider to
// accept or decline, across all their shops and services (sidebar badge).
export const getOwnerPendingCount = catchAsync(async (req, res) => {
  const pending = await AppointmentService.getOwnerPendingCount(req.user.id);
  res.status(200).json({ status: 'success', data: { pending } });
});

export const getShopAppointments = catchAsync(async (req, res, next) => {
  const result = await AppointmentService.getShopAppointments(
    req.params.shopId,
    req.user.id,
    req.query
  );

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const getAppointment = catchAsync(async (req, res, next) => {
  const appointment = await AppointmentService.getAppointmentById(
    req.params.id,
    req.user.id,
    req.user.role
  );

  res.status(200).json({
    status: 'success',
    data: { appointment },
  });
});

export const confirmAppointment = catchAsync(async (req, res, next) => {
  const appointment = await AppointmentService.confirmAppointment(req.params.id, req.user.id);

  res.status(200).json({
    status: 'success',
    message: 'Appointment confirmed',
    data: { appointment },
  });
});

export const completeAppointment = catchAsync(async (req, res, next) => {
  const appointment = await AppointmentService.completeAppointment(req.params.id, req.user.id);

  res.status(200).json({
    status: 'success',
    message: 'Appointment marked as completed',
    data: { appointment },
  });
});

export const cancelAppointment = catchAsync(async (req, res, next) => {
  const { reason } = req.body;
  const appointment = await AppointmentService.cancelAppointment(req.params.id, req.user.id, reason);

  res.status(200).json({
    status: 'success',
    message: 'Appointment cancelled',
    data: { appointment },
  });
});

export const rateAppointment = catchAsync(async (req, res, next) => {
  const { rating, review } = req.body;
  if (!rating || rating < 1 || rating > 5) {
    return next(new AppError('Rating must be between 1 and 5', 400));
  }

  const appointment = await AppointmentService.rateAppointment(
    req.params.id,
    req.user.id,
    rating,
    review
  );

  res.status(200).json({
    status: 'success',
    message: 'Rating submitted',
    data: { appointment },
  });
});
