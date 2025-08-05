import { Request, Response } from 'express';
import { AuthService } from '@/services/authService';
import { asyncHandler } from '@/middleware/errorHandler';
import { logger } from '@/utils/logger';

/**
 * Authentication controller class
 */
export class AuthController {
  /**
   * Register a new user
   */
  static register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { email, password, firstName, lastName, timezone } = req.body;

    const result = await AuthService.register({
      email,
      password,
      firstName,
      lastName,
      timezone
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: result
    });
  });

  /**
   * Login user
   */
  static login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { email, password } = req.body;

    const result = await AuthService.login({ email, password });

    res.json({
      success: true,
      message: 'Login successful',
      data: result
    });
  });

  /**
   * Get current user profile
   */
  static getProfile = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const profile = await AuthService.getProfile(req.user.id);

    res.json({
      success: true,
      message: 'Profile retrieved successfully',
      data: profile
    });
  });

  /**
   * Update user profile
   */
  static updateProfile = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const { firstName, lastName, timezone, preferences } = req.body;

    const updatedProfile = await AuthService.updateProfile(req.user.id, {
      firstName,
      lastName,
      timezone,
      preferences
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: updatedProfile
    });
  });

  /**
   * Change user password
   */
  static changePassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const { currentPassword, newPassword } = req.body;

    await AuthService.changePassword(req.user.id, currentPassword, newPassword);

    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  });

  /**
   * Logout user (client-side token removal)
   */
  static logout = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (req.user) {
      logger.info('User logged out:', { userId: req.user.id });
    }

    res.json({
      success: true,
      message: 'Logout successful'
    });
  });

  /**
   * Verify token and get user info
   */
  static verifyToken = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Invalid token'
      });
      return;
    }

    res.json({
      success: true,
      message: 'Token is valid',
      data: {
        user: req.user
      }
    });
  });
}