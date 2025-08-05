import { Router } from 'express';
import authRouter from './auth';
import eventsRouter from './events';
import categoriesRouter from './categories';
import aiRouter from './ai';
import enhancedAiRouter from './enhancedAi';
import analyticsRouter from './analytics';
import goalsRouter from './goals';
import suggestionsRouter from './suggestions';
import chatRouter from './chat';

const router = Router();

// API Routes
router.use('/auth', authRouter);
router.use('/events', eventsRouter);
router.use('/categories', categoriesRouter);
router.use('/ai', aiRouter);
router.use('/ai/enhanced', enhancedAiRouter);
router.use('/analytics', analyticsRouter);
router.use('/goals', goalsRouter);
router.use('/suggestions', suggestionsRouter);
router.use('/chat', chatRouter);

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'CalendarPilot API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// API info endpoint
router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Welcome to CalendarPilot API',
    version: '1.0.0',
    documentation: '/api/docs',
    endpoints: {
      auth: '/api/auth',
      events: '/api/events',
      categories: '/api/categories',
      ai: '/api/ai',
      aiEnhanced: '/api/ai/enhanced',
      analytics: '/api/analytics',
      goals: '/api/goals',
      suggestions: '/api/suggestions',
      chat: '/api/chat',
      health: '/api/health'
    }
  });
});

export default router;