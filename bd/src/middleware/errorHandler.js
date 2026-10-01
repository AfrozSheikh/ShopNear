import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';

const handleCastErrorDB = (err) => {
  const message = `Invalid ${err.path}: ${err.value}`;
  return new AppError(message, 400);
};

const handleDuplicateFieldsDB = (err) => {
  let message = 'A record with this value already exists. Please use a different value.';
  if (err.keyValue && Object.keys(err.keyValue).length > 0) {
    const [[field, val]] = Object.entries(err.keyValue);
    const label = field.replace(/([A-Z])/g, ' $1').toLowerCase();
    message = `The ${label} "${val}" is already in use. Please use a different value.`;
  } else if (err.errmsg) {
    const match = err.errmsg.match(/(["'])(\\?.)*?\1/);
    if (match) message = `Duplicate value: ${match[0]}. Please use a different value.`;
  }
  return new AppError(message, 400);
};

const handleValidationErrorDB = (err) => {
  const errors = Object.values(err.errors).map((el) => el.message);
  const message = `Invalid input data. ${errors.join('. ')}`;
  return new AppError(message, 400);
};

const handleJWTError = () =>
  new AppError('Invalid token. Please log in again!', 401);

const handleJWTExpiredError = () =>
  new AppError('Your token has expired! Please log in again.', 401);

const sendErrorDev = (err, req, res) => {
  return res.status(err.statusCode).json({
    status: err.status,
    error: err,
    message: err.message,
    stack: err.stack,
  });
};

const sendErrorProd = (err, req, res) => {
  // Trusted, operational errors: surface their message to the client.
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      status: err.status,
      message: err.message,
    });
  }

  // Unknown / programming errors: log the detail server-side but never leak it.
  logger.error('ERROR 💥', err);
  return res.status(500).json({
    status: 'error',
    message: 'Something went wrong. Please try again later.',
  });
};

const handleMulterError = (err) => {
  const messages = {
    LIMIT_FILE_SIZE: 'File is too large. Maximum allowed size is 5 MB per file.',
    LIMIT_FILE_COUNT: 'Too many files uploaded at once.',
    LIMIT_UNEXPECTED_FILE: 'Unexpected file field. Please use the correct upload field.',
    LIMIT_PART_COUNT: 'Too many parts in upload.',
    LIMIT_FIELD_KEY: 'Field name too long.',
    LIMIT_FIELD_VALUE: 'Field value too long.',
    LIMIT_FIELD_COUNT: 'Too many fields.',
  };
  const message = messages[err.code] || `File upload error: ${err.message}`;
  return new AppError(message, 400);
};

export default (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  // Convert known DB/JWT/Multer error types to clean AppErrors in all environments
  let error = Object.create(err);
  error.message = err.message;

  if (error.name === 'MulterError') error = handleMulterError(error);
  if (error.name === 'CastError') error = handleCastErrorDB(error);
  if (error.code === 11000) error = handleDuplicateFieldsDB(error);
  if (error.name === 'ValidationError') error = handleValidationErrorDB(error);
  if (error.name === 'JsonWebTokenError') error = handleJWTError();
  if (error.name === 'TokenExpiredError') error = handleJWTExpiredError();

  if (process.env.NODE_ENV === 'development') {
    sendErrorDev(error, req, res);
  } else {
    sendErrorProd(error, req, res);
  }
};