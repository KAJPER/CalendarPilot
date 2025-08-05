import { prisma } from '@/utils/database';
import { AppError } from '@/middleware/errorHandler';
import { logger } from '@/utils/logger';
import { Category } from '@prisma/client';

export interface CreateCategoryData {
  name: string;
  color?: string;
}

export interface UpdateCategoryData {
  name?: string;
  color?: string;
}

export interface CategoryWithStats extends Category {
  _count?: {
    events: number;
  };
}

/**
 * Category service class
 */
export class CategoryService {
  /**
   * Create a new category
   */
  static async createCategory(userId: string, data: CreateCategoryData): Promise<Category> {
    const { name, color = '#3B82F6' } = data;

    // Check if category with same name already exists for user
    const existingCategory = await prisma.category.findFirst({
      where: { 
        name: name.trim(),
        userId 
      }
    });

    if (existingCategory) {
      throw new AppError('Category with this name already exists', 409);
    }

    try {
      const category = await prisma.category.create({
        data: {
          name: name.trim(),
          color,
          userId
        }
      });

      logger.info('Category created:', { categoryId: category.id, userId, name });

      return category;
    } catch (error) {
      logger.error('Category creation error:', error);
      throw new AppError('Failed to create category', 500);
    }
  }

  /**
   * Get all categories for a user
   */
  static async getCategories(userId: string, includeStats: boolean = false): Promise<CategoryWithStats[]> {
    try {
      const categories = await prisma.category.findMany({
        where: { userId },
        orderBy: { name: 'asc' },
        ...(includeStats && {
          include: {
            _count: {
              select: { events: true }
            }
          }
        })
      });

      return categories;
    } catch (error) {
      logger.error('Get categories error:', error);
      throw new AppError('Failed to retrieve categories', 500);
    }
  }

  /**
   * Get category by ID
   */
  static async getCategoryById(userId: string, categoryId: string): Promise<CategoryWithStats> {
    try {
      const category = await prisma.category.findFirst({
        where: { 
          id: categoryId, 
          userId 
        },
        include: {
          _count: {
            select: { events: true }
          }
        }
      });

      if (!category) {
        throw new AppError('Category not found', 404);
      }

      return category;
    } catch (error) {
      if (error instanceof AppError) throw error;
      logger.error('Get category by ID error:', error);
      throw new AppError('Failed to retrieve category', 500);
    }
  }

  /**
   * Update category
   */
  static async updateCategory(userId: string, categoryId: string, data: UpdateCategoryData): Promise<Category> {
    // Check if category exists and user owns it
    await this.getCategoryById(userId, categoryId);

    // If name is being updated, check for duplicates
    if (data.name) {
      const existingCategory = await prisma.category.findFirst({
        where: { 
          name: data.name.trim(),
          userId,
          id: { not: categoryId } // Exclude current category
        }
      });

      if (existingCategory) {
        throw new AppError('Category with this name already exists', 409);
      }
    }

    try {
      const category = await prisma.category.update({
        where: { id: categoryId },
        data: {
          ...(data.name && { name: data.name.trim() }),
          ...(data.color && { color: data.color })
        }
      });

      logger.info('Category updated:', { categoryId, userId });

      return category;
    } catch (error) {
      logger.error('Category update error:', error);
      throw new AppError('Failed to update category', 500);
    }
  }

  /**
   * Delete category
   */
  static async deleteCategory(userId: string, categoryId: string): Promise<void> {
    // Check if category exists and user owns it
    const category = await this.getCategoryById(userId, categoryId);

    // Check if category has events
    if (category._count && category._count.events > 0) {
      throw new AppError('Cannot delete category that has events. Please reassign or delete the events first.', 400);
    }

    try {
      await prisma.category.delete({
        where: { id: categoryId }
      });

      logger.info('Category deleted:', { categoryId, userId });
    } catch (error) {
      logger.error('Category deletion error:', error);
      throw new AppError('Failed to delete category', 500);
    }
  }

  /**
   * Get category usage statistics
   */
  static async getCategoryStats(userId: string): Promise<{
    totalCategories: number;
    categoriesWithEvents: number;
    categoryUsage: Array<{
      id: string;
      name: string;
      color: string;
      eventCount: number;
      completedEvents: number;
      upcomingEvents: number;
    }>;
  }> {
    try {
      const categories = await prisma.category.findMany({
        where: { userId },
        include: {
          events: {
            select: {
              id: true,
              status: true,
              startTime: true
            }
          }
        }
      });

      const now = new Date();
      const categoryUsage = categories.map(category => {
        const events = category.events;
        const completedEvents = events.filter(e => e.status === 'COMPLETED').length;
        const upcomingEvents = events.filter(e => 
          new Date(e.startTime) > now && 
          e.status === 'SCHEDULED'
        ).length;

        return {
          id: category.id,
          name: category.name,
          color: category.color,
          eventCount: events.length,
          completedEvents,
          upcomingEvents
        };
      });

      const totalCategories = categories.length;
      const categoriesWithEvents = categories.filter(c => c.events.length > 0).length;

      return {
        totalCategories,
        categoriesWithEvents,
        categoryUsage: categoryUsage.sort((a, b) => b.eventCount - a.eventCount)
      };
    } catch (error) {
      logger.error('Category stats error:', error);
      throw new AppError('Failed to retrieve category statistics', 500);
    }
  }

  /**
   * Reassign events from one category to another
   */
  static async reassignEvents(
    userId: string, 
    fromCategoryId: string, 
    toCategoryId?: string
  ): Promise<{ updatedCount: number }> {
    // Verify user owns the source category
    await this.getCategoryById(userId, fromCategoryId);

    // If target category is provided, verify user owns it
    if (toCategoryId) {
      await this.getCategoryById(userId, toCategoryId);
    }

    try {
      const result = await prisma.event.updateMany({
        where: {
          userId,
          categoryId: fromCategoryId
        },
        data: {
          categoryId: toCategoryId || null
        }
      });

      logger.info('Events reassigned:', { 
        fromCategoryId, 
        toCategoryId, 
        count: result.count, 
        userId 
      });

      return { updatedCount: result.count };
    } catch (error) {
      logger.error('Event reassignment error:', error);
      throw new AppError('Failed to reassign events', 500);
    }
  }

  /**
   * Get categories with recent activity
   */
  static async getCategoriesWithActivity(userId: string, days: number = 30): Promise<Array<{
    id: string;
    name: string;
    color: string;
    recentEventCount: number;
    lastEventDate: Date | null;
  }>> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    try {
      const categories = await prisma.category.findMany({
        where: { userId },
        include: {
          events: {
            where: {
              createdAt: { gte: cutoffDate }
            },
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: {
              createdAt: true
            }
          },
          _count: {
            select: {
              events: {
                where: {
                  createdAt: { gte: cutoffDate }
                }
              }
            }
          }
        }
      });

      return categories.map(category => ({
        id: category.id,
        name: category.name,
        color: category.color,
        recentEventCount: category._count.events,
        lastEventDate: category.events[0]?.createdAt || null
      })).sort((a, b) => b.recentEventCount - a.recentEventCount);
    } catch (error) {
      logger.error('Categories with activity error:', error);
      throw new AppError('Failed to retrieve category activity', 500);
    }
  }
}