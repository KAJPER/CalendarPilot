import React, { useState } from 'react';
import { X, Sparkles, Clock, Calendar, TrendingUp, CheckCircle, AlertTriangle, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { AISuggestion } from '@/types';

interface SuggestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuggestionApplied: (suggestionId: string) => void;
}

// Sample AI suggestions
const sampleSuggestions: AISuggestion[] = [
  {
    id: '1',
    type: 'schedule_optimization',
    title: 'Optimize Tuesday Schedule',
    description: 'You have 4 back-to-back meetings on Tuesday. I can reschedule one to Wednesday to give you breathing room.',
    action: 'Reschedule "Marketing Review" to Wednesday 2:00 PM',
    confidence: 92,
    data: {
      currentMeeting: 'Marketing Review',
      currentTime: 'Tuesday 3:00 PM',
      suggestedTime: 'Wednesday 2:00 PM',
      impact: 'Adds 30-minute buffer between meetings',
    },
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
  },
  {
    id: '2',
    type: 'time_blocking',
    title: 'Schedule Focus Time',
    description: 'Based on your productivity patterns, you work best on deep tasks between 9-11 AM. I can block this time for focused work.',
    action: 'Block 9:00-11:00 AM daily for focused work',
    confidence: 88,
    data: {
      timeSlot: '9:00-11:00 AM',
      frequency: 'Daily',
      productivity: 'Peak focus hours based on your patterns',
    },
    createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
  },
  {
    id: '3',
    type: 'conflict_resolution',
    title: 'Resolve Meeting Conflict',
    description: 'You have overlapping meetings on Friday: "Team Standup" and "Client Call" both at 10:00 AM.',
    action: 'Move "Team Standup" to 9:30 AM',
    confidence: 96,
    data: {
      conflictingMeetings: ['Team Standup', 'Client Call'],
      conflictTime: 'Friday 10:00 AM',
      resolution: 'Move Team Standup to 9:30 AM',
      impact: 'Resolves overlap and maintains both meetings',
    },
    createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000), // 1 hour ago
  },
  {
    id: '4',
    type: 'event_creation',
    title: 'Prep Time for Important Meeting',
    description: 'You have "Board Presentation" tomorrow at 2:00 PM. I suggest adding 30 minutes of prep time before.',
    action: 'Add "Board Presentation Prep" at 1:30 PM',
    confidence: 85,
    data: {
      mainEvent: 'Board Presentation',
      mainEventTime: 'Tomorrow 2:00 PM',
      prepTime: '30 minutes',
      suggestedPrepTime: 'Tomorrow 1:30 PM',
    },
    createdAt: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
  },
];

const SuggestionModal: React.FC<SuggestionModalProps> = ({
  isOpen,
  onClose,
  onSuggestionApplied,
}) => {
  const [appliedSuggestions, setAppliedSuggestions] = useState<Set<string>>(new Set());
  const [dismissedSuggestions, setDismissedSuggestions] = useState<Set<string>>(new Set());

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

  const handleApplySuggestion = (suggestion: AISuggestion) => {
    setAppliedSuggestions(prev => new Set([...prev, suggestion.id]));
    onSuggestionApplied(suggestion.id);
    
    // Simulate API call delay
    setTimeout(() => {
      // Show success feedback
    }, 500);
  };

  const handleDismissSuggestion = (suggestionId: string) => {
    setDismissedSuggestions(prev => new Set([...prev, suggestionId]));
  };

  const visibleSuggestions = sampleSuggestions.filter(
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
                {visibleSuggestions.length === 0 ? (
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
                              <span>Applied</span>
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
                                <span className="text-sm font-medium text-gray-700">Suggested Action:</span>
                              </div>
                              <p className="text-sm text-gray-800 font-medium">{suggestion.action}</p>
                            </div>

                            {/* Additional Details */}
                            {suggestion.data && Object.keys(suggestion.data).length > 0 && (
                              <div className="text-sm text-gray-600 mb-4">
                                <details className="group">
                                  <summary className="cursor-pointer hover:text-gray-800 font-medium">
                                    View details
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
                                  Apply Suggestion
                                </motion.button>
                                <button
                                  onClick={() => handleDismissSuggestion(suggestion.id)}
                                  className="btn-ghost text-gray-600"
                                >
                                  Dismiss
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