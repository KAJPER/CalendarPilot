import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import type { CalendarEvent, CalendarView, Priority } from '@/types';

interface CalendarState {
  // State
  events: CalendarEvent[];
  currentDate: Date;
  currentView: CalendarView;
  selectedEventId: string | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  setEvents: (events: CalendarEvent[]) => void;
  addEvent: (event: CalendarEvent) => void;
  updateEvent: (eventId: string, updates: Partial<CalendarEvent>) => void;
  deleteEvent: (eventId: string) => void;
  setCurrentDate: (date: Date) => void;
  setCurrentView: (view: CalendarView) => void;
  setSelectedEventId: (eventId: string | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;

  // Computed/Helper methods
  getEventById: (eventId: string) => CalendarEvent | undefined;
  getEventsByDate: (date: Date) => CalendarEvent[];
  getEventsByDateRange: (start: Date, end: Date) => CalendarEvent[];
  getEventsByPriority: (priority: Priority) => CalendarEvent[];
  getUpcomingEvents: (limit?: number) => CalendarEvent[];
  getEventsCount: () => number;
  getPriorityBreakdown: () => Record<Priority, number>;
}

export const useCalendarStore = create<CalendarState>()(
  devtools(
    persist(
      (set, get) => ({
        // Initial state
        events: [],
        currentDate: new Date(),
        currentView: 'month',
        selectedEventId: null,
        isLoading: false,
        error: null,

        // Actions
        setEvents: (events) => set({ events }),
        
        addEvent: (event) => set((state) => ({
          events: [...state.events, event],
        })),

        updateEvent: (eventId, updates) => set((state) => ({
          events: state.events.map(event =>
            event.id === eventId
              ? { ...event, ...updates, updatedAt: new Date() }
              : event
          ),
        })),

        deleteEvent: (eventId) => set((state) => ({
          events: state.events.filter(event => event.id !== eventId),
          selectedEventId: state.selectedEventId === eventId ? null : state.selectedEventId,
        })),

        setCurrentDate: (date) => set({ currentDate: date }),
        setCurrentView: (view) => set({ currentView: view }),
        setSelectedEventId: (eventId) => set({ selectedEventId: eventId }),
        setLoading: (loading) => set({ isLoading: loading }),
        setError: (error) => set({ error }),

        // Computed/Helper methods
        getEventById: (eventId) => {
          return get().events.find(event => event.id === eventId);
        },

        getEventsByDate: (date) => {
          const targetDate = date.toDateString();
          return get().events.filter(event => {
            const eventDate = new Date(event.start).toDateString();
            return eventDate === targetDate;
          });
        },

        getEventsByDateRange: (start, end) => {
          return get().events.filter(event => {
            const eventStart = new Date(event.start);
            return eventStart >= start && eventStart <= end;
          });
        },

        getEventsByPriority: (priority) => {
          return get().events.filter(event => event.priority === priority);
        },

        getUpcomingEvents: (limit = 10) => {
          const now = new Date();
          return get().events
            .filter(event => new Date(event.start) > now)
            .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
            .slice(0, limit);
        },

        getEventsCount: () => {
          return get().events.length;
        },

        getPriorityBreakdown: () => {
          const events = get().events;
          const breakdown: Record<Priority, number> = {
            p1: 0,
            p2: 0,
            p3: 0,
            p4: 0,
            p5: 0,
          };

          events.forEach(event => {
            breakdown[event.priority]++;
          });

          return breakdown;
        },
      }),
      {
        name: 'calendar-store',
        partialize: (state) => ({
          events: state.events,
          currentView: state.currentView,
        }),
      }
    ),
    {
      name: 'calendar-store',
    }
  )
);