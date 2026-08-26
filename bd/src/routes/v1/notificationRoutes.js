import express from 'express';
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  clearAll,
} from '../../controllers/notificationController.js';
import { protect } from '../../middleware/auth.js';
import { validate, objectIdValidation } from '../../middleware/validation.js';

const router = express.Router();

// Every route is scoped to the authenticated user, which is what guarantees
// one shop owner can never read or act on another's notifications.
router.use(protect);

router.get('/', getNotifications);
router.get('/unread-count', getUnreadCount);
router.post('/mark-all-read', markAllAsRead);
router.delete('/clear-all', clearAll);
router.patch('/:id/read', validate(objectIdValidation), markAsRead);

export default router;
