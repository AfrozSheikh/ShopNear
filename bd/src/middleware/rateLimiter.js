const rateLimit = require('express-rate-limit');
const logger = require('../utils/logger');

const createRateLimiter = (windowMs, max, message) => {
  return rateLimit({
    windowMs,
    max,
    message: { error: message },
    handler: (req, res) => {
      logger.warn(`Rate limit exceeded for IP: ${req.ip}`);
      res.status(429).json({ error: message });
    },
    standardHeaders: true,
    legacyHeaders: false,
  });
};

// Different rate limits for different endpoints
const rateLimiters = {
  // Auth endpoints - stricter limits
  auth: createRateLimiter(
    15 * 60 * 10000, // 15 minutes
    5,
    'Too many login attempts, please try again after 15 minutes'
  ),

  // API endpoints - standard limits
  api: createRateLimiter(
    60 * 1000, // 1 minute
    60,
    'Too many requests, please try again later'
  ),

  // Order creation - moderate limits
  order: createRateLimiter(
    60 * 1000, // 1 minute
    10,
    'Too many order attempts, please slow down'
  ),

  // Search endpoints - higher limits
  search: createRateLimiter(
    60 * 1000, // 1 minute
    120,
    'Search rate limit exceeded'
  ),

  // Admin endpoints - lower limits
  admin: createRateLimiter(
    60 * 1000, // 1 minute
    30,
    'Admin rate limit exceeded'
  )
};

module.exports = rateLimiters;