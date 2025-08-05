import type { CalendarEvent, ChatMessage, AISuggestion, Goal, ApiResponse } from '@/types';

// Base API configuration
const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

// Generic fetch wrapper
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const config: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  try {
    const response = await fetch(url, config);
    
    if (!response.ok) {
      throw new ApiError(response.status, `HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    return data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(0, error instanceof Error ? error.message : 'Network error');
  }
}

// Calendar Events API
export const eventsApi = {
  // Get all events
  getEvents: async (params?: {
    start?: Date;
    end?: Date;
    priority?: string[];
  }): Promise<ApiResponse<CalendarEvent[]>> => {
    const searchParams = new URLSearchParams();
    
    if (params?.start) {
      searchParams.append('start', params.start.toISOString());
    }
    if (params?.end) {
      searchParams.append('end', params.end.toISOString());
    }
    if (params?.priority?.length) {
      searchParams.append('priority', params.priority.join(','));
    }

    const query = searchParams.toString();
    return apiRequest<CalendarEvent[]>(`/events${query ? `?${query}` : ''}`);
  },

  // Get single event
  getEvent: async (id: string): Promise<ApiResponse<CalendarEvent>> => {
    return apiRequest<CalendarEvent>(`/events/${id}`);
  },

  // Create event
  createEvent: async (event: Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<CalendarEvent>> => {
    return apiRequest<CalendarEvent>('/events', {
      method: 'POST',
      body: JSON.stringify(event),
    });
  },

  // Update event
  updateEvent: async (id: string, updates: Partial<CalendarEvent>): Promise<ApiResponse<CalendarEvent>> => {
    return apiRequest<CalendarEvent>(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },

  // Delete event
  deleteEvent: async (id: string): Promise<ApiResponse<void>> => {
    return apiRequest<void>(`/events/${id}`, {
      method: 'DELETE',
    });
  },
};

// AI Chat API
export const chatApi = {
  // Send message to AI
  sendMessage: async (message: string, context?: Record<string, unknown>): Promise<ApiResponse<ChatMessage>> => {
    return apiRequest<ChatMessage>('/chat/message', {
      method: 'POST',
      body: JSON.stringify({ message, context }),
    });
  },

  // Get chat history
  getChatHistory: async (limit?: number): Promise<ApiResponse<ChatMessage[]>> => {
    const query = limit ? `?limit=${limit}` : '';
    return apiRequest<ChatMessage[]>(`/chat/history${query}`);
  },

  // Clear chat history
  clearChatHistory: async (): Promise<ApiResponse<void>> => {
    return apiRequest<void>('/chat/history', {
      method: 'DELETE',
    });
  },
};

// AI Suggestions API
export const suggestionsApi = {
  // Get AI suggestions
  getSuggestions: async (): Promise<ApiResponse<AISuggestion[]>> => {
    return apiRequest<AISuggestion[]>('/suggestions');
  },

  // Apply suggestion
  applySuggestion: async (id: string): Promise<ApiResponse<void>> => {
    return apiRequest<void>(`/suggestions/${id}/apply`, {
      method: 'POST',
    });
  },

  // Dismiss suggestion
  dismissSuggestion: async (id: string): Promise<ApiResponse<void>> => {
    return apiRequest<void>(`/suggestions/${id}/dismiss`, {
      method: 'POST',
    });
  },
};

// Goals API
export const goalsApi = {
  // Get all goals
  getGoals: async (): Promise<ApiResponse<Goal[]>> => {
    return apiRequest<Goal[]>('/goals');
  },

  // Create goal
  createGoal: async (goal: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<Goal>> => {
    return apiRequest<Goal>('/goals', {
      method: 'POST',
      body: JSON.stringify(goal),
    });
  },

  // Update goal
  updateGoal: async (id: string, updates: Partial<Goal>): Promise<ApiResponse<Goal>> => {
    return apiRequest<Goal>(`/goals/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },

  // Delete goal
  deleteGoal: async (id: string): Promise<ApiResponse<void>> => {
    return apiRequest<void>(`/goals/${id}`, {
      method: 'DELETE',
    });
  },
};

// Analytics API
export const analyticsApi = {
  // Get dashboard stats
  getDashboardStats: async (period?: 'week' | 'month' | 'year'): Promise<ApiResponse<any>> => {
    const query = period ? `?period=${period}` : '';
    return apiRequest<any>(`/analytics/dashboard${query}`);
  },

  // Get productivity insights
  getProductivityInsights: async (): Promise<ApiResponse<any>> => {
    return apiRequest<any>('/analytics/productivity');
  },
};

export { ApiError };