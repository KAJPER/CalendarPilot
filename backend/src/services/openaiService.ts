import OpenAI from 'openai';
import { logger } from '@/utils/logger';
import { AppError } from '@/middleware/errorHandler';
import { EventService } from './eventService';
import { CategoryService } from './categoryService';

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface ParsedTask {
  title: string;
  description?: string;
  startTime?: Date;
  endTime?: Date;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  category?: string;
  location?: string;
  isAllDay: boolean;
  confidence: number;
}

export interface ProductivityInsight {
  type: 'pattern' | 'suggestion' | 'warning' | 'achievement';
  title: string;
  description: string;
  actionable: boolean;
  priority: 'low' | 'medium' | 'high';
}

export interface EventSuggestion {
  title: string;
  description: string;
  suggestedTime: Date;
  duration: number; // in minutes
  category?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  reasoning: string;
}

/**
 * OpenAI service for AI-powered features
 */
export class OpenAIService {
  /**
   * Parse natural language text into structured event data
   */
  static async parseTask(text: string, context?: {
    timezone?: string;
    userCategories?: Array<{ name: string; color: string }>;
    currentTime?: Date;
  }): Promise<ParsedTask> {
    if (!process.env.OPENAI_API_KEY) {
      throw new AppError('OpenAI API key not configured', 500);
    }

    const currentTime = context?.currentTime || new Date();
    const timezone = context?.timezone || 'UTC';
    const categories = context?.userCategories?.map(c => c.name).join(', ') || 'Work, Personal, Health, Learning, Social';

    const systemPrompt = `You are an AI assistant that helps parse natural language text into structured calendar events.
    
Current context:
- Current time: ${currentTime.toISOString()}
- Timezone: ${timezone}
- Available categories: ${categories}

Your task is to parse the user's text and extract event information. Return a JSON object with the following structure:
{
  "title": "Event title (required)",
  "description": "Optional description",
  "startTime": "ISO 8601 datetime string or null if not specified",
  "endTime": "ISO 8601 datetime string or null if not specified",
  "priority": "LOW|MEDIUM|HIGH|URGENT",
  "category": "Category name from available categories or null",
  "location": "Location if mentioned or null",
  "isAllDay": boolean,
  "confidence": 0.0-1.0 (how confident you are in the parsing)
}

Rules:
- If no specific time is mentioned, leave startTime and endTime as null
- If only time is mentioned (e.g., "at 3pm"), assume it's for today
- If a date is mentioned without time, it's an all-day event
- Priority should be inferred from urgency words (urgent, important, asap = HIGH/URGENT, casual = LOW)
- Category should match one of the available categories if possible
- Be conservative with confidence scores`;

    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: text }
        ],
        temperature: 0.3,
        max_tokens: 500
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new AppError('No response from OpenAI', 500);
      }

      const parsed = JSON.parse(content) as ParsedTask;
      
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

      logger.info('Task parsed successfully:', { text, parsed });

      return parsed;
    } catch (error) {
      logger.error('OpenAI task parsing error:', error);
      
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
   * Generate productivity insights based on user's events and habits
   */
  static async generateProductivityInsights(
    userId: string,
    timeframe: 'week' | 'month' = 'week'
  ): Promise<ProductivityInsight[]> {
    if (!process.env.OPENAI_API_KEY) {
      throw new AppError('OpenAI API key not configured', 500);
    }

    try {
      // Get user's recent events and patterns
      const endDate = new Date();
      const startDate = new Date();
      if (timeframe === 'week') {
        startDate.setDate(startDate.getDate() - 7);
      } else {
        startDate.setMonth(startDate.getMonth() - 1);
      }

      const { events } = await EventService.getEvents(userId, {
        startDate,
        endDate,
        limit: 100
      });

      const categories = await CategoryService.getCategories(userId, true);

      // Prepare data for AI analysis
      const eventSummary = events.map(event => ({
        title: event.title,
        category: event.category?.name,
        priority: event.priority,
        status: event.status,
        duration: new Date(event.endTime).getTime() - new Date(event.startTime).getTime(),
        day: new Date(event.startTime).toLocaleDateString('en-US', { weekday: 'long' }),
        hour: new Date(event.startTime).getHours()
      }));

      const systemPrompt = `You are a productivity analysis AI. Analyze the user's calendar data and provide actionable insights.

Event data summary:
- Total events: ${events.length}
- Completed events: ${events.filter(e => e.status === 'COMPLETED').length}
- Categories: ${categories.map(c => `${c.name} (${c._count?.events || 0} events)`).join(', ')}

Provide 3-5 insights as a JSON array with this structure:
{
  "type": "pattern|suggestion|warning|achievement",
  "title": "Brief insight title",
  "description": "Detailed explanation",
  "actionable": boolean,
  "priority": "low|medium|high"
}

Focus on:
- Productivity patterns (best/worst times, days)
- Work-life balance
- Task completion rates
- Time allocation across categories
- Specific actionable recommendations`;

      const response = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: JSON.stringify(eventSummary) }
        ],
        temperature: 0.4,
        max_tokens: 1000
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new AppError('No insights generated', 500);
      }

      const insights = JSON.parse(content) as ProductivityInsight[];
      
      logger.info('Productivity insights generated:', { userId, insightCount: insights.length });

      return insights;
    } catch (error) {
      logger.error('Productivity insights generation error:', error);
      
      if (error instanceof SyntaxError) {
        throw new AppError('Failed to parse AI insights', 500);
      }
      
      if (error instanceof AppError) {
        throw error;
      }
      
      throw new AppError('Failed to generate productivity insights', 500);
    }
  }

  /**
   * Generate smart event suggestions based on user patterns
   */
  static async generateEventSuggestions(userId: string): Promise<EventSuggestion[]> {
    if (!process.env.OPENAI_API_KEY) {
      throw new AppError('OpenAI API key not configured', 500);
    }

    try {
      // Get user's upcoming events and patterns
      const upcomingEvents = await EventService.getUpcomingEvents(userId, 7);
      const categories = await CategoryService.getCategories(userId, true);

      // Get recent event patterns
      const endDate = new Date();
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 1);

      const { events: recentEvents } = await EventService.getEvents(userId, {
        startDate,
        endDate,
        limit: 50
      });

      const systemPrompt = `You are an AI calendar assistant. Based on the user's patterns and upcoming schedule, suggest helpful events.

Recent patterns:
- Recent events: ${recentEvents.length}
- Categories used: ${categories.map(c => c.name).join(', ')}
- Upcoming events: ${upcomingEvents.length}

Current time: ${new Date().toISOString()}

Suggest 2-4 events as a JSON array:
{
  "title": "Event title",
  "description": "Why this event is suggested",
  "suggestedTime": "ISO 8601 datetime",
  "duration": minutes,
  "category": "category name or null",
  "priority": "LOW|MEDIUM|HIGH|URGENT",
  "reasoning": "Why you're suggesting this specific time/event"
}

Focus on:
- Gaps in schedule that could be filled productively
- Regular patterns that might need continuation
- Health/break suggestions if too busy
- Preparation time for important events
- Follow-up tasks for completed events`;

      const contextData = {
        upcomingEvents: upcomingEvents.slice(0, 10).map(e => ({
          title: e.title,
          startTime: e.startTime,
          category: e.category?.name
        })),
        recentPatterns: recentEvents.slice(0, 20).map(e => ({
          title: e.title,
          category: e.category?.name,
          day: new Date(e.startTime).toLocaleDateString('en-US', { weekday: 'long' }),
          hour: new Date(e.startTime).getHours()
        }))
      };

      const response = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: JSON.stringify(contextData) }
        ],
        temperature: 0.5,
        max_tokens: 1000
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new AppError('No suggestions generated', 500);
      }

      const suggestions = JSON.parse(content) as EventSuggestion[];
      
      // Convert string dates to Date objects
      suggestions.forEach(suggestion => {
        suggestion.suggestedTime = new Date(suggestion.suggestedTime);
      });

      logger.info('Event suggestions generated:', { userId, suggestionCount: suggestions.length });

      return suggestions;
    } catch (error) {
      logger.error('Event suggestions generation error:', error);
      
      if (error instanceof SyntaxError) {
        throw new AppError('Failed to parse AI suggestions', 500);
      }
      
      if (error instanceof AppError) {
        throw error;
      }
      
      throw new AppError('Failed to generate event suggestions', 500);
    }
  }

  /**
   * Generate meeting agenda based on event title and context
   */
  static async generateMeetingAgenda(
    eventTitle: string,
    description?: string,
    duration?: number,
    attendees?: string[]
  ): Promise<{
    agenda: string;
    suggestedPreparation: string[];
    estimatedDuration: number;
  }> {
    if (!process.env.OPENAI_API_KEY) {
      throw new AppError('OpenAI API key not configured', 500);
    }

    const systemPrompt = `You are an AI meeting planner. Create a structured agenda for the given meeting.

Return a JSON object:
{
  "agenda": "Structured agenda as markdown",
  "suggestedPreparation": ["preparation item 1", "preparation item 2"],
  "estimatedDuration": minutes
}

Make the agenda practical and time-efficient.`;

    const meetingContext = {
      title: eventTitle,
      description: description || '',
      duration: duration || 60,
      attendeeCount: attendees?.length || 0
    };

    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: JSON.stringify(meetingContext) }
        ],
        temperature: 0.3,
        max_tokens: 800
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new AppError('No agenda generated', 500);
      }

      const result = JSON.parse(content);
      
      logger.info('Meeting agenda generated:', { eventTitle });

      return result;
    } catch (error) {
      logger.error('Meeting agenda generation error:', error);
      
      if (error instanceof AppError) {
        throw error;
      }
      
      throw new AppError('Failed to generate meeting agenda', 500);
    }
  }
}