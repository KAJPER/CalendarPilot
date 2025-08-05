import type { CalendarEvent, UserPreferences, Goal, ChatMessage } from '@/types';

// Storage keys
const STORAGE_KEYS = {
  EVENTS: 'calendar_pilot_events',
  PREFERENCES: 'calendar_pilot_preferences',
  GOALS: 'calendar_pilot_goals',
  CHAT_HISTORY: 'calendar_pilot_chat_history',
  THEME: 'calendar_pilot_theme',
} as const;

// Generic storage helpers
class Storage {
  private static isClient = typeof window !== 'undefined';

  static get<T>(key: string, defaultValue: T): T {
    if (!this.isClient) return defaultValue;
    
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
      console.error(`Error reading from localStorage key "${key}":`, error);
      return defaultValue;
    }
  }

  static set<T>(key: string, value: T): void {
    if (!this.isClient) return;
    
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Error writing to localStorage key "${key}":`, error);
    }
  }

  static remove(key: string): void {
    if (!this.isClient) return;
    
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error(`Error removing localStorage key "${key}":`, error);
    }
  }

  static clear(): void {
    if (!this.isClient) return;
    
    try {
      localStorage.clear();
    } catch (error) {
      console.error('Error clearing localStorage:', error);
    }
  }
}

// Events storage
export const eventsStorage = {
  getEvents: (): CalendarEvent[] => {
    return Storage.get<CalendarEvent[]>(STORAGE_KEYS.EVENTS, []);
  },

  saveEvents: (events: CalendarEvent[]): void => {
    Storage.set(STORAGE_KEYS.EVENTS, events);
  },

  addEvent: (event: CalendarEvent): void => {
    const events = eventsStorage.getEvents();
    events.push(event);
    eventsStorage.saveEvents(events);
  },

  updateEvent: (eventId: string, updates: Partial<CalendarEvent>): CalendarEvent | null => {
    const events = eventsStorage.getEvents();
    const eventIndex = events.findIndex(e => e.id === eventId);
    
    if (eventIndex === -1) return null;
    
    const updatedEvent = { ...events[eventIndex], ...updates, updatedAt: new Date() };
    events[eventIndex] = updatedEvent;
    eventsStorage.saveEvents(events);
    
    return updatedEvent;
  },

  deleteEvent: (eventId: string): boolean => {
    const events = eventsStorage.getEvents();
    const filteredEvents = events.filter(e => e.id !== eventId);
    
    if (filteredEvents.length === events.length) return false;
    
    eventsStorage.saveEvents(filteredEvents);
    return true;
  },

  getEventsByDateRange: (start: Date, end: Date): CalendarEvent[] => {
    const events = eventsStorage.getEvents();
    return events.filter(event => {
      const eventStart = new Date(event.start);
      return eventStart >= start && eventStart <= end;
    });
  },
};

// Preferences storage
export const preferencesStorage = {
  getPreferences: (): UserPreferences => {
    return Storage.get<UserPreferences>(STORAGE_KEYS.PREFERENCES, {
      defaultView: 'month',
      workingHours: {
        start: '09:00',
        end: '17:00',
        days: [1, 2, 3, 4, 5], // Monday to Friday
      },
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      dateFormat: 'MM/dd/yyyy',
      timeFormat: '12h',
      firstDayOfWeek: 0, // Sunday
      defaultEventDuration: 60, // minutes
      autoScheduling: true,
      aiSuggestions: true,
    });
  },

  savePreferences: (preferences: UserPreferences): void => {
    Storage.set(STORAGE_KEYS.PREFERENCES, preferences);
  },

  updatePreferences: (updates: Partial<UserPreferences>): UserPreferences => {
    const current = preferencesStorage.getPreferences();
    const updated = { ...current, ...updates };
    preferencesStorage.savePreferences(updated);
    return updated;
  },
};

// Goals storage
export const goalsStorage = {
  getGoals: (): Goal[] => {
    return Storage.get<Goal[]>(STORAGE_KEYS.GOALS, []);
  },

  saveGoals: (goals: Goal[]): void => {
    Storage.set(STORAGE_KEYS.GOALS, goals);
  },

  addGoal: (goal: Goal): void => {
    const goals = goalsStorage.getGoals();
    goals.push(goal);
    goalsStorage.saveGoals(goals);
  },

  updateGoal: (goalId: string, updates: Partial<Goal>): Goal | null => {
    const goals = goalsStorage.getGoals();
    const goalIndex = goals.findIndex(g => g.id === goalId);
    
    if (goalIndex === -1) return null;
    
    const updatedGoal = { ...goals[goalIndex], ...updates, updatedAt: new Date() };
    goals[goalIndex] = updatedGoal;
    goalsStorage.saveGoals(goals);
    
    return updatedGoal;
  },

  deleteGoal: (goalId: string): boolean => {
    const goals = goalsStorage.getGoals();
    const filteredGoals = goals.filter(g => g.id !== goalId);
    
    if (filteredGoals.length === goals.length) return false;
    
    goalsStorage.saveGoals(filteredGoals);
    return true;
  },
};

// Chat history storage
export const chatStorage = {
  getChatHistory: (limit?: number): ChatMessage[] => {
    const messages = Storage.get<ChatMessage[]>(STORAGE_KEYS.CHAT_HISTORY, []);
    return limit ? messages.slice(-limit) : messages;
  },

  saveChatHistory: (messages: ChatMessage[]): void => {
    Storage.set(STORAGE_KEYS.CHAT_HISTORY, messages);
  },

  addMessage: (message: ChatMessage): void => {
    const messages = chatStorage.getChatHistory();
    messages.push(message);
    
    // Keep only last 100 messages to prevent storage bloat
    if (messages.length > 100) {
      messages.splice(0, messages.length - 100);
    }
    
    chatStorage.saveChatHistory(messages);
  },

  clearChatHistory: (): void => {
    Storage.set(STORAGE_KEYS.CHAT_HISTORY, []);
  },
};

// Theme storage
export const themeStorage = {
  getTheme: (): string => {
    return Storage.get<string>(STORAGE_KEYS.THEME, 'light');
  },

  setTheme: (theme: string): void => {
    Storage.set(STORAGE_KEYS.THEME, theme);
  },
};

// Export all storage utilities
export const storage = {
  events: eventsStorage,
  preferences: preferencesStorage,
  goals: goalsStorage,
  chat: chatStorage,
  theme: themeStorage,
  raw: Storage,
};