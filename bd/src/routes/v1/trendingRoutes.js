import express from 'express';
import { getTrending, triggerCompute } from '../../controllers/trendingController.js';
import { protect, restrictTo } from '../../middleware/auth.js';
import { USER_ROLES } from '../../config/constants.js';

const router = express.Router();

// Public — no auth needed (served on homepage)
router.get('/', getTrending);

// Admin-only manual trigger for recomputation
router.post('/compute', protect, restrictTo(USER_ROLES.ADMIN), triggerCompute);

export default router;
