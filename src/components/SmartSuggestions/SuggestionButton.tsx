import React, { useState, useEffect } from 'react';
import { Sparkles, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import SuggestionModal from './SuggestionModal';
import { useLanguage } from '@/contexts/LanguageContext';
import type { CalendarEvent, Goal, AISuggestion } from '@/types';

interface SuggestionButtonProps {
  className?: string;
  events?: CalendarEvent[];
  goals?: Goal[];
}

const SuggestionButton: React.FC<SuggestionButtonProps> = ({ className = '', events = [], goals = [] }) => {
  const { language } = useLanguage();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [suggestionsCount, setSuggestionsCount] = useState(0);
  const [hasNewSuggestions, setHasNewSuggestions] = useState(false);
  
  // Calculate real suggestions count
  useEffect(() => {
    const calculateSuggestions = () => {
      const suggestions = generateClientSideSuggestions(events, goals);
      setSuggestionsCount(suggestions.length);
      setHasNewSuggestions(suggestions.length > 0);
    };
    
    if (events.length > 0 || goals.length > 0) {
      calculateSuggestions();
    } else {
      setSuggestionsCount(0);
      setHasNewSuggestions(false);
    }
  }, [events, goals, language]);
  
  const generateClientSideSuggestions = (events: CalendarEvent[], goals: Goal[]): AISuggestion[] => {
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

  const handleOpenModal = () => {
    setIsModalOpen(true);
    setHasNewSuggestions(false); // Mark suggestions as viewed
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  return (
    <>
      <motion.div
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className={`relative ${className}`}
      >
        <button
          onClick={handleOpenModal}
          className="relative flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:from-purple-700 hover:to-blue-700 transition-all duration-200 shadow-soft"
        >
          {/* Sparkles Icon with Animation */}
          <motion.div
            animate={hasNewSuggestions ? { rotate: [0, 15, -15, 0] } : {}}
            transition={{ duration: 2, repeat: hasNewSuggestions ? Infinity : 0, repeatDelay: 3 }}
          >
            <Sparkles className="h-4 w-4" />
          </motion.div>
          
          <span className="text-sm font-medium">{language === 'pl' ? 'Sugestie AI' : 'AI Suggestions'}</span>
          
          {/* Suggestions Count Badge */}
          {suggestionsCount > 0 && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="flex items-center space-x-1"
            >
              <div className={`
                w-5 h-5 rounded-full text-xs font-bold flex items-center justify-center
                ${hasNewSuggestions 
                  ? 'bg-yellow-400 text-yellow-900' 
                  : 'bg-white bg-opacity-20 text-white'
                }
              `}>
                {suggestionsCount}
              </div>
            </motion.div>
          )}

          <ChevronDown className="h-4 w-4 opacity-70" />

          {/* New Suggestions Pulse */}
          {hasNewSuggestions && (
            <motion.div
              animate={{ scale: [1, 1.2, 1], opacity: [0.7, 1, 0.7] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute inset-0 bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg -z-10"
            />
          )}
        </button>

        {/* New Suggestions Indicator */}
        {hasNewSuggestions && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full border-2 border-white"
          >
            <motion.div
              animate={{ scale: [1, 1.4, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="w-full h-full bg-yellow-400 rounded-full"
            />
          </motion.div>
        )}
      </motion.div>

      {/* Quick Preview Tooltip */}
      <AnimatePresence>
        {hasNewSuggestions && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.8 }}
            className="absolute top-full left-0 mt-2 z-50 max-w-xs"
          >
            <div className="bg-gray-900 text-white text-xs p-3 rounded-lg shadow-strong">
              <div className="flex items-center space-x-2 mb-2">
                <Sparkles className="h-3 w-3 text-yellow-400" />
                <span className="font-medium">{language === 'pl' ? 'Nowe sugestie AI' : 'New AI Suggestions'}</span>
              </div>
              <ul className="space-y-1 text-gray-300">
                <li>• {language === 'pl' ? 'Optymalizuj harmonogram' : 'Optimize your schedule'}</li>
                <li>• {language === 'pl' ? 'Zaplanuj bloki czasowe' : 'Schedule focus time blocks'}</li>
                <li>• {language === 'pl' ? 'Rozwiąż konflikty spotkań' : 'Resolve meeting conflicts'}</li>
              </ul>
              <div className="mt-2 text-center">
                <span className="text-blue-400 font-medium">{language === 'pl' ? 'Kliknij, aby zobaczyć wszystkie' : 'Click to view all'}</span>
              </div>
            </div>
            {/* Arrow */}
            <div className="absolute bottom-full left-4 w-2 h-2 bg-gray-900 transform rotate-45 mt-1" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Suggestion Modal */}
      <SuggestionModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSuggestionApplied={() => {
          // Handle suggestion application
          setSuggestionsCount(prev => Math.max(0, prev - 1));
        }}
        events={events}
        goals={goals}
      />
    </>
  );
};

export default SuggestionButton;