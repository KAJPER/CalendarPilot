import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { ChatMessage } from '@/types';

interface ChatState {
  // State
  messages: ChatMessage[];
  isOpen: boolean;
  isMinimized: boolean;
  isTyping: boolean;
  error: string | null;

  // Actions
  addMessage: (message: ChatMessage) => void;
  setMessages: (messages: ChatMessage[]) => void;
  clearMessages: () => void;
  setIsOpen: (isOpen: boolean) => void;
  setIsMinimized: (isMinimized: boolean) => void;
  setIsTyping: (isTyping: boolean) => void;
  setError: (error: string | null) => void;
  toggleChat: () => void;
  toggleMinimized: () => void;

  // Helper methods
  getLastMessage: () => ChatMessage | null;
  getMessagesByRole: (role: 'user' | 'assistant') => ChatMessage[];
  getMessagesCount: () => number;
}

export const useChatStore = create<ChatState>()(
  devtools(
    (set, get) => ({
      // Initial state
      messages: [],
      isOpen: false,
      isMinimized: false,
      isTyping: false,
      error: null,

      // Actions
      addMessage: (message) => set((state) => ({
        messages: [...state.messages, message],
      })),

      setMessages: (messages) => set({ messages }),

      clearMessages: () => set({ messages: [] }),

      setIsOpen: (isOpen) => set({ isOpen }),

      setIsMinimized: (isMinimized) => set({ isMinimized }),

      setIsTyping: (isTyping) => set({ isTyping }),

      setError: (error) => set({ error }),

      toggleChat: () => set((state) => ({
        isOpen: !state.isOpen,
        isMinimized: false, // Reset minimized when toggling
      })),

      toggleMinimized: () => set((state) => ({
        isMinimized: !state.isMinimized,
      })),

      // Helper methods
      getLastMessage: () => {
        const messages = get().messages;
        return messages.length > 0 ? messages[messages.length - 1] : null;
      },

      getMessagesByRole: (role) => {
        return get().messages.filter(message => message.role === role);
      },

      getMessagesCount: () => {
        return get().messages.length;
      },
    }),
    {
      name: 'chat-store',
    }
  )
);