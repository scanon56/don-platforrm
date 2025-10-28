import express, { Application, Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import config from '@/config/app.config';
import logger from '@/utils/logger/logger';
import { AppError, isOperationalError } from '@/utils/errors/AppError';

// Create Express application
const app: Application = express();

// Trust proxy - important for rate limiting and getting real IP behind reverse proxy
app.set('trust proxy', 1);

// Security middleware - helmet
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https:'],
      },
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
  })
);

// CORS configuration
const corsOrigin =
  config.app.nodeEnv === 'test'
    ? true // Allow all origins in test
    : config.cors.origin;

app.use(
  cors({
    origin: corsOrigin,
    credentials: config.cors.credentials,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
    exposedHeaders: ['X-Request-ID'],
    maxAge: 86400, // 24 hours
  })
);

// Compression middleware
app.use(compression());

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// JSON parsing error handler
app.use((err: Error, _req: Request, res: Response, next: NextFunction) => {
  if (err instanceof SyntaxError && 'body' in err) {
    logger.warn('Invalid JSON in request body', {
      message: err.message,
    });
    res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Invalid JSON in request body',
      },
    });
    return;
  }
  return next(err);
});

// Request logging middleware
app.use((req: Request, _res: Response, next: NextFunction) => {
  logger.info('Incoming request', {
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });
  next();
});

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req: Request, res: Response) => {
    logger.warn('Rate limit exceeded', {
      ip: _req.ip,
      path: _req.path,
    });
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests, please try again later.',
      },
    });
  },
});

app.use(limiter);

// Health check endpoint
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: config.app.nodeEnv,
    },
  });
});

// API version info endpoint
app.get('/api/version', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    data: {
      version: config.app.apiVersion,
      name: 'DBN Platform API',
      description: 'Decentralized Business Network Platform',
    },
  });
});

// TODO: Mount API routes here
// app.use(`/api/${config.app.apiVersion}`, routes);

// 404 handler - must be after all routes
app.use((_req: Request, _res: Response, next: NextFunction) => {
  const error = new AppError('Route not found', 404, true, 'ROUTE_NOT_FOUND');
  next(error);
});

// Global error handler - must be last
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  // Log error
  if (err instanceof AppError) {
    logger.error('Application error', {
      message: err.message,
      statusCode: err.statusCode,
      code: err.code,
      stack: err.stack,
    });
  } else {
    logger.error('Unexpected error', {
      message: err.message,
      stack: err.stack,
    });
  }

  // Determine status code
  const statusCode = err instanceof AppError ? err.statusCode : 500;

  // Send error response
  res.status(statusCode).json({
    success: false,
    error: {
      code: err instanceof AppError ? err.code : 'INTERNAL_SERVER_ERROR',
      message: isOperationalError(err) ? err.message : 'An unexpected error occurred',
      ...(config.app.nodeEnv === 'development' && {
        stack: err.stack,
      }),
    },
  });
});

export default app;
