import { ApiResponse } from '@/types';

// Enhanced AI service interfaces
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

export interface ConversationResponse {
  response: string;
  conversationId: string;
  actions?: Array<{ type: string; data: any }>;
  suggestedFollowUps?: string[];
}

export interface VoiceProcessingResult {
  correctedTranscript: string;
  intent: 'create_event' | 'query_calendar' | 'general_chat' | 'voice_command';
  confidence: number;
  suggestedActions: Array<{ action: string; data: any }>;
}

/**
 * Enhanced AI service for CalendarPilot with sophisticated prompt system
 */
export class EnhancedAIService {
  private static readonly BASE_URL = '/api/ai/enhanced';

  /**
   * Parse natural language text into structured event data
   */
  static async parseTask(
    text: string,
    context?: {
      timezone?: string;
      language?: 'pl' | 'en';
      userPreferences?: Record<string, any>;
    }
  ): Promise<EnhancedParsedTask> {
    const response = await fetch(`${this.BASE_URL}/parse-task`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('authToken')}`,
      },
      body: JSON.stringify({
        text,
        context: {
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          language: context?.language || this.detectLanguage(text),
          ...context,
        },
      }),
    });

    const result: ApiResponse<EnhancedParsedTask> = await response.json();

    if (!result.success) {
      throw new Error(result.message || 'Failed to parse task');
    }

    // Convert string dates back to Date objects
    const parsedTask = result.data;
    if (parsedTask.startTime) {
      parsedTask.startTime = new Date(parsedTask.startTime);
    }
    if (parsedTask.endTime) {
      parsedTask.endTime = new Date(parsedTask.endTime);
    }
    if (parsedTask.recurrence?.endDate) {
      parsedTask.recurrence.endDate = new Date(parsedTask.recurrence.endDate);
    }

    return parsedTask;
  }

  /**
   * Generate contextual suggestions based on user patterns and current context
   */
  static async getContextualSuggestions(context?: {
    userEnergyLevel?: 'low' | 'medium' | 'high';
    recentActivity?: string;
    weatherData?: { condition: string; temperature: number };
    calendarDensity?: 'light' | 'moderate' | 'heavy';
  }): Promise<ContextualSuggestion[]> {
    const response = await fetch(`${this.BASE_URL}/contextual-suggestions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('authToken')}`,
      },
      body: JSON.stringify(context || {}),
    });

    const result: ApiResponse<ContextualSuggestion[]> = await response.json();

    if (!result.success) {
      throw new Error(result.message || 'Failed to get contextual suggestions');
    }

    // Convert string dates back to Date objects
    return result.data.map(suggestion => ({
      ...suggestion,
      suggestedTime: new Date(suggestion.suggestedTime),
    }));
  }

  /**
   * Get habit insights and productivity patterns
   */
  static async getHabitInsights(
    timeframe: 'week' | 'month' | 'quarter' = 'month'
  ): Promise<{ patterns: ProductivityPattern[]; habits: HabitInsight[] }> {
    const response = await fetch(`${this.BASE_URL}/habit-insights?timeframe=${timeframe}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('authToken')}`,
      },
    });

    const result: ApiResponse<{ patterns: ProductivityPattern[]; habits: HabitInsight[] }> = await response.json();

    if (!result.success) {
      throw new Error(result.message || 'Failed to get habit insights');
    }

    return result.data;
  }

  /**
   * Handle conversational AI with context management
   */
  static async handleConversation(
    message: string,
    conversationId?: string,
    language?: 'pl' | 'en'
  ): Promise<ConversationResponse> {
    const response = await fetch(`${this.BASE_URL}/conversation`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('authToken')}`,
      },
      body: JSON.stringify({
        message,
        conversationId,
        language: language || this.detectLanguage(message),
      }),
    });

    const result: ApiResponse<ConversationResponse> = await response.json();

    if (!result.success) {
      throw new Error(result.message || 'Failed to handle conversation');
    }

    return result.data;
  }

  /**
   * Process voice input with Polish/English optimization
   */
  static async processVoiceInput(
    transcript: string,
    confidence: number,
    alternatives?: string[],
    language: 'pl' | 'en' = 'pl'
  ): Promise<VoiceProcessingResult> {
    const response = await fetch(`${this.BASE_URL}/voice-input`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('authToken')}`,
      },
      body: JSON.stringify({
        transcript,
        confidence,
        alternatives,
        language,
      }),
    });

    const result: ApiResponse<VoiceProcessingResult> = await response.json();

    if (!result.success) {
      throw new Error(result.message || 'Failed to process voice input');
    }

    return result.data;
  }

  /**
   * Get AI capabilities and system status
   */
  static async getCapabilities(): Promise<{
    capabilities: Record<string, any>;
    systemStatus: Record<string, any>;
    version: string;
  }> {
    const response = await fetch(`${this.BASE_URL}/capabilities`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('authToken')}`,
      },
    });

    const result: ApiResponse<{
      capabilities: Record<string, any>;
      systemStatus: Record<string, any>;
      version: string;
    }> = await response.json();

    if (!result.success) {
      throw new Error(result.message || 'Failed to get AI capabilities');
    }

    return result.data;
  }

  /**
   * Detect language from text content
   */
  private static detectLanguage(text: string): 'pl' | 'en' {
    const polishWords = [
      'spotkanie', 'kalendarz', 'jutro', 'dzisiaj', 'wczoraj',
      'ważne', 'pilne', 'praca', 'dom', 'szkola', 'uniwersytet',
      'lekarz', 'dentystya', 'biuro', 'kawiarni', 'restauracji',
      'codziennie', 'co', 'tydzień', 'miesiąc', 'roku',
      'rano', 'wieczorem', 'południu', 'nocy'
    ];

    const polishPatterns = [
      /\b(w|we|z|ze|na|do|od|przez|dla|bez|pod|nad|przy|o)\b/gi,
      /ą|ć|ę|ł|ń|ó|ś|ź|ż/g,
      /\d{1,2}:\d{2}/g // Time format common in Polish
    ];

    let polishScore = 0;
    
    // Check for Polish words
    polishWords.forEach(word => {
      if (text.toLowerCase().includes(word)) {
        polishScore += 2;
      }
    });

    // Check for Polish patterns
    polishPatterns.forEach(pattern => {
      const matches = text.match(pattern);
      if (matches) {
        polishScore += matches.length;
      }
    });

    return polishScore > 3 ? 'pl' : 'en';
  }

  /**
   * Get localized quick actions based on language
   */
  static getQuickActions(language: 'pl' | 'en' = 'pl'): Array<{ text: string; action: string }> {
    if (language === 'pl') {
      return [
        { text: 'Co mam dzisiaj?', action: 'query_today_schedule' },
        { text: 'Zaplanuj spotkanie', action: 'schedule_meeting' },
        { text: 'Znajdź wolny czas', action: 'find_free_time' },
        { text: 'Pokaż statystyki', action: 'show_productivity_stats' },
        { text: 'Dodaj przypomnienie', action: 'add_reminder' },
        { text: 'Optymalizuj kalendarz', action: 'optimize_schedule' }
      ];
    } else {
      return [
        { text: "What's on my schedule today?", action: 'query_today_schedule' },
        { text: 'Schedule a meeting', action: 'schedule_meeting' },
        { text: 'Find free time', action: 'find_free_time' },
        { text: 'Show productivity stats', action: 'show_productivity_stats' },
        { text: 'Add reminder', action: 'add_reminder' },
        { text: 'Optimize schedule', action: 'optimize_schedule' }
      ];
    }
  }

  /**
   * Get localized error messages
   */
  static getErrorMessage(error: string, language: 'pl' | 'en' = 'pl'): string {
    const errorMessages = {
      pl: {
        'Failed to parse task': 'Nie udało się przeanalizować zadania',
        'Failed to get contextual suggestions': 'Nie udało się pobrać sugestii kontekstowych',
        'Failed to get habit insights': 'Nie udało się pobrać analiz nawyków',
        'Failed to handle conversation': 'Nie udało się obsłużyć rozmowy',
        'Failed to process voice input': 'Nie udało się przetworzyć wejścia głosowego',
        'Failed to get AI capabilities': 'Nie udało się pobrać możliwości AI'
      },
      en: {
        'Failed to parse task': 'Failed to parse task',
        'Failed to get contextual suggestions': 'Failed to get contextual suggestions',
        'Failed to get habit insights': 'Failed to get habit insights',
        'Failed to handle conversation': 'Failed to handle conversation',
        'Failed to process voice input': 'Failed to process voice input',
        'Failed to get AI capabilities': 'Failed to get AI capabilities'
      }
    };

    return errorMessages[language][error as keyof typeof errorMessages[typeof language]] || error;
  }

  /**
   * Get priority labels in different languages
   */
  static getPriorityLabel(priority: string, language: 'pl' | 'en' = 'pl'): string {
    const priorityLabels = {
      pl: {
        'LOW': 'Niski',
        'MEDIUM': 'Średni',
        'HIGH': 'Wysoki',
        'URGENT': 'Pilne'
      },
      en: {
        'LOW': 'Low',
        'MEDIUM': 'Medium',
        'HIGH': 'High',
        'URGENT': 'Urgent'
      }
    };

    return priorityLabels[language][priority as keyof typeof priorityLabels[typeof language]] || priority;
  }

  /**
   * Get suggestion type labels in different languages
   */
  static getSuggestionTypeLabel(type: string, language: 'pl' | 'en' = 'pl'): string {
    const typeLabels = {
      pl: {
        'optimal_timing': 'Optymalne planowanie',
        'preparation_task': 'Zadanie przygotowawcze',
        'follow_up': 'Działanie następne',
        'break_reminder': 'Przypomnienie o przerwie',
        'energy_optimization': 'Optymalizacja energii',
        'habit_building': 'Budowanie nawyków'
      },
      en: {
        'optimal_timing': 'Optimal Timing',
        'preparation_task': 'Preparation Task',
        'follow_up': 'Follow-up Action',
        'break_reminder': 'Break Reminder',
        'energy_optimization': 'Energy Optimization',
        'habit_building': 'Habit Building'
      }
    };

    return typeLabels[language][type as keyof typeof typeLabels[typeof language]] || type;
  }
}