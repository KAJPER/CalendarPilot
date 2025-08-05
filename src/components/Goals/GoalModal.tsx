import React, { useState, useEffect } from 'react';
import { X, Target, Calendar, TrendingUp, Tag } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import type { Goal, Priority } from '@/types';

interface GoalModalProps {
  isOpen: boolean;
  goal: Goal | null;
  onClose: () => void;
  onSave: (goalData: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>) => void;
}

const GoalModal: React.FC<GoalModalProps> = ({ isOpen, goal, onClose, onSave }) => {
  const { language } = useLanguage();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    target: 1,
    current: 0,
    unit: '',
    deadline: '',
    priority: 'p3' as Priority,
    category: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (goal) {
      setFormData({
        title: goal.title,
        description: goal.description || '',
        target: goal.target,
        current: goal.current,
        unit: goal.unit,
        deadline: goal.deadline.toISOString().split('T')[0],
        priority: goal.priority,
        category: goal.category
      });
    } else {
      setFormData({
        title: '',
        description: '',
        target: 1,
        current: 0,
        unit: '',
        deadline: '',
        priority: 'p3',
        category: ''
      });
    }
    setErrors({});
  }, [goal, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    const newErrors: Record<string, string> = {};
    
    if (!formData.title.trim()) {
      newErrors.title = language === 'pl' ? 'Tytuł jest wymagany' : 'Title is required';
    }
    
    if (!formData.unit.trim()) {
      newErrors.unit = language === 'pl' ? 'Jednostka jest wymagana' : 'Unit is required';
    }
    
    if (formData.target <= 0) {
      newErrors.target = language === 'pl' ? 'Cel musi być większy od 0' : 'Target must be greater than 0';
    }
    
    if (formData.current < 0) {
      newErrors.current = language === 'pl' ? 'Aktualny postęp nie może być ujemny' : 'Current progress cannot be negative';
    }
    
    if (!formData.deadline) {
      newErrors.deadline = language === 'pl' ? 'Termin jest wymagany' : 'Deadline is required';
    } else {
      const deadlineDate = new Date(formData.deadline);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (deadlineDate < today) {
        newErrors.deadline = language === 'pl' ? 'Termin nie może być w przeszłości' : 'Deadline cannot be in the past';
      }
    }
    
    if (!formData.category.trim()) {
      newErrors.category = language === 'pl' ? 'Kategoria jest wymagana' : 'Category is required';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Save goal
    onSave({
      title: formData.title.trim(),
      description: formData.description.trim(),
      target: formData.target,
      current: formData.current,
      unit: formData.unit.trim(),
      deadline: new Date(formData.deadline),
      priority: formData.priority,
      category: formData.category.trim()
    });
  };

  const priorityOptions = [
    { value: 'p1', label: language === 'pl' ? 'Najwyższy' : 'Highest', color: 'text-red-600' },
    { value: 'p2', label: language === 'pl' ? 'Wysoki' : 'High', color: 'text-orange-600' },
    { value: 'p3', label: language === 'pl' ? 'Średni' : 'Medium', color: 'text-yellow-600' },
    { value: 'p4', label: language === 'pl' ? 'Niski' : 'Low', color: 'text-green-600' },
    { value: 'p5', label: language === 'pl' ? 'Najniższy' : 'Lowest', color: 'text-slate-600' }
  ];

  const categoryOptions = [
    language === 'pl' ? 'Zdrowie' : 'Health',
    language === 'pl' ? 'Kariera' : 'Career',
    language === 'pl' ? 'Edukacja' : 'Education',
    language === 'pl' ? 'Finanse' : 'Finance',
    language === 'pl' ? 'Osobiste' : 'Personal',
    language === 'pl' ? 'Sport' : 'Fitness',
    language === 'pl' ? 'Projekty' : 'Projects',
    language === 'pl' ? 'Inne' : 'Other'
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-600 rounded-lg flex items-center justify-center">
                  <Target className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-800">
                    {goal 
                      ? (language === 'pl' ? 'Edytuj cel' : 'Edit Goal')
                      : (language === 'pl' ? 'Nowy cel' : 'New Goal')
                    }
                  </h2>
                  <p className="text-sm text-slate-600">
                    {language === 'pl' ? 'Ustaw swój cel i śledź postępy' : 'Set your goal and track progress'}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  {language === 'pl' ? 'Tytuł celu' : 'Goal Title'} *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent ${
                    errors.title ? 'border-red-300' : 'border-slate-300'
                  }`}
                  placeholder={language === 'pl' ? 'np. Przeczytać 12 książek' : 'e.g. Read 12 books'}
                />
                {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title}</p>}
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  {language === 'pl' ? 'Opis (opcjonalny)' : 'Description (optional)'}
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
                  placeholder={language === 'pl' ? 'Dodaj szczegóły o swoim celu...' : 'Add details about your goal...'}
                />
              </div>

              {/* Target and Current Progress */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    {language === 'pl' ? 'Cel docelowy' : 'Target'} *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.target}
                    onChange={(e) => setFormData({ ...formData, target: Number(e.target.value) })}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent ${
                      errors.target ? 'border-red-300' : 'border-slate-300'
                    }`}
                  />
                  {errors.target && <p className="mt-1 text-sm text-red-600">{errors.target}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    {language === 'pl' ? 'Aktualny postęp' : 'Current Progress'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.current}
                    onChange={(e) => setFormData({ ...formData, current: Number(e.target.value) })}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent ${
                      errors.current ? 'border-red-300' : 'border-slate-300'
                    }`}
                  />
                  {errors.current && <p className="mt-1 text-sm text-red-600">{errors.current}</p>}
                </div>
              </div>

              {/* Unit */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  {language === 'pl' ? 'Jednostka' : 'Unit'} *
                </label>
                <input
                  type="text"
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent ${
                    errors.unit ? 'border-red-300' : 'border-slate-300'
                  }`}
                  placeholder={language === 'pl' ? 'np. książek, godzin, kg' : 'e.g. books, hours, kg'}
                />
                {errors.unit && <p className="mt-1 text-sm text-red-600">{errors.unit}</p>}
              </div>

              {/* Deadline */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  <Calendar className="inline h-4 w-4 mr-1" />
                  {language === 'pl' ? 'Termin' : 'Deadline'} *
                </label>
                <input
                  type="date"
                  value={formData.deadline}
                  onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent ${
                    errors.deadline ? 'border-red-300' : 'border-slate-300'
                  }`}
                />
                {errors.deadline && <p className="mt-1 text-sm text-red-600">{errors.deadline}</p>}
              </div>

              {/* Priority */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  <TrendingUp className="inline h-4 w-4 mr-1" />
                  {language === 'pl' ? 'Priorytet' : 'Priority'}
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value as Priority })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  {priorityOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  <Tag className="inline h-4 w-4 mr-1" />
                  {language === 'pl' ? 'Kategoria' : 'Category'} *
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent ${
                    errors.category ? 'border-red-300' : 'border-slate-300'
                  }`}
                >
                  <option value="">
                    {language === 'pl' ? 'Wybierz kategorię' : 'Select category'}
                  </option>
                  {categoryOptions.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                {errors.category && <p className="mt-1 text-sm text-red-600">{errors.category}</p>}
              </div>

              {/* Actions */}
              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  {language === 'pl' ? 'Anuluj' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 text-white rounded-lg transition-all"
                >
                  {goal 
                    ? (language === 'pl' ? 'Zapisz zmiany' : 'Save Changes')
                    : (language === 'pl' ? 'Stwórz cel' : 'Create Goal')
                  }
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default GoalModal;