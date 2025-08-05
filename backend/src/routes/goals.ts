import { Router } from 'express';
import { GoalController } from '@/controllers/goalController';
import { authenticate } from '@/middleware/auth';
import { validate } from '@/middleware/validation';
import Joi from 'joi';

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticate);

// Validation schemas
const createGoalSchema = Joi.object({
  title: Joi.string().trim().min(1).max(200).required(),
  description: Joi.string().trim().max(1000).optional().allow(''),
  target: Joi.number().positive().required(),
  current: Joi.number().min(0).optional(),
  unit: Joi.string().trim().min(1).max(50).required(),
  deadline: Joi.date().iso().min('now').required(),
  priority: Joi.string().valid('p1', 'p2', 'p3', 'p4', 'p5').required(),
  category: Joi.string().trim().min(1).max(100).required()
});

const updateGoalSchema = Joi.object({
  title: Joi.string().trim().min(1).max(200).optional(),
  description: Joi.string().trim().max(1000).optional().allow(''),
  target: Joi.number().positive().optional(),
  current: Joi.number().min(0).optional(),
  unit: Joi.string().trim().min(1).max(50).optional(),
  deadline: Joi.date().iso().optional(),
  priority: Joi.string().valid('p1', 'p2', 'p3', 'p4', 'p5').optional(),
  category: Joi.string().trim().min(1).max(100).optional()
});

const updateProgressSchema = Joi.object({
  progress: Joi.number().min(0).required()
});

// Routes
router.get('/', GoalController.getGoals);
router.get('/stats', GoalController.getGoalStats);
router.get('/:goalId', GoalController.getGoal);

router.post('/', validate(createGoalSchema), GoalController.createGoal);

router.put('/:goalId', validate(updateGoalSchema), GoalController.updateGoal);
router.put('/:goalId/progress', validate(updateProgressSchema), GoalController.updateProgress);

router.delete('/:goalId', GoalController.deleteGoal);

export default router;