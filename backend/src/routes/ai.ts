import { Router } from 'express';
import { AIController } from '@/controllers/aiController';
import { validate, validateQuery, schemas } from '@/middleware/validation';
import { authenticate } from '@/middleware/auth';
import Joi from 'joi';

const router = Router();

// Apply authentication to all routes
router.use(authenticate);

// AI feature discovery
router.get('/features', AIController.getAIFeatures);

// Task parsing
router.post('/parse-task', validate(schemas.parseTask), AIController.parseTask);

// Productivity insights
router.get('/insights', validateQuery(Joi.object({
  timeframe: Joi.string().valid('week', 'month').default('week')
})), AIController.getProductivityInsights);

// Event suggestions
router.get('/suggestions', AIController.getEventSuggestions);

// Meeting agenda generation
router.post('/meeting-agenda', validate(Joi.object({
  eventTitle: Joi.string().required(),
  description: Joi.string().optional(),
  duration: Joi.number().integer().min(15).max(480).optional(),
  attendees: Joi.array().items(Joi.string()).optional()
})), AIController.generateMeetingAgenda);

// Schedule optimization
router.get('/schedule-optimization', AIController.getScheduleOptimization);

// AI Chat (placeholder for future implementation)
router.post('/chat', validate(Joi.object({
  message: Joi.string().required(),
  conversationHistory: Joi.array().items(Joi.object({
    role: Joi.string().valid('user', 'assistant').required(),
    content: Joi.string().required(),
    timestamp: Joi.date().optional()
  })).optional()
})), AIController.chatWithAI);

export default router;