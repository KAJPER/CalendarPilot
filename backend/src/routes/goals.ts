import { Router } from 'express';
import { authenticate } from '@/middleware/auth';
import { validate, validateParams, schemas } from '@/middleware/validation';
import Joi from 'joi';

const router = Router();

// Apply authentication to all routes
router.use(authenticate);

// Goal schemas
const createGoalSchema = Joi.object({
  title: Joi.string().required().min(1).max(200),
  description: Joi.string().allow('').max(1000),
  target: Joi.number().required().min(0),
  current: Joi.number().default(0).min(0),
  unit: Joi.string().required().max(50),
  deadline: Joi.date().required(),
  priority: Joi.string().valid('p1', 'p2', 'p3', 'p4', 'p5').default('p3'),
  category: Joi.string().required().max(100)
});

const updateGoalSchema = Joi.object({
  title: Joi.string().min(1).max(200),
  description: Joi.string().allow('').max(1000),
  target: Joi.number().min(0),
  current: Joi.number().min(0),
  unit: Joi.string().max(50),
  deadline: Joi.date(),
  priority: Joi.string().valid('p1', 'p2', 'p3', 'p4', 'p5'),
  category: Joi.string().max(100)
});

// Goals CRUD routes
router.get('/', async (req, res) => {
  try {
    // Mock goals data for now
    const goals = [
      {
        id: '1',
        title: 'Complete Project Alpha',
        description: 'Finish all deliverables for the main project',
        target: 100,
        current: 75,
        unit: '%',
        deadline: new Date('2024-12-31'),
        priority: 'p1',
        category: 'Work',
        createdAt: new Date('2024-11-01'),
        updatedAt: new Date('2024-12-10'),
      },
      {
        id: '2',
        title: 'Weekly Exercise Sessions',
        description: 'Maintain consistent workout routine',
        target: 4,
        current: 3,
        unit: 'sessions',
        deadline: new Date('2024-12-15'),
        priority: 'p2',
        category: 'Health',
        createdAt: new Date('2024-12-01'),
        updatedAt: new Date('2024-12-10'),
      }
    ];

    res.json({
      success: true,
      data: goals
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve goals',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

router.post('/', validate(createGoalSchema), async (req, res) => {
  try {
    const goalData = req.body;
    
    // Mock goal creation
    const newGoal = {
      id: Date.now().toString(),
      ...goalData,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    res.status(201).json({
      success: true,
      data: newGoal
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create goal',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

router.get('/:id', validateParams(schemas.idParam), async (req, res) => {
  try {
    const { id } = req.params;
    
    // Mock goal retrieval
    const goal = {
      id,
      title: 'Complete Project Alpha',
      description: 'Finish all deliverables for the main project',
      target: 100,
      current: 75,
      unit: '%',
      deadline: new Date('2024-12-31'),
      priority: 'p1',
      category: 'Work',
      createdAt: new Date('2024-11-01'),
      updatedAt: new Date('2024-12-10'),
    };

    res.json({
      success: true,
      data: goal
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve goal',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

router.put('/:id', validateParams(schemas.idParam), validate(updateGoalSchema), async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    // Mock goal update
    const updatedGoal = {
      id,
      title: 'Complete Project Alpha',
      description: 'Finish all deliverables for the main project',
      target: 100,
      current: 75,
      unit: '%',
      deadline: new Date('2024-12-31'),
      priority: 'p1',
      category: 'Work',
      createdAt: new Date('2024-11-01'),
      updatedAt: new Date(),
      ...updates
    };

    res.json({
      success: true,
      data: updatedGoal
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update goal',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

router.delete('/:id', validateParams(schemas.idParam), async (req, res) => {
  try {
    const { id } = req.params;
    
    // Mock goal deletion
    res.json({
      success: true,
      message: `Goal ${id} deleted successfully`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete goal',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;