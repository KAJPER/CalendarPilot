import { useState, useEffect } from 'react';
import { Calendar, Settings, Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import CalendarView from '@/components/Calendar/CalendarView';
import ChatWindow from '@/components/AIChat/ChatWindow';
import SuggestionButton from '@/components/SmartSuggestions/SuggestionButton';
import StatsWidget from '@/components/Dashboard/StatsWidget';
import GoalProgress from '@/components/Dashboard/GoalProgress';
import SettingsPanel from '@/components/Settings/SettingsPanel';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import type { CalendarView as CalendarViewType, CalendarEvent, Goal, Priority } from '@/types';

function CalendarApp() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [currentView, setCurrentView] = useState<CalendarViewType>('month');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);

  const toggleChat = () => setIsChatOpen(!isChatOpen);
  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
  const toggleSettings = () => setIsSettingsOpen(!isSettingsOpen);

  // Load events and goals for AI suggestions
  useEffect(() => {
    loadEventsAndGoals();
    
    // Listen for events-updated and goals-updated from AI chat
    const handleEventsUpdate = () => {
      console.log('CalendarApp: Received events-updated event, reloading...');
      loadEventsAndGoals();
    };
    
    const handleGoalsUpdate = () => {
      console.log('CalendarApp: Received goals-updated event, reloading...');
      loadEventsAndGoals();
    };
    
    window.addEventListener('events-updated', handleEventsUpdate);
    window.addEventListener('goals-updated', handleGoalsUpdate);
    
    return () => {
      window.removeEventListener('events-updated', handleEventsUpdate);
      window.removeEventListener('goals-updated', handleGoalsUpdate);
    };
  }, [user]);

  const loadEventsAndGoals = async () => {
    try {
      const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';
      let loadedEvents: CalendarEvent[] = [];
      let loadedGoals: Goal[] = [];
      let eventsLoadedFromAPI = false;
      let goalsLoadedFromAPI = false;
      
      // Try to load from API if user is authenticated
      if (user) {
        const token = localStorage.getItem('calendarpilot-token');
        
        if (token) {
          // Try to load events from API
          try {
            const eventsResponse = await fetch(`${API_URL}/events`, {
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
            });
            
            if (eventsResponse.ok) {
              const eventsResult = await eventsResponse.json();
              console.log('Events API response:', eventsResult);
              if (eventsResult.success && eventsResult.data) {
                const eventsData = Array.isArray(eventsResult.data.events) ? eventsResult.data.events : 
                                  Array.isArray(eventsResult.data) ? eventsResult.data : [];
                // Map API events to frontend format
                loadedEvents = eventsData.map((event: any) => ({
                  id: event.id,
                  title: event.title,
                  description: event.description || '',
                  start: new Date(event.startTime),
                  end: new Date(event.endTime),
                  priority: mapPriorityFromAPI(event.priority),
                  category: event.category?.name || '',
                  location: event.location || '',
                  isAllDay: event.isAllDay || false,
                  createdAt: new Date(event.createdAt),
                  updatedAt: new Date(event.updatedAt),
                }));
                console.log('Setting events from API:', loadedEvents);
                eventsLoadedFromAPI = true;
              }
            }
          } catch (error) {
            console.error('Error loading events from API:', error);
          }

          // Try to load goals from API
          try {
            const goalsResponse = await fetch(`${API_URL}/goals`, {
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
            });
            
            if (goalsResponse.ok) {
              const goalsResult = await goalsResponse.json();
              console.log('Goals API response:', goalsResult);
              if (goalsResult.success && goalsResult.data) {
                const goalsData = Array.isArray(goalsResult.data.goals) ? goalsResult.data.goals : 
                                 Array.isArray(goalsResult.data) ? goalsResult.data : [];
                loadedGoals = goalsData.map((goal: any) => ({
                  ...goal,
                  deadline: new Date(goal.deadline),
                  createdAt: new Date(goal.createdAt || Date.now()),
                  updatedAt: new Date(goal.updatedAt || Date.now()),
                }));
                console.log('Setting goals from API:', goalsData);
                goalsLoadedFromAPI = true;
              }
            }
          } catch (error) {
            console.error('Error loading goals from API:', error);
          }
        }
      }

      // Fallback to localStorage only if:
      // 1. User is not authenticated, OR
      // 2. API failed to load data (not just returned empty)
      if (!eventsLoadedFromAPI) {
        const eventsStorageKey = user ? `calendarpilot-events-${user.id}` : 'calendarpilot-events';
        const savedEvents = localStorage.getItem(eventsStorageKey);
        
        if (savedEvents) {
          try {
            const parsedEvents = JSON.parse(savedEvents);
            if (Array.isArray(parsedEvents)) {
              loadedEvents = parsedEvents.map((event: any) => ({
                ...event,
                start: new Date(event.start),
                end: new Date(event.end),
                createdAt: new Date(event.createdAt),
                updatedAt: new Date(event.updatedAt),
              }));
              console.log('Loading events from localStorage:', loadedEvents);
            }
          } catch (parseError) {
            console.error('Error parsing events from localStorage:', parseError);
          }
        }
      }

      if (!goalsLoadedFromAPI) {
        const goalsStorageKey = user ? `calendarpilot-goals-${user.id}` : 'calendarpilot-goals';
        const savedGoals = localStorage.getItem(goalsStorageKey);
        
        if (savedGoals) {
          try {
            const parsedGoals = JSON.parse(savedGoals);
            if (Array.isArray(parsedGoals)) {
              loadedGoals = parsedGoals.map((goal: any) => ({
                ...goal,
                deadline: new Date(goal.deadline),
                createdAt: new Date(goal.createdAt || Date.now()),
                updatedAt: new Date(goal.updatedAt || Date.now()),
              }));
              console.log('Loading goals from localStorage:', loadedGoals);
            }
          } catch (parseError) {
            console.error('Error parsing goals from localStorage:', parseError);
          }
        }
      }

      // Set final data
      console.log('CalendarApp: Setting final events:', loadedEvents.length);
      console.log('CalendarApp: Setting final goals:', loadedGoals.length);
      console.log('CalendarApp: User authenticated:', !!user);
      console.log('CalendarApp: User ID:', user?.id);
      setEvents(loadedEvents);
      setGoals(loadedGoals);
      
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };
  
  // Helper function to map API priority to frontend priority
  const mapPriorityFromAPI = (priority: string): Priority => {
    switch (priority) {
      case 'URGENT': return 'p1';
      case 'HIGH': return 'p2';
      case 'MEDIUM': return 'p3';
      case 'LOW': return 'p4';
      default: return 'p3';
    }
  };

  return (
    <>
      {/* Header */}
      <header className="bg-white border-b border-border-light px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={toggleSidebar}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors lg:hidden"
            aria-label="Toggle sidebar"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center space-x-2">
            <Calendar className="h-8 w-8 text-blue-600" />
            <h1 className="text-xl font-bold text-text-primary">Kalendarz</h1>
          </div>
        </div>

        <nav className="hidden md:flex items-center space-x-1">
          {(['month', 'week', 'day', 'agenda'] as CalendarViewType[]).map((view) => (
            <button
              key={view}
              onClick={() => setCurrentView(view)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                currentView === view
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-text-secondary hover:bg-gray-100'
              }`}
            >
              {t(`calendar.${view}`)}
            </button>
          ))}
        </nav>

        <div className="flex items-center space-x-2">
          <SuggestionButton events={events} goals={goals} />
          <button 
            onClick={toggleSettings}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            title={t('settings.title')}
          >
            <Settings className="h-5 w-5 text-text-secondary" />
          </button>
        </div>
      </header>

      <div className="flex h-[calc(100vh-128px)]">
        {/* Sidebar */}
        <AnimatePresence>
          {(isSidebarOpen || window.innerWidth >= 1024) && (
            <motion.aside
              initial={{ x: -320, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -320, opacity: 0 }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
              className="w-80 bg-white border-r border-border-light p-4 space-y-6 overflow-y-auto lg:relative fixed inset-y-0 left-0 z-30 lg:z-auto"
            >
              <div className="flex items-center justify-between lg:hidden">
                <h2 className="text-lg font-semibold text-text-primary">{t('dashboard.overview')}</h2>
                <button
                  onClick={toggleSidebar}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Mobile view selector */}
              <div className="md:hidden">
                <h3 className="text-sm font-medium text-text-secondary mb-2">View</h3>
                <div className="grid grid-cols-2 gap-2">
                  {(['month', 'week', 'day', 'agenda'] as CalendarViewType[]).map((view) => (
                    <button
                      key={view}
                      onClick={() => {
                        setCurrentView(view);
                        setIsSidebarOpen(false);
                      }}
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        currentView === view
                          ? 'bg-blue-100 text-blue-700'
                          : 'text-text-secondary hover:bg-gray-100'
                      }`}
                    >
                      {t(`calendar.${view}`)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Stats Widget */}
              <StatsWidget events={events} />

              {/* Goal Progress */}
              <GoalProgress goals={goals} setGoals={setGoals} events={events} />

              {/* Quick Actions */}
              <div>
                <h3 className="text-sm font-medium text-text-secondary mb-3">{t('common.quickActions')}</h3>
                <div className="space-y-2">
                  <button className="w-full text-left px-3 py-2 text-sm text-text-primary hover:bg-gray-100 rounded-lg transition-colors">
                    {t('event.create')}
                  </button>
                  <button className="w-full text-left px-3 py-2 text-sm text-text-primary hover:bg-gray-100 rounded-lg transition-colors">
                    {t('common.scheduleMeeting')}
                  </button>
                  <button className="w-full text-left px-3 py-2 text-sm text-text-primary hover:bg-gray-100 rounded-lg transition-colors">
                    {t('common.setReminder')}
                  </button>
                  <button className="w-full text-left px-3 py-2 text-sm text-text-primary hover:bg-gray-100 rounded-lg transition-colors">
                    {t('nav.goals')}
                  </button>
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Overlay for mobile sidebar */}
        <AnimatePresence>
          {isSidebarOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black bg-opacity-25 z-20 lg:hidden"
              onClick={toggleSidebar}
            />
          )}
        </AnimatePresence>

        {/* Main Content */}
        <main className="flex-1 overflow-hidden">
          <CalendarView 
            currentView={currentView} 
            events={events}
            setEvents={setEvents}
            onViewChange={setCurrentView}
            onDateChange={(date) => {
              console.log('CalendarApp: Date changed to:', date);
              // Can add additional logic here if needed
            }}
          />
        </main>
      </div>

      {/* Floating AI Chat Window */}
      <ChatWindow isOpen={isChatOpen} onToggle={toggleChat} />

      {/* Settings Panel */}
      <SettingsPanel isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </>
  );
}

export default CalendarApp;