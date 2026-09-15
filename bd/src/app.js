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

dotenv.config();

// Connect to database
connectDB();

const app = express();

// Trust proxy - required for rate limiting behind reverse proxy
app.set('trust proxy', 1);

// Body parser, reading data from body into req.body. A small default keeps most
// routes cheap; the routes that legitimately accept base64 images (shop/catalog
// image uploads) go through multipart/multer with its own limits, not JSON.
app.use(express.json({ limit: '1mb' }));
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

// Enable CORS — restrict to known frontend origins. Extra origins can be added
// via the ALLOWED_ORIGINS env var (comma-separated) without a code change.
const defaultOrigins =
  process.env.NODE_ENV === 'production'
    ? ['https://www.buyntra.in', 'https://buyntra.in']
    : ['http://localhost:5173', 'http://127.0.0.1:5173'];
const allowedOrigins = [
  ...defaultOrigins,
  ...(process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
];
const corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser clients (no Origin header) and whitelisted origins.
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new AppError('Not allowed by CORS', 403));
  },
  credentials: true,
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
app.use('/api/v1/orders', rateLimiters.order);
app.use('/api/v1/admin', rateLimiters.admin);
app.use('/api/v1', rateLimiters.api);
app.use('/api/v2', rateLimiters.api);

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
