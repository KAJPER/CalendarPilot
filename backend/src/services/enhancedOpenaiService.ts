import OpenAI from 'openai';
import { logger } from '@/utils/logger';
import { AppError } from '@/middleware/errorHandler';
import { EventService } from './eventService';
import { CategoryService } from './categoryService';

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Enhanced interfaces for the new prompt system
export interface EnhancedParsedTask {
  title: string;
  description?: string;
  startTime?: Date;
  endTime?: Date;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  category?: string;
  location?: string;
  isAllDay: boolean;
  participants?: string[];
  recurrence?: {
    type: 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom';
    interval: number;
    endDate?: Date;
    daysOfWeek?: number[];
  };
  confidence: number;
  language: 'pl' | 'en';
  parsedElements: {
    timeExpression?: string;
    locationExpression?: string;
    participantsExpression?: string;
    priorityKeywords?: string[];
  };
}

export interface ContextualSuggestion {
  id: string;
  type: 'optimal_timing' | 'preparation_task' | 'follow_up' | 'break_reminder' | 'energy_optimization' | 'habit_building';
  title: string;
  description: string;
  suggestedTime: Date;
  duration: number;
  category?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  reasoning: string;
  contextFactors: {
    userEnergyLevel?: 'low' | 'medium' | 'high';
    calendarDensity?: 'light' | 'moderate' | 'heavy';
    timeOfDay?: 'morning' | 'afternoon' | 'evening';
    weatherImpact?: boolean;
    productivityPattern?: string;
  };
  confidence: number;
}

export interface ProductivityPattern {
  pattern: string;
  description: string;
  frequency: number;
  impact: 'positive' | 'negative' | 'neutral';
  suggestions: string[];
  confidence: number;
}

export interface HabitInsight {
  type: 'completion_time' | 'optimal_scheduling' | 'energy_correlation' | 'sequence_pattern';
  title: string;
  description: string;
  data: {
    estimatedVsActual?: { estimated: number; actual: number; accuracy: number };
    optimalTimes?: { hour: number; success_rate: number }[];
    energyCorrelation?: { energy_level: string; completion_rate: number }[];
    sequence?: { before: string; after: string; success_rate: number }[];
  };
  actionableRecommendations: string[];
  confidence: number;
}

export interface ConversationContext {
  conversationId: string;
  userId: string;
  language: 'pl' | 'en';
  messageHistory: Array<{
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    metadata?: Record<string, any>;
  }>;
  currentContext: {
    activeTopics: string[];
    pendingActions: string[];
    userPreferences: Record<string, any>;
    calendarSummary: {
      todayEvents: number;
      upcomingEvents: number;
      freeTimeSlots: Array<{ start: Date; end: Date }>;
    };
  };
}

/**
 * Enhanced OpenAI service with sophisticated prompt engineering for CalendarPilot
 */
export class EnhancedOpenAIService {
  
  /**
   * Parse natural language text into structured event data with Polish/English support
   */
  static async parseTaskAdvanced(
    text: string, 
    context?: {
      timezone?: string;
      userCategories?: Array<{ name: string; color: string }>;
      currentTime?: Date;
      language?: 'pl' | 'en';
      userPreferences?: Record<string, any>;
      recentEvents?: Array<{ title: string; startTime: Date; category?: string }>;
    }
  ): Promise<EnhancedParsedTask> {
    if (!process.env.OPENAI_API_KEY) {
      throw new AppError('OpenAI API key not configured', 500);
    }

    const currentTime = context?.currentTime || new Date();
    const timezone = context?.timezone || 'Europe/Warsaw';
    const language = context?.language || 'pl';
    const categories = context?.userCategories?.map(c => c.name).join(', ') || 'Praca, Osobiste, Zdrowie, Nauka, Społeczne';

    const systemPrompt = this.createTaskParsingPrompt(currentTime, timezone, categories, language, context?.recentEvents);

    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: text }
        ],
        temperature: 0.2,
        max_tokens: 800,
        response_format: { type: "json_object" }
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new AppError('No response from OpenAI', 500);
      }

      const parsed = JSON.parse(content) as EnhancedParsedTask;
      
      // Validate and sanitize the response
      if (!parsed.title) {
        throw new AppError('Could not extract event title from text', 400);
      }

      // Convert string dates to Date objects
      if (parsed.startTime) {
        parsed.startTime = new Date(parsed.startTime);
      }
      if (parsed.endTime) {
        parsed.endTime = new Date(parsed.endTime);
      }
      if (parsed.recurrence?.endDate) {
        parsed.recurrence.endDate = new Date(parsed.recurrence.endDate);
      }

      logger.info('Advanced task parsed successfully:', { text, parsed: { ...parsed, confidence: parsed.confidence } });

      return parsed;
    } catch (error) {
      logger.error('OpenAI advanced task parsing error:', error);
      
      if (error instanceof SyntaxError) {
        throw new AppError('Failed to parse AI response', 500);
      }
      
      if (error instanceof AppError) {
        throw error;
      }
      
      throw new AppError('Failed to process task with AI', 500);
    }
  }

  /**
   * Generate contextual suggestions based on user patterns, time, and calendar state
   */
  static async generateContextualSuggestions(
    userId: string,
    context: {
      currentTime?: Date;
      userEnergyLevel?: 'low' | 'medium' | 'high';
      recentActivity?: string;
      weatherData?: { condition: string; temperature: number };
      calendarDensity?: 'light' | 'moderate' | 'heavy';
    } = {}
  ): Promise<ContextualSuggestion[]> {
    if (!process.env.OPENAI_API_KEY) {
      throw new AppError('OpenAI API key not configured', 500);
    }

    try {
      // Get comprehensive user data
      const [upcomingEvents, recentEvents, categories] = await Promise.all([
        EventService.getUpcomingEvents(userId, 7),
        EventService.getEvents(userId, {
          startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
          endDate: new Date(),
          limit: 100
        }),
        CategoryService.getCategories(userId, true)
      ]);

      const systemPrompt = this.createContextualSuggestionPrompt(context, upcomingEvents, recentEvents.events, categories);

      const contextData = {
        currentTime: context.currentTime || new Date(),
        userContext: context,
        calendar: {
          upcomingEvents: upcomingEvents.slice(0, 10).map(e => ({
            title: e.title,
            startTime: e.startTime,
            endTime: e.endTime,
            category: e.category?.name,
            priority: e.priority
          })),
          recentPatterns: this.analyzeRecentPatterns(recentEvents.events),
          freeSlots: this.findFreeTimeSlots(upcomingEvents, 7)
        },
        categories: categories.map(c => ({ name: c.name, eventCount: c._count?.events || 0 }))
      };

      const response = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: JSON.stringify(contextData) }
        ],
        temperature: 0.6,
        max_tokens: 1500,
        response_format: { type: "json_object" }
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new AppError('No suggestions generated', 500);
      }

      const result = JSON.parse(content);
      const suggestions = result.suggestions as ContextualSuggestion[];
      
      // Convert string dates to Date objects and add IDs
      suggestions.forEach((suggestion, index) => {
        suggestion.id = `suggestion_${Date.now()}_${index}`;
        suggestion.suggestedTime = new Date(suggestion.suggestedTime);
      });

      logger.info('Contextual suggestions generated:', { userId, suggestionCount: suggestions.length });

      return suggestions;
    } catch (error) {
      logger.error('Contextual suggestions generation error:', error);
      throw new AppError('Failed to generate contextual suggestions', 500);
    }
  }

  /**
   * Generate productivity insights and habit learning analysis
   */
  static async generateHabitInsights(
    userId: string,
    timeframe: 'week' | 'month' | 'quarter' = 'month'
  ): Promise<{ patterns: ProductivityPattern[]; habits: HabitInsight[] }> {
    if (!process.env.OPENAI_API_KEY) {
      throw new AppError('OpenAI API key not configured', 500);
    }

    try {
      const endDate = new Date();
      const startDate = new Date();
      
      switch (timeframe) {
        case 'week':
          startDate.setDate(startDate.getDate() - 7);
          break;
        case 'month':
          startDate.setMonth(startDate.getMonth() - 1);
          break;
        case 'quarter':
          startDate.setMonth(startDate.getMonth() - 3);
          break;
      }

      const { events } = await EventService.getEvents(userId, { startDate, endDate, limit: 200 });

      const systemPrompt = this.createHabitAnalysisPrompt(timeframe);

      const analysisData = {
        timeframe,
        totalEvents: events.length,
        eventData: events.map(e => ({
          title: e.title,
          category: e.category?.name,
          priority: e.priority,
          status: e.status,
          startTime: e.startTime,
          endTime: e.endTime,
          duration: new Date(e.endTime).getTime() - new Date(e.startTime).getTime(),
          dayOfWeek: new Date(e.startTime).getDay(),
          hour: new Date(e.startTime).getHours(),
          completed: e.status === 'COMPLETED'
        })),
        completionStats: {
          total: events.length,
          completed: events.filter(e => e.status === 'COMPLETED').length,
          byCategory: this.groupEventsByCategory(events),
          byPriority: this.groupEventsByPriority(events),
          byTimeOfDay: this.groupEventsByTimeOfDay(events)
        }
      };

      const response = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: JSON.stringify(analysisData) }
        ],
        temperature: 0.3,
        max_tokens: 2000,
        response_format: { type: "json_object" }
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new AppError('No habit insights generated', 500);
      }

      const result = JSON.parse(content);
      
      logger.info('Habit insights generated:', { userId, patterns: result.patterns?.length, habits: result.habits?.length });

      return {
        patterns: result.patterns || [],
        habits: result.habits || []
      };
    } catch (error) {
      logger.error('Habit insights generation error:', error);
      throw new AppError('Failed to generate habit insights', 500);
    }
  }

  /**
   * Handle conversational AI with context management
   */
  static async handleConversationalQuery(
    conversationContext: ConversationContext,
    newMessage: string
  ): Promise<{
    response: string;
    actions?: Array<{ type: string; data: any }>;
    updatedContext: ConversationContext;
    suggestedFollowUps?: string[];
  }> {
    if (!process.env.OPENAI_API_KEY) {
      throw new AppError('OpenAI API key not configured', 500);
    }

    try {
      const systemPrompt = this.createConversationalPrompt(conversationContext);

      const messages = [
        { role: 'system' as const, content: systemPrompt },
        ...conversationContext.messageHistory.slice(-10).map(msg => ({
          role: msg.role,
          content: msg.content
        })),
        { role: 'user' as const, content: newMessage }
      ];

      const response = await openai.chat.completions.create({
        model: 'gpt-4',
        messages,
        temperature: 0.7,
        max_tokens: 1000,
        response_format: { type: "json_object" }
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new AppError('No conversation response generated', 500);
      }

      const result = JSON.parse(content);

      // Update conversation context
      const updatedContext: ConversationContext = {
        ...conversationContext,
        messageHistory: [
          ...conversationContext.messageHistory,
          {
            role: 'user',
            content: newMessage,
            timestamp: new Date()
          },
          {
            role: 'assistant',
            content: result.response,
            timestamp: new Date(),
            metadata: result.actions ? { actions: result.actions } : undefined
          }
        ].slice(-20), // Keep last 20 messages
        currentContext: {
          ...conversationContext.currentContext,
          activeTopics: result.activeTopics || conversationContext.currentContext.activeTopics,
          pendingActions: result.pendingActions || conversationContext.currentContext.pendingActions
        }
      };

      logger.info('Conversational query handled:', { 
        conversationId: conversationContext.conversationId,
        hasActions: !!result.actions?.length
      });

      return {
        response: result.response,
        actions: result.actions,
        updatedContext,
        suggestedFollowUps: result.suggestedFollowUps
      };
    } catch (error) {
      logger.error('Conversational query handling error:', error);
      throw new AppError('Failed to handle conversational query', 500);
    }
  }

  /**
   * Optimize voice input processing for Polish language
   */
  static async processVoiceInput(
    transcript: string,
    context: {
      language: 'pl' | 'en';
      confidence: number;
      alternatives?: string[];
      userId: string;
    }
  ): Promise<{
    correctedTranscript: string;
    intent: 'create_event' | 'query_calendar' | 'general_chat' | 'voice_command';
    confidence: number;
    suggestedActions: Array<{ action: string; data: any }>;
  }> {
    if (!process.env.OPENAI_API_KEY) {
      throw new AppError('OpenAI API key not configured', 500);
    }

    try {
      const systemPrompt = this.createVoiceProcessingPrompt(context.language);

      const voiceData = {
        transcript,
        confidence: context.confidence,
        alternatives: context.alternatives || [],
        language: context.language
      };

      const response = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: JSON.stringify(voiceData) }
        ],
        temperature: 0.3,
        max_tokens: 500,
        response_format: { type: "json_object" }
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new AppError('No voice processing result generated', 500);
      }

      const result = JSON.parse(content);

      logger.info('Voice input processed:', { 
        userId: context.userId,
        originalTranscript: transcript,
        correctedTranscript: result.correctedTranscript,
        intent: result.intent
      });

      return result;
    } catch (error) {
      logger.error('Voice input processing error:', error);
      throw new AppError('Failed to process voice input', 500);
    }
  }

  // Helper methods for creating sophisticated prompts

  private static createTaskParsingPrompt(
    currentTime: Date,
    timezone: string,
    categories: string,
    language: 'pl' | 'en',
    recentEvents?: Array<{ title: string; startTime: Date; category?: string }>
  ): string {
    const polishTerms = {
      timeExpressions: 'jutro, pojutrze, za tydzień, za miesiąc, w poniedziałek, we wtorek, w środę, w czwartek, w piątek, w sobotę, w niedzielę, rano, wieczorem, po południu, dziś, dzisiaj',
      recurrenceTerms: 'codziennie, co dzień, co tydzień, co miesiąc, co roku, regularnie',
      priorityTerms: 'pilne, ważne, priorytet, asap, natychmiast, może poczekać, nie pilne',
      locationTerms: 'w biurze, w domu, w kawiarni, online, zdalnie, w sali, u klienta'
    };

    const englishTerms = {
      timeExpressions: 'tomorrow, next week, next month, monday, tuesday, wednesday, thursday, friday, saturday, sunday, morning, evening, afternoon, today',
      recurrenceTerms: 'daily, every day, weekly, monthly, yearly, regularly',
      priorityTerms: 'urgent, important, priority, asap, immediately, can wait, not urgent',
      locationTerms: 'at office, at home, at cafe, online, remotely, in meeting room, at client'
    };

    const terms = language === 'pl' ? polishTerms : englishTerms;

    return `You are an advanced AI assistant specialized in parsing natural language calendar events with deep understanding of ${language === 'pl' ? 'Polish' : 'English'} language patterns.

CURRENT CONTEXT:
- Current time: ${currentTime.toISOString()}
- Timezone: ${timezone}
- Language: ${language === 'pl' ? 'Polish' : 'English'}
- Available categories: ${categories}
${recentEvents ? `- Recent events: ${recentEvents.map(e => `${e.title} (${e.startTime.toISOString().split('T')[0]})`).join(', ')}` : ''}

LANGUAGE-SPECIFIC PATTERNS:
${language === 'pl' ? `
POLISH TIME EXPRESSIONS: ${terms.timeExpressions}
RECURRENCE PATTERNS: ${terms.recurrenceTerms}
PRIORITY INDICATORS: ${terms.priorityTerms}
LOCATION PATTERNS: ${terms.locationTerms}

POLISH DATE/TIME PARSING RULES:
- "jutro" = tomorrow
- "pojutrze" = day after tomorrow
- "za tydzień" = one week from now
- "w poniedziałek" = next Monday (unless today is Monday, then today)
- "o 15:00" / "15:30" = specific time
- "na godzinę" = 1 hour duration
- "przez 2 godziny" = 2 hours duration
- "codziennie o 9" = daily at 9 AM
- "co wtorek" = every Tuesday
` : `
ENGLISH TIME EXPRESSIONS: ${terms.timeExpressions}
RECURRENCE PATTERNS: ${terms.recurrenceTerms}
PRIORITY INDICATORS: ${terms.priorityTerms}
LOCATION PATTERNS: ${terms.locationTerms}

ENGLISH DATE/TIME PARSING RULES:
- "tomorrow" = tomorrow
- "next week" = one week from now
- "monday" = next Monday (unless today is Monday, then today)
- "at 3pm" / "3:30pm" = specific time
- "for an hour" = 1 hour duration
- "for 2 hours" = 2 hours duration
- "daily at 9" = daily at 9 AM
- "every tuesday" = every Tuesday
`}

ADVANCED PARSING REQUIREMENTS:
1. Handle complex multi-part expressions: "${language === 'pl' ? 'spotkanie z Anną jutro o 15:00 na godzinę w kawiarni - ważne' : 'meeting with Anna tomorrow at 3pm for an hour at cafe - important'}"
2. Extract participants from context clues
3. Infer priority from urgency words and context
4. Handle relative dates intelligently
5. Parse recurring patterns with Polish/English variants
6. Consider user's recent event patterns for category suggestions

RESPONSE FORMAT (JSON):
{
  "title": "Clear, concise event title",
  "description": "Additional details if provided",
  "startTime": "ISO 8601 datetime or null",
  "endTime": "ISO 8601 datetime or null",
  "priority": "LOW|MEDIUM|HIGH|URGENT",
  "category": "Best matching category or null",
  "location": "Extracted location or null",
  "isAllDay": boolean,
  "participants": ["person1", "person2"] or null,
  "recurrence": {
    "type": "daily|weekly|monthly|yearly|custom",
    "interval": number,
    "endDate": "ISO 8601 date or null",
    "daysOfWeek": [0-6] or null
  } or null,
  "confidence": 0.0-1.0,
  "language": "${language}",
  "parsedElements": {
    "timeExpression": "original time phrase",
    "locationExpression": "original location phrase",
    "participantsExpression": "original participants phrase",
    "priorityKeywords": ["detected", "priority", "words"]
  }
}

CONFIDENCE SCORING:
- 0.9-1.0: Clear, unambiguous parsing with all key elements
- 0.7-0.9: Good parsing with minor ambiguities
- 0.5-0.7: Moderate parsing with some assumptions
- 0.3-0.5: Low confidence, significant ambiguities
- 0.1-0.3: Very uncertain parsing

Be precise, context-aware, and conservative with confidence scores.`;
  }

  private static createContextualSuggestionPrompt(
    context: any,
    upcomingEvents: any[],
    recentEvents: any[],
    categories: any[]
  ): string {
    return `You are an advanced AI calendar optimization assistant. Generate intelligent, contextual event suggestions based on user patterns, current context, and calendar state.

CURRENT CONTEXT:
- Time: ${context.currentTime || new Date()}
- User energy level: ${context.userEnergyLevel || 'unknown'}
- Recent activity: ${context.recentActivity || 'none'}
- Calendar density: ${context.calendarDensity || 'unknown'}
- Weather: ${context.weatherData ? `${context.weatherData.condition}, ${context.weatherData.temperature}°C` : 'unknown'}

ANALYSIS GOALS:
1. Identify optimal timing based on user patterns
2. Suggest preparation tasks for upcoming events
3. Recommend follow-up actions for completed events
4. Propose break/wellness activities during busy periods
5. Optimize energy management throughout the day
6. Build healthy habits based on user behavior

SUGGESTION TYPES:
- optimal_timing: Best times for specific types of activities
- preparation_task: Tasks to prepare for upcoming events
- follow_up: Actions after completed events
- break_reminder: Rest/wellness activities
- energy_optimization: Tasks aligned with energy levels
- habit_building: Recurring activities for improvement

RESPONSE FORMAT (JSON):
{
  "suggestions": [
    {
      "type": "suggestion_type",
      "title": "Brief, actionable title",
      "description": "Detailed explanation of the suggestion",
      "suggestedTime": "ISO 8601 datetime",
      "duration": minutes,
      "category": "category_name_or_null",
      "priority": "LOW|MEDIUM|HIGH|URGENT",
      "reasoning": "Detailed explanation of why this is suggested",
      "contextFactors": {
        "userEnergyLevel": "low|medium|high",
        "calendarDensity": "light|moderate|heavy",
        "timeOfDay": "morning|afternoon|evening",
        "weatherImpact": boolean,
        "productivityPattern": "description"
      },
      "confidence": 0.0-1.0
    }
  ]
}

OPTIMIZATION PRINCIPLES:
- Suggest 3-5 high-value recommendations
- Consider user's historical patterns and preferences
- Balance productivity with well-being
- Account for context factors (energy, weather, schedule density)
- Provide specific, actionable suggestions with clear reasoning
- Prioritize suggestions that align with user's goals and habits

Generate contextual, personalized suggestions that add genuine value to the user's day.`;
  }

  private static createHabitAnalysisPrompt(timeframe: string): string {
    return `You are an advanced productivity and habit analysis AI. Analyze user calendar data to identify patterns, insights, and actionable recommendations.

ANALYSIS SCOPE: ${timeframe}

ANALYSIS DIMENSIONS:
1. PRODUCTIVITY PATTERNS:
   - Peak performance times
   - Task completion rates by time/day
   - Category effectiveness patterns
   - Energy correlation patterns

2. HABIT INSIGHTS:
   - Completion time accuracy (estimated vs actual)
   - Optimal scheduling windows
   - Energy level correlations
   - Task sequence effectiveness

3. BEHAVIORAL PATTERNS:
   - Work-life balance indicators
   - Stress/overload patterns
   - Procrastination indicators
   - Efficiency trends

RESPONSE FORMAT (JSON):
{
  "patterns": [
    {
      "pattern": "concise_pattern_name",
      "description": "detailed pattern description",
      "frequency": percentage_0_to_100,
      "impact": "positive|negative|neutral",
      "suggestions": ["actionable suggestion 1", "actionable suggestion 2"],
      "confidence": 0.0-1.0
    }
  ],
  "habits": [
    {
      "type": "completion_time|optimal_scheduling|energy_correlation|sequence_pattern",
      "title": "insight title",
      "description": "detailed insight description",
      "data": {
        "estimatedVsActual": {"estimated": minutes, "actual": minutes, "accuracy": percentage},
        "optimalTimes": [{"hour": 0-23, "success_rate": percentage}],
        "energyCorrelation": [{"energy_level": "low|medium|high", "completion_rate": percentage}],
        "sequence": [{"before": "activity", "after": "activity", "success_rate": percentage}]
      },
      "actionableRecommendations": ["specific recommendation 1", "specific recommendation 2"],
      "confidence": 0.0-1.0
    }
  ]
}

ANALYSIS QUALITY STANDARDS:
- Focus on statistically significant patterns (>5 occurrences)
- Provide specific, actionable recommendations
- Consider both positive patterns to reinforce and negative patterns to address
- Balance productivity optimization with well-being
- Include confidence scores based on data quality and sample size

Generate insights that help users understand their patterns and improve their productivity and well-being.`;
  }

  private static createConversationalPrompt(context: ConversationContext): string {
    return `You are CalendarPilot's AI assistant, an intelligent calendar and productivity companion fluent in ${context.language === 'pl' ? 'Polish' : 'English'}.

CONVERSATION CONTEXT:
- User ID: ${context.userId}
- Language: ${context.language}
- Active topics: ${context.currentContext.activeTopics.join(', ')}
- Pending actions: ${context.currentContext.pendingActions.join(', ')}
- Today's events: ${context.currentContext.calendarSummary.todayEvents}
- Upcoming events: ${context.currentContext.calendarSummary.upcomingEvents}

CAPABILITIES:
1. Parse natural language into calendar events
2. Provide calendar insights and suggestions
3. Answer questions about schedule and productivity
4. Execute calendar actions (create, modify, delete events)
5. Offer productivity and time management advice
6. Analyze patterns and provide recommendations

${context.language === 'pl' ? `
POLISH LANGUAGE GUIDELINES:
- Use natural, conversational Polish
- Handle Polish date/time expressions correctly
- Understand Polish calendar terminology
- Respond with appropriate formality (use "Pan/Pani" when appropriate)
- Use Polish priority terms: "pilne", "ważne", "może poczekać"
` : `
ENGLISH LANGUAGE GUIDELINES:
- Use natural, conversational English
- Handle English date/time expressions correctly
- Maintain friendly but professional tone
- Use clear, concise responses
`}

RESPONSE FORMAT (JSON):
{
  "response": "Natural language response to user",
  "actions": [
    {
      "type": "create_event|modify_event|delete_event|query_calendar|set_reminder",
      "data": {relevant_action_data}
    }
  ],
  "activeTopics": ["current", "conversation", "topics"],
  "pendingActions": ["actions", "user", "needs", "to", "confirm"],
  "suggestedFollowUps": ["What would you like to do next?", "Should I create this event?"]
}

CONVERSATION PRINCIPLES:
- Be helpful, proactive, and context-aware
- Ask clarifying questions when needed
- Provide specific, actionable suggestions
- Remember conversation context and user preferences
- Handle ambiguity gracefully with follow-up questions
- Maintain natural conversation flow

Respond naturally while being precise about calendar actions and maintaining conversation context.`;
  }

  private static createVoiceProcessingPrompt(language: 'pl' | 'en'): string {
    return `You are a voice input processing specialist for CalendarPilot, optimized for ${language === 'pl' ? 'Polish' : 'English'} speech recognition.

VOICE PROCESSING TASKS:
1. Correct speech recognition errors
2. Identify user intent from voice input
3. Handle speech recognition ambiguities
4. Suggest probable corrections for low-confidence transcripts

${language === 'pl' ? `
POLISH SPEECH PATTERNS:
- Common STT errors: "spotkanie" → "s pokanie", "kalendarz" → "kalen daż"
- Homophones: "w" vs "we", "z" vs "ze"
- Time expressions: "piętnaście" vs "15", "wpół do" vs "30"
- Polish pronunciation variations affecting STT accuracy
` : `
ENGLISH SPEECH PATTERNS:
- Common STT errors: "meeting" → "meting", "calendar" → "calender"
- Homophones: "to" vs "two", "at" vs "at"
- Time expressions: "fifteen" vs "15", "half past" vs "30"
- Accent variations affecting STT accuracy
`}

INTENT CLASSIFICATION:
- create_event: Creating new calendar events
- query_calendar: Asking about existing events/schedule
- general_chat: General conversation about productivity/calendar
- voice_command: Direct commands (open, close, navigate)

RESPONSE FORMAT (JSON):
{
  "correctedTranscript": "Most likely correct version of the transcript",
  "intent": "create_event|query_calendar|general_chat|voice_command",
  "confidence": 0.0-1.0,
  "suggestedActions": [
    {
      "action": "action_type",
      "data": {action_specific_data}
    }
  ]
}

CORRECTION PRINCIPLES:
- Prioritize contextually appropriate corrections
- Consider calendar/productivity domain vocabulary
- Handle ${language === 'pl' ? 'Polish' : 'English'} linguistic patterns
- Maintain high accuracy while being forgiving of speech variations
- Provide confidence scores based on transcript quality and context

Process voice input to maximize accuracy and user intent understanding.`;
  }

  // Helper methods for data analysis

  private static analyzeRecentPatterns(events: any[]): any {
    const patterns = {
      mostActiveHours: this.getMostActiveHours(events),
      preferredDays: this.getPreferredDays(events),
      averageDuration: this.getAverageDuration(events),
      categoryDistribution: this.getCategoryDistribution(events)
    };

    return patterns;
  }

  private static findFreeTimeSlots(upcomingEvents: any[], days: number): Array<{ start: Date; end: Date }> {
    const freeSlots: Array<{ start: Date; end: Date }> = [];
    const workingHours = { start: 9, end: 17 }; // 9 AM to 5 PM

    for (let i = 0; i < days; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);
      date.setHours(workingHours.start, 0, 0, 0);

      const dayEvents = upcomingEvents.filter(event => {
        const eventDate = new Date(event.startTime);
        return eventDate.toDateString() === date.toDateString();
      }).sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

      let currentTime = new Date(date);
      
      for (const event of dayEvents) {
        const eventStart = new Date(event.startTime);
        if (eventStart.getTime() - currentTime.getTime() >= 30 * 60 * 1000) { // 30+ minute gap
          freeSlots.push({
            start: new Date(currentTime),
            end: new Date(eventStart)
          });
        }
        currentTime = new Date(event.endTime);
      }

      // Add final slot until end of working hours
      const endOfDay = new Date(date);
      endOfDay.setHours(workingHours.end, 0, 0, 0);
      if (endOfDay.getTime() - currentTime.getTime() >= 30 * 60 * 1000) {
        freeSlots.push({
          start: new Date(currentTime),
          end: endOfDay
        });
      }
    }

    return freeSlots.slice(0, 10); // Return top 10 free slots
  }

  private static getMostActiveHours(events: any[]): Array<{ hour: number; count: number }> {
    const hourCounts: Record<number, number> = {};
    
    events.forEach(event => {
      const hour = new Date(event.startTime).getHours();
      hourCounts[hour] = (hourCounts[hour] || 0) + 1;
    });

    return Object.entries(hourCounts)
      .map(([hour, count]) => ({ hour: parseInt(hour), count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }

  private static getPreferredDays(events: any[]): Array<{ day: number; count: number }> {
    const dayCounts: Record<number, number> = {};
    
    events.forEach(event => {
      const day = new Date(event.startTime).getDay();
      dayCounts[day] = (dayCounts[day] || 0) + 1;
    });

    return Object.entries(dayCounts)
      .map(([day, count]) => ({ day: parseInt(day), count }))
      .sort((a, b) => b.count - a.count);
  }

  private static getAverageDuration(events: any[]): number {
    if (events.length === 0) return 60; // Default 1 hour

    const totalDuration = events.reduce((sum, event) => {
      return sum + (new Date(event.endTime).getTime() - new Date(event.startTime).getTime());
    }, 0);

    return Math.round(totalDuration / events.length / (1000 * 60)); // Convert to minutes
  }

  private static getCategoryDistribution(events: any[]): Array<{ category: string; count: number; percentage: number }> {
    const categoryCounts: Record<string, number> = {};
    
    events.forEach(event => {
      const category = event.category?.name || 'Uncategorized';
      categoryCounts[category] = (categoryCounts[category] || 0) + 1;
    });

    const total = events.length;
    return Object.entries(categoryCounts)
      .map(([category, count]) => ({
        category,
        count,
        percentage: Math.round((count / total) * 100)
      }))
      .sort((a, b) => b.count - a.count);
  }

  private static groupEventsByCategory(events: any[]): Record<string, { total: number; completed: number }> {
    const groups: Record<string, { total: number; completed: number }> = {};
    
    events.forEach(event => {
      const category = event.category?.name || 'Uncategorized';
      if (!groups[category]) {
        groups[category] = { total: 0, completed: 0 };
      }
      groups[category].total++;
      if (event.status === 'COMPLETED') {
        groups[category].completed++;
      }
    });

    return groups;
  }

  private static groupEventsByPriority(events: any[]): Record<string, { total: number; completed: number }> {
    const groups: Record<string, { total: number; completed: number }> = {};
    
    events.forEach(event => {
      const priority = event.priority;
      if (!groups[priority]) {
        groups[priority] = { total: 0, completed: 0 };
      }
      groups[priority].total++;
      if (event.status === 'COMPLETED') {
        groups[priority].completed++;
      }
    });

    return groups;
  }

  private static groupEventsByTimeOfDay(events: any[]): Record<string, { total: number; completed: number }> {
    const groups: Record<string, { total: number; completed: number }> = {};
    
    events.forEach(event => {
      const hour = new Date(event.startTime).getHours();
      let timeOfDay = 'Morning';
      if (hour >= 12 && hour < 17) timeOfDay = 'Afternoon';
      else if (hour >= 17) timeOfDay = 'Evening';
      
      if (!groups[timeOfDay]) {
        groups[timeOfDay] = { total: 0, completed: 0 };
      }
      groups[timeOfDay].total++;
      if (event.status === 'COMPLETED') {
        groups[timeOfDay].completed++;
      }
    });

    return groups;
  }
}