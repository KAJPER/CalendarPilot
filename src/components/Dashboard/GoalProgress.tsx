import React from 'react';
import { Target, TrendingUp, Calendar, Plus, Edit2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import type { Goal } from '@/types';

interface GoalProgressProps {
  className?: string;
}

// Empty goals array - no sample data
const sampleGoals: Goal[] = [];

const GoalProgress: React.FC<GoalProgressProps> = ({ className = '' }) => {
  const { t } = useLanguage();
  const priorityColors = {
    p1: { bg: 'bg-priority-p1-500', light: 'bg-priority-p1-100', text: 'text-priority-p1-600' },
    p2: { bg: 'bg-priority-p2-500', light: 'bg-priority-p2-100', text: 'text-priority-p2-600' },
    p3: { bg: 'bg-priority-p3-500', light: 'bg-priority-p3-100', text: 'text-priority-p3-600' },
    p4: { bg: 'bg-priority-p4-500', light: 'bg-priority-p4-100', text: 'text-priority-p4-600' },
    p5: { bg: 'bg-priority-p5-500', light: 'bg-priority-p5-100', text: 'text-priority-p5-600' },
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
        <button className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
          <Plus className="h-4 w-4 text-text-secondary" />
        </button>
      </div>

      {/* Goals List */}
      <div className="space-y-3">
        {sampleGoals.length === 0 ? (
          <div className="text-center py-8">
            <Target className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-sm text-text-secondary mb-2">
              {t('goals.title')} - Brak celów
            </p>
            <p className="text-xs text-text-secondary">
              Dodaj swoje cele, aby śledzić postępy
            </p>
          </div>
        ) : (
          sampleGoals.map((goal, index) => {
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
                <button className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-100 rounded transition-all">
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
      <div className="card p-4">
        <h4 className="font-medium text-text-primary mb-3">{t('goals.summary')}</h4>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-lg font-bold text-green-600">0</div>
            <div className="text-xs text-text-secondary">{t('goals.completed')}</div>
          </div>
          <div>
            <div className="text-lg font-bold text-blue-600">0</div>
            <div className="text-xs text-text-secondary">{t('goals.inProgress')}</div>
          </div>
          <div>
            <div className="text-lg font-bold text-orange-600">0</div>
            <div className="text-xs text-text-secondary">{t('goals.dueSoon')}</div>
          </div>
        </div>
      </div>

    </div>
  );
};

export default GoalProgress;