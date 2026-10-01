import dotenv from 'dotenv';
import app from './src/app.js';
import logger from './src/utils/logger.js';
import EmailService from './src/services/emailService.js';

dotenv.config();

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  logger.info(`🚀 Buyntra server running on port ${PORT} in ${process.env.NODE_ENV} mode`);

  // Checked once at boot so a revoked or mistyped SMTP credential shows up here
  // rather than silently at the first order of the day. Never fatal.
  EmailService.verifyConnection().catch((error) => {
    logger.warn(`[Email] SMTP verification could not run: ${error.message}`);
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('👋 SIGTERM received. Shutting down gracefully');
  server.close(() => {
    logger.info('💤 Process terminated');
  });
});

process.on('SIGINT', () => {
  logger.info('👋 SIGINT received. Shutting down gracefully');
  server.close(() => {
    logger.info('💤 Process terminated');
  });
});
