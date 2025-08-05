import { useState, useCallback, useMemo } from 'react';
import { startOfWeek, endOfWeek, startOfMonth, endOfMonth, addDays, subDays, format } from 'date-fns';
import type { CalendarEvent, CalendarView } from '@/types';

interface UseCalendarOptions {
  initialView?: CalendarView;
  initialDate?: Date;
}

interface UseCalendarReturn {
  currentDate: Date;
  currentView: CalendarView;
  events: CalendarEvent[];
  viewDates: {
    start: Date;
    end: Date;
  };
  navigation: {
    goToToday: () => void;
    goToPrevious: () => void;
    goToNext: () => void;
    goToDate: (date: Date) => void;
  };
  viewActions: {
    setView: (view: CalendarView) => void;
  };
  eventActions: {
    addEvent: (event: CalendarEvent) => void;
    updateEvent: (eventId: string, updates: Partial<CalendarEvent>) => void;
    deleteEvent: (eventId: string) => void;
  };
  dateHelpers: {
    formatTitle: () => string;
    isToday: (date: Date) => boolean;
    isCurrentMonth: (date: Date) => boolean;
  };
}

export const useCalendar = ({
  initialView = 'month',
  initialDate = new Date(),
}: UseCalendarOptions = {}): UseCalendarReturn => {
  const [currentDate, setCurrentDate] = useState(initialDate);
  const [currentView, setCurrentView] = useState<CalendarView>(initialView);
  const [events, setEvents] = useState<CalendarEvent[]>([]);

  // Calculate view date range
  const viewDates = useMemo(() => {
    switch (currentView) {
      case 'day':
        return {
          start: new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate()),
          end: new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate(), 23, 59, 59),
        };
      case 'week':
        return {
          start: startOfWeek(currentDate),
          end: endOfWeek(currentDate),
        };
      case 'month':
        return {
          start: startOfMonth(currentDate),
          end: endOfMonth(currentDate),
        };
      case 'agenda':
        return {
          start: new Date(),
          end: addDays(new Date(), 30), // Next 30 days
        };
      default:
        return {
          start: startOfMonth(currentDate),
          end: endOfMonth(currentDate),
        };
    }
  }, [currentDate, currentView]);

  // Navigation functions
  const goToToday = useCallback(() => {
    setCurrentDate(new Date());
  }, []);

  const goToPrevious = useCallback(() => {
    switch (currentView) {
      case 'day':
        setCurrentDate(prev => subDays(prev, 1));
        break;
      case 'week':
        setCurrentDate(prev => subDays(prev, 7));
        break;
      case 'month':
        setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
        break;
      case 'agenda':
        setCurrentDate(prev => subDays(prev, 30));
        break;
    }
  }, [currentView]);

  const goToNext = useCallback(() => {
    switch (currentView) {
      case 'day':
        setCurrentDate(prev => addDays(prev, 1));
        break;
      case 'week':
        setCurrentDate(prev => addDays(prev, 7));
        break;
      case 'month':
        setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
        break;
      case 'agenda':
        setCurrentDate(prev => addDays(prev, 30));
        break;
    }
  }, [currentView]);

  const goToDate = useCallback((date: Date) => {
    setCurrentDate(date);
  }, []);

  // View actions
  const setView = useCallback((view: CalendarView) => {
    setCurrentView(view);
  }, []);

  // Event actions
  const addEvent = useCallback((event: CalendarEvent) => {
    setEvents(prev => [...prev, event]);
  }, []);

  const updateEvent = useCallback((eventId: string, updates: Partial<CalendarEvent>) => {
    setEvents(prev => prev.map(event => 
      event.id === eventId 
        ? { ...event, ...updates, updatedAt: new Date() }
        : event
    ));
  }, []);

  const deleteEvent = useCallback((eventId: string) => {
    setEvents(prev => prev.filter(event => event.id !== eventId));
  }, []);

  // Date helpers
  const formatTitle = useCallback(() => {
    switch (currentView) {
      case 'day':
        return format(currentDate, 'EEEE, MMMM d, yyyy');
      case 'week':
        const weekStart = startOfWeek(currentDate);
        const weekEnd = endOfWeek(currentDate);
        return `${format(weekStart, 'MMM d')} - ${format(weekEnd, 'MMM d, yyyy')}`;
      case 'month':
        return format(currentDate, 'MMMM yyyy');
      case 'agenda':
        return 'Agenda View';
      default:
        return format(currentDate, 'MMMM yyyy');
    }
  }, [currentDate, currentView]);

  const isToday = useCallback((date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  }, []);

  const isCurrentMonth = useCallback((date: Date) => {
    return date.getMonth() === currentDate.getMonth() && 
           date.getFullYear() === currentDate.getFullYear();
  }, [currentDate]);

  return {
    currentDate,
    currentView,
    events,
    viewDates,
    navigation: {
      goToToday,
      goToPrevious,
      goToNext,
      goToDate,
    },
    viewActions: {
      setView,
    },
    eventActions: {
      addEvent,
      updateEvent,
      deleteEvent,
    },
    dateHelpers: {
      formatTitle,
      isToday,
      isCurrentMonth,
    },
  };
};