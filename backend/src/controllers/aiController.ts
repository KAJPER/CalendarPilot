import { Request, Response } from 'express';
import { OpenAIService } from '@/services/openaiService';
import { CategoryService } from '@/services/categoryService';
import { asyncHandler } from '@/middleware/errorHandler';
import { logger } from '@/utils/logger';

/**
 * AI controller class for OpenAI-powered features
 */
export class AIController {
  /**
   * Parse natural language text into structured event data
   */
  static parseTask = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const { text, context } = req.body;

    // Get user's categories for context
    const userCategories = await CategoryService.getCategories(req.user.id);

    // Add user context
    const enhancedContext = {
      ...context,
      userCategories: userCategories.map(c => ({ name: c.name, color: c.color })),
      currentTime: new Date()
    };

    const parsedTask = await OpenAIService.parseTask(text, enhancedContext);

    res.json({
      success: true,
      message: 'Task parsed successfully',
      data: parsedTask
    });
  });

  /**
   * Generate productivity insights
   */
  static getProductivityInsights = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const timeframe = (req.query.timeframe as 'week' | 'month') || 'week';
    
    const insights = await OpenAIService.generateProductivityInsights(req.user.id, timeframe);

    res.json({
      success: true,
      message: 'Productivity insights generated successfully',
      data: insights
    });
  });

  /**
   * Generate smart event suggestions
   */
  static getEventSuggestions = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const suggestions = await OpenAIService.generateEventSuggestions(req.user.id);

    res.json({
      success: true,
      message: 'Event suggestions generated successfully',
      data: suggestions
    });
  });

  /**
   * Generate meeting agenda
   */
  static generateMeetingAgenda = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const { eventTitle, description, duration, attendees } = req.body;

    const agenda = await OpenAIService.generateMeetingAgenda(
      eventTitle,
      description,
      duration,
      attendees
    );

    res.json({
      success: true,
      message: 'Meeting agenda generated successfully',
      data: agenda
    });
  });

  /**
   * Get AI-powered schedule optimization suggestions
   */
  static getScheduleOptimization = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    // This could be extended to provide schedule optimization suggestions
    // For now, we'll combine insights and suggestions
    const [insights, suggestions] = await Promise.all([
      OpenAIService.generateProductivityInsights(req.user.id, 'week'),
      OpenAIService.generateEventSuggestions(req.user.id)
    ]);

    res.json({
      success: true,
      message: 'Schedule optimization data retrieved successfully',
      data: {
        insights,
        suggestions,
        optimizationTips: [
          {
            type: 'time_blocking',
            title: 'Time Blocking',
            description: 'Group similar tasks together to minimize context switching',
            priority: 'medium'
          },
          {
            type: 'buffer_time',
            title: 'Buffer Time',
            description: 'Add 15-minute buffers between meetings to avoid running late',
            priority: 'high'
          },
          {
            type: 'energy_management',
            title: 'Energy Management',
            description: 'Schedule demanding tasks during your peak energy hours',
            priority: 'high'
          }
        ]
      }
    });
  });

  /**
   * Chat with AI about calendar and productivity
   */
  static chatWithAI = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const { message, conversationHistory } = req.body;

    // This is a placeholder for a more comprehensive chat system
    // In a full implementation, you would:
    // 1. Maintain conversation context
    // 2. Access user's calendar data as needed
    // 3. Provide more sophisticated responses

    logger.info('AI chat request:', { userId: req.user.id, message });

    // For now, return a simple response indicating the feature is available
    res.json({
      success: true,
      message: 'AI chat response generated',
      data: {
        response: "I'm your AI calendar assistant! I can help you parse tasks, generate insights, and optimize your schedule. Try asking me to 'parse this task: Meeting with team tomorrow at 2pm' or 'give me productivity insights'.",
        conversationId: `conv_${Date.now()}`,
        suggestions: [
          "Parse a natural language task",
          "Get productivity insights",
          "Generate event suggestions",
          "Create a meeting agenda"
        ]
      }
    });
  });

  /**
   * Get available AI features and their usage
   */
  static getAIFeatures = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const features = [
      {
        id: 'task_parsing',
        name: 'Natural Language Task Parsing',
        description: 'Convert natural language into structured calendar events',
        endpoint: '/api/ai/parse-task',
        available: !!process.env.OPENAI_API_KEY
      },
      {
        id: 'productivity_insights',
        name: 'Productivity Insights',
        description: 'AI-generated insights about your productivity patterns',
        endpoint: '/api/ai/insights',
        available: !!process.env.OPENAI_API_KEY
      },
      {
        id: 'event_suggestions',
        name: 'Smart Event Suggestions',
        description: 'AI-powered suggestions for calendar events based on your patterns',
        endpoint: '/api/ai/suggestions',
        available: !!process.env.OPENAI_API_KEY
      },
      {
        id: 'meeting_agenda',
        name: 'Meeting Agenda Generation',
        description: 'Generate structured meeting agendas based on event details',
        endpoint: '/api/ai/meeting-agenda',
        available: !!process.env.OPENAI_API_KEY
      },
      {
        id: 'schedule_optimization',
        name: 'Schedule Optimization',
        description: 'Get recommendations for optimizing your schedule',
        endpoint: '/api/ai/schedule-optimization',
        available: !!process.env.OPENAI_API_KEY
      }
    ];

    res.json({
      success: true,
      message: 'AI features retrieved successfully',
      data: {
        features,
        aiEnabled: !!process.env.OPENAI_API_KEY,
        totalFeatures: features.length,
        availableFeatures: features.filter(f => f.available).length
      }
    });
  });
}