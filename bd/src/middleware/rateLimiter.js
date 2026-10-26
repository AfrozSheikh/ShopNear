import rateLimit from 'express-rate-limit';
import logger from '../utils/logger.js';

const createRateLimiter = (windowMs, max, message, options = {}) => {
  return rateLimit({
    windowMs,
    max,
    message: { error: message },
    handler: (req, res) => {
      logger.warn(`Rate limit exceeded for IP: ${req.ip} on ${req.originalUrl}`);
      // `message` is what the frontend reads; without it every 429 surfaces as
      // a generic "Something went wrong".
      res.status(429).json({ status: 'fail', message, error: message });
    },
    standardHeaders: true,
    legacyHeaders: false,
    ...options,
  });
};

// Key sensitive auth attempts by IP + the email in the body, so one attacker
// cannot spread a brute-force across many accounts from a single IP, and so a
// shared IP (office/college NAT) does not lock out unrelated users.
const authKey = (req) => {
  const email = String(req.body?.email || '').toLowerCase().trim();
  return `${req.ip}:${email}`;
};

// Different rate limits for different endpoints
const rateLimiters = {
  // Login / register - stricter limits, keyed on IP + email
  auth: createRateLimiter(
    15 * 60 * 1000, // 15 minutes
    10,
    'Too many attempts, please try again after 15 minutes',
    { keyGenerator: authKey }
  ),

  // Password reset / OTP verification - very strict, keyed on IP + email.
  // This is the primary brute-force guard for the 6-digit OTP.
  otp: createRateLimiter(
    15 * 60 * 1000, // 15 minutes
    8,
    'Too many verification attempts, please try again later',
    { keyGenerator: authKey }
  ),

  // Public delivery-page OTP entry. Each order also locks itself after 5 wrong
  // codes; this caps one IP working across many delivery links.
  deliveryOtp: createRateLimiter(
    15 * 60 * 1000, // 15 minutes
    30,
    'Too many verification attempts, please try again later'
  ),

  // API endpoints - generous per-IP ceiling so normal browsing (a page can fire
  // many calls) is never throttled, while runaway scraping/abuse is still capped.
  api: createRateLimiter(
    60 * 1000, // 1 minute
    300,
    'Too many requests, please try again later'
  ),

  // Order creation - moderate limits. The checkout quote re-prices as the
  // customer edits their address, so it has its own budget below and must not
  // use up the one for placing the order.
  order: createRateLimiter(
    60 * 1000, // 1 minute
    10,
    'Too many order attempts, please slow down',
    { skip: (req) => req.path === '/quote' }
  ),

  orderQuote: createRateLimiter(
    60 * 1000, // 1 minute
    60,
    'Too many checkout updates, please slow down'
  ),

  // Search endpoints - higher limits
  search: createRateLimiter(
    60 * 1000, // 1 minute
    120,
    'Search rate limit exceeded'
  ),

  // Referral beacons - one per page view at most; anything faster is not a
  // person browsing.
  referral: createRateLimiter(
    60 * 1000, // 1 minute
    60,
    'Too many requests, please try again later'
  ),

  // Research calculations aggregate orders/bookings; on top of the admin limit,
  // a handful in a row is all a reviewer needs.
  researchGenerate: createRateLimiter(
    10 * 60 * 1000, // 10 minutes
    20,
    'Too many research calculations, please wait a few minutes'
  ),

  // AI generation (each call costs money): per admin, AI_RATE_LIMIT per 10
  // minutes (read per request, since .env loads after this module).
  aiGenerate: createRateLimiter(
    10 * 60 * 1000,
    () => Number.parseInt(process.env.AI_RATE_LIMIT, 10) || 20,
    'AI generation limit reached, please wait a few minutes',
    { keyGenerator: (req) => (req.user?._id ? `user:${req.user._id}` : req.ip) }
  ),

  // Admin endpoints - lower limits
  admin: createRateLimiter(
    60 * 1000, // 1 minute
    30,
    'Admin rate limit exceeded'
  )
};

export default rateLimiters;