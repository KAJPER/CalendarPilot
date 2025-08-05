import { Router } from 'express';
import { CategoryController } from '@/controllers/categoryController';
import { validate, validateQuery, validateParams, schemas } from '@/middleware/validation';
import { authenticate } from '@/middleware/auth';
import Joi from 'joi';

const router = Router();

// Apply authentication to all routes
router.use(authenticate);

// Category CRUD routes
router.post('/', validate(schemas.createCategory), CategoryController.createCategory);
router.get('/', validateQuery(Joi.object({
  includeStats: Joi.boolean().default(false)
})), CategoryController.getCategories);

router.get('/stats', CategoryController.getCategoryStats);
router.get('/activity', validateQuery(Joi.object({
  days: Joi.number().integer().min(1).max(365).default(30)
})), CategoryController.getCategoriesWithActivity);

router.get('/:id', validateParams(schemas.idParam), CategoryController.getCategoryById);
router.put('/:id', validateParams(schemas.idParam), validate(schemas.updateCategory), CategoryController.updateCategory);
router.delete('/:id', validateParams(schemas.idParam), CategoryController.deleteCategory);

// Event reassignment
router.post('/:fromCategoryId/reassign', 
  validateParams(Joi.object({
    fromCategoryId: Joi.string().required()
  })),
  validate(Joi.object({
    toCategoryId: Joi.string().optional()
  })),
  CategoryController.reassignEvents
);

export default router;