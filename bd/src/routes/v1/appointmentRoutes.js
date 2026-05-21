import express from 'express';
import {
  createAppointment,
  getMyAppointments,
  getOwnerAppointments,
  getShopAppointments,
  getAppointment,
  confirmAppointment,
  completeAppointment,
  cancelAppointment,
  rateAppointment,
} from '../../controllers/appointmentController.js';
import { protect, restrictTo } from '../../middleware/auth.js';
import { USER_ROLES } from '../../config/constants.js';
import { validate, objectIdValidation } from '../../middleware/validation.js';

const router = express.Router();

// All appointment routes are protected
router.use(protect);

// Customer routes
router.post('/', restrictTo(USER_ROLES.CUSTOMER), createAppointment);
router.get('/my-appointments', restrictTo(USER_ROLES.CUSTOMER), getMyAppointments);
router.post('/:id/cancel', cancelAppointment);
router.post('/:id/rate', restrictTo(USER_ROLES.CUSTOMER), rateAppointment);

// Shop owner routes
router.get('/owner-appointments', restrictTo(USER_ROLES.SHOP_OWNER), getOwnerAppointments);
router.get('/shop/:shopId', restrictTo(USER_ROLES.SHOP_OWNER), getShopAppointments);
router.patch('/:id/confirm', restrictTo(USER_ROLES.SHOP_OWNER), confirmAppointment);
router.patch('/:id/complete', restrictTo(USER_ROLES.SHOP_OWNER), completeAppointment);

// Shared (customer + owner)
router.get('/:id', validate(objectIdValidation), getAppointment);

export default router;
