import { Router } from 'express';
import { EventController } from '@/controllers/eventController';
import { validate, validateQuery, validateParams, schemas } from '@/middleware/validation';
import { authenticate } from '@/middleware/auth';
import Joi from 'joi';

const router = Router();

// Apply authentication to all routes
router.use(authenticate);

// Event CRUD routes
router.post('/', validate(schemas.createEvent), EventController.createEvent);
router.get('/', validateQuery(schemas.eventsQuery), EventController.getEvents);
router.get('/today', EventController.getTodayEvents);
router.get('/upcoming', validateQuery(Joi.object({
  days: Joi.number().integer().min(1).max(365).default(7)
})), EventController.getUpcomingEvents);
router.get('/stats', EventController.getEventStats);

router.get('/:id', validateParams(schemas.idParam), EventController.getEventById);
router.put('/:id', validateParams(schemas.idParam), validate(schemas.updateEvent), EventController.updateEvent);
router.delete('/:id', validateParams(schemas.idParam), EventController.deleteEvent);
router.patch('/:id/complete', validateParams(schemas.idParam), EventController.completeEvent);

// Bulk operations
router.patch('/bulk/status', validate(Joi.object({
  eventIds: Joi.array().items(Joi.string()).min(1).required(),
  status: Joi.string().valid('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'POSTPONED').required()
})), EventController.bulkUpdateStatus);

export default router;