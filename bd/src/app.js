import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import mongoSanitize from 'express-mongo-sanitize';
import xss from 'xss-clean';
import dotenv from 'dotenv';
import 'express-async-errors';

import connectDB from './config/database.js';
import routes from './routes/index.js';
import routesV2 from './routes/v2/index.js';
import errorHandler from './middleware/errorHandler.js';
import AppError from './utils/AppError.js';
import logger from './utils/logger.js';
import rateLimiters from './middleware/rateLimiter.js';
import inlineMedia from './middleware/inlineMedia.js';
import { getMediaFile } from './controllers/mediaController.js';
import { MEDIA_PATH } from './services/mediaService.js';

dotenv.config();

// Connect to database
connectDB();

const app = express();

// Trust proxy - required for rate limiting behind reverse proxy
app.set('trust proxy', 1);

// Body parser, reading data from body into req.body. A small default keeps most
// routes cheap; the routes that legitimately accept base64 images (shop/catalog
// image uploads) go through multipart/multer with its own limits, not JSON.
app.use(
  express.json({
    limit: '1mb',
    // Razorpay signs the exact bytes it sends. Keep them for the webhook route so the
    // signature is checked against the raw body — mongoSanitize/xss-clean below rewrite
    // req.body, so re-stringifying it would not reproduce what was signed.
    verify: (req, res, buf) => {
      if (req.originalUrl?.includes('/payments/webhook')) {
        req.rawBody = buf;
      }
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Data sanitization against NoSQL query injection
app.use(mongoSanitize());

// Data sanitization against XSS
app.use(xss());

// Protect against HTTP parameter pollution: ?status=a&status=b arrives as an
// array and can break query logic (e.g. turn a string filter into an array).
// Collapse duplicated query params to their last value.
app.use((req, res, next) => {
  if (req.query) {
    for (const key of Object.keys(req.query)) {
      if (Array.isArray(req.query[key])) req.query[key] = req.query[key][req.query[key].length - 1];
    }
  }
  next();
});

// Compression middleware
app.use(compression());

// Enable CORS for every origin.
//
// `credentials` is deliberately off: the browser refuses the `*` wildcard on a
// credentialed request, so the two cannot be combined. Nothing here relies on
// it — authentication is a Bearer token the client reads from localStorage and
// sets on each request, never a cookie the browser attaches on its own. That
// is also why the wildcard does not open a CSRF hole: a third-party page can
// call this API, but it cannot make the browser attach anyone's token.
const corsOptions = {
  origin: '*',
  credentials: false,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  optionsSuccessStatus: 200,
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// Set security HTTP headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Uploaded images by content hash (see services/mediaService.js). Registered
// before the noindex header below so product and shop photos stay eligible for
// image search and rich results, and outside /api so the API rate limiter does
// not throttle a page that loads dozens of thumbnails.
app.get(`${MEDIA_PATH}/:file`, getMediaFile);

// This host serves the API, not the website: keep its responses out of search
// results. Sitemaps are proxied to www.buyntra.in, where crawlers read them.
app.use((req, res, next) => {
  res.set('X-Robots-Tag', 'noindex');
  next();
});

// Request logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.url}`, {
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });
  next();
});


// Apply rate limiting. The strict per-account auth/OTP limiters are applied
// inside authRoutes on the sensitive endpoints only, so /auth/me and
// /auth/refresh-token are not throttled by the login limiter.
app.use('/api/v1/search', rateLimiters.search);
// Comparisons run several lookups per request, so they share the search budget.
app.use('/api/v1/compare', rateLimiters.search);
app.use('/api/v1/orders', rateLimiters.order);
app.use('/api/v1/admin', rateLimiters.admin);
app.use('/api/v1', rateLimiters.api);
app.use('/api/v2', rateLimiters.api);

// Send inline base64 images as cacheable /media URLs instead of inside the JSON.
app.use('/api', inlineMedia);

// API routes
app.use('/api/v1', routes);
app.use('/api/v2', routesV2);

// Handle undefined routes
app.all('*', (req, res, next) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
});

// Global error handler
app.use(errorHandler);

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  logger.error('UNHANDLED REJECTION! 💥 Shutting down...');
  logger.error(`${err.name}: ${err.message}`, { stack: err.stack });
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
  logger.error(`${err.name}: ${err.message}`, { stack: err.stack });
  process.exit(1);
});

export default app;
