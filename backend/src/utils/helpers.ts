import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

/**
 * Generate JWT token for user authentication
 */
export const generateToken = (userId: string): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not defined in environment variables');
  }

  return jwt.sign(
    { userId },
    secret,
    { 
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
      issuer: 'calendarpilot-backend',
      audience: 'calendarpilot-client'
    }
  );
};

/**
 * Verify JWT token
 */
export const verifyToken = (token: string): { userId: string } => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not defined in environment variables');
  }

  try {
    const decoded = jwt.verify(token, secret) as { userId: string };
    return decoded;
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
};

/**
 * Hash password using bcrypt
 */
export const hashPassword = async (password: string): Promise<string> => {
  const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS || '12');
  return bcrypt.hash(password, saltRounds);
};

/**
 * Compare password with hash
 */
export const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};

/**
 * Generate random string for verification codes, etc.
 */
export const generateRandomString = (length: number = 32): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

/**
 * Validate email format
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Sanitize string by removing HTML tags and special characters
 */
export const sanitizeString = (str: string): string => {
  return str.replace(/<[^>]*>/g, '').trim();
};

/**
 * Convert minutes to human readable duration
 */
export const formatDuration = (minutes: number): string => {
  if (minutes < 60) {
    return `${minutes}m`;
  }
  
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  
  if (remainingMinutes === 0) {
    return `${hours}h`;
  }
  
  return `${hours}h ${remainingMinutes}m`;
};

/**
 * Calculate completion rate percentage
 */
export const calculateCompletionRate = (completed: number, total: number): number => {
  if (total === 0) return 0;
  return Math.round((completed / total) * 100);
};

/**
 * Get date range for analytics queries
 */
export const getDateRange = (period: 'week' | 'month' | 'quarter' | 'year'): { startDate: Date; endDate: Date } => {
  const now = new Date();
  const endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
  let startDate: Date;

  switch (period) {
    case 'week':
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
      break;
    case 'month':
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
      break;
    case 'quarter':
      startDate = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
      break;
    case 'year':
      startDate = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
      break;
    default:
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
  }

  return { startDate, endDate };
};

/**
 * Parse recurrence pattern
 */
export interface RecurrencePattern {
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  interval: number;
  daysOfWeek?: number[]; // 0 = Sunday, 1 = Monday, etc.
  dayOfMonth?: number;
  endDate?: Date;
  count?: number;
}

export const parseRecurrence = (recurrence: unknown): RecurrencePattern | null => {
  if (!recurrence || typeof recurrence !== 'object') {
    return null;
  }

  const rec = recurrence as Record<string, unknown>;
  
  if (!rec.frequency || typeof rec.frequency !== 'string') {
    return null;
  }

  return {
    frequency: rec.frequency as RecurrencePattern['frequency'],
    interval: typeof rec.interval === 'number' ? rec.interval : 1,
    daysOfWeek: Array.isArray(rec.daysOfWeek) ? rec.daysOfWeek as number[] : undefined,
    dayOfMonth: typeof rec.dayOfMonth === 'number' ? rec.dayOfMonth : undefined,
    endDate: rec.endDate ? new Date(rec.endDate as string) : undefined,
    count: typeof rec.count === 'number' ? rec.count : undefined,
  };
};

/**
 * Generate next occurrence date based on recurrence pattern
 */
export const getNextOccurrence = (baseDate: Date, pattern: RecurrencePattern): Date | null => {
  const next = new Date(baseDate);

  switch (pattern.frequency) {
    case 'daily':
      next.setDate(next.getDate() + pattern.interval);
      break;
    case 'weekly':
      next.setDate(next.getDate() + (pattern.interval * 7));
      break;
    case 'monthly':
      next.setMonth(next.getMonth() + pattern.interval);
      break;
    case 'yearly':
      next.setFullYear(next.getFullYear() + pattern.interval);
      break;
    default:
      return null;
  }

  // Check if we've exceeded the end date or count
  if (pattern.endDate && next > pattern.endDate) {
    return null;
  }

  return next;
};