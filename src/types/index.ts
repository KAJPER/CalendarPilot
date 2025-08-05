// Priority levels for events
export type Priority = 'p1' | 'p2' | 'p3' | 'p4' | 'p5';

// Event data structure
export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  start: Date;
  end: Date;
  priority: Priority;
  category?: string;
  location?: string;
  attendees?: string[];
  isAllDay?: boolean;
  recurrence?: RecurrenceRule;
  reminders?: Reminder[];
  createdAt: Date;
  updatedAt: Date;
}

// Recurrence rules
export interface RecurrenceRule {
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  interval: number;
  endDate?: Date;
  count?: number;
  daysOfWeek?: number[];
}

// Reminders
export interface Reminder {
  id: string;
  minutes: number;
  method: 'popup' | 'email' | 'sms';
}

// Chat message types
export interface ChatMessage {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
  type: 'text' | 'event_suggestion' | 'calendar_update' | 'event_confirmation' | 'error';
  metadata?: {
    title?: string;
    time?: string;
    location?: string;
    actions?: Array<{ type: string; data: any }>;
    suggestedFollowUps?: string[];
    [key: string]: unknown;
  };
}

// AI suggestion types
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

// Calendar view types
export type CalendarView = 'month' | 'week' | 'day' | 'agenda';

// Dashboard stats
export interface DashboardStats {
  totalEvents: number;
  completedTasks: number;
  upcomingDeadlines: number;
  weeklyProductivity: number;
  priorityBreakdown: Record<Priority, number>;
}

// Goal tracking
export interface Goal {
  id: string;
  title: string;
  description?: string;
  target: number;
  current: number;
  unit: string;
  deadline: Date;
  priority: Priority;
  category: string;
  createdAt: Date;
  updatedAt: Date;
}

// User preferences
export interface UserPreferences {
  defaultView: CalendarView;
  workingHours: {
    start: string;
    end: string;
    days: number[];
  };
  timezone: string;
  dateFormat: string;
  timeFormat: '12h' | '24h';
  firstDayOfWeek: number;
  defaultEventDuration: number;
  autoScheduling: boolean;
  aiSuggestions: boolean;
}

// Loading states
export interface LoadingState {
  isLoading: boolean;
  error?: string | null;
}

// API response types
export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
  error?: string;
}

// Form types
export interface EventFormData {
  title: string;
  description: string;
  start: Date;
  end: Date;
  priority: Priority;
  category: string;
  location: string;
  isAllDay: boolean;
  reminders: Reminder[];
}

// Search and filter types
export interface SearchFilters {
  query?: string;
  priorities?: Priority[];
  categories?: string[];
  dateRange?: {
    start: Date;
    end: Date;
  };
  attendees?: string[];
}

// Component props types
export interface BaseComponentProps {
  className?: string;
  children?: React.ReactNode;
}

// Theme types
export interface Theme {
  name: string;
  colors: {
    primary: string;
    secondary: string;
    background: string;
    text: string;
    border: string;
  };
}