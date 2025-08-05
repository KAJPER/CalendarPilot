import React, { useState, useMemo, useEffect } from 'react';
import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay, addHours } from 'date-fns';
import { ChevronLeft, ChevronRight, Plus, Calendar as CalendarIcon } from 'lucide-react';
import EventCard from './EventCard';
import EventModal from './EventModal';
// import TimeGrid from './TimeGrid';
import type { CalendarEvent, CalendarView as CalendarViewType } from '@/types';
import 'react-big-calendar/lib/css/react-big-calendar.css';

import { enUS, pl } from 'date-fns/locale';
import { useLanguage } from '@/contexts/LanguageContext';

const locales = {
  'en-US': enUS,
  'pl': pl,
};

interface CalendarViewProps {
  currentView: CalendarViewType;
}

// Empty events array - no sample data
const sampleEvents: CalendarEvent[] = [];

const CalendarView: React.FC<CalendarViewProps> = ({ currentView }) => {
  const { language } = useLanguage();
  
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isLoading, setIsLoading] = useState(true);

  // Load events from API on component mount
  useEffect(() => {
    loadEvents();
    
    // Listen for events-updated from AI chat
    const handleEventsUpdate = () => {
      console.log('CalendarView: Received events-updated event, reloading...');
      loadEvents();
    };
    
    window.addEventListener('events-updated', handleEventsUpdate);
    
    return () => {
      window.removeEventListener('events-updated', handleEventsUpdate);
    };
  }, []);

  const loadEvents = async () => {
    try {
      setIsLoading(true);
      const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';
      
      // Load existing events from localStorage (excluding sample events)
      const savedEvents = localStorage.getItem('calendarpilot-events');
      if (savedEvents) {
        try {
          const parsedEvents = JSON.parse(savedEvents);
          // Only load if it's not the old sample events
          if (Array.isArray(parsedEvents) && parsedEvents.length > 0) {
            // Check if these are real user events (not sample events)
            const hasRealEvents = parsedEvents.some((event: any) => 
              !['Team Meeting', 'Project Deadline', 'Lunch with Sarah'].includes(event.title)
            );
            
            if (hasRealEvents || parsedEvents.length === 0) {
              const convertedEvents = parsedEvents.map((event: any) => ({
                ...event,
                start: new Date(event.start),
                end: new Date(event.end),
                createdAt: new Date(event.createdAt),
                updatedAt: new Date(event.updatedAt),
              }));
              console.log('CalendarView: Loading events from localStorage:', convertedEvents);
              setEvents(convertedEvents);
            } else {
              // Remove old sample events
              localStorage.removeItem('calendarpilot-events');
              setEvents([]);
            }
          } else {
            setEvents([]);
          }
        } catch (parseError) {
          console.error('Error parsing saved events:', parseError);
          localStorage.removeItem('calendarpilot-events');
          setEvents([]);
        }
      } else {
        console.log('CalendarView: No events in localStorage');
        setEvents([]);
      }
    } catch (error) {
      console.error('Error loading events:', error);
      setEvents([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Save events to localStorage whenever events change
  useEffect(() => {
    if (!isLoading) {
      try {
        if (events.length > 0) {
          localStorage.setItem('calendarpilot-events', JSON.stringify(events));
        } else {
          localStorage.removeItem('calendarpilot-events');
        }
        // Only dispatch event if this is NOT a reload from external source
        // This prevents infinite loops
      } catch (error) {
        console.error('Error saving events to localStorage:', error);
      }
    }
  }, [events, isLoading]);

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
      format: (date: Date, formatStr: string, options?: any) => format(date, formatStr, { locale: currentLocale, ...options }),
      parse: (dateStr: string, formatStr: string, options?: any) => parse(dateStr, formatStr, new Date(), { locale: currentLocale, ...options }),
      startOfWeek: (date: Date) => startOfWeek(date, { locale: currentLocale }),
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
      id: Date.now().toString(),
      title: '',
      start,
      end,
      priority: 'p3',
      category: '',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    setSelectedEvent(newEvent);
    setIsEventModalOpen(true);
  };

  const handleSaveEvent = (eventData: CalendarEvent) => {
    const now = new Date();
    
    if (events.find(e => e.id === eventData.id)) {
      // Update existing event
      const updatedEvent = { 
        ...eventData, 
        updatedAt: now 
      };
      setEvents(events.map(e => e.id === eventData.id ? updatedEvent : e));
    } else {
      // Create new event
      const newEvent = {
        ...eventData,
        createdAt: now,
        updatedAt: now
      };
      setEvents([...events, newEvent]);
    }
    
    // Notify dashboard of changes (only for manual saves)
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('events-updated'));
    }, 100);
    
    setIsEventModalOpen(false);
    setSelectedEvent(null);
  };

  const handleDeleteEvent = (eventId: string) => {
    setEvents(events.filter(e => e.id !== eventId));
    
    // Notify dashboard of changes (only for manual deletes)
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

  if (isLoading) {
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
              {format(currentDate,
                calendarView === 'month' ? 'MMMM yyyy' :
                calendarView === 'week' ? 'MMMM yyyy' :
                'MMMM d, yyyy',
                { locale: language === 'pl' ? pl : enUS }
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
                {events.filter(event => new Date(event.start) > new Date()).length} events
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
                            <span>{format(event.start, 'MMM d, yyyy', { locale: language === 'pl' ? pl : enUS })}</span>
                          </span>
                          <span className="flex items-center space-x-1">
                            <div className="w-1 h-1 bg-slate-400 rounded-full" />
                            <span>{format(event.start, 'H:mm', { locale: language === 'pl' ? pl : enUS })} - {format(event.end, 'H:mm', { locale: language === 'pl' ? pl : enUS })}</span>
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
              {events.filter(event => new Date(event.start) > new Date()).length === 0 && (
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
              events={events}
              startAccessor="start"
              endAccessor="end"
              view={calendarView as any}
              onView={() => {}} // Controlled externally
              date={currentDate}
              onNavigate={(newDate) => {
                setCurrentDate(newDate);
              }}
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
              formats={{
                monthHeaderFormat: 'MMMM yyyy',
                dayHeaderFormat: 'eeee',
                dayRangeHeaderFormat: ({ start, end }) => {
                  const locale = language === 'pl' ? pl : enUS;
                  return `${format(start, 'MMM d', { locale })} - ${format(end, 'MMM d, yyyy', { locale })}`;
                },
                agendaDateFormat: 'MMM dd',
                agendaTimeFormat: 'H:mm',
                agendaTimeRangeFormat: ({ start, end }) => {
                  const locale = language === 'pl' ? pl : enUS;
                  return `${format(start, 'H:mm', { locale })} - ${format(end, 'H:mm', { locale })}`;
                },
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