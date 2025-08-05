import { Request, Response } from 'express';
import { AISuggestionService } from '@/services/aiSuggestionService';
import { asyncHandler } from '@/middleware/errorHandler';
import { logger } from '@/utils/logger';

/**
 * AI controller class
 */
export class AIController {
  /**
   * Generate AI suggestions based on user data
   */
  static generateSuggestions = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const { events, goals, language } = req.body;

    const suggestions = await AISuggestionService.generateSuggestions({
      userId: req.user.id,
      events: events || [],
      goals: goals || [],
      language: language || 'en'
    });

    res.json({
      success: true,
      message: 'AI suggestions generated successfully',
      data: { suggestions }
    });
  });

  /**
   * Apply a suggestion
   */
  static applySuggestion = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const { suggestionId } = req.params;

    await AISuggestionService.applySuggestion(suggestionId, req.user.id);

    res.json({
      success: true,
      message: 'Suggestion applied successfully'
    });
  });

  /**
   * Dismiss a suggestion
   */
  static dismissSuggestion = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const { suggestionId } = req.params;

    await AISuggestionService.dismissSuggestion(suggestionId, req.user.id);

    res.json({
      success: true,
      message: 'Suggestion dismissed successfully'
    });
  });

  /**
   * Get user's AI suggestions history
   */
  static getSuggestions = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const suggestions = await AISuggestionService.getUserSuggestions(req.user.id);

    res.json({
      success: true,
      message: 'AI suggestions retrieved successfully',
      data: { suggestions }
    });
  });

  /**
   * Get AI insights and analytics
   */
  static getInsights = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const insights = await AISuggestionService.generateInsights(req.user.id);

    res.json({
      success: true,
      message: 'AI insights generated successfully',
      data: { insights }
    });
  });
}