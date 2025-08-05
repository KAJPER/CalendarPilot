import { Request, Response } from 'express';
import { GoalService } from '@/services/goalService';
import { asyncHandler } from '@/middleware/errorHandler';
import { logger } from '@/utils/logger';

/**
 * Goal controller class
 */
export class GoalController {
  /**
   * Get all goals for authenticated user
   */
  static getGoals = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const goals = await GoalService.getUserGoals(req.user.id);

    res.json({
      success: true,
      message: 'Goals retrieved successfully',
      data: { goals }
    });
  });

  /**
   * Get single goal by ID
   */
  static getGoal = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const { goalId } = req.params;
    const goal = await GoalService.getGoalById(goalId, req.user.id);

    res.json({
      success: true,
      message: 'Goal retrieved successfully',
      data: { goal }
    });
  });

  /**
   * Create new goal
   */
  static createGoal = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const { title, description, target, current, unit, deadline, priority, category } = req.body;

    const goal = await GoalService.createGoal({
      title,
      description,
      target,
      current: current || 0,
      unit,
      deadline: new Date(deadline),
      priority,
      category,
      userId: req.user.id
    });

    res.status(201).json({
      success: true,
      message: 'Goal created successfully',
      data: { goal }
    });
  });

  /**
   * Update existing goal
   */
  static updateGoal = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const { goalId } = req.params;
    const { title, description, target, current, unit, deadline, priority, category } = req.body;

    const goal = await GoalService.updateGoal(goalId, req.user.id, {
      title,
      description,
      target,
      current,
      unit,
      deadline: deadline ? new Date(deadline) : undefined,
      priority,
      category
    });

    res.json({
      success: true,
      message: 'Goal updated successfully',
      data: { goal }
    });
  });

  /**
   * Delete goal
   */
  static deleteGoal = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const { goalId } = req.params;
    await GoalService.deleteGoal(goalId, req.user.id);

    res.json({
      success: true,
      message: 'Goal deleted successfully'
    });
  });

  /**
   * Update goal progress
   */
  static updateProgress = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const { goalId } = req.params;
    const { progress } = req.body;

    const goal = await GoalService.updateProgress(goalId, req.user.id, progress);

    res.json({
      success: true,
      message: 'Goal progress updated successfully',
      data: { goal }
    });
  });

  /**
   * Get goal statistics
   */
  static getGoalStats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const stats = await GoalService.getGoalStats(req.user.id);

    res.json({
      success: true,
      message: 'Goal statistics retrieved successfully',
      data: { stats }
    });
  });
}