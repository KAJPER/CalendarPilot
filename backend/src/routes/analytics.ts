import { Router } from 'express';
import { AnalyticsController } from '@/controllers/analyticsController';
import { validateQuery, schemas } from '@/middleware/validation';
import { authenticate } from '@/middleware/auth';
import Joi from 'joi';

const router = Router();

// Apply authentication to all routes
router.use(authenticate);

// Analytics routes
router.get('/habits', validateQuery(schemas.analyticsQuery), AnalyticsController.getHabitAnalytics);
router.get('/productivity', validateQuery(schemas.analyticsQuery), AnalyticsController.getProductivityMetrics);
router.get('/time', validateQuery(schemas.analyticsQuery), AnalyticsController.getTimeAnalysis);
router.get('/dashboard', AnalyticsController.getDashboardData);
router.get('/summary', validateQuery(schemas.analyticsQuery), AnalyticsController.getAnalyticsSummary);

// Export functionality
router.get('/export', validateQuery(Joi.object({
  period: Joi.string().valid('week', 'month', 'quarter', 'year').default('month'),
  format: Joi.string().valid('json', 'csv').default('json')
})), AnalyticsController.exportAnalytics);

export default router;