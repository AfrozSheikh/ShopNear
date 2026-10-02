import catchAsync from '../utils/catchAsync.js';
import logger from '../utils/logger.js';
import referralService from '../services/referralService.js';
import { isBotUserAgent } from '../utils/referral.js';

/**
 * POST /api/v1/referrals/events — public, anonymous. Always answers 204: the
 * browser fires these and forgets them, so a rejected or failed write is only
 * logged.
 */
export const recordReferralEvent = async (req, res) => {
  if (!isBotUserAgent(req.get('user-agent'))) {
    try {
      await referralService.recordEvent(req.body);
    } catch (error) {
      logger.warn(`Referral event not recorded: ${error.message}`);
    }
  }
  res.status(204).end();
};

/** GET /api/v1/admin/analytics/referrals?days=30&source=reddit — admin only. */
export const getReferralReport = catchAsync(async (req, res) => {
  const report = await referralService.getReport({ days: req.query.days, source: req.query.source });
  res.status(200).json({ status: 'success', data: report });
});
