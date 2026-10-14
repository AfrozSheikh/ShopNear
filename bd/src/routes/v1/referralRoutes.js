import express from 'express';
import { recordReferralEvent } from '../../controllers/referralController.js';
import rateLimiters from '../../middleware/rateLimiter.js';

const router = express.Router();

// Public — the website reports how a visit arrived (see frontend utils/referral.js).
router.post('/events', rateLimiters.referral, recordReferralEvent);

export default router;
