import type { Priority } from '@/types';

/**
 * Application constants
 */

// Priority definitions
export const PRIORITIES: Record<Priority, { label: string; color: string; order: number }> = {
  p1: { label: 'Critical', color: 'red', order: 1 },
  p2: { label: 'High', color: 'orange', order: 2 },
  p3: { label: 'Medium', color: 'yellow', order: 3 },
  p4: { label: 'Low', color: 'green', order: 4 },
  p5: { label: 'Optional', color: 'gray', order: 5 },
};

// Calendar view constants
export const CALENDAR_VIEWS = {
  MONTH: 'month' as const,
  WEEK: 'week' as const,
  DAY: 'day' as const,
  AGENDA: 'agenda' as const,
};

// Time constants
export const TIME_FORMATS = {
  FORMAT_12H: '12h' as const,
  FORMAT_24H: '24h' as const,
};

// Date formats
export const DATE_FORMATS = {
  US: 'MM/dd/yyyy',
  EUROPEAN: 'dd/MM/yyyy',
  ISO: 'yyyy-MM-dd',
};

// Default event duration (in minutes)
export const DEFAULT_EVENT_DURATION = 60;

// Working hours
export const DEFAULT_WORKING_HOURS = {
  start: '09:00',
  end: '17:00',
  days: [1, 2, 3, 4, 5], // Monday to Friday
};

// Event categories
export const EVENT_CATEGORIES = [
  'Work',
  'Personal',
  'Meeting',
  'Appointment',
  'Travel',
  'Health',
  'Education',
  'Social',
  'Other',
];

// Goal categories
export const GOAL_CATEGORIES = [
  'Work',
  'Personal',
  'Health',
  'Education',
  'Financial',
  'Relationships',
  'Hobbies',
  'Travel',
  'Other',
];

// Time intervals for calendar grid (in minutes)
export const TIME_INTERVALS = {
  QUARTER_HOUR: 15,
  HALF_HOUR: 30,
  HOUR: 60,
};

// AI suggestion types
export const SUGGESTION_TYPES = {
  EVENT_CREATION: 'event_creation',
  SCHEDULE_OPTIMIZATION: 'schedule_optimization',
  CONFLICT_RESOLUTION: 'conflict_resolution',
  TIME_BLOCKING: 'time_blocking',
} as const;

// Chat message types
export const MESSAGE_TYPES = {
  TEXT: 'text',
  EVENT_SUGGESTION: 'event_suggestion',
  CALENDAR_UPDATE: 'calendar_update',
} as const;

// Storage keys
export const STORAGE_KEYS = {
  EVENTS: 'calendar_pilot_events',
  PREFERENCES: 'calendar_pilot_preferences',
  GOALS: 'calendar_pilot_goals',
  CHAT_HISTORY: 'calendar_pilot_chat_history',
  THEME: 'calendar_pilot_theme',
  LAST_VIEW: 'calendar_pilot_last_view',
} as const;

// API endpoints
export const API_ENDPOINTS = {
  EVENTS: '/events',
  CHAT: '/chat',
  SUGGESTIONS: '/suggestions',
  GOALS: '/goals',
  ANALYTICS: '/analytics',
} as const;

// Animation durations (in milliseconds)
export const ANIMATION_DURATIONS = {
  FAST: 200,
  NORMAL: 300,
  SLOW: 500,
} as const;

// Breakpoints (matches Tailwind CSS)
export const BREAKPOINTS = {
  SM: '640px',
  MD: '768px',
  LG: '1024px',
  XL: '1280px',
  '2XL': '1536px',
} as const;

// Maximum file sizes
export const MAX_FILE_SIZES = {
  IMAGE: 5 * 1024 * 1024, // 5MB
  DOCUMENT: 10 * 1024 * 1024, // 10MB
} as const;

// Supported file types
export const SUPPORTED_FILE_TYPES = {
  IMAGES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  DOCUMENTS: ['application/pdf', 'text/plain', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
} as const;

// Pagination
export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
} as const;

// Voice recognition settings
export const VOICE_SETTINGS = {
  LANGUAGE: 'en-US',
  CONTINUOUS: true,
  INTERIM_RESULTS: true,
  MAX_ALTERNATIVES: 1,
} as const;

// Notification settings
export const NOTIFICATION_SETTINGS = {
  DEFAULT_REMINDER_MINUTES: [15, 60, 1440], // 15 min, 1 hour, 1 day
  MAX_REMINDERS_PER_EVENT: 3,
} as const;

// Feature flags
export const FEATURE_FLAGS = {
  VOICE_INPUT: true,
  AI_SUGGESTIONS: true,
  DRAG_AND_DROP: true,
  OFFLINE_MODE: false,
  ANALYTICS: true,
} as const;

// Error messages
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error. Please check your connection.',
  UNAUTHORIZED: 'You are not authorized to perform this action.',
  NOT_FOUND: 'The requested resource was not found.',
  VALIDATION_ERROR: 'Please check your input and try again.',
  GENERIC_ERROR: 'Something went wrong. Please try again.',
} as const;

// Success messages
export const SUCCESS_MESSAGES = {
  EVENT_CREATED: 'Event created successfully!',
  EVENT_UPDATED: 'Event updated successfully!',
  EVENT_DELETED: 'Event deleted successfully!',
  GOAL_ACHIEVED: 'Congratulations! Goal achieved!',
  SETTINGS_SAVED: 'Settings saved successfully!',
} as const;