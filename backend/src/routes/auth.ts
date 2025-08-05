import { Router } from 'express';
import { AuthController } from '@/controllers/authController';
import { validate, schemas } from '@/middleware/validation';
import { authenticate } from '@/middleware/auth';
import Joi from 'joi';

const router = Router();

// Public routes
router.post('/register', validate(schemas.register), AuthController.register);
router.post('/login', validate(schemas.login), AuthController.login);

// Protected routes
router.use(authenticate); // Apply authentication middleware to all routes below

router.get('/me', AuthController.getProfile);
router.get('/profile', AuthController.getProfile);
router.put('/profile', validate(Joi.object({
  firstName: Joi.string().trim().min(1).max(50).optional(),
  lastName: Joi.string().trim().min(1).max(50).optional(),
  timezone: Joi.string().optional(),
  preferences: Joi.object().optional()
})), AuthController.updateProfile);

router.post('/change-password', validate(Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(8).required()
})), AuthController.changePassword);

router.post('/logout', AuthController.logout);
router.get('/verify', AuthController.verifyToken);

export default router;