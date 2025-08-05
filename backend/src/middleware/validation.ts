import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { z } from 'zod';
import { logger } from '@/utils/logger';

/**
 * Generic validation middleware factory
 */
export const validate = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
      allowUnknown: false
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      logger.warn('Validation error:', { errors, body: req.body });

      res.status(400).json({
        success: false,
        message: 'Validation error',
        errors
      });
      return;
    }

    // Replace req.body with validated and sanitized data
    req.body = value;
    next();
  };
};

/**
 * Validate query parameters
 */
export const validateQuery = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true,
      allowUnknown: false
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      logger.warn('Query validation error:', { errors, query: req.query });

      res.status(400).json({
        success: false,
        message: 'Query validation error',
        errors
      });
      return;
    }

    // Replace req.query with validated data
    req.query = value;
    next();
  };
};

/**
 * Validate route parameters
 */
export const validateParams = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.params, {
      abortEarly: false,
      stripUnknown: true,
      allowUnknown: false
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      logger.warn('Params validation error:', { errors, params: req.params });

      res.status(400).json({
        success: false,
        message: 'Parameter validation error',
        errors
      });
      return;
    }

    // Replace req.params with validated data
    req.params = value;
    next();
  };
};

// Common validation schemas
export const schemas = {
  // Authentication schemas
  register: Joi.object({
    email: Joi.string().email().required().messages({
      'string.email': 'Please provide a valid email address',
      'any.required': 'Email is required'
    }),
    password: Joi.string().min(8).required().messages({
      'string.min': 'Password must be at least 8 characters long',
      'any.required': 'Password is required'
    }),
    firstName: Joi.string().trim().min(1).max(50).optional(),
    lastName: Joi.string().trim().min(1).max(50).optional(),
    timezone: Joi.string().default('UTC')
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  }),

  // Event schemas
  createEvent: Joi.object({
    title: Joi.string().trim().min(1).max(255).required(),
    description: Joi.string().trim().max(1000).optional(),
    startTime: Joi.date().iso().required(),
    endTime: Joi.date().iso().greater(Joi.ref('startTime')).required(),
    priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH', 'URGENT').default('MEDIUM'),
    location: Joi.string().trim().max(255).optional(),
    isAllDay: Joi.boolean().default(false),
    categoryId: Joi.string().optional(),
    recurrence: Joi.object({
      frequency: Joi.string().valid('daily', 'weekly', 'monthly', 'yearly').required(),
      interval: Joi.number().integer().min(1).default(1),
      daysOfWeek: Joi.array().items(Joi.number().integer().min(0).max(6)).optional(),
      dayOfMonth: Joi.number().integer().min(1).max(31).optional(),
      endDate: Joi.date().iso().optional(),
      count: Joi.number().integer().min(1).optional()
    }).optional()
  }),

  updateEvent: Joi.object({
    title: Joi.string().trim().min(1).max(255).optional(),
    description: Joi.string().trim().max(1000).optional(),
    startTime: Joi.date().iso().optional(),
    endTime: Joi.date().iso().optional(),
    priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH', 'URGENT').optional(),
    status: Joi.string().valid('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'POSTPONED').optional(),
    location: Joi.string().trim().max(255).optional(),
    isAllDay: Joi.boolean().optional(),
    categoryId: Joi.string().optional(),
    recurrence: Joi.object({
      frequency: Joi.string().valid('daily', 'weekly', 'monthly', 'yearly').required(),
      interval: Joi.number().integer().min(1).default(1),
      daysOfWeek: Joi.array().items(Joi.number().integer().min(0).max(6)).optional(),
      dayOfMonth: Joi.number().integer().min(1).max(31).optional(),
      endDate: Joi.date().iso().optional(),
      count: Joi.number().integer().min(1).optional()
    }).optional()
  }).custom((value, helpers) => {
    // Custom validation to ensure endTime is after startTime if both are provided
    if (value.startTime && value.endTime && new Date(value.endTime) <= new Date(value.startTime)) {
      return helpers.error('any.invalid', { message: 'End time must be after start time' });
    }
    return value;
  }),

  // Category schemas
  createCategory: Joi.object({
    name: Joi.string().trim().min(1).max(50).required(),
    color: Joi.string().pattern(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/).default('#3B82F6').messages({
      'string.pattern.base': 'Color must be a valid hex color code'
    })
  }),

  updateCategory: Joi.object({
    name: Joi.string().trim().min(1).max(50).optional(),
    color: Joi.string().pattern(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/).optional().messages({
      'string.pattern.base': 'Color must be a valid hex color code'
    })
  }),

  // Habit schemas
  createHabit: Joi.object({
    eventId: Joi.string().required(),
    expectedDuration: Joi.number().integer().min(1).optional(),
    actualDuration: Joi.number().integer().min(1).optional(),
    quality: Joi.number().integer().min(1).max(5).optional(),
    notes: Joi.string().trim().max(500).optional()
  }),

  updateHabit: Joi.object({
    expectedDuration: Joi.number().integer().min(1).optional(),
    actualDuration: Joi.number().integer().min(1).optional(),
    quality: Joi.number().integer().min(1).max(5).optional(),
    notes: Joi.string().trim().max(500).optional(),
    completedAt: Joi.date().iso().optional()
  }),

  // AI schemas
  parseTask: Joi.object({
    text: Joi.string().trim().min(1).max(1000).required(),
    context: Joi.object().optional()
  }),

  // Query schemas
  eventsQuery: Joi.object({
    startDate: Joi.date().iso().optional(),
    endDate: Joi.date().iso().optional(),
    categoryId: Joi.string().optional(),
    status: Joi.string().valid('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'POSTPONED').optional(),
    priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH', 'URGENT').optional(),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20)
  }),

  analyticsQuery: Joi.object({
    period: Joi.string().valid('week', 'month', 'quarter', 'year').default('week'),
    startDate: Joi.date().iso().optional(),
    endDate: Joi.date().iso().optional()
  }),

  // Parameter schemas
  idParam: Joi.object({
    id: Joi.string().required()
  })
};

/**
 * Zod validation middleware for enhanced AI endpoints
 */
export const validateRequest = (schemas: {
  body?: z.ZodSchema;
  query?: z.ZodSchema;
  params?: z.ZodSchema;
}) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      // Validate body
      if (schemas.body) {
        const bodyResult = schemas.body.safeParse(req.body);
        if (!bodyResult.success) {
          const errors = bodyResult.error.errors.map(error => ({
            field: error.path.join('.'),
            message: error.message,
            code: error.code
          }));

          logger.warn('Zod body validation error:', { errors, body: req.body });

          res.status(400).json({
            success: false,
            message: 'Request body validation error',
            errors
          });
          return;
        }
        req.body = bodyResult.data;
      }

      // Validate query
      if (schemas.query) {
        const queryResult = schemas.query.safeParse(req.query);
        if (!queryResult.success) {
          const errors = queryResult.error.errors.map(error => ({
            field: error.path.join('.'),
            message: error.message,
            code: error.code
          }));

          logger.warn('Zod query validation error:', { errors, query: req.query });

          res.status(400).json({
            success: false,
            message: 'Query parameters validation error',
            errors
          });
          return;
        }
        req.query = queryResult.data as any;
      }

      // Validate params
      if (schemas.params) {
        const paramsResult = schemas.params.safeParse(req.params);
        if (!paramsResult.success) {
          const errors = paramsResult.error.errors.map(error => ({
            field: error.path.join('.'),
            message: error.message,
            code: error.code
          }));

          logger.warn('Zod params validation error:', { errors, params: req.params });

          res.status(400).json({
            success: false,
            message: 'Path parameters validation error',
            errors
          });
          return;
        }
        req.params = paramsResult.data;
      }

      next();
    } catch (error) {
      logger.error('Validation middleware error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal validation error'
      });
    }
  };
};