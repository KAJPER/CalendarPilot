import { prisma } from '@/utils/database';
import { AppError } from '@/middleware/errorHandler';
import { logger } from '@/utils/logger';

export interface SuggestionContext {
  userId: string;
  events: any[];
  goals: any[];
  language: string;
}

export interface AISuggestion {
  id: string;
  type: 'event_creation' | 'schedule_optimization' | 'conflict_resolution' | 'time_blocking';
  title: string;
  description: string;
  action: string;
  confidence: number;
  data: Record<string, unknown>;
  createdAt: Date;
}

export interface AIInsight {
  id: string;
  type: 'productivity_pattern' | 'goal_progress' | 'time_management' | 'work_life_balance';
  title: string;
  description: string;
  recommendation: string;
  confidence: number;
  data: Record<string, unknown>;
  createdAt: Date;
}

/**
 * AI Suggestion service class
 */
export class AISuggestionService {
  /**
   * Generate AI suggestions based on user context
   */
  static async generateSuggestions(context: SuggestionContext): Promise<AISuggestion[]> {
    try {
      const { userId, events, goals, language } = context;
      const suggestions: AISuggestion[] = [];
      const now = new Date();

      logger.info('Generating AI suggestions:', { userId, eventsCount: events.length, goalsCount: goals.length });

      // Time-based suggestions
      const upcomingEvents = events.filter(event => 
        new Date(event.start) > now && 
        new Date(event.start) < new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
      );

      const highPriorityEvents = events.filter(event => 
        event.priority === 'p1' || event.priority === 'p2'
      );

      // Schedule optimization suggestions
      if (upcomingEvents.length > 5) {
        suggestions.push({
          id: `sched_opt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          type: 'schedule_optimization',
          title: language === 'pl' ? 'Zoptymalizuj swój harmonogram' : 'Optimize your schedule',
          description: language === 'pl' 
            ? `Masz ${upcomingEvents.length} nadchodzących wydarzeń w tym tygodniu. Rozważ reorganizację dla lepszego balansu.`
            : `You have ${upcomingEvents.length} upcoming events this week. Consider reorganizing for better balance.`,
          action: language === 'pl' ? 'Sprawdź optymalizację' : 'Review optimization',
          confidence: 0.8,
          data: { eventCount: upcomingEvents.length, events: upcomingEvents.slice(0, 3) },
          createdAt: now
        });
      }

      // Priority focus suggestions
      if (highPriorityEvents.length > 0) {
        suggestions.push({
          id: `priority_focus_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          type: 'time_blocking',
          title: language === 'pl' ? 'Skoncentruj się na priorytetach' : 'Focus on priorities',
          description: language === 'pl'
            ? `Masz ${highPriorityEvents.length} zadań o wysokim priorytecie. Zarezerwuj dedykowany czas na ich wykonanie.`
            : `You have ${highPriorityEvents.length} high-priority tasks. Block dedicated time for them.`,
          action: language === 'pl' ? 'Zaplanuj bloki czasowe' : 'Schedule time blocks',
          confidence: 0.9,
          data: { highPriorityCount: highPriorityEvents.length, tasks: highPriorityEvents.map(e => e.title) },
          createdAt: now
        });
      }

      // Goal-based suggestions
      const overdueGoals = goals.filter(goal => 
        new Date(goal.deadline) < now && goal.current < goal.target
      );

      const nearDeadlineGoals = goals.filter(goal => {
        const deadline = new Date(goal.deadline);
        const daysUntil = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
        return daysUntil > 0 && daysUntil <= 7 && goal.current < goal.target;
      });

      if (overdueGoals.length > 0) {
        suggestions.push({
          id: `overdue_goals_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          type: 'event_creation',
          title: language === 'pl' ? 'Cele przeterminowane' : 'Overdue goals',
          description: language === 'pl'
            ? `Masz ${overdueGoals.length} przeterminowanych celów. Stwórz plan odzyskania kontroli.`
            : `You have ${overdueGoals.length} overdue goals. Create a recovery plan.`,
          action: language === 'pl' ? 'Zaplanuj działania' : 'Schedule actions',
          confidence: 0.95,
          data: { overdueGoals: overdueGoals.map(g => ({ title: g.title, progress: `${g.current}/${g.target} ${g.unit}` })) },
          createdAt: now
        });
      }

      if (nearDeadlineGoals.length > 0) {
        suggestions.push({
          id: `deadline_goals_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          type: 'event_creation',
          title: language === 'pl' ? 'Cele zbliżają się do terminu' : 'Goals approaching deadline',
          description: language === 'pl'
            ? `${nearDeadlineGoals.length} celów ma termin w tym tygodniu. Zaplanuj intensywną pracę.`
            : `${nearDeadlineGoals.length} goals are due this week. Schedule intensive work sessions.`,
          action: language === 'pl' ? 'Zaplanuj sesje pracy' : 'Schedule work sessions',
          confidence: 0.85,
          data: { nearDeadlineGoals: nearDeadlineGoals.map(g => ({ title: g.title, deadline: g.deadline, progress: `${g.current}/${g.target} ${g.unit}` })) },
          createdAt: now
        });
      }

      // Work-life balance suggestions
      const workEvents = events.filter(event => 
        event.category?.toLowerCase().includes('work') || 
        event.category?.toLowerCase().includes('praca') ||
        event.title.toLowerCase().includes('meeting') ||
        event.title.toLowerCase().includes('spotkanie')
      );

      const personalEvents = events.filter(event => 
        event.category?.toLowerCase().includes('personal') || 
        event.category?.toLowerCase().includes('osobiste')
      );

      if (workEvents.length > personalEvents.length * 3) {
        suggestions.push({
          id: `work_balance_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          type: 'schedule_optimization',
          title: language === 'pl' ? 'Zadbaj o work-life balance' : 'Improve work-life balance',
          description: language === 'pl'
            ? 'Większość Twoich wydarzeń to praca. Zaplanuj więcej czasu osobistego.'
            : 'Most of your events are work-related. Schedule more personal time.',
          action: language === 'pl' ? 'Dodaj czas osobisty' : 'Add personal time',
          confidence: 0.7,
          data: { workEvents: workEvents.length, personalEvents: personalEvents.length, ratio: workEvents.length / Math.max(personalEvents.length, 1) },
          createdAt: now
        });
      }

      // Goal progress tracking suggestions
      const stagnantGoals = goals.filter(goal => {
        const daysSinceUpdate = (now.getTime() - new Date(goal.updatedAt).getTime()) / (1000 * 60 * 60 * 24);
        return daysSinceUpdate > 3 && goal.current < goal.target && new Date(goal.deadline) > now;
      });

      if (stagnantGoals.length > 0) {
        suggestions.push({
          id: `stagnant_goals_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          type: 'event_creation',
          title: language === 'pl' ? 'Cele bez postępu' : 'Goals without progress',
          description: language === 'pl'
            ? `${stagnantGoals.length} celów nie ma postępu od kilku dni. Zaplanuj konkretne działania.`
            : `${stagnantGoals.length} goals haven't seen progress in days. Schedule specific actions.`,
          action: language === 'pl' ? 'Zaplanuj pracę nad celami' : 'Schedule goal work',
          confidence: 0.8,
          data: { stagnantGoals: stagnantGoals.map(g => ({ title: g.title, daysSinceUpdate: Math.floor((now.getTime() - new Date(g.updatedAt).getTime()) / (1000 * 60 * 60 * 24)) })) },
          createdAt: now
        });
      }

      // Store suggestions in database for tracking
      await this.storeSuggestions(userId, suggestions);

      logger.info('AI suggestions generated successfully:', { userId, suggestionsCount: suggestions.length });

      return suggestions;
    } catch (error) {
      logger.error('Error generating AI suggestions:', error);
      throw new AppError('Failed to generate AI suggestions', 500);
    }
  }

  /**
   * Store suggestions in database
   */
  private static async storeSuggestions(userId: string, suggestions: AISuggestion[]) {
    try {
      // Initialize suggestions table if needed
      await this.initializeSuggestionsTable();

      for (const suggestion of suggestions) {
        await prisma.$executeRaw`
          INSERT OR REPLACE INTO ai_suggestions (
            id, userId, type, title, description, action, confidence, data, createdAt
          ) VALUES (
            ${suggestion.id}, ${userId}, ${suggestion.type}, ${suggestion.title}, 
            ${suggestion.description}, ${suggestion.action}, ${suggestion.confidence}, 
            ${JSON.stringify(suggestion.data)}, ${suggestion.createdAt.toISOString()}
          )
        `;
      }

      logger.info('Suggestions stored successfully:', { userId, count: suggestions.length });
    } catch (error) {
      logger.error('Error storing suggestions:', error);
      // Don't throw error - suggestions can work without database storage
    }
  }

  /**
   * Apply a suggestion
   */
  static async applySuggestion(suggestionId: string, userId: string) {
    try {
      await prisma.$executeRaw`
        UPDATE ai_suggestions 
        SET isApplied = 1, appliedAt = ${new Date().toISOString()}
        WHERE id = ${suggestionId} AND userId = ${userId}
      `;

      logger.info('Suggestion applied:', { suggestionId, userId });
    } catch (error) {
      logger.error('Error applying suggestion:', error);
      // Don't throw error - this is not critical
    }
  }

  /**
   * Dismiss a suggestion
   */
  static async dismissSuggestion(suggestionId: string, userId: string) {
    try {
      await prisma.$executeRaw`
        UPDATE ai_suggestions 
        SET isDismissed = 1, dismissedAt = ${new Date().toISOString()}
        WHERE id = ${suggestionId} AND userId = ${userId}
      `;

      logger.info('Suggestion dismissed:', { suggestionId, userId });
    } catch (error) {
      logger.error('Error dismissing suggestion:', error);
      // Don't throw error - this is not critical
    }
  }

  /**
   * Get user's suggestions history
   */
  static async getUserSuggestions(userId: string): Promise<AISuggestion[]> {
    try {
      const suggestions = await prisma.$queryRaw`
        SELECT * FROM ai_suggestions 
        WHERE userId = ${userId} AND isDismissed = 0
        ORDER BY createdAt DESC 
        LIMIT 20
      ` as any[];

      return suggestions.map(s => ({
        ...s,
        data: JSON.parse(s.data || '{}'),
        createdAt: new Date(s.createdAt)
      }));
    } catch (error) {
      logger.error('Error getting user suggestions:', error);
      return [];
    }
  }

  /**
   * Generate AI insights
   */
  static async generateInsights(userId: string): Promise<AIInsight[]> {
    try {
      const insights: AIInsight[] = [];
      const now = new Date();

      // This is a simplified version - in a real app, you'd analyze user patterns
      insights.push({
        id: `insight_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: 'productivity_pattern',
        title: 'Peak Productivity Hours',
        description: 'Based on your activity patterns, you tend to be most productive between 9 AM and 11 AM.',
        recommendation: 'Schedule your most important tasks during these hours for maximum efficiency.',
        confidence: 0.8,
        data: { peakHours: ['9:00', '11:00'], averageProductivity: 0.85 },
        createdAt: now
      });

      return insights;
    } catch (error) {
      logger.error('Error generating AI insights:', error);
      throw new AppError('Failed to generate AI insights', 500);
    }
  }

  /**
   * Initialize AI suggestions table
   */
  static async initializeSuggestionsTable() {
    try {
      await prisma.$executeRaw`
        CREATE TABLE IF NOT EXISTS ai_suggestions (
          id TEXT PRIMARY KEY,
          userId TEXT NOT NULL,
          type TEXT NOT NULL,
          title TEXT NOT NULL,
          description TEXT NOT NULL,
          action TEXT NOT NULL,
          confidence REAL NOT NULL,
          data TEXT NOT NULL,
          isApplied INTEGER DEFAULT 0,
          isDismissed INTEGER DEFAULT 0,
          appliedAt TEXT,
          dismissedAt TEXT,
          createdAt TEXT NOT NULL
        )
      `;

      await prisma.$executeRaw`
        CREATE INDEX IF NOT EXISTS idx_ai_suggestions_userId ON ai_suggestions(userId)
      `;

      await prisma.$executeRaw`
        CREATE INDEX IF NOT EXISTS idx_ai_suggestions_type ON ai_suggestions(type)
      `;

      logger.info('AI suggestions table initialized successfully');
    } catch (error) {
      logger.error('Error initializing AI suggestions table:', error);
    }
  }
}