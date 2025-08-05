import React, { useState, useEffect } from 'react';
import { Target, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import type { Goal } from '@/types';
import GoalModal from './GoalModal';
import GoalCard from './GoalCard';

interface GoalsManagerProps {
  className?: string;
}

const GoalsManager: React.FC<GoalsManagerProps> = ({ className = '' }) => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed' | 'overdue'>('all');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadGoals();
  }, [user]);

  const loadGoals = async () => {
    try {
      setIsLoading(true);
      const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';
      
      if (user) {
        // Try to load from API first
        try {
          const token = localStorage.getItem('calendarpilot-token');
          if (token) {
            const response = await fetch(`${API_URL}/goals`, {
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
            });

            if (response.ok) {
              const result = await response.json();
              if (result.success && result.data.goals) {
                const convertedGoals = result.data.goals.map((goal: any) => ({
                  ...goal,
                  deadline: new Date(goal.deadline),
                  createdAt: new Date(goal.createdAt),
                  updatedAt: new Date(goal.updatedAt),
                }));
                setGoals(convertedGoals);
                return;
              }
            }
          }
        } catch (apiError) {
          console.error('Error loading goals from API, falling back to localStorage:', apiError);
        }
      }
      
      // Fallback to localStorage
      const storageKey = user ? `calendarpilot-goals-${user.id}` : 'calendarpilot-goals';
      const savedGoals = localStorage.getItem(storageKey);
      
      if (savedGoals) {
        try {
          const parsedGoals = JSON.parse(savedGoals);
          if (Array.isArray(parsedGoals)) {
            const convertedGoals = parsedGoals.map((goal: any) => ({
              ...goal,
              deadline: new Date(goal.deadline),
              createdAt: new Date(goal.createdAt),
              updatedAt: new Date(goal.updatedAt),
            }));
            setGoals(convertedGoals);
          }
        } catch (parseError) {
          console.error('Error parsing saved goals:', parseError);
          setGoals([]);
        }
      } else {
        setGoals([]);
      }
    } catch (error) {
      console.error('Error loading goals:', error);
      setGoals([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveGoal = async (goalData: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date();
    let savedGoal: Goal;

    if (selectedGoal) {
      // Update existing goal
      savedGoal = {
        ...selectedGoal,
        ...goalData,
        updatedAt: now
      };
    } else {
      // Create new goal
      savedGoal = {
        id: Date.now().toString(),
        ...goalData,
        createdAt: now,
        updatedAt: now
      };
    }

    // Save to API if user is authenticated
    if (user) {
      try {
        const token = localStorage.getItem('calendarpilot-token');
        if (token) {
          const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';
          const method = selectedGoal ? 'PUT' : 'POST';
          const url = selectedGoal ? `${API_URL}/goals/${selectedGoal.id}` : `${API_URL}/goals`;
          
          const response = await fetch(url, {
            method,
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              title: savedGoal.title,
              description: savedGoal.description,
              target: savedGoal.target,
              current: savedGoal.current,
              unit: savedGoal.unit,
              deadline: savedGoal.deadline,
              priority: savedGoal.priority,
              category: savedGoal.category,
            }),
          });

          if (response.ok) {
            console.log('Goal saved to API successfully');
          }
        }
      } catch (apiError) {
        console.error('Error saving goal to API:', apiError);
      }
    }

    // Update local state
    if (selectedGoal) {
      setGoals(goals.map(g => g.id === selectedGoal.id ? savedGoal : g));
    } else {
      setGoals([...goals, savedGoal]);
    }

    // Save to localStorage as backup
    const storageKey = user ? `calendarpilot-goals-${user.id}` : 'calendarpilot-goals';
    const updatedGoals = selectedGoal 
      ? goals.map(g => g.id === selectedGoal.id ? savedGoal : g)
      : [...goals, savedGoal];
    localStorage.setItem(storageKey, JSON.stringify(updatedGoals));

    setIsModalOpen(false);
    setSelectedGoal(null);
  };

  const handleDeleteGoal = async (goalId: string) => {
    // Delete from API if user is authenticated
    if (user) {
      try {
        const token = localStorage.getItem('calendarpilot-token');
        if (token) {
          const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';
          await fetch(`${API_URL}/goals/${goalId}`, {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          });
        }
      } catch (apiError) {
        console.error('Error deleting goal from API:', apiError);
      }
    }

    // Update local state
    const updatedGoals = goals.filter(g => g.id !== goalId);
    setGoals(updatedGoals);

    // Update localStorage
    const storageKey = user ? `calendarpilot-goals-${user.id}` : 'calendarpilot-goals';
    localStorage.setItem(storageKey, JSON.stringify(updatedGoals));
  };

  const handleUpdateProgress = async (goalId: string, newProgress: number) => {
    const goal = goals.find(g => g.id === goalId);
    if (!goal) return;

    const updatedGoal = {
      ...goal,
      current: newProgress,
      updatedAt: new Date()
    };

    // Save to API if user is authenticated
    if (user) {
      try {
        const token = localStorage.getItem('calendarpilot-token');
        if (token) {
          const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';
          await fetch(`${API_URL}/goals/${goalId}`, {
            method: 'PUT',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              title: updatedGoal.title,
              description: updatedGoal.description,
              target: updatedGoal.target,
              current: updatedGoal.current,
              unit: updatedGoal.unit,
              deadline: updatedGoal.deadline,
              priority: updatedGoal.priority,
              category: updatedGoal.category,
            }),
          });
        }
      } catch (apiError) {
        console.error('Error updating goal progress:', apiError);
      }
    }

    // Update local state
    setGoals(goals.map(g => g.id === goalId ? updatedGoal : g));

    // Update localStorage
    const storageKey = user ? `calendarpilot-goals-${user.id}` : 'calendarpilot-goals';
    const updatedGoals = goals.map(g => g.id === goalId ? updatedGoal : g);
    localStorage.setItem(storageKey, JSON.stringify(updatedGoals));
  };

  const getFilteredGoals = () => {
    const now = new Date();
    switch (filter) {
      case 'active':
        return goals.filter(goal => goal.current < goal.target && goal.deadline > now);
      case 'completed':
        return goals.filter(goal => goal.current >= goal.target);
      case 'overdue':
        return goals.filter(goal => goal.current < goal.target && goal.deadline < now);
      default:
        return goals;
    }
  };

  const getStats = () => {
    const now = new Date();
    const activeGoals = goals.filter(goal => goal.current < goal.target && goal.deadline > now);
    const completedGoals = goals.filter(goal => goal.current >= goal.target);
    const overdueGoals = goals.filter(goal => goal.current < goal.target && goal.deadline < now);
    
    return {
      total: goals.length,
      active: activeGoals.length,
      completed: completedGoals.length,
      overdue: overdueGoals.length
    };
  };

  if (isLoading) {
    return (
      <div className={`${className} bg-white rounded-xl shadow-sm border border-slate-200 p-6`}>
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  const stats = getStats();
  const filteredGoals = getFilteredGoals();

  return (
    <div className={`${className} bg-white rounded-xl shadow-sm border border-slate-200`}>
      {/* Header */}
      <div className="p-6 border-b border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-600 rounded-lg flex items-center justify-center">
              <Target className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">
                {language === 'pl' ? 'Cele' : 'Goals'}
              </h2>
              <p className="text-sm text-slate-600">
                {language === 'pl' ? 'Zarządzaj swoimi celami i śledź postępy' : 'Manage your goals and track progress'}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setSelectedGoal(null);
              setIsModalOpen(true);
            }}
            className="flex items-center space-x-2 bg-gradient-to-r from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 text-white px-4 py-2 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg"
          >
            <Plus className="h-4 w-4" />
            <span className="font-medium">
              {language === 'pl' ? 'Nowy cel' : 'New Goal'}
            </span>
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-slate-50 rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-slate-800">{stats.total}</div>
            <div className="text-xs text-slate-600">
              {language === 'pl' ? 'Łącznie' : 'Total'}
            </div>
          </div>
          <div className="bg-blue-50 rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-blue-600">{stats.active}</div>
            <div className="text-xs text-blue-600">
              {language === 'pl' ? 'Aktywne' : 'Active'}
            </div>
          </div>
          <div className="bg-green-50 rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-green-600">{stats.completed}</div>
            <div className="text-xs text-green-600">
              {language === 'pl' ? 'Ukończone' : 'Completed'}
            </div>
          </div>
          <div className="bg-red-50 rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-red-600">{stats.overdue}</div>
            <div className="text-xs text-red-600">
              {language === 'pl' ? 'Przeterminowane' : 'Overdue'}
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex space-x-2 mt-4">
          {[
            { key: 'all', label: language === 'pl' ? 'Wszystkie' : 'All' },
            { key: 'active', label: language === 'pl' ? 'Aktywne' : 'Active' },
            { key: 'completed', label: language === 'pl' ? 'Ukończone' : 'Completed' },
            { key: 'overdue', label: language === 'pl' ? 'Przeterminowane' : 'Overdue' }
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setFilter(key as any)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                filter === key
                  ? 'bg-green-100 text-green-700 border border-green-200'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Goals List */}
      <div className="p-6">
        <AnimatePresence>
          {filteredGoals.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12"
            >
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Target className="h-8 w-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-slate-600 mb-2">
                {language === 'pl' ? 'Brak celów' : 'No goals'}
              </h3>
              <p className="text-slate-500 mb-4">
                {language === 'pl' 
                  ? 'Rozpocznij swoje planowanie od stworzenia pierwszego celu'
                  : 'Start your planning by creating your first goal'
                }
              </p>
              <button
                onClick={() => {
                  setSelectedGoal(null);
                  setIsModalOpen(true);
                }}
                className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg transition-colors"
              >
                {language === 'pl' ? 'Stwórz cel' : 'Create Goal'}
              </button>
            </motion.div>
          ) : (
            <div className="space-y-4">
              {filteredGoals.map((goal) => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  onEdit={(goal) => {
                    setSelectedGoal(goal);
                    setIsModalOpen(true);
                  }}
                  onDelete={handleDeleteGoal}
                  onUpdateProgress={handleUpdateProgress}
                />
              ))}
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Goal Modal */}
      <GoalModal
        isOpen={isModalOpen}
        goal={selectedGoal}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedGoal(null);
        }}
        onSave={handleSaveGoal}
      />
    </div>
  );
};

export default GoalsManager;