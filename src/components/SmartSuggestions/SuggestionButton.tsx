import React, { useState } from 'react';
import { Sparkles, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import SuggestionModal from './SuggestionModal';

interface SuggestionButtonProps {
  className?: string;
}

const SuggestionButton: React.FC<SuggestionButtonProps> = ({ className = '' }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [suggestionsCount, setSuggestionsCount] = useState(3);
  const [hasNewSuggestions, setHasNewSuggestions] = useState(true);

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
          
          <span className="text-sm font-medium">AI Suggestions</span>
          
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
                <span className="font-medium">New AI Suggestions</span>
              </div>
              <ul className="space-y-1 text-gray-300">
                <li>• Optimize your Tuesday schedule</li>
                <li>• Schedule focus time blocks</li>
                <li>• Resolve meeting conflicts</li>
              </ul>
              <div className="mt-2 text-center">
                <span className="text-blue-400 font-medium">Click to view all</span>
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
      />
    </>
  );
};

export default SuggestionButton;