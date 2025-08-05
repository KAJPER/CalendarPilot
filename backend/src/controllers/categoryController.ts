import { Request, Response } from 'express';
import { CategoryService } from '@/services/categoryService';
import { asyncHandler } from '@/middleware/errorHandler';

/**
 * Category controller class
 */
export class CategoryController {
  /**
   * Create a new category
   */
  static createCategory = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const category = await CategoryService.createCategory(req.user.id, req.body);

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: category
    });
  });

  /**
   * Get all categories for user
   */
  static getCategories = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const includeStats = req.query.includeStats === 'true';
    const categories = await CategoryService.getCategories(req.user.id, includeStats);

    res.json({
      success: true,
      message: 'Categories retrieved successfully',
      data: categories
    });
  });

  /**
   * Get category by ID
   */
  static getCategoryById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const { id } = req.params;
    const category = await CategoryService.getCategoryById(req.user.id, id);

    res.json({
      success: true,
      message: 'Category retrieved successfully',
      data: category
    });
  });

  /**
   * Update category
   */
  static updateCategory = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const { id } = req.params;
    const category = await CategoryService.updateCategory(req.user.id, id, req.body);

    res.json({
      success: true,
      message: 'Category updated successfully',
      data: category
    });
  });

  /**
   * Delete category
   */
  static deleteCategory = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const { id } = req.params;
    await CategoryService.deleteCategory(req.user.id, id);

    res.json({
      success: true,
      message: 'Category deleted successfully'
    });
  });

  /**
   * Get category statistics
   */
  static getCategoryStats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const stats = await CategoryService.getCategoryStats(req.user.id);

    res.json({
      success: true,
      message: 'Category statistics retrieved successfully',
      data: stats
    });
  });

  /**
   * Reassign events from one category to another
   */
  static reassignEvents = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const { fromCategoryId } = req.params;
    const { toCategoryId } = req.body;

    const result = await CategoryService.reassignEvents(req.user.id, fromCategoryId, toCategoryId);

    res.json({
      success: true,
      message: `${result.updatedCount} events reassigned successfully`,
      data: result
    });
  });

  /**
   * Get categories with recent activity
   */
  static getCategoriesWithActivity = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const days = req.query.days ? parseInt(req.query.days as string) : 30;
    const categories = await CategoryService.getCategoriesWithActivity(req.user.id, days);

    res.json({
      success: true,
      message: 'Categories with activity retrieved successfully',
      data: categories
    });
  });
}