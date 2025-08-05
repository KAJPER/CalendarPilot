import { prisma } from '@/utils/database';
import { AppError } from '@/middleware/errorHandler';
import { logger } from '@/utils/logger';

export interface CreateGoalData {
  title: string;
  description?: string;
  target: number;
  current: number;
  unit: string;
  deadline: Date;
  priority: string;
  category: string;
  userId: string;
}

export interface UpdateGoalData {
  title?: string;
  description?: string;
  target?: number;
  current?: number;
  unit?: string;
  deadline?: Date;
  priority?: string;
  category?: string;
}

export interface GoalStats {
  total: number;
  active: number;
  completed: number;
  overdue: number;
  averageProgress: number;
  completionRate: number;
  categoriesBreakdown: Record<string, number>;
  priorityBreakdown: Record<string, number>;
}

/**
 * Goal service class
 */
export class GoalService {
  /**
   * Get all goals for a user
   */
  static async getUserGoals(userId: string) {
    try {
      const goals = await prisma.$queryRaw`
        SELECT 
          id,
          title,
          description,
          target,
          current,
          unit,
          deadline,
          priority,
          category,
          createdAt,
          updatedAt
        FROM goals 
        WHERE userId = ${userId}
        ORDER BY createdAt DESC
      `;

      logger.info('Goals retrieved for user:', { userId, count: Array.isArray(goals) ? goals.length : 0 });

      return goals;
    } catch (error) {
      logger.error('Error retrieving goals:', error);
      throw new AppError('Failed to retrieve goals', 500);
    }
  }

  /**
   * Get single goal by ID
   */
  static async getGoalById(goalId: string, userId: string) {
    try {
      const goal = await prisma.$queryRaw`
        SELECT 
          id,
          title,
          description,
          target,
          current,
          unit,
          deadline,
          priority,
          category,
          createdAt,
          updatedAt
        FROM goals 
        WHERE id = ${goalId} AND userId = ${userId}
      `;

      const goals = Array.isArray(goal) ? goal : [];
      if (goals.length === 0) {
        throw new AppError('Goal not found', 404);
      }

      return goals[0];
    } catch (error) {
      if (error instanceof AppError) throw error;
      logger.error('Error retrieving goal:', error);
      throw new AppError('Failed to retrieve goal', 500);
    }
  }

  /**
   * Create new goal
   */
  static async createGoal(data: CreateGoalData) {
    const { title, description, target, current, unit, deadline, priority, category, userId } = data;

    try {
      const goalId = `goal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      await prisma.$executeRaw`
        INSERT INTO goals (
          id, title, description, target, current, unit, deadline, priority, category, userId, createdAt, updatedAt
        ) VALUES (
          ${goalId}, ${title}, ${description || ''}, ${target}, ${current}, ${unit}, 
          ${deadline.toISOString()}, ${priority}, ${category}, ${userId}, 
          ${new Date().toISOString()}, ${new Date().toISOString()}
        )
      `;

      const createdGoal = await this.getGoalById(goalId, userId);

      logger.info('Goal created successfully:', { goalId, userId, title });

      return createdGoal;
    } catch (error) {
      logger.error('Goal creation error:', error);
      throw new AppError('Failed to create goal', 500);
    }
  }

  /**
   * Update existing goal
   */
  static async updateGoal(goalId: string, userId: string, data: UpdateGoalData) {
    try {
      // First check if goal exists and belongs to user
      await this.getGoalById(goalId, userId);

      const updates: string[] = [];
      const values: any[] = [];

      if (data.title !== undefined) {
        updates.push('title = ?');
        values.push(data.title);
      }
      if (data.description !== undefined) {
        updates.push('description = ?');
        values.push(data.description || '');
      }
      if (data.target !== undefined) {
        updates.push('target = ?');
        values.push(data.target);
      }
      if (data.current !== undefined) {
        updates.push('current = ?');
        values.push(data.current);
      }
      if (data.unit !== undefined) {
        updates.push('unit = ?');
        values.push(data.unit);
      }
      if (data.deadline !== undefined) {
        updates.push('deadline = ?');
        values.push(data.deadline.toISOString());
      }
      if (data.priority !== undefined) {
        updates.push('priority = ?');
        values.push(data.priority);
      }
      if (data.category !== undefined) {
        updates.push('category = ?');
        values.push(data.category);
      }

      updates.push('updatedAt = ?');
      values.push(new Date().toISOString());

      values.push(goalId, userId);

      const updateQuery = `
        UPDATE goals 
        SET ${updates.join(', ')} 
        WHERE id = ? AND userId = ?
      `;

      await prisma.$executeRawUnsafe(updateQuery, ...values);

      const updatedGoal = await this.getGoalById(goalId, userId);

      logger.info('Goal updated successfully:', { goalId, userId });

      return updatedGoal;
    } catch (error) {
      if (error instanceof AppError) throw error;
      logger.error('Goal update error:', error);
      throw new AppError('Failed to update goal', 500);
    }
  }

  /**
   * Delete goal
   */
  static async deleteGoal(goalId: string, userId: string) {
    try {
      // First check if goal exists and belongs to user
      await this.getGoalById(goalId, userId);

      await prisma.$executeRaw`
        DELETE FROM goals 
        WHERE id = ${goalId} AND userId = ${userId}
      `;

      logger.info('Goal deleted successfully:', { goalId, userId });
    } catch (error) {
      if (error instanceof AppError) throw error;
      logger.error('Goal deletion error:', error);
      throw new AppError('Failed to delete goal', 500);
    }
  }

  /**
   * Update goal progress
   */
  static async updateProgress(goalId: string, userId: string, progress: number) {
    try {
      await prisma.$executeRaw`
        UPDATE goals 
        SET current = ${progress}, updatedAt = ${new Date().toISOString()}
        WHERE id = ${goalId} AND userId = ${userId}
      `;

      const updatedGoal = await this.getGoalById(goalId, userId);

      logger.info('Goal progress updated:', { goalId, userId, progress });

      return updatedGoal;
    } catch (error) {
      logger.error('Goal progress update error:', error);
      throw new AppError('Failed to update goal progress', 500);
    }
  }

  /**
   * Get goal statistics for user
   */
  static async getGoalStats(userId: string): Promise<GoalStats> {
    try {
      const goals = await this.getUserGoals(userId) as any[];
      const now = new Date();

      const stats: GoalStats = {
        total: goals.length,
        active: 0,
        completed: 0,
        overdue: 0,
        averageProgress: 0,
        completionRate: 0,
        categoriesBreakdown: {},
        priorityBreakdown: {}
      };

      if (goals.length === 0) {
        return stats;
      }

      let totalProgress = 0;

      goals.forEach(goal => {
        const progress = goal.current / goal.target;
        totalProgress += Math.min(progress, 1);

        // Categorize goals
        if (goal.current >= goal.target) {
          stats.completed++;
        } else if (new Date(goal.deadline) < now) {
          stats.overdue++;
        } else {
          stats.active++;
        }

        // Category breakdown
        stats.categoriesBreakdown[goal.category] = (stats.categoriesBreakdown[goal.category] || 0) + 1;

        // Priority breakdown
        stats.priorityBreakdown[goal.priority] = (stats.priorityBreakdown[goal.priority] || 0) + 1;
      });

      stats.averageProgress = totalProgress / goals.length;
      stats.completionRate = stats.completed / goals.length;

      logger.info('Goal statistics calculated:', { userId, stats });

      return stats;
    } catch (error) {
      logger.error('Error calculating goal statistics:', error);
      throw new AppError('Failed to calculate goal statistics', 500);
    }
  }

  /**
   * Create goals table if it doesn't exist (SQLite)
   */
  static async initializeGoalsTable() {
    try {
      await prisma.$executeRaw`
        CREATE TABLE IF NOT EXISTS goals (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          description TEXT,
          target REAL NOT NULL,
          current REAL DEFAULT 0,
          unit TEXT NOT NULL,
          deadline TEXT NOT NULL,
          priority TEXT DEFAULT 'p3',
          category TEXT NOT NULL,
          userId TEXT NOT NULL,
          createdAt TEXT NOT NULL,
          updatedAt TEXT NOT NULL
        )
      `;

      await prisma.$executeRaw`
        CREATE INDEX IF NOT EXISTS idx_goals_userId ON goals(userId)
      `;

      await prisma.$executeRaw`
        CREATE INDEX IF NOT EXISTS idx_goals_deadline ON goals(deadline)
      `;

      logger.info('Goals table initialized successfully');
    } catch (error) {
      logger.error('Error initializing goals table:', error);
      throw new AppError('Failed to initialize goals table', 500);
    }
  }
}