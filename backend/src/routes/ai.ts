import { Router } from 'express';
import { AIController } from '@/controllers/aiController';
import { authenticate } from '@/middleware/auth';
import { validate } from '@/middleware/validation';
import Joi from 'joi';

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticate);

// Validation schemas
const generateSuggestionsSchema = Joi.object({
  events: Joi.array().items(Joi.object({
    id: Joi.string().required(),
    title: Joi.string().required(),
    start: Joi.date().required(),
    end: Joi.date().required(),
    priority: Joi.string().optional(),
    category: Joi.string().optional()
  })).optional(),
  goals: Joi.array().items(Joi.object({
    id: Joi.string().required(),
    title: Joi.string().required(),
    target: Joi.number().required(),
    current: Joi.number().required(),
    deadline: Joi.date().required(),
    priority: Joi.string().optional(),
    category: Joi.string().optional()
  })).optional(),
  language: Joi.string().valid('pl', 'en').optional()
});

// Routes
router.post('/suggestions', validate(generateSuggestionsSchema), AIController.generateSuggestions);
router.get('/suggestions', AIController.getSuggestions);
router.post('/suggestions/:suggestionId/apply', AIController.applySuggestion);
router.post('/suggestions/:suggestionId/dismiss', AIController.dismissSuggestion);
router.get('/insights', AIController.getInsights);

export default router;