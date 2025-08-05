import { prisma } from '@/utils/database';
import { hashPassword, comparePassword, generateToken, isValidEmail } from '@/utils/helpers';
import { AppError } from '@/middleware/errorHandler';
import { logger } from '@/utils/logger';

export interface RegisterData {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  timezone?: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    timezone: string;
    createdAt: Date;
  };
  token: string;
}

/**
 * Authentication service class
 */
export class AuthService {
  /**
   * Register a new user
   */
  static async register(data: RegisterData): Promise<AuthResponse> {
    const { email, password, firstName, lastName, timezone = 'UTC' } = data;

    // Validate email format
    if (!isValidEmail(email)) {
      throw new AppError('Invalid email format', 400);
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (existingUser) {
      throw new AppError('User with this email already exists', 409);
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create user with default preferences
    const defaultPreferences = {
      theme: 'light',
      notifications: {
        email: true,
        push: true,
        reminders: true
      },
      workingHours: {
        start: '09:00',
        end: '17:00',
        days: [1, 2, 3, 4, 5] // Monday to Friday
      },
      defaultEventDuration: 60, // minutes
      defaultReminder: 15 // minutes before event
    };

    try {
      const user = await prisma.user.create({
        data: {
          email: email.toLowerCase(),
          password: hashedPassword,
          firstName,
          lastName,
          timezone,
          preferences: JSON.stringify(defaultPreferences)
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          timezone: true,
          createdAt: true
        }
      });

      // Create default categories for the user
      await this.createDefaultCategories(user.id);

      // Generate JWT token
      const token = generateToken(user.id);

      logger.info('User registered successfully:', { userId: user.id, email: user.email });

      return { user, token };
    } catch (error) {
      logger.error('Registration error:', error);
      throw new AppError('Failed to create user account', 500);
    }
  }

  /**
   * Login user
   */
  static async login(data: LoginData): Promise<AuthResponse> {
    const { email, password } = data;

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: {
        id: true,
        email: true,
        password: true,
        firstName: true,
        lastName: true,
        timezone: true,
        createdAt: true
      }
    });

    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    // Compare password
    const isValidPassword = await comparePassword(password, user.password);
    if (!isValidPassword) {
      throw new AppError('Invalid email or password', 401);
    }

    // Generate JWT token
    const token = generateToken(user.id);

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user;

    logger.info('User logged in successfully:', { userId: user.id, email: user.email });

    return { user: userWithoutPassword, token };
  }

  /**
   * Get user profile
   */
  static async getProfile(userId: string): Promise<{
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    avatar?: string;
    timezone: string;
    preferences: any;
    createdAt: Date;
    updatedAt: Date;
  }> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        avatar: true,
        timezone: true,
        preferences: true,
        createdAt: true,
        updatedAt: true
      }
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    // Parse preferences from JSON string
    const parsedUser = {
      ...user,
      preferences: user.preferences ? JSON.parse(user.preferences) : {}
    };

    return parsedUser;
  }

  /**
   * Update user profile
   */
  static async updateProfile(userId: string, data: {
    firstName?: string;
    lastName?: string;
    timezone?: string;
    preferences?: any;
  }): Promise<{
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    timezone: string;
    preferences: any;
    updatedAt: Date;
  }> {
    try {
      const user = await prisma.user.update({
        where: { id: userId },
        data: {
          firstName: data.firstName,
          lastName: data.lastName,
          timezone: data.timezone,
          preferences: data.preferences ? JSON.stringify(data.preferences) : undefined
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          timezone: true,
          preferences: true,
          updatedAt: true
        }
      });

      logger.info('User profile updated:', { userId });

      // Parse preferences from JSON string
      const parsedUser = {
        ...user,
        preferences: user.preferences ? JSON.parse(user.preferences) : {}
      };

      return parsedUser;
    } catch (error) {
      logger.error('Profile update error:', error);
      throw new AppError('Failed to update profile', 500);
    }
  }

  /**
   * Change user password
   */
  static async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    // Get user's current password
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { password: true }
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    // Verify current password
    const isValidPassword = await comparePassword(currentPassword, user.password);
    if (!isValidPassword) {
      throw new AppError('Current password is incorrect', 400);
    }

    // Hash new password
    const hashedNewPassword = await hashPassword(newPassword);

    try {
      await prisma.user.update({
        where: { id: userId },
        data: { password: hashedNewPassword }
      });

      logger.info('Password changed successfully:', { userId });
    } catch (error) {
      logger.error('Password change error:', error);
      throw new AppError('Failed to change password', 500);
    }
  }

  /**
   * Create default categories for new user
   */
  private static async createDefaultCategories(userId: string): Promise<void> {
    const defaultCategories = [
      { name: 'Work', color: '#3B82F6' },
      { name: 'Personal', color: '#10B981' },
      { name: 'Health', color: '#F59E0B' },
      { name: 'Learning', color: '#8B5CF6' },
      { name: 'Social', color: '#EF4444' }
    ];

    try {
      await prisma.category.createMany({
        data: defaultCategories.map(category => ({
          ...category,
          userId
        }))
      });

      logger.info('Default categories created for user:', { userId });
    } catch (error) {
      logger.error('Failed to create default categories:', error);
      // Don't throw error as this is not critical for registration
    }
  }
}