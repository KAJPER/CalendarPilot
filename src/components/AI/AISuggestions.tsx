import React, { useState, useEffect } from 'react';
import { Brain, Lightbulb, TrendingUp, Calendar, Target, Clock, CheckCircle, X, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import type { AISuggestion, CalendarEvent, Goal } from '@/types';

interface AISuggestionsProps {
  className?: string;
  events?: CalendarEvent[];
  goals?: Goal[];
}

const AISuggestions: React.FC<AISuggestionsProps> = ({ className = '', events = [], goals = [] }) => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const [suggestions, setSuggestions] = useState<AISuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [lastGenerated, setLastGenerated] = useState<Date | null>(null);

  useEffect(() => {
    // Generate suggestions when events or goals change
    if (events.length > 0 || goals.length > 0) {
      generateSuggestions();
    }
  }, [events, goals]);

  const generateSuggestions = async () => {
    setIsLoading(true);
    try {
      const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';
      
      if (user) {
        try {
          const token = localStorage.getItem('calendarpilot-token');
          if (token) {
            const response = await fetch(`${API_URL}/ai/suggestions`, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                events: events.map(event => ({
                  id: event.id,
                  title: event.title,
                  start: event.start,
                  end: event.end,
                  priority: event.priority,
                  category: event.category
                })),
                goals: goals.map(goal => ({
                  id: goal.id,
                  title: goal.title,
                  target: goal.target,
                  current: goal.current,
                  deadline: goal.deadline,
                  priority: goal.priority,
                  category: goal.category
                })),
                language
              }),
            });

            if (response.ok) {
              const result = await response.json();
              if (result.success && result.data.suggestions) {
                setSuggestions(result.data.suggestions);
                setLastGenerated(new Date());
                return;
              }
            }
          }
        } catch (apiError) {
          console.error('Error generating AI suggestions from API:', apiError);
        }
      }
      
      // Fallback to client-side suggestion generation
      const clientSuggestions = generateClientSideSuggestions();
      setSuggestions(clientSuggestions);
      setLastGenerated(new Date());
      
    } catch (error) {
      console.error('Error generating suggestions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const generateClientSideSuggestions = (): AISuggestion[] => {
    const suggestions: AISuggestion[] = [];
    const now = new Date();

    // Time-based suggestions
    const upcomingEvents = events.filter(event => 
      new Date(event.start) > now && 
      new Date(event.start) < new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
    );

    const highPriorityEvents = events.filter(event => 
      event.priority === 'p1' || event.priority === 'p2'
    );

    // Schedule optimization suggestions
    if (upcomingEvents.length > 5) {
      suggestions.push({
        id: `sched_opt_${Date.now()}`,
        type: 'schedule_optimization',
        title: language === 'pl' ? 'Zoptymalizuj swój harmonogram' : 'Optimize your schedule',
        description: language === 'pl' 
          ? `Masz ${upcomingEvents.length} nadchodzących wydarzeń w tym tygodniu. Rozważ reorganizację dla lepszego balansu.`
          : `You have ${upcomingEvents.length} upcoming events this week. Consider reorganizing for better balance.`,
        action: language === 'pl' ? 'Sprawdź optymalizację' : 'Review optimization',
        confidence: 0.8,
        data: { eventCount: upcomingEvents.length },
        createdAt: now
      });
    }

    // High priority focus suggestions
    if (highPriorityEvents.length > 0) {
      suggestions.push({
        id: `priority_focus_${Date.now()}`,
        type: 'time_blocking',
        title: language === 'pl' ? 'Skoncentruj się na priorytetach' : 'Focus on priorities',
        description: language === 'pl'
          ? `Masz ${highPriorityEvents.length} zadań o wysokim priorytecie. Zarezerwuj dedykowany czas na ich wykonanie.`
          : `You have ${highPriorityEvents.length} high-priority tasks. Block dedicated time for them.`,
        action: language === 'pl' ? 'Zaplanuj bloki czasowe' : 'Schedule time blocks',
        confidence: 0.9,
        data: { highPriorityCount: highPriorityEvents.length },
        createdAt: now
      });
    }

    // Goal-based suggestions
    const overdueGoals = goals.filter(goal => 
      new Date(goal.deadline) < now && goal.current < goal.target
    );

    const nearDeadlineGoals = goals.filter(goal => {
      const deadline = new Date(goal.deadline);
      const daysUntil = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
      return daysUntil > 0 && daysUntil <= 7 && goal.current < goal.target;
    });

    if (overdueGoals.length > 0) {
      suggestions.push({
        id: `overdue_goals_${Date.now()}`,
        type: 'event_creation',
        title: language === 'pl' ? 'Cele przeterminowane' : 'Overdue goals',
        description: language === 'pl'
          ? `Masz ${overdueGoals.length} przeterminowanych celów. Stwórz plan odzyskania kontroli.`
          : `You have ${overdueGoals.length} overdue goals. Create a recovery plan.`,
        action: language === 'pl' ? 'Zaplanuj działania' : 'Schedule actions',
        confidence: 0.95,
        data: { overdueGoals: overdueGoals.map(g => g.title) },
        createdAt: now
      });
    }

    if (nearDeadlineGoals.length > 0) {
      suggestions.push({
        id: `deadline_goals_${Date.now()}`,
        type: 'event_creation',
        title: language === 'pl' ? 'Cele zbliżają się do terminu' : 'Goals approaching deadline',
        description: language === 'pl'
          ? `${nearDeadlineGoals.length} celów ma termin w tym tygodniu. Zaplanuj intensywną pracę.`
          : `${nearDeadlineGoals.length} goals are due this week. Schedule intensive work sessions.`,
        action: language === 'pl' ? 'Zaplanuj sesje pracy' : 'Schedule work sessions',
        confidence: 0.85,
        data: { nearDeadlineGoals: nearDeadlineGoals.map(g => g.title) },
        createdAt: now
      });
    }

    // Work-life balance suggestions
    const workEvents = events.filter(event => 
      event.category?.toLowerCase().includes('work') || 
      event.category?.toLowerCase().includes('praca') ||
      event.title.toLowerCase().includes('meeting') ||
      event.title.toLowerCase().includes('spotkanie')
    );

    const personalEvents = events.filter(event => 
      event.category?.toLowerCase().includes('personal') || 
      event.category?.toLowerCase().includes('osobiste')
    );

    if (workEvents.length > personalEvents.length * 3) {
      suggestions.push({
        id: `work_balance_${Date.now()}`,
        type: 'schedule_optimization',
        title: language === 'pl' ? 'Zadbaj o work-life balance' : 'Improve work-life balance',
        description: language === 'pl'
          ? 'Większość Twoich wydarzeń to praca. Zaplanuj więcej czasu osobistego.'
          : 'Most of your events are work-related. Schedule more personal time.',
        action: language === 'pl' ? 'Dodaj czas osobisty' : 'Add personal time',
        confidence: 0.7,
        data: { workEvents: workEvents.length, personalEvents: personalEvents.length },
        createdAt: now
      });
    }

    return suggestions;
  };

  const handleApplySuggestion = async (suggestion: AISuggestion) => {
    try {
      const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';
      
      if (user) {
        const token = localStorage.getItem('calendarpilot-token');
        if (token) {
          await fetch(`${API_URL}/ai/suggestions/${suggestion.id}/apply`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          });
        }
      }

      // Remove suggestion from list
      setSuggestions(prev => prev.filter(s => s.id !== suggestion.id));
      
      // Show success notification or take specific action based on suggestion type
      console.log('Applied suggestion:', suggestion);
      
    } catch (error) {
      console.error('Error applying suggestion:', error);
    }
  };

  const handleDismissSuggestion = async (suggestionId: string) => {
    try {
      const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';
      
      if (user) {
        const token = localStorage.getItem('calendarpilot-token');
        if (token) {
          await fetch(`${API_URL}/ai/suggestions/${suggestionId}/dismiss`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          });
        }
      }

      setSuggestions(prev => prev.filter(s => s.id !== suggestionId));
      
    } catch (error) {
      console.error('Error dismissing suggestion:', error);
    }
  };

  const getSuggestionIcon = (type: string) => {
    switch (type) {
      case 'event_creation': return Calendar;
      case 'schedule_optimization': return TrendingUp;
      case 'time_blocking': return Clock;
      case 'conflict_resolution': return Target;
      default: return Lightbulb;
    }
  };

  const getSuggestionColor = (type: string) => {
    switch (type) {
      case 'event_creation': return 'from-blue-500 to-blue-600';
      case 'schedule_optimization': return 'from-green-500 to-green-600';
      case 'time_blocking': return 'from-purple-500 to-purple-600';
      case 'conflict_resolution': return 'from-orange-500 to-orange-600';
      default: return 'from-indigo-500 to-indigo-600';
    }
  };

  if (isLoading) {
    return (
      <div className={`${className} bg-white rounded-xl shadow-sm border border-slate-200 p-6`}>
        <div className="flex items-center justify-center h-32">
          <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  return (
    <div className={`${className} bg-white rounded-xl shadow-sm border border-slate-200`}>
      {/* Header */}
      <div className="p-6 border-b border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
              <Brain className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">
                {language === 'pl' ? 'Sugestie AI' : 'AI Suggestions'}
              </h2>
              <p className="text-sm text-slate-600">
                {language === 'pl' ? 'Personalizowane rekomendacje dla Ciebie' : 'Personalized recommendations for you'}
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            {lastGenerated && (
              <div className="text-xs text-slate-500">
                {language === 'pl' ? 'Ostatnia aktualizacja:' : 'Last updated:'} {' '}
                {lastGenerated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            )}
            <button
              onClick={generateSuggestions}
              disabled={isLoading}
              className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Sparkles className="h-4 w-4" />
              <span>{language === 'pl' ? 'Odśwież' : 'Refresh'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Suggestions List */}
      <div className="p-6">
        <AnimatePresence>
          {suggestions.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12"
            >
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Brain className="h-8 w-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-slate-600 mb-2">
                {language === 'pl' ? 'Brak sugestii' : 'No suggestions'}
              </h3>
              <p className="text-slate-500 mb-4">
                {language === 'pl' 
                  ? 'Dodaj więcej wydarzeń i celów, aby otrzymać personalizowane rekomendacje'
                  : 'Add more events and goals to get personalized recommendations'
                }
              </p>
              <button
                onClick={generateSuggestions}
                disabled={isLoading}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg transition-colors disabled:opacity-50"
              >
                {language === 'pl' ? 'Generuj sugestie' : 'Generate Suggestions'}
              </button>
            </motion.div>
          ) : (
            <div className="space-y-4">
              {suggestions.map((suggestion) => {
                const Icon = getSuggestionIcon(suggestion.type);
                const colorClass = getSuggestionColor(suggestion.type);
                
                return (
                  <motion.div
                    key={suggestion.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="bg-gradient-to-r from-slate-50 to-white border border-slate-200 rounded-xl p-4 hover:shadow-md transition-all duration-200"
                  >
                    <div className="flex items-start space-x-4">
                      <div className={`w-10 h-10 bg-gradient-to-r ${colorClass} rounded-lg flex items-center justify-center flex-shrink-0`}>
                        <Icon className="h-5 w-5 text-white" />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="text-lg font-semibold text-slate-800">
                            {suggestion.title}
                          </h3>
                          <div className="flex items-center space-x-1">
                            <div className="text-xs text-slate-500">
                              {Math.round(suggestion.confidence * 100)}% {language === 'pl' ? 'pewności' : 'confidence'}
                            </div>
                            <button
                              onClick={() => handleDismissSuggestion(suggestion.id)}
                              className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded transition-colors"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                        
                        <p className="text-slate-600 text-sm mb-4 leading-relaxed">
                          {suggestion.description}
                        </p>
                        
                        <div className="flex items-center justify-between">
                          <div className="text-xs text-slate-500 bg-slate-100 rounded-full px-2 py-1">
                            {suggestion.type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                          </div>
                          
                          <button
                            onClick={() => handleApplySuggestion(suggestion)}
                            className={`flex items-center space-x-2 bg-gradient-to-r ${colorClass} hover:opacity-90 text-white px-4 py-2 rounded-lg text-sm transition-all`}
                          >
                            <CheckCircle className="h-4 w-4" />
                            <span>{suggestion.action}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default AISuggestions;