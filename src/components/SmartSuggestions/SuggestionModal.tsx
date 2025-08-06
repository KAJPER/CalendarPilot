import React, { useState, useEffect } from 'react';
import { X, Sparkles, Clock, Calendar, TrendingUp, CheckCircle, AlertTriangle, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import type { AISuggestion, CalendarEvent, Goal } from '@/types';

interface SuggestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuggestionApplied: (suggestionId: string) => void;
  events?: CalendarEvent[];
  goals?: Goal[];
}

const SuggestionModal: React.FC<SuggestionModalProps> = ({
  isOpen,
  onClose,
  onSuggestionApplied,
  events = [],
  goals = [],
}) => {
  const [appliedSuggestions, setAppliedSuggestions] = useState<Set<string>>(new Set());
  const [dismissedSuggestions, setDismissedSuggestions] = useState<Set<string>>(new Set());
  const [suggestions, setSuggestions] = useState<AISuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth();
  const { language } = useLanguage();

  const getSuggestionIcon = (type: AISuggestion['type']) => {
    switch (type) {
      case 'schedule_optimization':
        return <TrendingUp className="h-5 w-5" />;
      case 'time_blocking':
        return <Clock className="h-5 w-5" />;
      case 'conflict_resolution':
        return <AlertTriangle className="h-5 w-5" />;
      case 'event_creation':
        return <Calendar className="h-5 w-5" />;
      default:
        return <Info className="h-5 w-5" />;
    }
  };

  const getSuggestionColor = (type: AISuggestion['type']) => {
    switch (type) {
      case 'schedule_optimization':
        return 'text-blue-600 bg-blue-100';
      case 'time_blocking':
        return 'text-green-600 bg-green-100';
      case 'conflict_resolution':
        return 'text-red-600 bg-red-100';
      case 'event_creation':
        return 'text-purple-600 bg-purple-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 90) return 'text-green-600 bg-green-100';
    if (confidence >= 75) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 60) {
      return `${diffInMinutes}m ago`;
    } else if (diffInMinutes < 1440) {
      return `${Math.floor(diffInMinutes / 60)}h ago`;
    } else {
      return `${Math.floor(diffInMinutes / 1440)}d ago`;
    }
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

      setAppliedSuggestions(prev => new Set([...prev, suggestion.id]));
      onSuggestionApplied(suggestion.id);
      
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

      setDismissedSuggestions(prev => new Set([...prev, suggestionId]));
      
    } catch (error) {
      console.error('Error dismissing suggestion:', error);
    }
  };

  useEffect(() => {
    if (isOpen && (events.length > 0 || goals.length > 0)) {
      generateSuggestions();
    }
  }, [isOpen, events, goals]);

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
        confidence: 80,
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
        confidence: 90,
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
        confidence: 95,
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
        confidence: 85,
        data: { nearDeadlineGoals: nearDeadlineGoals.map(g => g.title) },
        createdAt: now
      });
    }

    return suggestions;
  };

  const visibleSuggestions = suggestions.filter(
    suggestion => !dismissedSuggestions.has(suggestion.id)
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-screen items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black bg-opacity-25"
              onClick={onClose}
            />

            {/* Modal */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-4xl max-h-[80vh] bg-white rounded-xl shadow-strong overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-6 bg-gradient-to-r from-purple-600 to-blue-600 text-white">
                <div className="flex items-center space-x-3">
                  <motion.div
                    animate={{ rotate: [0, 15, -15, 0] }}
                    transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                  >
                    <Sparkles className="h-6 w-6" />
                  </motion.div>
                  <div>
                    <h2 className="text-xl font-semibold">AI Suggestions</h2>
                    <p className="text-sm opacity-90">Smart recommendations to optimize your calendar</p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Content */}
              <div className="p-6 max-h-[60vh] overflow-y-auto">
                {isLoading ? (
                  <div className="text-center py-12">
                    <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-500">Generating AI suggestions...</p>
                  </div>
                ) : visibleSuggestions.length === 0 ? (
                  <div className="text-center py-12">
                    <Sparkles className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-600 mb-2">No suggestions right now</h3>
                    <p className="text-gray-500">Check back later for AI-powered calendar optimizations!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {visibleSuggestions.map((suggestion, index) => (
                      <motion.div
                        key={suggestion.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className={`
                          relative p-4 rounded-lg border-2 transition-all duration-200
                          ${appliedSuggestions.has(suggestion.id)
                            ? 'border-green-200 bg-green-50'
                            : 'border-gray-200 bg-white hover:border-gray-300'
                          }
                        `}
                      >
                        {/* Applied Overlay */}
                        {appliedSuggestions.has(suggestion.id) && (
                          <div className="absolute top-4 right-4">
                            <div className="flex items-center space-x-2 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                              <CheckCircle className="h-4 w-4" />
                              <span>{language === 'pl' ? 'Zastosowano' : 'Applied'}</span>
                            </div>
                          </div>
                        )}

                        <div className="flex items-start space-x-4">
                          {/* Icon */}
                          <div className={`p-3 rounded-lg ${getSuggestionColor(suggestion.type)}`}>
                            {getSuggestionIcon(suggestion.type)}
                          </div>

                          {/* Content */}
                          <div className="flex-1">
                            <div className="flex items-start justify-between mb-2">
                              <h3 className="text-lg font-semibold text-gray-900">
                                {suggestion.title}
                              </h3>
                              <div className="flex items-center space-x-2 ml-4">
                                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getConfidenceColor(suggestion.confidence)}`}>
                                  {suggestion.confidence}% confident
                                </span>
                                <span className="text-xs text-gray-500">
                                  {formatTimeAgo(suggestion.createdAt)}
                                </span>
                              </div>
                            </div>

                            <p className="text-gray-600 mb-3">{suggestion.description}</p>

                            {/* Action Preview */}
                            <div className="bg-gray-50 p-3 rounded-lg mb-4">
                              <div className="flex items-center space-x-2 mb-2">
                                <span className="text-sm font-medium text-gray-700">{language === 'pl' ? 'Sugerowane działanie:' : 'Suggested Action:'}</span>
                              </div>
                              <p className="text-sm text-gray-800 font-medium">{suggestion.action}</p>
                            </div>

                            {/* Additional Details */}
                            {suggestion.data && Object.keys(suggestion.data).length > 0 && (
                              <div className="text-sm text-gray-600 mb-4">
                                <details className="group">
                                  <summary className="cursor-pointer hover:text-gray-800 font-medium">
                                    {language === 'pl' ? 'Zobacz szczegóły' : 'View details'}
                                  </summary>
                                  <div className="mt-2 pl-4 border-l-2 border-gray-200 space-y-1">
                                    {Object.entries(suggestion.data).map(([key, value]) => (
                                      <div key={key} className="flex">
                                        <span className="font-medium capitalize mr-2">
                                          {key.replace(/([A-Z])/g, ' $1').toLowerCase()}:
                                        </span>
                                        <span>{String(value)}</span>
                                      </div>
                                    ))}
                                  </div>
                                </details>
                              </div>
                            )}

                            {/* Actions */}
                            {!appliedSuggestions.has(suggestion.id) && (
                              <div className="flex items-center space-x-3">
                                <motion.button
                                  whileHover={{ scale: 1.02 }}
                                  whileTap={{ scale: 0.98 }}
                                  onClick={() => handleApplySuggestion(suggestion)}
                                  className="btn-primary"
                                >
                                  {language === 'pl' ? 'Zastosuj sugestię' : 'Apply Suggestion'}
                                </motion.button>
                                <button
                                  onClick={() => handleDismissSuggestion(suggestion.id)}
                                  className="btn-ghost text-gray-600"
                                >
                                  {language === 'pl' ? 'Odrzuć' : 'Dismiss'}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="border-t border-gray-200 p-4 bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <Sparkles className="h-4 w-4" />
                    <span>Suggestions refresh every hour based on your calendar changes</span>
                  </div>
                  <button
                    onClick={onClose}
                    className="btn-secondary"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default SuggestionModal;