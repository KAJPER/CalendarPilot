import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { logger } from '@/utils/logger';

// Custom error class
export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

// Error response interface
interface ErrorResponse {
  success: false;
  message: string;
  error?: string;
  stack?: string;
}

/**
 * Global error handling middleware
 */
export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let statusCode = 500;
  let message = 'Internal server error';
  let errorCode: string | undefined;

  // Log the error
  logger.error('Error occurred:', {
    message: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    body: req.body,
    params: req.params,
    query: req.query,
    user: req.user?.id
  });

  // Handle different types of errors
  if (error instanceof AppError) {
    // Custom application errors
    statusCode = error.statusCode;
    message = error.message;
  } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
    // Prisma database errors
    ({ statusCode, message, errorCode } = handlePrismaError(error));
  } else if (error instanceof Prisma.PrismaClientUnknownRequestError) {
    statusCode = 500;
    message = 'Database connection error';
    errorCode = 'DATABASE_CONNECTION_ERROR';
  } else if (error instanceof Prisma.PrismaClientValidationError) {
    statusCode = 400;
    message = 'Invalid data provided';
    errorCode = 'VALIDATION_ERROR';
  } else if (error.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
    errorCode = 'INVALID_TOKEN';
  } else if (error.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
    errorCode = 'TOKEN_EXPIRED';
  } else if (error.name === 'ValidationError') {
    statusCode = 400;
    message = error.message;
    errorCode = 'VALIDATION_ERROR';
  }

  // Prepare error response
  const errorResponse: ErrorResponse = {
    success: false,
    message
  };

  // Add error code if available
  if (errorCode) {
    errorResponse.error = errorCode;
  }

  // Include stack trace in development
  if (process.env.NODE_ENV === 'development') {
    errorResponse.stack = error.stack;
  }

  res.status(statusCode).json(errorResponse);
};

/**
 * Handle Prisma-specific errors
 */
function handlePrismaError(error: Prisma.PrismaClientKnownRequestError): {
  statusCode: number;
  message: string;
  errorCode?: string;
} {
  switch (error.code) {
    case 'P2002':
      // Unique constraint violation
      const field = error.meta?.target as string[] | undefined;
      const fieldName = field?.[0] || 'field';
      return {
        statusCode: 409,
        message: `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} already exists`,
        errorCode: 'DUPLICATE_ENTRY'
      };

    case 'P2025':
      // Record not found
      return {
        statusCode: 404,
        message: 'Record not found',
        errorCode: 'NOT_FOUND'
      };

    case 'P2003':
      // Foreign key constraint violation
      return {
        statusCode: 400,
        message: 'Invalid reference to related record',
        errorCode: 'FOREIGN_KEY_CONSTRAINT'
      };

    case 'P2014':
      // Required relation violation
      return {
        statusCode: 400,
        message: 'Invalid data - required relation missing',
        errorCode: 'REQUIRED_RELATION_VIOLATION'
      };

    case 'P2000':
      // Value too long
      return {
        statusCode: 400,
        message: 'Input value is too long',
        errorCode: 'VALUE_TOO_LONG'
      };

    case 'P2001':
      // Record does not exist
      return {
        statusCode: 404,
        message: 'The record you are looking for does not exist',
        errorCode: 'RECORD_NOT_FOUND'
      };

    case 'P2011':
      // Null constraint violation
      return {
        statusCode: 400,
        message: 'Required field is missing',
        errorCode: 'NULL_CONSTRAINT_VIOLATION'
      };

    case 'P2012':
      // Missing required value
      return {
        statusCode: 400,
        message: 'Missing required value',
        errorCode: 'MISSING_REQUIRED_VALUE'
      };

    default:
      // Generic database error
      return {
        statusCode: 500,
        message: 'Database operation failed',
        errorCode: 'DATABASE_ERROR'
      };
  }
}

/**
 * 404 Not Found handler
 */
export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.path} not found`,
    error: 'NOT_FOUND'
  });
};

/**
 * Async wrapper to catch errors in async route handlers
 */
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Rate limiting error handler
 */
export const rateLimitHandler = (req: Request, res: Response): void => {
  logger.warn('Rate limit exceeded:', {
    ip: req.ip,
    url: req.url,
    method: req.method,
    userAgent: req.get('User-Agent')
  });

  res.status(429).json({
    success: false,
    message: 'Too many requests, please try again later',
    error: 'RATE_LIMIT_EXCEEDED'
  });
};