import app from './app';
import config from '@/config/app.config';
import logger from '@/utils/logger/logger';
import database from '@/database/connection';

// Handle uncaught exceptions
process.on('uncaughtException', (error: Error) => {
  logger.error('Uncaught Exception', {
    error: {
      name: error.name,
      message: error.message,
      stack: error.stack,
    },
  });
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason: unknown) => {
  logger.error('Unhandled Rejection', {
    reason,
  });
  process.exit(1);
});

// Graceful shutdown handler
const gracefulShutdown = async (signal: string): Promise<void> => {
  logger.info(`${signal} signal received: closing HTTP server`);

  try {
    // Close database connection
    await database.close();
    logger.info('Database connection closed');

    // TODO: Close other connections (Redis, etc.)

    process.exit(0);
  } catch (error) {
    logger.error('Error during graceful shutdown', { error });
    process.exit(1);
  }
};

// Register shutdown handlers
process.on('SIGTERM', () => void gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => void gracefulShutdown('SIGINT'));

// Start server
const startServer = async (): Promise<void> => {
  try {
    // Test database connection
    const dbConnected = await database.testConnection();
    if (!dbConnected) {
      throw new Error('Failed to connect to database');
    }

    // Start Express server
    const server = app.listen(config.app.port, () => {
      logger.info('Server started successfully', {
        port: config.app.port,
        environment: config.app.nodeEnv,
        nodeVersion: process.version,
        platform: process.platform,
        apiVersion: config.app.apiVersion,
      });

      logger.info(
        `🚀 DBN Platform is running on http://localhost:${config.app.port}`
      );
      logger.info(
        `📚 Health check available at http://localhost:${config.app.port}/health`
      );
    });

    // Server error handler
    server.on('error', (error: NodeJS.ErrnoException) => {
      if (error.code === 'EADDRINUSE') {
        logger.error(`Port ${config.app.port} is already in use`);
      } else {
        logger.error('Server error', { error });
      }
      process.exit(1);
    });
  } catch (error) {
    logger.error('Failed to start server', { error });
    process.exit(1);
  }
};

// Initialize server
void startServer();
