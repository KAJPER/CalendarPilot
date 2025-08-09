import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Minimize2, Maximize2, Settings } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import MessageList from './MessageList';
import ChatInput from './ChatInput';
import VoiceInput from './VoiceInput';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import type { ChatMessage, CalendarEvent } from '@/types';

// Helper function to map frontend priority to backend priority
const mapPriorityToAPI = (priority: string): string => {
  switch (priority) {
    case 'p1': return 'URGENT';
    case 'p2': return 'HIGH';
    case 'p3': return 'MEDIUM';
    case 'p4': return 'LOW';
    case 'p5': return 'LOW';
    default: return 'MEDIUM';
  }
};

// Function to save event to API
const saveEventToAPI = async (event: CalendarEvent): Promise<void> => {
  const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';
  const token = localStorage.getItem('calendarpilot-token');
  
  if (!token) {
    throw new Error('No authentication token found');
  }
  
  // Validate dates
  if (!(event.start instanceof Date) || isNaN(event.start.getTime())) {
    throw new Error('Invalid start date');
  }
  if (!(event.end instanceof Date) || isNaN(event.end.getTime())) {
    throw new Error('Invalid end date');
  }
  if (event.end <= event.start) {
    throw new Error('End time must be after start time');
  }

  const eventData = {
    title: event.title?.trim() || '',
    description: (event.description || '').trim(),
    startTime: event.start.toISOString(),
    endTime: event.end.toISOString(),
    priority: mapPriorityToAPI(event.priority),
    location: (event.location || '').trim(),
    isAllDay: Boolean(event.isAllDay),
  };
  
  // Additional validation
  if (!eventData.title) {
    throw new Error('Event title is required');
  }
  
  console.log('saveEventToAPI: Sending data:', eventData);
  
  const response = await fetch(`${API_URL}/events`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(eventData),
  });
  
  if (!response.ok) {
    const error = await response.json();
    console.error('saveEventToAPI: API Error Response:', error);
    throw new Error(error.message || `API Error: ${response.status}`);
  }
  
  const result = await response.json();
  if (!result.success) {
    console.error('saveEventToAPI: API returned error:', result);
    throw new Error(result.message || 'Failed to save event');
  }
  
  console.log('saveEventToAPI: Success:', result.data);
  return result.data;
};

interface ChatWindowProps {
  isOpen: boolean;
  onToggle: () => void;
}

const getWelcomeMessage = (language: 'pl' | 'en'): ChatMessage => ({
  id: '1',
  content: language === 'pl' 
    ? 'Cześć! Jestem Twoim asystentem AI do kalendarza. Mogę pomóc Ci planować wydarzenia, optymalizować czas i efektywniej zarządzać kalendarzem. Co chciałbyś dzisiaj zrobić?'
    : 'Hi! I\'m your AI calendar assistant. I can help you schedule events, optimize your time, and manage your calendar more efficiently. What would you like to do today?',
  role: 'assistant',
  timestamp: new Date(Date.now() - 5 * 60 * 1000),
  type: 'text',
});

const ChatWindow: React.FC<ChatWindowProps> = ({ 
  isOpen, 
  onToggle
}) => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([getWelcomeMessage(language)]);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>(() => {
    // Generate or retrieve conversation ID
    const storageKey = user ? `calendarpilot-conversation-id-${user.id}` : 'calendarpilot-conversation-id';
    const stored = localStorage.getItem(storageKey);
    if (stored) {
      console.log('ChatWindow: Using stored conversation ID:', stored);
      return stored;
    }
    const id = `conv_${Date.now()}`;
    localStorage.setItem(storageKey, id);
    console.log('ChatWindow: Created new conversation ID:', id);
    return id;
  });
  const [showSettings, setShowSettings] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    setTimeout(() => {
      if (messagesContainerRef.current) {
        messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
      }
    }, 100);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSendMessage = async (content: string) => {
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      content,
      role: 'user',
      timestamp: new Date(),
      type: 'text',
    };

    setMessages(prev => [...prev, userMessage]);
    setIsTyping(true);

    try {
      // Get current events from localStorage to send to backend
      let currentEvents = [];
      try {
        const storageKey = user ? `calendarpilot-events-${user.id}` : 'calendarpilot-events';
        const savedEvents = localStorage.getItem(storageKey);
        console.log('ChatWindow: Raw savedEvents from localStorage:', savedEvents);
        if (savedEvents) {
          currentEvents = JSON.parse(savedEvents);
          console.log('ChatWindow: Parsed events:', currentEvents);
          console.log('ChatWindow: Events count:', currentEvents.length);
        } else {
          console.log('ChatWindow: No events found in localStorage');
        }
      } catch (error) {
        console.error('Error loading events for chat:', error);
      }

      // Send message to AI API with language preference and current events
      const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';
      console.log('ChatWindow: Sending message with conversationId:', conversationId);
      console.log('ChatWindow: About to send events:', currentEvents);
      console.log('ChatWindow: Language being sent:', language);
      
      const response = await fetch(`${API_URL}/chat/message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: content,
          context: {
            conversationId,
            timestamp: new Date().toISOString(),
            language,
            events: currentEvents // Send current events to backend
          }
        }),
      });

      const result = await response.json();
      console.log('ChatWindow: Received API response:', result);

      if (result.success) {
        // Handle event creation and goal creation
        console.log('ChatWindow: Checking for event/goal creation - type:', result.data.type, 'metadata:', result.data.metadata);
        let aiResponse: ChatMessage;
        if (result.data.type === 'event_creation' && result.data.metadata?.eventData) {
          const eventData = result.data.metadata.eventData;
          
          // Log the event data for debugging
          console.log('Creating event from AI:', eventData);
          
          const newEvent: CalendarEvent = {
            id: Date.now().toString(),
            title: eventData.title || 'Nowe wydarzenie',
            description: eventData.description || '',
            start: eventData.startTime ? new Date(eventData.startTime) : new Date(),
            end: eventData.endTime ? new Date(eventData.endTime) : new Date(),
            priority: (eventData.priority as any) || 'p3', // Cast to fix type issue
            category: eventData.category || 'Personal',
            location: eventData.location || '',
            isAllDay: eventData.isAllDay || false,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          
          // Validate the created event
          if (!newEvent.title.trim()) {
            throw new Error('Event title cannot be empty');
          }
          if (newEvent.end <= newEvent.start) {
            // Fix end time if it's not after start time
            newEvent.end = new Date(newEvent.start.getTime() + 30 * 60 * 1000); // Add 30 minutes
          }
          
          console.log('ChatWindow: eventData received:', eventData);
          console.log('ChatWindow: eventData.startTime:', eventData.startTime);
          console.log('ChatWindow: eventData.endTime:', eventData.endTime);
          
          console.log('Final event object:', newEvent);

          // Save event to API (database)
          try {
            await saveEventToAPI(newEvent);
            console.log('Event saved to API successfully');
            
            // Also save to localStorage as backup
            const storageKey = user ? `calendarpilot-events-${user.id}` : 'calendarpilot-events';
            const savedEvents = localStorage.getItem(storageKey);
            const events = savedEvents ? JSON.parse(savedEvents) : [];
            events.push(newEvent);
            localStorage.setItem(storageKey, JSON.stringify(events));
            
            // Notify calendar to refresh
            window.dispatchEvent(new CustomEvent('events-updated'));
            console.log('Dispatched events-updated event');
            
            // Create confirmation message for event creation
            // Use the AI's response content if available, otherwise create a confirmation message
            const confirmationContent = result.data.content || 
              (language === 'pl' 
                ? `✅ Dodałem wydarzenie "${newEvent.title}" do Twojego kalendarza!${newEvent.location ? ` w ${newEvent.location}` : ''}`
                : `✅ Added event "${newEvent.title}" to your calendar!${newEvent.location ? ` at ${newEvent.location}` : ''}`);
            
            aiResponse = {
              id: (Date.now() + 1).toString(),
              content: confirmationContent,
              role: 'assistant' as const,
              timestamp: new Date(),
              type: 'event_confirmation'
            };
          } catch (error) {
            console.error('Error saving event:', error);
            console.error('Error details:', error instanceof Error ? error.message : error);
            // Still save to localStorage as fallback
            try {
              const storageKey = user ? `calendarpilot-events-${user.id}` : 'calendarpilot-events';
              const savedEvents = localStorage.getItem(storageKey);
              const events = savedEvents ? JSON.parse(savedEvents) : [];
              events.push(newEvent);
              localStorage.setItem(storageKey, JSON.stringify(events));
              
              window.dispatchEvent(new CustomEvent('events-updated'));
              
              const fallbackContent = language === 'pl' 
                ? `✅ Dodałem wydarzenie "${newEvent.title}" do Twojego kalendarza!${newEvent.location ? ` w ${newEvent.location}` : ''} (Zapisane lokalnie)`
                : `✅ Added event "${newEvent.title}" to your calendar!${newEvent.location ? ` at ${newEvent.location}` : ''} (Saved locally)`;
              
              aiResponse = {
                id: (Date.now() + 1).toString(),
                content: fallbackContent,
                role: 'assistant' as const,
                timestamp: new Date(),
                type: 'event_confirmation'
              };
            } catch (localError) {
              console.error('Error saving to localStorage:', localError);
              const errorContent = language === 'pl' 
                ? `❌ Wystąpił błąd podczas dodawania wydarzenia: ${error instanceof Error ? error.message : 'Nieznany błąd'}`
                : `❌ Error adding event: ${error instanceof Error ? error.message : 'Unknown error'}`;
              
              aiResponse = {
                id: (Date.now() + 1).toString(),
                content: errorContent,
                role: 'assistant' as const,
                timestamp: new Date(),
                type: 'error'
              };
            }
          }
        } else if (result.data.type === 'goal_creation' && result.data.metadata?.goalData) {
          // Handle goal creation
          const goalData = result.data.metadata.goalData;
          
          console.log('Creating goal from AI:', goalData);
          console.log('goalData.priority:', goalData.priority, 'type:', typeof goalData.priority);
          
          const newGoal = {
            id: Date.now().toString(),
            title: goalData.title || 'Nowy cel',
            description: goalData.description || '',
            target: goalData.target || 1,
            current: goalData.current || 0,
            unit: goalData.unit || 'jednostki',
            deadline: goalData.deadline ? new Date(goalData.deadline) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // Default to 30 days from now
            priority: goalData.priority && ['p1', 'p2', 'p3', 'p4', 'p5'].includes(goalData.priority) ? goalData.priority : 'p3',
            category: goalData.category || 'Personal',
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          
          // Save goal to API and localStorage
          try {
            const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';
            const token = localStorage.getItem('calendarpilot-token');
            
            if (token) {
              const response = await fetch(`${API_URL}/goals`, {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  title: newGoal.title,
                  description: newGoal.description,
                  target: newGoal.target,
                  current: newGoal.current,
                  unit: newGoal.unit,
                  deadline: newGoal.deadline.toISOString(),
                  priority: newGoal.priority, // Send p1, p2, p3, p4, p5 directly
                  category: newGoal.category || 'Personal', // Ensure category is not empty
                }),
              });

              if (response.ok) {
                const result = await response.json();
                console.log('Goal saved to API successfully:', result.data);
              } else {
                console.error('Goal API Error:', await response.json());
              }
            }
            
            // Also save to localStorage as backup
            const storageKey = user ? `calendarpilot-goals-${user.id}` : 'calendarpilot-goals';
            const savedGoals = localStorage.getItem(storageKey);
            const goals = savedGoals ? JSON.parse(savedGoals) : [];
            goals.push(newGoal);
            localStorage.setItem(storageKey, JSON.stringify(goals));
            
            // Notify components to refresh
            window.dispatchEvent(new CustomEvent('goals-updated'));
            
            // Create confirmation message for goal creation
            const confirmationContent = result.data.content || 
              (language === 'pl' 
                ? `✅ Dodałem cel "${newGoal.title}" (${newGoal.current}/${newGoal.target} ${newGoal.unit}) z terminem ${newGoal.deadline.toLocaleDateString('pl-PL')}!`
                : `✅ Added goal "${newGoal.title}" (${newGoal.current}/${newGoal.target} ${newGoal.unit}) with deadline ${newGoal.deadline.toLocaleDateString('en-US')}!`);
            
            aiResponse = {
              id: (Date.now() + 1).toString(),
              content: confirmationContent,
              role: 'assistant' as const,
              timestamp: new Date(),
              type: 'goal_confirmation'
            };
          } catch (error) {
            console.error('Error saving goal:', error);
            const errorContent = language === 'pl' 
              ? `❌ Wystąpił błąd podczas dodawania celu: ${error instanceof Error ? error.message : 'Nieznany błąd'}`
              : `❌ Error adding goal: ${error instanceof Error ? error.message : 'Unknown error'}`;
            
            aiResponse = {
              id: (Date.now() + 1).toString(),
              content: errorContent,
              role: 'assistant' as const,
              timestamp: new Date(),
              type: 'error'
            };
          }
        } else {
          // Regular AI response
          aiResponse = {
            id: (result.data.id || Date.now()).toString(),
            content: result.data.content || (language === 'pl' ? 'Przepraszam, nie mogę przetworzyć tej wiadomości.' : 'Sorry, I cannot process this message.'),
            role: 'assistant' as const,
            timestamp: result.data.timestamp ? new Date(result.data.timestamp) : new Date(),
            type: result.data.type || 'text'
          };
        }

        console.log('ChatWindow: About to add AI response to messages:', aiResponse);
        setMessages(prev => [...prev, aiResponse]);
        
        if (result.data.conversationId) {
          console.log('ChatWindow: Received conversationId from backend:', result.data.conversationId);
          setConversationId(result.data.conversationId);
          const storageKey = user ? `calendarpilot-conversation-id-${user.id}` : 'calendarpilot-conversation-id';
          localStorage.setItem(storageKey, result.data.conversationId);
        }
        
        // Scroll after AI response
        setTimeout(() => scrollToBottom(), 100);
      } else {
        throw new Error(result.message || 'API Error');
      }
    } catch (error) {
      console.error('ChatWindow: Error handling conversation:', error);
      
      // Check if it's a fetch error
      if (error instanceof TypeError && error.message.includes('fetch')) {
        console.error('ChatWindow: Network error - backend may not be running');
      }
      
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        content: language === 'pl' 
          ? `Przepraszam, wystąpił błąd podczas przetwarzania Twojej wiadomości. Szczegóły: ${error instanceof Error ? error.message : 'Nieznany błąd'}`
          : `Sorry, there was an error processing your message. Details: ${error instanceof Error ? error.message : 'Unknown error'}`,
        role: 'assistant',
        timestamp: new Date(),
        type: 'text',
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      // Always set typing to false in the finally block
      setIsTyping(false);
      // Force scroll after typing stops
      setTimeout(() => scrollToBottom(), 200);
    }
  };


  const handleVoiceMessage = async (transcript: string) => {
    // Simple voice processing - just send the transcript directly
    // Future enhancement: Add voice processing logic here if needed
    await handleSendMessage(transcript);
  };

  const toggleMinimize = () => {
    setIsMinimized(!isMinimized);
  };

  if (!isOpen) {
    return (
      <motion.button
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={onToggle}
        className="fixed bottom-6 right-6 z-40 bg-blue-600 text-white p-4 rounded-full shadow-strong hover:bg-blue-700 transition-colors"
      >
        <MessageCircle className="h-6 w-6" />
      </motion.button>
    );
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.8, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.8, y: 20 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="fixed bottom-6 right-6 z-40 bg-white rounded-xl shadow-strong border border-border-light"
        style={{
          width: '380px',
          height: isMinimized ? '60px' : '500px',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border-light bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-t-xl">
          <div className="flex items-center space-x-3">
            <div className="relative">
              <div className="w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                <MessageCircle className="h-4 w-4" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-400 border-2 border-white rounded-full"></div>
            </div>
            <div>
              <h3 className="font-semibold text-sm">
                {language === 'pl' ? 'Asystent AI' : 'AI Assistant'}
              </h3>
              <p className="text-xs opacity-90 flex items-center space-x-1">
                <span>{language === 'pl' ? 'Online • Gotowy do pomocy' : 'Online • Ready to help'}</span>
                <span className="text-xs px-1 py-0.5 bg-white bg-opacity-20 rounded">
                  {language.toUpperCase()}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-1">
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-1.5 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors"
              title={language === 'pl' ? 'Ustawienia' : 'Settings'}
            >
              <Settings className="h-4 w-4" />
            </button>
            <button
              onClick={toggleMinimize}
              className="p-1.5 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors"
            >
              {isMinimized ? (
                <Maximize2 className="h-4 w-4" />
              ) : (
                <Minimize2 className="h-4 w-4" />
              )}
            </button>
            <button
              onClick={onToggle}
              className="p-1.5 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Chat Content */}
        <AnimatePresence>
          {!isMinimized && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 440 }}
              exit={{ opacity: 0, height: 0 }}
              className="flex flex-col"
            >
              {/* Messages Container */}
              <div className="flex-1 overflow-hidden" style={{ height: '320px' }}>
                <div 
                  ref={messagesContainerRef}
                  className="h-full overflow-y-auto px-4 py-4 chat-messages"
                >
                  <MessageList 
                    messages={messages} 
                    isTyping={isTyping}
                  />
                  <div ref={messagesEndRef} />
                </div>
              </div>

              {/* Input Area */}
              <div className="border-t border-border-light p-4 space-y-3 flex-shrink-0">
                <div className="flex items-center space-x-2">
                  <ChatInput onSendMessage={handleSendMessage} />
                  <VoiceInput 
                    onVoiceMessage={handleVoiceMessage} 
                    language={language}
                  />
                </div>
                
                {/* Quick Actions */}
                <div className="flex flex-wrap gap-2">
                  {(() => {
                    const quickActions = language === 'pl' 
                      ? [
                          { text: "Co mam dzisiaj?" },
                          { text: "Zaplanuj spotkanie" },
                          { text: "Znajdź wolny czas" }
                        ]
                      : [
                          { text: "What's on my schedule?" },
                          { text: "Schedule a meeting" },
                          { text: "Find free time" }
                        ];
                    return quickActions.map((action, index) => (
                      <button
                        key={index}
                        onClick={() => handleSendMessage(action.text)}
                        className="text-xs px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded-full transition-colors"
                      >
                        {action.text}
                      </button>
                    ));
                  })()}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </AnimatePresence>
  );
};

export default ChatWindow;