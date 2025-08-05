import React, { useState } from 'react';
import { Edit, Trash2, Calendar, TrendingUp, AlertCircle, CheckCircle, Plus, Minus } from 'lucide-react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { useLanguage } from '@/contexts/LanguageContext';
import type { Goal } from '@/types';

interface GoalCardProps {
  goal: Goal;
  onEdit: (goal: Goal) => void;
  onDelete: (goalId: string) => void;
  onUpdateProgress: (goalId: string, newProgress: number) => void;
}

const GoalCard: React.FC<GoalCardProps> = ({ goal, onEdit, onDelete, onUpdateProgress }) => {
  const { language } = useLanguage();
  const [showProgressUpdate, setShowProgressUpdate] = useState(false);
  const [tempProgress, setTempProgress] = useState(goal.current);

  const progressPercentage = Math.min((goal.current / goal.target) * 100, 100);
  const isCompleted = goal.current >= goal.target;
  const isOverdue = new Date(goal.deadline) < new Date() && !isCompleted;
  const daysUntilDeadline = Math.ceil((new Date(goal.deadline).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'p1': return 'bg-red-100 text-red-700 border-red-200';
      case 'p2': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'p3': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'p4': return 'bg-green-100 text-green-700 border-green-200';
      case 'p5': return 'bg-slate-100 text-slate-700 border-slate-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getPriorityLabel = (priority: string) => {
    const labels = {
      pl: { p1: 'Najwyższy', p2: 'Wysoki', p3: 'Średni', p4: 'Niski', p5: 'Najniższy' },
      en: { p1: 'Highest', p2: 'High', p3: 'Medium', p4: 'Low', p5: 'Lowest' }
    };
    return labels[language]?.[priority as keyof typeof labels.pl] || priority;
  };

  const handleProgressUpdate = () => {
    onUpdateProgress(goal.id, tempProgress);
    setShowProgressUpdate(false);
  };

  const handleQuickProgress = (increment: number) => {
    const newProgress = Math.max(0, Math.min(goal.target, goal.current + increment));
    onUpdateProgress(goal.id, newProgress);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className={`bg-white border rounded-xl p-6 hover:shadow-md transition-all duration-200 ${
        isCompleted ? 'border-green-200 bg-green-50/30' : 
        isOverdue ? 'border-red-200 bg-red-50/30' : 
        'border-slate-200'
      }`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center space-x-3 mb-2">
            <h3 className={`text-lg font-semibold ${
              isCompleted ? 'text-green-700' : 
              isOverdue ? 'text-red-700' : 
              'text-slate-800'
            }`}>
              {goal.title}
            </h3>
            {isCompleted && <CheckCircle className="h-5 w-5 text-green-500" />}
            {isOverdue && <AlertCircle className="h-5 w-5 text-red-500" />}
          </div>
          
          {goal.description && (
            <p className="text-slate-600 text-sm mb-3">{goal.description}</p>
          )}

          <div className="flex items-center space-x-4 text-sm text-slate-600 mb-4">
            <div className="flex items-center space-x-1">
              <Calendar className="h-4 w-4" />
              <span>{format(new Date(goal.deadline), 'MMM d, yyyy')}</span>
            </div>
            <div className={`px-2 py-1 rounded-full text-xs border ${getPriorityColor(goal.priority)}`}>
              {getPriorityLabel(goal.priority)}
            </div>
            <div className="bg-slate-100 text-slate-600 px-2 py-1 rounded-full text-xs">
              {goal.category}
            </div>
            {daysUntilDeadline > 0 && !isCompleted && (
              <div className="text-slate-500">
                {daysUntilDeadline} {language === 'pl' ? 'dni pozostało' : 'days left'}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center space-x-2 ml-4">
          <button
            onClick={() => onEdit(goal)}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <Edit className="h-4 w-4" />
          </button>
          <button
            onClick={() => onDelete(goal.id)}
            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Progress */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2">
            <TrendingUp className="h-4 w-4 text-slate-500" />
            <span className="text-sm font-medium text-slate-700">
              {language === 'pl' ? 'Postęp' : 'Progress'}
            </span>
          </div>
          <div className="text-sm font-medium text-slate-700">
            {goal.current} / {goal.target} {goal.unit}
          </div>
        </div>
        
        <div className="w-full bg-slate-200 rounded-full h-2 mb-3">
          <div
            className={`h-2 rounded-full transition-all duration-500 ${
              isCompleted ? 'bg-green-500' : 
              progressPercentage > 75 ? 'bg-blue-500' :
              progressPercentage > 50 ? 'bg-yellow-500' :
              'bg-gray-400'
            }`}
            style={{ width: `${progressPercentage}%` }}
          />
        </div>

        <div className="text-right text-xs text-slate-500 mb-3">
          {progressPercentage.toFixed(1)}% {language === 'pl' ? 'ukończone' : 'complete'}
        </div>
      </div>

      {/* Progress Controls */}
      {!isCompleted && (
        <div className="border-t border-slate-200 pt-4">
          {showProgressUpdate ? (
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <input
                  type="number"
                  value={tempProgress}
                  onChange={(e) => setTempProgress(Number(e.target.value))}
                  min="0"
                  max={goal.target}
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={`0 - ${goal.target}`}
                />
                <span className="text-sm text-slate-600">{goal.unit}</span>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={handleProgressUpdate}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm transition-colors"
                >
                  {language === 'pl' ? 'Zapisz' : 'Save'}
                </button>
                <button
                  onClick={() => {
                    setShowProgressUpdate(false);
                    setTempProgress(goal.current);
                  }}
                  className="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-700 px-4 py-2 rounded-lg text-sm transition-colors"
                >
                  {language === 'pl' ? 'Anuluj' : 'Cancel'}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div className="flex space-x-2">
                <button
                  onClick={() => handleQuickProgress(-1)}
                  className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                  disabled={goal.current <= 0}
                >
                  <Minus className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleQuickProgress(1)}
                  className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                  disabled={goal.current >= goal.target}
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              
              <button
                onClick={() => {
                  setTempProgress(goal.current);
                  setShowProgressUpdate(true);
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm transition-colors"
              >
                {language === 'pl' ? 'Aktualizuj postęp' : 'Update Progress'}
              </button>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
};

export default GoalCard;