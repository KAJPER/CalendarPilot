import { z } from 'zod';

/**
 * JSON schemas for AI prompt system validation and documentation
 */

// Base schemas
export const DateTimeSchema = z.string().datetime().or(z.date());
export const LanguageSchema = z.enum(['pl', 'en']);
export const PrioritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);
export const EnergyLevelSchema = z.enum(['low', 'medium', 'high']);
export const CalendarDensitySchema = z.enum(['light', 'moderate', 'heavy']);
export const TimeOfDaySchema = z.enum(['morning', 'afternoon', 'evening']);

// Enhanced Parsed Task Schema
export const EnhancedParsedTaskSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  startTime: DateTimeSchema.nullable(),
  endTime: DateTimeSchema.nullable(),
  priority: PrioritySchema,
  category: z.string().max(50).nullable(),
  location: z.string().max(200).nullable(),
  isAllDay: z.boolean(),
  participants: z.array(z.string().max(100)).nullable(),
  recurrence: z.object({
    type: z.enum(['daily', 'weekly', 'monthly', 'yearly', 'custom']),
    interval: z.number().int().min(1).max(365),
    endDate: DateTimeSchema.nullable(),
    daysOfWeek: z.array(z.number().int().min(0).max(6)).nullable()
  }).nullable(),
  confidence: z.number().min(0).max(1),
  language: LanguageSchema,
  parsedElements: z.object({
    timeExpression: z.string().optional(),
    locationExpression: z.string().optional(),
    participantsExpression: z.string().optional(),
    priorityKeywords: z.array(z.string()).optional()
  })
});

// Contextual Suggestion Schema
export const ContextualSuggestionSchema = z.object({
  id: z.string(),
  type: z.enum(['optimal_timing', 'preparation_task', 'follow_up', 'break_reminder', 'energy_optimization', 'habit_building']),
  title: z.string().min(1).max(200),
  description: z.string().max(500),
  suggestedTime: DateTimeSchema,
  duration: z.number().int().min(1).max(480), // 1 minute to 8 hours
  category: z.string().max(50).nullable(),
  priority: PrioritySchema,
  reasoning: z.string().max(500),
  contextFactors: z.object({
    userEnergyLevel: EnergyLevelSchema.optional(),
    calendarDensity: CalendarDensitySchema.optional(),
    timeOfDay: TimeOfDaySchema.optional(),
    weatherImpact: z.boolean().optional(),
    productivityPattern: z.string().max(200).optional()
  }),
  confidence: z.number().min(0).max(1)
});

// Productivity Pattern Schema
export const ProductivityPatternSchema = z.object({
  pattern: z.string().min(1).max(100),
  description: z.string().max(500),
  frequency: z.number().min(0).max(100), // percentage
  impact: z.enum(['positive', 'negative', 'neutral']),
  suggestions: z.array(z.string().max(200)),
  confidence: z.number().min(0).max(1)
});

// Habit Insight Schema
export const HabitInsightSchema = z.object({
  type: z.enum(['completion_time', 'optimal_scheduling', 'energy_correlation', 'sequence_pattern']),
  title: z.string().min(1).max(200),
  description: z.string().max(500),
  data: z.object({
    estimatedVsActual: z.object({
      estimated: z.number().int().min(1),
      actual: z.number().int().min(1),
      accuracy: z.number().min(0).max(100)
    }).optional(),
    optimalTimes: z.array(z.object({
      hour: z.number().int().min(0).max(23),
      success_rate: z.number().min(0).max(100)
    })).optional(),
    energyCorrelation: z.array(z.object({
      energy_level: EnergyLevelSchema,
      completion_rate: z.number().min(0).max(100)
    })).optional(),
    sequence: z.array(z.object({
      before: z.string().max(100),
      after: z.string().max(100),
      success_rate: z.number().min(0).max(100)
    })).optional()
  }),
  actionableRecommendations: z.array(z.string().max(200)),
  confidence: z.number().min(0).max(1)
});

// Conversation Context Schema
export const ConversationContextSchema = z.object({
  conversationId: z.string(),
  userId: z.string(),
  language: LanguageSchema,
  messageHistory: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string().max(2000),
    timestamp: DateTimeSchema,
    metadata: z.record(z.any()).optional()
  })),
  currentContext: z.object({
    activeTopics: z.array(z.string().max(50)),
    pendingActions: z.array(z.string().max(100)),
    userPreferences: z.record(z.any()),
    calendarSummary: z.object({
      todayEvents: z.number().int().min(0),
      upcomingEvents: z.number().int().min(0),
      freeTimeSlots: z.array(z.object({
        start: DateTimeSchema,
        end: DateTimeSchema
      }))
    })
  })
});

// Voice Processing Schema
export const VoiceProcessingResultSchema = z.object({
  correctedTranscript: z.string().max(500),
  intent: z.enum(['create_event', 'query_calendar', 'general_chat', 'voice_command']),
  confidence: z.number().min(0).max(1),
  suggestedActions: z.array(z.object({
    action: z.string().max(50),
    data: z.record(z.any())
  }))
});

// Request Schemas for API endpoints
export const ParseTaskRequestSchema = z.object({
  text: z.string().min(1).max(500),
  context: z.object({
    timezone: z.string().optional(),
    language: LanguageSchema.optional(),
    userPreferences: z.record(z.any()).optional()
  }).optional()
});

export const VoiceInputRequestSchema = z.object({
  transcript: z.string().min(1).max(500),
  confidence: z.number().min(0).max(1),
  alternatives: z.array(z.string().max(500)).optional(),
  language: LanguageSchema
});

export const ConversationRequestSchema = z.object({
  message: z.string().min(1).max(1000),
  conversationId: z.string().optional(),
  language: LanguageSchema.optional()
});

export const ContextualSuggestionsRequestSchema = z.object({
  userEnergyLevel: EnergyLevelSchema.optional(),
  recentActivity: z.string().max(200).optional(),
  weatherData: z.object({
    condition: z.string().max(50),
    temperature: z.number()
  }).optional(),
  calendarDensity: CalendarDensitySchema.optional()
});

// Response Schemas
export const ApiResponseSchema = <T extends z.ZodType>(dataSchema: T) => z.object({
  success: z.boolean(),
  message: z.string(),
  data: dataSchema,
  metadata: z.record(z.any()).optional()
});

export const ParseTaskResponseSchema = ApiResponseSchema(EnhancedParsedTaskSchema);
export const ContextualSuggestionsResponseSchema = ApiResponseSchema(z.array(ContextualSuggestionSchema));
export const HabitInsightsResponseSchema = ApiResponseSchema(z.object({
  patterns: z.array(ProductivityPatternSchema),
  habits: z.array(HabitInsightSchema)
}));
export const ConversationResponseSchema = ApiResponseSchema(z.object({
  response: z.string(),
  conversationId: z.string(),
  actions: z.array(z.object({
    type: z.string(),
    data: z.record(z.any())
  })).optional(),
  suggestedFollowUps: z.array(z.string()).optional()
}));
export const VoiceProcessingResponseSchema = ApiResponseSchema(VoiceProcessingResultSchema);

// Example schemas for documentation
export const ExampleParsedTaskSchema = {
  title: "Spotkanie z zespołem",
  description: "Omówienie projektu CalendarPilot",
  startTime: "2024-02-15T14:00:00Z",
  endTime: "2024-02-15T15:00:00Z",
  priority: "HIGH",
  category: "Praca",
  location: "Sala konferencyjna",
  isAllDay: false,
  participants: ["Anna", "Tomasz"],
  recurrence: null,
  confidence: 0.95,
  language: "pl",
  parsedElements: {
    timeExpression: "jutro o 14:00",
    locationExpression: "w sali konferencyjnej",
    participantsExpression: "z zespołem",
    priorityKeywords: ["ważne"]
  }
};

export const ExampleContextualSuggestionSchema = {
  id: "suggestion_1234567890_0",
  type: "break_reminder",
  title: "Przerwa na kawę",
  description: "Masz dzisiaj intensywny dzień. Czas na krótką przerwę, żeby zregenerować siły.",
  suggestedTime: "2024-02-15T10:30:00Z",
  duration: 15,
  category: "Zdrowie",
  priority: "MEDIUM",
  reasoning: "Analiza twojego kalendarza pokazuje, że masz 4 spotkania pod rząd. Przerwa pomoże ci zachować koncentrację.",
  contextFactors: {
    userEnergyLevel: "medium",
    calendarDensity: "heavy",
    timeOfDay: "morning",
    weatherImpact: false,
    productivityPattern: "high_morning_performance"
  },
  confidence: 0.85
};

export const ExampleConversationSchema = {
  message: "Kiedy mam następne spotkanie?",
  conversationId: "conv_1234567890_user123",
  language: "pl"
};

export const ExampleVoiceInputSchema = {
  transcript: "spotkanie z klientem jutro o piętnastej",
  confidence: 0.87,
  alternatives: ["spotkanie z klientem jutro o 15", "spotkanie z klientem jutro wpół do czwartej"],
  language: "pl"
};

// Polish language patterns for documentation
export const PolishLanguagePatterns = {
  timeExpressions: [
    "jutro", "pojutrze", "za tydzień", "za miesiąc",
    "w poniedziałek", "we wtorek", "w środę", "w czwartek", "w piątek", "w sobotę", "w niedzielę",
    "rano", "wieczorem", "po południu", "w nocy",
    "o piętnaście", "o wpół do szóstej", "o kwadrans po ósmej"
  ],
  recurrencePatterns: [
    "codziennie", "co dzień", "co tydzień", "co miesiąc", "co roku",
    "regularnie", "co wtórek", "w każdy piątek"
  ],
  priorityKeywords: [
    "pilne", "ważne", "priorytet", "asap", "natychmiast",
    "może poczekać", "nie pilne", "opcjonalne"
  ],
  locationPatterns: [
    "w biurze", "w domu", "w kawiarni", "online", "zdalnie",
    "w sali konferencyjnej", "u klienta", "na mieście"
  ],
  durationPatterns: [
    "na godzinę", "przez dwie godziny", "pół godziny",
    "kwadrans", "całe popołudnie", "cały dzień"
  ]
};

// Validation helper functions
export function validateParsedTask(data: unknown): EnhancedParsedTaskSchema {
  return EnhancedParsedTaskSchema.parse(data);
}

export function validateContextualSuggestion(data: unknown): ContextualSuggestionSchema {
  return ContextualSuggestionSchema.parse(data);
}

export function validateConversationContext(data: unknown): ConversationContextSchema {
  return ConversationContextSchema.parse(data);
}

export function validateVoiceProcessingResult(data: unknown): VoiceProcessingResultSchema {
  return VoiceProcessingResultSchema.parse(data);
}

// Type exports for TypeScript
export type EnhancedParsedTask = z.infer<typeof EnhancedParsedTaskSchema>;
export type ContextualSuggestion = z.infer<typeof ContextualSuggestionSchema>;
export type ProductivityPattern = z.infer<typeof ProductivityPatternSchema>;
export type HabitInsight = z.infer<typeof HabitInsightSchema>;
export type ConversationContext = z.infer<typeof ConversationContextSchema>;
export type VoiceProcessingResult = z.infer<typeof VoiceProcessingResultSchema>;
export type ParseTaskRequest = z.infer<typeof ParseTaskRequestSchema>;
export type VoiceInputRequest = z.infer<typeof VoiceInputRequestSchema>;
export type ConversationRequest = z.infer<typeof ConversationRequestSchema>;
export type ContextualSuggestionsRequest = z.infer<typeof ContextualSuggestionsRequestSchema>;