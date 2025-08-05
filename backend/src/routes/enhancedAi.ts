import { Router } from 'express';
import { EnhancedAIController } from '@/controllers/enhancedAiController';
import { authenticate } from '@/middleware/auth';
import { validateRequest } from '@/middleware/validation';
import {
  ParseTaskRequestSchema,
  VoiceInputRequestSchema,
  ConversationRequestSchema,
  ContextualSuggestionsRequestSchema
} from '@/schemas/aiSchemas';

const router = Router();

/**
 * Enhanced AI routes with sophisticated prompt system
 * All routes require authentication
 */

// Apply authentication middleware to all routes
router.use(authenticate);

/**
 * @route   POST /api/ai/enhanced/parse-task
 * @desc    Parse natural language text into structured event data (Polish/English)
 * @access  Private
 * @body    { text: string, context?: { timezone?, language?, userPreferences? } }
 */
router.post(
  '/parse-task',
  validateRequest({ body: ParseTaskRequestSchema }),
  EnhancedAIController.parseTaskAdvanced
);

/**
 * @route   POST /api/ai/enhanced/contextual-suggestions
 * @desc    Generate contextual event suggestions based on user patterns and context
 * @access  Private
 * @body    { userEnergyLevel?, recentActivity?, weatherData?, calendarDensity? }
 */
router.post(
  '/contextual-suggestions',
  validateRequest({ body: ContextualSuggestionsRequestSchema }),
  EnhancedAIController.getContextualSuggestions
);

/**
 * @route   GET /api/ai/enhanced/habit-insights
 * @desc    Generate habit insights and productivity patterns
 * @access  Private
 * @query   timeframe: 'week' | 'month' | 'quarter'
 */
router.get('/habit-insights', EnhancedAIController.getHabitInsights);

/**
 * @route   POST /api/ai/enhanced/conversation
 * @desc    Handle conversational AI with context management
 * @access  Private
 * @body    { message: string, conversationId?: string, language?: 'pl' | 'en' }
 */
router.post(
  '/conversation',
  validateRequest({ body: ConversationRequestSchema }),
  EnhancedAIController.handleConversation
);

/**
 * @route   POST /api/ai/enhanced/voice-input
 * @desc    Process voice input with Polish/English optimization
 * @access  Private
 * @body    { transcript: string, confidence: number, alternatives?: string[], language: 'pl' | 'en' }
 */
router.post(
  '/voice-input',
  validateRequest({ body: VoiceInputRequestSchema }),
  EnhancedAIController.processVoiceInput
);

/**
 * @route   GET /api/ai/enhanced/capabilities
 * @desc    Get comprehensive AI features and capabilities
 * @access  Private
 */
router.get('/capabilities', EnhancedAIController.getAICapabilities);

/**
 * @route   GET /api/ai/enhanced/health
 * @desc    Health check for enhanced AI system
 * @access  Private
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Enhanced AI system is operational',
    data: {
      status: 'healthy',
      version: '2.0.0',
      features: [
        'Advanced natural language parsing',
        'Contextual suggestions',
        'Habit learning',
        'Conversational AI',
        'Voice optimization',
        'Polish/English support'
      ],
      endpoints: [
        'POST /parse-task',
        'POST /contextual-suggestions',
        'GET /habit-insights',
        'POST /conversation',
        'POST /voice-input',
        'GET /capabilities'
      ],
      languageSupport: ['pl', 'en'],
      aiEnabled: !!process.env.OPENAI_API_KEY,
      timestamp: new Date().toISOString()
    }
  });
});

export default router;