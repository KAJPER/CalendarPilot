import React, { useState, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import GoalsManager from './GoalsManager';
import AISuggestions from '../AI/AISuggestions';
import type { Goal, CalendarEvent } from '@/types';

const GoalsPage: React.FC = () => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    // Load goals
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
      } catch (error) {
        console.error('Error parsing goals:', error);
      }
    }

    // Load events for AI suggestions
    const eventsStorageKey = user ? `calendarpilot-events-${user.id}` : 'calendarpilot-events';
    const savedEvents = localStorage.getItem(eventsStorageKey);
    if (savedEvents) {
      try {
        const parsedEvents = JSON.parse(savedEvents);
        if (Array.isArray(parsedEvents)) {
          const convertedEvents = parsedEvents.map((event: any) => ({
            ...event,
            start: new Date(event.start),
            end: new Date(event.end),
            createdAt: new Date(event.createdAt),
            updatedAt: new Date(event.updatedAt),
          }));
          setEvents(convertedEvents);
        }
      } catch (error) {
        console.error('Error parsing events:', error);
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-800 mb-2">
          {language === 'pl' ? 'Cele i Rekomendacje' : 'Goals & Recommendations'}
        </h1>
        <p className="text-slate-600">
          {language === 'pl' 
            ? 'Zarządzaj swoimi celami i otrzymuj personalizowane rekomendacje AI'
            : 'Manage your goals and get personalized AI recommendations'
          }
        </p>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Goals Manager - Takes 2/3 of space on large screens */}
        <div className="xl:col-span-2">
          <GoalsManager />
        </div>

        {/* AI Suggestions - Takes 1/3 of space on large screens */}
        <div className="xl:col-span-1">
          <AISuggestions events={events} goals={goals} />
        </div>
      </div>
    </div>
  );
};

export default GoalsPage;