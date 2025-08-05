import { Request, Response } from 'express';
import { EnhancedOpenAIService, ConversationContext } from '@/services/enhancedOpenaiService';
import { CategoryService } from '@/services/categoryService';
import { EventService } from '@/services/eventService';
import { asyncHandler } from '@/middleware/errorHandler';
import { logger } from '@/utils/logger';
import { z } from 'zod';

// Validation schemas
const parseTaskSchema = z.object({
  text: z.string().min(1).max(500),
  context: z.object({
    timezone: z.string().optional(),
    language: z.enum(['pl', 'en']).optional(),
    userPreferences: z.record(z.any()).optional()
  }).optional()
});

const voiceInputSchema = z.object({
  transcript: z.string().min(1).max(500),
  confidence: z.number().min(0).max(1),
  alternatives: z.array(z.string()).optional(),
  language: z.enum(['pl', 'en'])
});

const conversationSchema = z.object({
  message: z.string().min(1).max(1000),
  conversationId: z.string().optional(),
  language: z.enum(['pl', 'en']).optional()
});

const contextualSuggestionsSchema = z.object({
  userEnergyLevel: z.enum(['low', 'medium', 'high']).optional(),
  recentActivity: z.string().optional(),
  weatherData: z.object({
    condition: z.string(),
    temperature: z.number()
  }).optional(),
  calendarDensity: z.enum(['light', 'moderate', 'heavy']).optional()
});

/**
 * Enhanced AI controller with sophisticated prompt system
 */
export class EnhancedAIController {
  
  /**
   * Parse natural language text into structured event data with Polish/English support
   */
  static parseTaskAdvanced = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const validatedData = parseTaskSchema.parse(req.body);
    const { text, context } = validatedData;

    try {
      // Get user's categories and recent events for context
      const [userCategories, recentEvents] = await Promise.all([
        CategoryService.getCategories(req.user.id),
        EventService.getEvents(req.user.id, {
          startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Last 7 days
          endDate: new Date(),
          limit: 10
        })
      ]);

      // Enhanced context with user data
      const enhancedContext = {
        ...context,
        userCategories: userCategories.map(c => ({ name: c.name, color: c.color })),
        currentTime: new Date(),
        recentEvents: recentEvents.events.map(e => ({
          title: e.title,
          startTime: e.startTime,
          category: e.category?.name
        }))
      };

      const parsedTask = await EnhancedOpenAIService.parseTaskAdvanced(text, enhancedContext);

      res.json({
        success: true,
        message: 'Task parsed successfully with enhanced analysis',
        data: parsedTask,
        metadata: {
          processingTime: Date.now(),
          contextFactors: {
            categoriesUsed: userCategories.length,
            recentEventsConsidered: recentEvents.events.length,
            language: parsedTask.language
          }
        }
      });
    } catch (error) {
      logger.error('Enhanced task parsing error:', error);
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to parse task'
      });
    }
  });

  /**
   * Generate contextual suggestions based on user patterns and current context
   */
  static getContextualSuggestions = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const validatedContext = contextualSuggestionsSchema.parse(req.body);

    try {
      const suggestions = await EnhancedOpenAIService.generateContextualSuggestions(
        req.user.id,
        {
          currentTime: new Date(),
          ...validatedContext
        }
      );

      res.json({
        success: true,
        message: 'Contextual suggestions generated successfully',
        data: suggestions,
        metadata: {
          suggestionCount: suggestions.length,
          averageConfidence: suggestions.reduce((sum, s) => sum + s.confidence, 0) / suggestions.length,
          suggestionTypes: [...new Set(suggestions.map(s => s.type))]
        }
      });
    } catch (error) {
      logger.error('Contextual suggestions generation error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate contextual suggestions'
      });
    }
  });

  /**
   * Generate habit insights and productivity patterns
   */
  static getHabitInsights = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const timeframe = (req.query.timeframe as 'week' | 'month' | 'quarter') || 'month';

    try {
      const insights = await EnhancedOpenAIService.generateHabitInsights(req.user.id, timeframe);

      res.json({
        success: true,
        message: 'Habit insights generated successfully',
        data: insights,
        metadata: {
          timeframe,
          patternCount: insights.patterns.length,
          habitInsightCount: insights.habits.length,
          averagePatternConfidence: insights.patterns.reduce((sum, p) => sum + p.confidence, 0) / insights.patterns.length || 0,
          analysisScope: timeframe
        }
      });
    } catch (error) {
      logger.error('Habit insights generation error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate habit insights'
      });
    }
  });

  /**
   * Handle conversational AI with context management
   */
  static handleConversation = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const validatedData = conversationSchema.parse(req.body);
    const { message, conversationId, language = 'en' } = validatedData;

    try {
      // Get or create conversation context
      let conversationContext: ConversationContext;
      
      if (conversationId) {
        // In a real implementation, you would load this from a database or cache
        // For now, we'll create a minimal context
        conversationContext = {
          conversationId,
          userId: req.user.id,
          language,
          messageHistory: [], // Would be loaded from storage
          currentContext: {
            activeTopics: [],
            pendingActions: [],
            userPreferences: {},
            calendarSummary: await this.getCalendarSummary(req.user.id)
          }
        };
      } else {
        // Create new conversation
        conversationContext = {
          conversationId: `conv_${Date.now()}_${req.user.id}`,
          userId: req.user.id,
          language,
          messageHistory: [],
          currentContext: {
            activeTopics: [],
            pendingActions: [],
            userPreferences: {},
            calendarSummary: await this.getCalendarSummary(req.user.id)
          }
        };
      }

      const result = await EnhancedOpenAIService.handleConversationalQuery(conversationContext, message);

      // In a real implementation, you would save the updated context to storage

      res.json({
        success: true,
        message: 'Conversation handled successfully',
        data: {
          response: result.response,
          conversationId: result.updatedContext.conversationId,
          actions: result.actions,
          suggestedFollowUps: result.suggestedFollowUps
        },
        metadata: {
          language,
          hasActions: !!result.actions?.length,
          messageCount: result.updatedContext.messageHistory.length
        }
      });
    } catch (error) {
      logger.error('Conversation handling error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to handle conversation'
      });
    }
  });

  /**
   * Process voice input with Polish/English optimization
   */
  static processVoiceInput = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const validatedData = voiceInputSchema.parse(req.body);

    try {
      const result = await EnhancedOpenAIService.processVoiceInput(
        validatedData.transcript,
        {
          ...validatedData,
          userId: req.user.id
        }
      );

      res.json({
        success: true,
        message: 'Voice input processed successfully',
        data: result,
        metadata: {
          originalTranscript: validatedData.transcript,
          originalConfidence: validatedData.confidence,
          language: validatedData.language,
          processingTime: Date.now()
        }
      });
    } catch (error) {
      logger.error('Voice input processing error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to process voice input'
      });
    }
  });

  /**
   * Get comprehensive AI features and capabilities
   */
  static getAICapabilities = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const capabilities = {
      naturalLanguageParsing: {
        name: 'Advanced Natural Language Parsing',
        description: 'Parse complex Polish and English calendar expressions',
        languages: ['pl', 'en'],
        features: [
          'Relative date parsing (jutro, za tydzień)',
          'Recurring pattern detection',
          'Priority inference',
          'Participant extraction',
          'Location detection',
          'Duration calculation'
        ],
        endpoint: '/api/ai/enhanced/parse-task',
        available: !!process.env.OPENAI_API_KEY
      },
      contextualSuggestions: {
        name: 'Contextual Event Suggestions',
        description: 'AI-powered suggestions based on patterns, context, and user behavior',
        features: [
          'Energy level optimization',
          'Calendar density analysis',
          'Weather-aware suggestions',
          'Productivity pattern recognition',
          'Habit building recommendations',
          'Break and wellness reminders'
        ],
        endpoint: '/api/ai/enhanced/contextual-suggestions',
        available: !!process.env.OPENAI_API_KEY
      },
      habitInsights: {
        name: 'Habit Learning & Productivity Analysis',
        description: 'Deep analysis of productivity patterns and habit formation',
        features: [
          'Completion time accuracy analysis',
          'Optimal scheduling windows',
          'Energy correlation patterns',
          'Task sequence effectiveness',
          'Work-life balance indicators',
          'Personalized recommendations'
        ],
        endpoint: '/api/ai/enhanced/habit-insights',
        available: !!process.env.OPENAI_API_KEY
      },
      conversationalAI: {
        name: 'Conversational Calendar Assistant',
        description: 'Natural conversation with context awareness',
        languages: ['pl', 'en'],
        features: [
          'Multi-turn conversations',
          'Context preservation',
          'Action execution',
          'Follow-up suggestions',
          'Clarification handling',
          'Natural language responses'
        ],
        endpoint: '/api/ai/enhanced/conversation',
        available: !!process.env.OPENAI_API_KEY
      },
      voiceOptimization: {
        name: 'Voice Input Optimization',
        description: 'Optimized voice processing for Polish and English',
        languages: ['pl', 'en'],
        features: [
          'Speech recognition error correction',
          'Intent classification',
          'Ambiguity resolution',
          'Language-specific patterns',
          'Confidence scoring',
          'Action suggestions'
        ],
        endpoint: '/api/ai/enhanced/voice-input',
        available: !!process.env.OPENAI_API_KEY
      }
    };

    const systemStatus = {
      aiEnabled: !!process.env.OPENAI_API_KEY,
      supportedLanguages: ['pl', 'en'],
      totalCapabilities: Object.keys(capabilities).length,
      availableCapabilities: Object.values(capabilities).filter(cap => cap.available).length,
      enhancedPromptSystem: true,
      contextAwareness: true,
      habitLearning: true
    };

    res.json({
      success: true,
      message: 'AI capabilities retrieved successfully',
      data: {
        capabilities,
        systemStatus,
        version: '2.0.0',
        lastUpdated: new Date().toISOString()
      }
    });
  });

  /**
   * Helper method to get calendar summary for conversation context
   */
  private static async getCalendarSummary(userId: string) {
    try {
      const today = new Date();
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const [todayEvents, upcomingEvents] = await Promise.all([
        EventService.getEvents(userId, {
          startDate: today,
          endDate: tomorrow,
          limit: 20
        }),
        EventService.getUpcomingEvents(userId, 7)
      ]);

      return {
        todayEvents: todayEvents.events.length,
        upcomingEvents: upcomingEvents.length,
        freeTimeSlots: [] // Would calculate actual free slots
      };
    } catch (error) {
      logger.error('Error getting calendar summary:', error);
      return {
        todayEvents: 0,
        upcomingEvents: 0,
        freeTimeSlots: []
      };
    }
  }
}