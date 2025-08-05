import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, User, Calendar, Clock, MapPin } from 'lucide-react';
import { useSettings } from '@/contexts/SettingsContext';
import type { ChatMessage } from '@/types';

interface MessageListProps {
  messages: ChatMessage[];
  isTyping?: boolean;
}

const MessageList: React.FC<MessageListProps> = ({ messages, isTyping = false }) => {
  const { formatTime } = useSettings();

  const renderMessage = (message: ChatMessage) => {
    const isUser = message.role === 'user';
    
    return (
      <motion.div
        key={message.id}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className={`flex items-start space-x-3 ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}
      >
        {/* Avatar */}
        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
          isUser 
            ? 'bg-blue-600 text-white' 
            : 'bg-gradient-to-br from-purple-500 to-blue-600 text-white'
        }`}>
          {isUser ? (
            <User className="h-4 w-4" />
          ) : (
            <Bot className="h-4 w-4" />
          )}
        </div>

        {/* Message Content */}
        <div className={`flex-1 max-w-[280px] ${isUser ? 'flex flex-col items-end' : ''}`}>
          <div className={`rounded-2xl px-4 py-3 ${
            isUser 
              ? 'bg-blue-600 text-white' 
              : 'bg-gray-100 text-gray-900'
          }`}>
            {message.type === 'text' && (
              <p className="text-sm leading-relaxed">{message.content}</p>
            )}
            
            {message.type === 'event_suggestion' && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Event Suggestion</p>
                <p className="text-sm leading-relaxed">{message.content}</p>
                {message.metadata && (
                  <div className="mt-3 p-3 bg-white bg-opacity-10 rounded-lg">
                    <div className="flex items-center space-x-2 text-sm">
                      <Calendar className="h-4 w-4" />
                      <span>{message.metadata.title || ''}</span>
                    </div>
                    {message.metadata.time && (
                      <div className="flex items-center space-x-2 text-sm mt-1">
                        <Clock className="h-4 w-4" />
                        <span>{message.metadata.time || ''}</span>
                      </div>
                    )}
                    {message.metadata.location && (
                      <div className="flex items-center space-x-2 text-sm mt-1">
                        <MapPin className="h-4 w-4" />
                        <span>{message.metadata.location || ''}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {message.type === 'calendar_update' && (
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Calendar className="h-4 w-4" />
                  <p className="text-sm font-medium">Calendar Updated</p>
                </div>
                <p className="text-sm leading-relaxed">{message.content}</p>
              </div>
            )}
          </div>

          {/* Timestamp */}
          <p className={`text-xs text-gray-500 mt-1 ${isUser ? 'text-right' : 'text-left'}`}>
            {formatTime(message.timestamp)}
          </p>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="space-y-4">
      <AnimatePresence>
        {messages.map(renderMessage)}
        
        {/* Typing Indicator */}
        {isTyping && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="flex items-start space-x-3"
          >
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-600 text-white flex items-center justify-center">
              <Bot className="h-4 w-4" />
            </div>
            <div className="flex-1">
              <div className="bg-gray-100 rounded-2xl px-4 py-3 max-w-[280px]">
                <div className="flex space-x-1">
                  <motion.div
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 1, repeat: Infinity, delay: 0 }}
                    className="w-2 h-2 bg-gray-400 rounded-full"
                  />
                  <motion.div
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 1, repeat: Infinity, delay: 0.2 }}
                    className="w-2 h-2 bg-gray-400 rounded-full"
                  />
                  <motion.div
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 1, repeat: Infinity, delay: 0.4 }}
                    className="w-2 h-2 bg-gray-400 rounded-full"
                  />
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-1">AI is typing...</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Welcome Message for Empty State */}
      {messages.length === 0 && !isTyping && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-8"
        >
          <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Bot className="h-8 w-8 text-white" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Hello! I'm your AI assistant
          </h3>
          <p className="text-sm text-gray-600 mb-4 px-4">
            I can help you manage your calendar, schedule meetings, find free time, and optimize your productivity.
          </p>
          <div className="flex flex-col space-y-2 px-4">
            <button className="text-xs px-3 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors">
              "What's on my schedule today?"
            </button>
            <button className="text-xs px-3 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors">
              "Schedule a meeting with John tomorrow"
            </button>
            <button className="text-xs px-3 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors">
              "Find me 2 hours of focus time this week"
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default MessageList;