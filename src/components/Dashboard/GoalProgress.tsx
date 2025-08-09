import React, { useState, useEffect } from 'react';
import { Target, TrendingUp, Calendar, Plus, Edit2, Brain, Lightbulb } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import GoalModal from '@/components/Goals/GoalModal';
import type { Goal, AISuggestion, CalendarEvent } from '@/types';

interface GoalProgressProps {
  className?: string;
  goals?: Goal[];
  setGoals?: (goals: Goal[]) => void;
  events?: CalendarEvent[];
}

const GoalProgress: React.FC<GoalProgressProps> = ({ className = '', goals: propGoals, setGoals: propSetGoals, events }) => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const [internalGoals, setInternalGoals] = useState<Goal[]>([]);
  
  // Use props if provided, otherwise use internal state
  const goals = propGoals || internalGoals;
  const setGoals = propSetGoals || setInternalGoals;
  const [suggestions, setSuggestions] = useState<AISuggestion[]>([]);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showAllSuggestions, setShowAllSuggestions] = useState(false);
  const priorityColors = {
    p1: { bg: 'bg-red-500', light: 'bg-red-100', text: 'text-red-600' },
    p2: { bg: 'bg-orange-500', light: 'bg-orange-100', text: 'text-orange-600' },
    p3: { bg: 'bg-yellow-500', light: 'bg-yellow-100', text: 'text-yellow-600' },
    p4: { bg: 'bg-green-500', light: 'bg-green-100', text: 'text-green-600' },
    p5: { bg: 'bg-gray-500', light: 'bg-gray-100', text: 'text-gray-600' },
  };

  // Load goals and generate suggestions
  useEffect(() => {
    if (propGoals && propGoals.length > 0) {
      // If we have goals from props, don't need to load from localStorage
      console.log('GoalProgress: Using goals from props:', propGoals.length);
      return;
    }
    loadData();
  }, [user, propGoals]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      
      // Load goals
      const storageKey = user ? `calendarpilot-goals-${user.id}` : 'calendarpilot-goals';
      const savedGoals = localStorage.getItem(storageKey);
      let loadedGoals: Goal[] = [];
      
      if (savedGoals) {
        try {
          const parsedGoals = JSON.parse(savedGoals);
          if (Array.isArray(parsedGoals)) {
            loadedGoals = parsedGoals.map((goal: any) => ({
              ...goal,
              deadline: new Date(goal.deadline),
              createdAt: new Date(goal.createdAt),
              updatedAt: new Date(goal.updatedAt),
            }));
            setGoals(loadedGoals);
          }
        } catch (parseError) {
          console.error('Error parsing goals:', parseError);
        }
      }

      // Use events from props if available, otherwise load from localStorage
      let loadedEvents: CalendarEvent[] = events || [];
      
      if (!events || events.length === 0) {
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
            }
          } catch (parseError) {
            console.error('Error parsing events:', parseError);
          }
        }
      }

      // Generate AI suggestions if we have data
      if (loadedGoals.length > 0 || loadedEvents.length > 0) {
        await generateSuggestions(loadedEvents, loadedGoals);
      }
      
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const generateSuggestions = async (events: CalendarEvent[], goalsData: Goal[]) => {
    try {
      // Client-side suggestion generation (fallback)
      const clientSuggestions = generateClientSideSuggestions(events, goalsData);
      setSuggestions(clientSuggestions.slice(0, 3)); // Show only top 3 in sidebar
    } catch (error) {
      console.error('Error generating suggestions:', error);
    }
  };

  const generateClientSideSuggestions = (_events: CalendarEvent[], goalsData: Goal[]): AISuggestion[] => {
    const suggestions: AISuggestion[] = [];
    const now = new Date();

    // Goal-based suggestions
    const nearDeadlineGoals = goalsData.filter(goal => {
      const deadline = new Date(goal.deadline);
      const daysUntil = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
      return daysUntil > 0 && daysUntil <= 7 && goal.current < goal.target;
    });

    const stagnantGoals = goalsData.filter(goal => {
      const daysSinceUpdate = (now.getTime() - new Date(goal.updatedAt).getTime()) / (1000 * 60 * 60 * 24);
      return daysSinceUpdate > 3 && goal.current < goal.target && new Date(goal.deadline) > now;
    });

    if (nearDeadlineGoals.length > 0) {
      suggestions.push({
        id: `deadline_goals_${Date.now()}`,
        type: 'event_creation',
        title: language === 'pl' ? 'Cele zbliżają się do terminu' : 'Goals approaching deadline',
        description: language === 'pl'
          ? `${nearDeadlineGoals.length} celów ma termin w tym tygodniu.`
          : `${nearDeadlineGoals.length} goals are due this week.`,
        action: language === 'pl' ? 'Zaplanuj pracę' : 'Schedule work',
        confidence: 0.9,
        data: { goals: nearDeadlineGoals.slice(0, 2) },
        createdAt: now
      });
    }

    if (stagnantGoals.length > 0) {
      suggestions.push({
        id: `stagnant_goals_${Date.now()}`,
        type: 'event_creation',
        title: language === 'pl' ? 'Cele bez postępu' : 'Stagnant goals',
        description: language === 'pl'
          ? `${stagnantGoals.length} celów nie ma postępu od kilku dni.`
          : `${stagnantGoals.length} goals haven't seen progress.`,
        action: language === 'pl' ? 'Aktualizuj postęp' : 'Update progress',
        confidence: 0.8,
        data: { goals: stagnantGoals.slice(0, 2) },
        createdAt: now
      });
    }

    // Add a goal creation suggestion if no goals exist
    if (goalsData.length === 0) {
      suggestions.push({
        id: `create_goal_${Date.now()}`,
        type: 'event_creation',
        title: language === 'pl' ? 'Zacznij planować' : 'Start planning',
        description: language === 'pl'
          ? 'Stwórz swój pierwszy cel, aby lepiej organizować pracę.'
          : 'Create your first goal to better organize your work.',
        action: language === 'pl' ? 'Dodaj cel' : 'Add goal',
        confidence: 0.7,
        data: {},
        createdAt: now
      });
    }

    return suggestions;
  };

  const handleSaveGoal = async (goalData: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date();
    let savedGoal: Goal;

    if (selectedGoal) {
      savedGoal = {
        ...selectedGoal,
        ...goalData,
        updatedAt: now
      };
    } else {
      savedGoal = {
        id: Date.now().toString(),
        ...goalData,
        createdAt: now,
        updatedAt: now
      };
    }

    // Update local state
    if (selectedGoal) {
      setGoals(goals.map(g => g.id === selectedGoal.id ? savedGoal : g));
    } else {
      setGoals([...goals, savedGoal]);
    }

    // Save to localStorage
    const storageKey = user ? `calendarpilot-goals-${user.id}` : 'calendarpilot-goals';
    const updatedGoals = selectedGoal 
      ? goals.map(g => g.id === selectedGoal.id ? savedGoal : g)
      : [...goals, savedGoal];
    localStorage.setItem(storageKey, JSON.stringify(updatedGoals));

    setIsGoalModalOpen(false);
    setSelectedGoal(null);

    // Regenerate suggestions
    setTimeout(() => loadData(), 100);
  };

  const handleEditGoal = (goal: Goal) => {
    setSelectedGoal(goal);
    setIsGoalModalOpen(true);
  };

  const getProgressPercentage = (goal: Goal) => {
    return Math.min((goal.current / goal.target) * 100, 100);
  };

  const getDaysUntilDeadline = (deadline: Date) => {
    const now = new Date();
    const diffTime = deadline.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getDeadlineColor = (daysLeft: number) => {
    if (daysLeft < 0) return 'text-red-600';
    if (daysLeft <= 7) return 'text-orange-600';
    if (daysLeft <= 30) return 'text-yellow-600';
    return 'text-green-600';
  };

  const formatDeadline = (daysLeft: number) => {
    if (daysLeft < 0) return `${Math.abs(daysLeft)} days overdue`;
    if (daysLeft === 0) return 'Due today';
    if (daysLeft === 1) return 'Due tomorrow';
    if (daysLeft <= 7) return `${daysLeft} days left`;
    if (daysLeft <= 30) return `${daysLeft} days left`;
    return `${Math.ceil(daysLeft / 7)} weeks left`;
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-text-secondary">{t('goals.title')}</h3>
        <button 
          onClick={() => {
            setSelectedGoal(null);
            setIsGoalModalOpen(true);
          }}
          className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
          title={language === 'pl' ? 'Dodaj cel' : 'Add goal'}
        >
          <Plus className="h-4 w-4 text-text-secondary" />
        </button>
      </div>

      {/* Goals List */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="text-center py-8">
            <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-sm text-text-secondary">
              {language === 'pl' ? 'Ładowanie celów...' : 'Loading goals...'}
            </p>
          </div>
        ) : goals.length === 0 ? (
          <div className="text-center py-8">
            <Target className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-sm text-text-secondary mb-2">
              {t('goals.title')} - Brak celów
            </p>
            <p className="text-xs text-text-secondary mb-4">
              Dodaj swoje cele, aby śledzić postępy
            </p>
            <button
              onClick={() => {
                setSelectedGoal(null);
                setIsGoalModalOpen(true);
              }}
              className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg transition-colors"
            >
              {language === 'pl' ? 'Dodaj pierwszy cel' : 'Add first goal'}
            </button>
          </div>
        ) : (
          goals.slice(0, 3).map((goal, index) => {
          const progressPercentage = getProgressPercentage(goal);
          const daysLeft = getDaysUntilDeadline(goal.deadline);
          const colors = priorityColors[goal.priority];

          return (
            <motion.div
              key={goal.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="card p-4 hover:shadow-medium transition-shadow group"
            >
              {/* Goal Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1">
                    <h4 className="font-medium text-text-primary text-sm line-clamp-1">
                      {goal.title}
                    </h4>
                    <div className={`w-2 h-2 rounded-full ${colors.bg} flex-shrink-0`} />
                  </div>
                  <p className="text-xs text-text-secondary line-clamp-2">
                    {goal.description}
                  </p>
                </div>
                <button 
                  onClick={() => handleEditGoal(goal)}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-100 rounded transition-all"
                  title={language === 'pl' ? 'Edytuj cel' : 'Edit goal'}
                >
                  <Edit2 className="h-3 w-3 text-text-secondary" />
                </button>
              </div>

              {/* Progress Bar */}
              <div className="mb-3">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-text-secondary">{t('goals.progress')}</span>
                  <span className="font-medium text-text-primary">
                    {goal.current} / {goal.target} {goal.unit}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progressPercentage}%` }}
                    transition={{ duration: 1, delay: index * 0.2 }}
                    className={`h-2 rounded-full ${colors.bg} relative overflow-hidden`}
                  >
                    {/* Shimmer effect */}
                    <motion.div
                      animate={{ x: ['-100%', '100%'] }}
                      transition={{ duration: 2, repeat: Infinity, delay: 1 }}
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-20"
                    />
                  </motion.div>
                </div>
                <div className="flex items-center justify-between text-xs mt-1">
                  <span className={`font-medium ${colors.text}`}>
                    {Math.round(progressPercentage)}% complete
                  </span>
                  {progressPercentage >= 100 && (
                    <span className="text-green-600 font-medium">✓ {t('dashboard.completed')}</span>
                  )}
                </div>
              </div>

              {/* Goal Stats */}
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-1 text-text-secondary">
                    <Target className="h-3 w-3" />
                    <span>{goal.category}</span>
                  </div>
                  <div className={`flex items-center space-x-1 ${getDeadlineColor(daysLeft)}`}>
                    <Calendar className="h-3 w-3" />
                    <span>{formatDeadline(daysLeft)}</span>
                  </div>
                </div>
                
                {/* Progress Trend */}
                <div className="flex items-center space-x-1">
                  <TrendingUp className="h-3 w-3 text-green-600" />
                  <span className="text-green-600 font-medium">On track</span>
                </div>
              </div>
            </motion.div>
          );
        }))}
      </div>

      {/* Goals Summary */}
      {goals.length > 0 && (
        <div className="card p-4">
          <h4 className="font-medium text-text-primary mb-3">
            {language === 'pl' ? 'Podsumowanie' : 'Summary'}
          </h4>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-lg font-bold text-green-600">
                {goals.filter(g => g.current >= g.target).length}
              </div>
              <div className="text-xs text-text-secondary">
                {language === 'pl' ? 'Ukończone' : 'Completed'}
              </div>
            </div>
            <div>
              <div className="text-lg font-bold text-blue-600">
                {goals.filter(g => g.current < g.target && new Date(g.deadline) > new Date()).length}
              </div>
              <div className="text-xs text-text-secondary">
                {language === 'pl' ? 'W trakcie' : 'In Progress'}
              </div>
            </div>
            <div>
              <div className="text-lg font-bold text-orange-600">
                {goals.filter(g => {
                  const daysUntil = (new Date(g.deadline).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24);
                  return daysUntil > 0 && daysUntil <= 7 && g.current < g.target;
                }).length}
              </div>
              <div className="text-xs text-text-secondary">
                {language === 'pl' ? 'Niedługo termin' : 'Due Soon'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AI Suggestions Section */}
      {suggestions.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-text-secondary flex items-center space-x-2">
              <Brain className="h-4 w-4" />
              <span>AI Suggestions</span>
            </h3>
            {suggestions.length > 3 && (
              <button 
                onClick={() => setShowAllSuggestions(!showAllSuggestions)}
                className="text-xs text-blue-600 hover:text-blue-700 transition-colors"
              >
                {showAllSuggestions 
                  ? (language === 'pl' ? 'Mniej' : 'Less')
                  : (language === 'pl' ? 'Więcej' : 'More')
                }
              </button>
            )}
          </div>

          <AnimatePresence>
            <div className="space-y-2">
              {(showAllSuggestions ? suggestions : suggestions.slice(0, 2)).map((suggestion, index) => (
                <motion.div
                  key={suggestion.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-lg p-3 hover:shadow-sm transition-all"
                >
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full flex items-center justify-center flex-shrink-0">
                      <Lightbulb className="h-3 w-3 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-slate-800 text-sm mb-1">
                        {suggestion.title}
                      </h4>
                      <p className="text-xs text-slate-600 mb-2 leading-relaxed">
                        {suggestion.description}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-blue-600 bg-blue-100 px-2 py-1 rounded-full">
                          {Math.round(suggestion.confidence * 100)}% {language === 'pl' ? 'pewności' : 'confidence'}
                        </span>
                        <button
                          onClick={() => {
                            if (suggestion.action.includes('Dodaj cel') || suggestion.action.includes('Add goal')) {
                              setSelectedGoal(null);
                              setIsGoalModalOpen(true);
                            }
                            // For other suggestion types, you could add navigation to goals page
                          }}
                          className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded-full transition-colors"
                        >
                          {suggestion.action}
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </AnimatePresence>
        </div>
      )}

      {/* Goal Modal */}
      <GoalModal
        isOpen={isGoalModalOpen}
        goal={selectedGoal}
        onClose={() => {
          setIsGoalModalOpen(false);
          setSelectedGoal(null);
        }}
        onSave={handleSaveGoal}
      />

    </div>
  );
};

export default GoalProgress;