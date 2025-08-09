import React, { useState, useMemo, useEffect } from 'react';
import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay, addHours, getMonth, getYear } from 'date-fns';
import { ChevronLeft, ChevronRight, Plus, Calendar as CalendarIcon } from 'lucide-react';
import EventCard from './EventCard';
import EventModal from './EventModal';
// import TimeGrid from './TimeGrid';
import type { CalendarEvent, CalendarView as CalendarViewType, Priority } from '@/types';
import 'react-big-calendar/lib/css/react-big-calendar.css';

import { enUS, pl } from 'date-fns/locale';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';

interface CalendarViewProps {
  currentView: CalendarViewType;
  events: CalendarEvent[];
  setEvents: (events: CalendarEvent[]) => void;
  onViewChange?: (view: CalendarViewType) => void;
  onDateChange?: (date: Date) => void;
}

const CalendarView: React.FC<CalendarViewProps> = ({ currentView, events, setEvents, onViewChange, onDateChange }) => {
  const { language } = useLanguage();
  const { user } = useAuth();
  
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());

  // Ensure events is always an array to prevent spreading errors
  const safeEvents = Array.isArray(events) ? events : [];
  
  console.log('CalendarView events:', events, 'safeEvents:', safeEvents);

  // Polish month names in nominative case (mianownik)
  const polishMonthNames = [
    'Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec',
    'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'
  ];

  // Polish abbreviated month names
  const polishMonthNamesShort = [
    'Sty', 'Lut', 'Mar', 'Kwi', 'Maj', 'Cze',
    'Lip', 'Sie', 'Wrz', 'Paź', 'Lis', 'Gru'
  ];

  // Polish day names
  const polishDayNames = [
    'Niedziela', 'Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota'
  ];

  // Polish abbreviated day names
  const polishDayNamesShort = [
    'Niedz', 'Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob'
  ];

  // Format date with proper Polish month names and day names
  const formatPolishDate = (date: Date, pattern: string): string => {
    if (language === 'pl') {
      const monthIndex = getMonth(date);
      const year = getYear(date);
      const day = format(date, 'd');
      const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, etc.
      
      let result = pattern;
      
      // Handle day names
      if (pattern.includes('eeee')) {
        result = result.replace('eeee', polishDayNames[dayOfWeek]);
      } else if (pattern.includes('eee')) {
        result = result.replace('eee', polishDayNamesShort[dayOfWeek]);
      }
      
      // Handle month names
      if (pattern.includes('MMMM')) {
        result = result.replace('MMMM', polishMonthNames[monthIndex]);
      } else if (pattern.includes('MMM')) {
        result = result.replace('MMM', polishMonthNamesShort[monthIndex]);
      }
      
      result = result
        .replace('yyyy', year.toString())
        .replace('dd', day.padStart(2, '0'))
        .replace('d', day);
        
      return result;
    }
    return format(date, pattern, { locale: language === 'pl' ? pl : enUS });
  };

  // Map frontend priority to backend priority
  const mapPriorityToAPI = (priority: string): string => {
    switch (priority) {
      case 'p1': return 'URGENT';
      case 'p2': return 'HIGH';
      case 'p3': return 'MEDIUM';
      case 'p4': return 'LOW';
      case 'p5': return 'LOW';
      default: return 'MEDIUM';
    }
  };

  // Map backend priority to frontend priority  
  const mapPriorityFromAPI = (priority: string): Priority => {
    switch (priority) {
      case 'URGENT': return 'p1';
      case 'HIGH': return 'p2';
      case 'MEDIUM': return 'p3';
      case 'LOW': return 'p4';
      default: return 'p3';
    }
  };

  // loadEvents is now handled by parent CalendarApp component

  // Save events to localStorage whenever events change (handled by parent now)
  useEffect(() => {
    if (safeEvents && safeEvents.length > 0 && user) {
      try {
        const storageKey = `calendarpilot-events-${user.id}`;
        localStorage.setItem(storageKey, JSON.stringify(safeEvents));
      } catch (error) {
        console.error('Error saving events to localStorage:', error);
      }
    }
  }, [safeEvents, user]);

  // Keyboard navigation
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.target !== event.currentTarget) return;
    
    const newDate = new Date(currentDate);
    
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        if (calendarView === 'month') newDate.setMonth(newDate.getMonth() - 1);
        else if (calendarView === 'week') newDate.setDate(newDate.getDate() - 7);
        else if (calendarView === 'day') newDate.setDate(newDate.getDate() - 1);
        setCurrentDate(newDate);
        break;
      case 'ArrowRight':
        event.preventDefault();
        if (calendarView === 'month') newDate.setMonth(newDate.getMonth() + 1);
        else if (calendarView === 'week') newDate.setDate(newDate.getDate() + 7);
        else if (calendarView === 'day') newDate.setDate(newDate.getDate() + 1);
        setCurrentDate(newDate);
        break;
      case 'Home':
        event.preventDefault();
        setCurrentDate(new Date());
        break;
    }
  };

  // Create localizer based on current language
  const localizer = useMemo(() => {
    const currentLocale = language === 'pl' ? pl : enUS;
    return dateFnsLocalizer({
      format: (date: Date, formatStr: string, options?: any) => {
        // Force 24-hour format for time patterns
        if (formatStr.includes('h') || formatStr.includes('a') || formatStr.includes('A')) {
          formatStr = formatStr.replace(/h+/g, 'HH').replace(/\s*[aA]/g, '');
        }
        return format(date, formatStr, { locale: currentLocale, ...options });
      },
      parse: (dateStr: string, formatStr: string, options?: any) => parse(dateStr, formatStr, new Date(), { locale: currentLocale, ...options }),
      startOfWeek: (date: Date) => startOfWeek(date, { 
        locale: currentLocale,
        weekStartsOn: language === 'pl' ? 1 : 0 // 1 = Monday for Polish, 0 = Sunday for English
      }),
      getDay,
      locales: {
        [language === 'pl' ? 'pl' : 'en-US']: currentLocale
      },
    });
  }, [language]);

  // Convert view type to react-big-calendar view
  const calendarView = useMemo(() => {
    switch (currentView) {
      case 'day':
        return 'day';
      case 'week':
        return 'week';
      case 'agenda':
        return 'agenda';
      default:
        return 'month';
    }
  }, [currentView]);

  const handleSelectEvent = (event: CalendarEvent) => {
    setSelectedEvent(event);
    setIsEventModalOpen(true);
  };

  const handleSelectSlot = ({ start, end }: { start: Date; end: Date }) => {
    const newEvent: CalendarEvent = {
      id: `temp_${Date.now()}`, // Use temp_ prefix for new events
      title: '',
      start,
      end,
      priority: 'p3',
      category: '',
      location: '',
      isAllDay: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    setSelectedEvent(newEvent);
    setIsEventModalOpen(true);
  };

  const handleNavigate = (newDate: Date) => {
    // Update current date
    setCurrentDate(newDate);
    
    // Call parent callback if provided
    if (onDateChange) {
      onDateChange(newDate);
    }
  };

  const handleDrillDown = (date: Date, view: string) => {
    console.log('Drill down called:', { date, view, currentView });
    
    // Update current date to the clicked date
    setCurrentDate(date);
    
    // Call parent callback if provided
    if (onDateChange) {
      onDateChange(date);
    }

    // Switch to day view when clicking on a day in month view
    if (currentView === 'month' && onViewChange) {
      console.log('Switching to day view for date:', date);
      onViewChange('day');
    }
  };

  const handleSaveEvent = async (eventData: CalendarEvent) => {
    const now = new Date();
    const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';
    
    try {
      let savedEvent: CalendarEvent;
      
      if (events.find(e => e.id === eventData.id)) {
        // Update existing event
        savedEvent = { 
          ...eventData, 
          updatedAt: now 
        };
      } else {
        // Create new event
        savedEvent = {
          ...eventData,
          createdAt: now,
          updatedAt: now
        };
      }

      // Save to API if user is authenticated
      if (user) {
        try {
          const token = localStorage.getItem('calendarpilot-token');
          if (token) {
            const isExisting = safeEvents.find(e => e.id === eventData.id) && !eventData.id.startsWith('temp_');
            const method = isExisting ? 'PUT' : 'POST';
            const url = method === 'PUT' ? `${API_URL}/events/${eventData.id}` : `${API_URL}/events`;
            
            const response = await fetch(url, {
              method,
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                title: savedEvent.title,
                description: savedEvent.description || '',
                startTime: savedEvent.start.toISOString(),
                endTime: savedEvent.end.toISOString(),
                priority: mapPriorityToAPI(savedEvent.priority),
                location: savedEvent.location || '',
                isAllDay: savedEvent.isAllDay || false,
                // categoryId: savedEvent.category, // Map this if needed
              }),
            });

            if (response.ok) {
              const result = await response.json();
              if (result.success && result.data) {
                console.log('Event saved to API successfully:', result.data);
                // Use data from API response and map it to frontend format
                savedEvent = {
                  id: result.data.id,
                  title: result.data.title,
                  description: result.data.description || '',
                  start: new Date(result.data.startTime),
                  end: new Date(result.data.endTime),
                  priority: mapPriorityFromAPI(result.data.priority),
                  category: result.data.category?.name || '',
                  location: result.data.location || '',
                  isAllDay: result.data.isAllDay || false,
                  createdAt: new Date(result.data.createdAt),
                  updatedAt: new Date(result.data.updatedAt),
                };
              }
            } else {
              const error = await response.json();
              console.error('API Error:', error);
              throw new Error(error.message || 'Failed to save event');
            }
          }
        } catch (apiError) {
          console.error('Error saving to API, using localStorage fallback:', apiError);
        }
      }

      // Update local state
      if (safeEvents.find(e => e.id === eventData.id)) {
        setEvents(safeEvents.map(e => e.id === eventData.id ? savedEvent : e));
      } else {
        setEvents([...safeEvents, savedEvent]);
      }

      // Save to localStorage as backup
      const storageKey = user ? `calendarpilot-events-${user.id}` : 'calendarpilot-events';
      const updatedEvents = safeEvents.find(e => e.id === eventData.id) 
        ? safeEvents.map(e => e.id === eventData.id ? savedEvent : e)
        : [...safeEvents, savedEvent];
      localStorage.setItem(storageKey, JSON.stringify(updatedEvents));
      
    } catch (error) {
      console.error('Error saving event:', error);
    }
    
    // Notify parent to reload data from API
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('events-updated'));
    }, 100);
    
    setIsEventModalOpen(false);
    setSelectedEvent(null);
  };

  const handleDeleteEvent = async (eventId: string) => {
    const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';
    
    // Delete from API if user is authenticated and event has a valid API ID
    if (user && eventId && !eventId.startsWith('temp_')) {
      try {
        const token = localStorage.getItem('calendarpilot-token');
        if (token) {
          const response = await fetch(`${API_URL}/events/${eventId}`, {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          });
          
          if (response.ok) {
            console.log('Event deleted from API successfully');
          } else {
            const error = await response.json();
            console.error('API Delete Error:', error);
          }
        }
      } catch (apiError) {
        console.error('Error deleting from API:', apiError);
      }
    }
    
    // Update local state
    setEvents(safeEvents.filter(e => e.id !== eventId));
    
    // Update localStorage
    const storageKey = user ? `calendarpilot-events-${user.id}` : 'calendarpilot-events';
    const updatedEvents = safeEvents.filter(e => e.id !== eventId);
    localStorage.setItem(storageKey, JSON.stringify(updatedEvents));
    
    // Notify parent to reload data from API
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('events-updated'));
    }, 100);
    
    setIsEventModalOpen(false);
    setSelectedEvent(null);
  };

  const eventStyleGetter = (event: CalendarEvent) => {
    const priorityColors = {
      p1: { 
        backgroundColor: 'rgba(239, 68, 68, 0.9)', 
        color: 'white',
        borderLeft: '4px solid #dc2626'
      },
      p2: { 
        backgroundColor: 'rgba(249, 115, 22, 0.9)', 
        color: 'white',
        borderLeft: '4px solid #ea580c'
      },
      p3: { 
        backgroundColor: 'rgba(245, 158, 11, 0.9)', 
        color: 'white',
        borderLeft: '4px solid #d97706'
      },
      p4: { 
        backgroundColor: 'rgba(34, 197, 94, 0.9)', 
        color: 'white',
        borderLeft: '4px solid #16a34a'
      },
      p5: { 
        backgroundColor: 'rgba(107, 114, 128, 0.8)', 
        color: 'white',
        borderLeft: '4px solid #6b7280'
      },
    };

    return {
      style: {
        ...priorityColors[event.priority],
        border: 'none',
        borderRadius: '8px',
        fontSize: '11px',
        fontWeight: '600',
        padding: '4px 8px',
        boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
        backdropFilter: 'blur(8px)',
        transition: 'all 0.2s ease',
      },
    };
  };

  const components = {
    event: EventCard,
    toolbar: () => null, // We'll use custom toolbar
  };

  if (false) { // Loading is now handled by parent component
    return (
      <div className="h-full flex flex-col bg-gradient-to-br from-slate-50 to-blue-50/30">
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-slate-600">Ładowanie kalendarza...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-gradient-to-br from-slate-50 to-blue-50/30">
      {/* Modern Toolbar */}
      <div className="bg-white/90 backdrop-blur-sm border-b border-slate-200/60 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center space-x-6">
          <div className="flex items-center bg-slate-100/80 rounded-full p-1">
            <button
              onClick={() => {
                const newDate = new Date(currentDate);
                switch (calendarView) {
                  case 'month':
                    newDate.setMonth(newDate.getMonth() - 1);
                    break;
                  case 'week':
                    newDate.setDate(newDate.getDate() - 7);
                    break;
                  case 'day':
                    newDate.setDate(newDate.getDate() - 1);
                    break;
                  case 'agenda':
                    newDate.setDate(newDate.getDate() - 7);
                    break;
                  default:
                    newDate.setMonth(newDate.getMonth() - 1);
                }
                setCurrentDate(newDate);
              }}
              className="p-2 hover:bg-white rounded-full transition-all duration-200 hover:shadow-sm"
              title="Previous"
            >
              <ChevronLeft className="h-4 w-4 text-slate-600" />
            </button>
            <button
              onClick={() => {
                const newDate = new Date(currentDate);
                switch (calendarView) {
                  case 'month':
                    newDate.setMonth(newDate.getMonth() + 1);
                    break;
                  case 'week':
                    newDate.setDate(newDate.getDate() + 7);
                    break;
                  case 'day':
                    newDate.setDate(newDate.getDate() + 1);
                    break;
                  case 'agenda':
                    newDate.setDate(newDate.getDate() + 7);
                    break;
                  default:
                    newDate.setMonth(newDate.getMonth() + 1);
                }
                setCurrentDate(newDate);
              }}
              className="p-2 hover:bg-white rounded-full transition-all duration-200 hover:shadow-sm"
              title="Next"
            >
              <ChevronRight className="h-4 w-4 text-slate-600" />
            </button>
          </div>
          
          <div className="flex items-center space-x-3">
            <h2 className="text-xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">
              {formatPolishDate(currentDate,
                calendarView === 'month' ? 'MMMM yyyy' :
                calendarView === 'week' ? 'MMMM yyyy' :
                'MMMM d, yyyy'
              )}
            </h2>
            <button
              onClick={() => setCurrentDate(new Date())}
              className="px-4 py-2 text-sm font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50/80 rounded-full transition-all duration-200 border border-blue-200/60 hover:border-blue-300"
            >
              Today
            </button>
          </div>
        </div>

        <button
          onClick={() => handleSelectSlot({ start: new Date(), end: addHours(new Date(), 1) })}
          className="group flex items-center space-x-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white px-6 py-3 rounded-full transition-all duration-200 shadow-md hover:shadow-lg hover:scale-105"
        >
          <Plus className="h-4 w-4 group-hover:rotate-90 transition-transform duration-200" />
          <span className="font-medium">New Event</span>
        </button>
      </div>

      {/* Calendar */}
      <div className="flex-1 p-6">
        {currentView === 'agenda' ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-bold text-slate-800">Upcoming Events</h3>
              <div className="text-sm text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                {safeEvents.filter(event => new Date(event.start) > new Date()).length} events
              </div>
            </div>
            <div className="grid gap-4">
              {events
                .filter(event => new Date(event.start) > new Date(Date.now() - 24 * 60 * 60 * 1000))
                .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
                .map(event => (
                  <div
                    key={event.id}
                    onClick={() => handleSelectEvent(event)}
                    className="group bg-white/70 backdrop-blur-sm border border-slate-200/60 rounded-2xl p-6 hover:shadow-xl transition-all duration-300 cursor-pointer hover:scale-[1.02] hover:bg-white/90"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h4 className="font-semibold text-slate-800 text-lg group-hover:text-blue-700 transition-colors">
                            {event.title}
                          </h4>
                          <div className={`w-3 h-3 rounded-full ${
                            event.priority === 'p1' ? 'bg-red-400' :
                            event.priority === 'p2' ? 'bg-orange-400' :
                            event.priority === 'p3' ? 'bg-yellow-400' :
                            event.priority === 'p4' ? 'bg-green-400' :
                            'bg-gray-400'
                          }`} />
                        </div>
                        <div className="flex items-center space-x-4 text-sm text-slate-600 mb-3">
                          <span className="flex items-center space-x-1">
                            <div className="w-1 h-1 bg-slate-400 rounded-full" />
                            <span>{formatPolishDate(event.start, 'MMM d, yyyy')}</span>
                          </span>
                          <span className="flex items-center space-x-1">
                            <div className="w-1 h-1 bg-slate-400 rounded-full" />
                            <span>{format(event.start, 'HH:mm')} - {format(event.end, 'HH:mm')}</span>
                          </span>
                          {event.category && (
                            <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-full text-xs">
                              {event.category}
                            </span>
                          )}
                        </div>
                        {event.description && (
                          <p className="text-sm text-slate-600 leading-relaxed">{event.description}</p>
                        )}
                      </div>
                      <div className="ml-4 opacity-0 group-hover:opacity-100 transition-opacity">
                        <ChevronRight className="h-5 w-5 text-slate-400" />
                      </div>
                    </div>
                  </div>
                ))}
              {safeEvents.filter(event => new Date(event.start) > new Date()).length === 0 && (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CalendarIcon className="h-8 w-8 text-slate-400" />
                  </div>
                  <h3 className="text-lg font-medium text-slate-600 mb-2">No upcoming events</h3>
                  <p className="text-slate-500 mb-4">Get started by creating your first event</p>
                  <button 
                    onClick={() => handleSelectSlot({ start: new Date(), end: addHours(new Date(), 1) })}
                    className="btn-primary"
                  >
                    Create Event
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div 
            className="h-full bg-white/60 backdrop-blur-sm rounded-3xl border border-slate-200/60 shadow-sm overflow-hidden"
            onKeyDown={handleKeyDown}
            tabIndex={0}
          >
            <Calendar
              localizer={localizer}
              events={safeEvents}
              startAccessor="start"
              endAccessor="end"
              view={calendarView as any}
              onView={() => {}} // Controlled externally
              date={currentDate}
              onNavigate={handleNavigate}
              onDrillDown={handleDrillDown}
              onSelectEvent={handleSelectEvent}
              onSelectSlot={handleSelectSlot}
              selectable
              eventPropGetter={eventStyleGetter}
              components={components}
              className="h-full modern-calendar"
              dayLayoutAlgorithm="no-overlap"
              step={60}
              showMultiDayTimes
              scrollToTime={new Date(2024, 0, 1, 8, 0)}
              min={new Date(2024, 0, 1, 6, 0)}
              max={new Date(2024, 0, 1, 22, 0)}
              culture={language === 'pl' ? 'pl' : 'en-US'}
              formats={{
                monthHeaderFormat: (date: Date) => formatPolishDate(date, 'MMMM yyyy'),
                dayHeaderFormat: (date: Date) => formatPolishDate(date, 'eeee'),
                dayRangeHeaderFormat: ({ start, end }) => {
                  return `${formatPolishDate(start, 'MMM d')} - ${formatPolishDate(end, 'MMM d, yyyy')}`;
                },
                agendaDateFormat: (date: Date) => formatPolishDate(date, 'MMM d'),
                agendaTimeFormat: (date: Date) => format(date, 'HH:mm'),
                agendaTimeRangeFormat: ({ start, end }) => {
                  return `${format(start, 'HH:mm')} - ${format(end, 'HH:mm')}`;
                },
                timeGutterFormat: (date: Date) => format(date, 'HH:mm'),
                eventTimeRangeFormat: ({ start, end }) => {
                  return `${format(start, 'HH:mm')} - ${format(end, 'HH:mm')}`;
                },
                selectRangeFormat: ({ start, end }) => {
                  return `${format(start, 'HH:mm')} - ${format(end, 'HH:mm')}`;
                },
                dayFormat: (date: Date) => format(date, 'd'),
                dateFormat: (date: Date) => format(date, 'd'),
              }}
            />
          </div>
        )}
      </div>

      {/* Event Modal */}
      <EventModal
        isOpen={isEventModalOpen}
        event={selectedEvent}
        onClose={() => {
          setIsEventModalOpen(false);
          setSelectedEvent(null);
        }}
        onSave={handleSaveEvent}
        onDelete={handleDeleteEvent}
      />
    </div>
  );
};

export default CalendarView;