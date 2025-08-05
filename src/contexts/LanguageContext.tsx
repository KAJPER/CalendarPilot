import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type Language = 'en' | 'pl';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// Translations
const translations = {
  en: {
    // Navigation
    'nav.calendar': 'Calendar',
    'nav.goals': 'Goals',
    'nav.settings': 'Settings',
    
    // Calendar
    'calendar.title': 'Calendar',
    'calendar.today': 'Today',
    'calendar.newEvent': 'New Event',
    'calendar.day': 'Day',
    'calendar.week': 'Week',
    'calendar.month': 'Month',
    'calendar.year': 'Year',
    'calendar.agenda': 'Agenda',
    
    // Events
    'event.title': 'Event Title',
    'event.description': 'Description',
    'event.location': 'Location',
    'event.startTime': 'Start Time',
    'event.endTime': 'End Time',
    'event.priority': 'Priority',
    'event.category': 'Category',
    'event.save': 'Save Event',
    'event.delete': 'Delete',
    'event.cancel': 'Cancel',
    'event.edit': 'Edit Event',
    'event.create': 'Create Event',
    
    // Priorities
    'priority.p1': 'Critical',
    'priority.p2': 'High',
    'priority.p3': 'Medium',
    'priority.p4': 'Low',
    'priority.p5': 'Optional',
    
    // Categories
    'category.work': 'Work',
    'category.personal': 'Personal',
    'category.health': 'Health',
    'category.learning': 'Learning',
    'category.social': 'Social',
    'category.hobby': 'Hobby',
    'category.errands': 'Errands',
    
    // AI Chat
    'chat.title': 'AI Assistant',
    'chat.placeholder': 'Type your message...',
    'chat.send': 'Send',
    'chat.listening': 'Listening...',
    'chat.welcome': 'Hello! I\'m your AI assistant',
    'chat.welcomeDesc': 'I can help you manage your calendar, schedule meetings, find free time, and optimize your productivity.',
    'chat.example1': '"What\'s on my schedule today?"',
    'chat.example2': '"Schedule a meeting with John tomorrow"',
    'chat.example3': '"Find me 2 hours of focus time this week"',
    
    // Settings
    'settings.title': 'Settings',
    'settings.language': 'Language',
    'settings.language.english': 'English',
    'settings.language.polish': 'Polski',
    'settings.theme': 'Theme',
    'settings.theme.light': 'Light',
    'settings.theme.dark': 'Dark',
    'settings.theme.system': 'System',
    'settings.notifications': 'Notifications',
    'settings.notifications.enabled': 'Enable Notifications',
    'settings.notifications.sound': 'Sound Notifications',
    'settings.calendar': 'Calendar Settings',
    'settings.calendar.workingHours': 'Working Hours',
    'settings.calendar.startWeek': 'Start Week On',
    'settings.calendar.timeFormat': 'Time Format',
    'settings.calendar.defaultView': 'Default View',
    'settings.ai': 'AI Settings',
    'settings.ai.enabled': 'Enable AI Features',
    'settings.ai.voiceInput': 'Voice Input',
    'settings.ai.suggestions': 'Smart Suggestions',
    'settings.save': 'Save Settings',
    'settings.reset': 'Reset to Default',
    
    // Goals
    'goals.title': 'Goals',
    'goals.add': 'Add Goal',
    'goals.progress': 'Progress',
    'goals.completed': 'Completed',
    'goals.inProgress': 'In Progress',
    'goals.dueSoon': 'Due Soon',
    'goals.summary': 'Goals Summary',
    'goals.achievement': 'Great job!',
    'goals.achievementDesc': 'You\'ve completed {count} goal{s} this month',
    
    // Dashboard
    'dashboard.overview': 'Overview',
    'dashboard.totalEvents': 'Total Events',
    'dashboard.completed': 'Completed',
    'dashboard.deadlines': 'Deadlines',
    'dashboard.productivity': 'Productivity',
    'dashboard.priorityBreakdown': 'Priority Breakdown',
    'dashboard.thisWeek': 'This week',
    'dashboard.insights': 'Quick Insights',
    'dashboard.criticalTasks': 'You have {count} critical tasks due this week',
    'dashboard.productivityUp': 'Productivity is up {percent}% from last week',
    'dashboard.deadlinesApproaching': '{count} deadlines approaching in the next 7 days',
    
    // Suggestions
    'suggestions.title': 'AI Suggestions',
    'suggestions.subtitle': 'Smart recommendations to optimize your calendar',
    'suggestions.apply': 'Apply Suggestion',
    'suggestions.dismiss': 'Dismiss',
    'suggestions.applied': 'Applied',
    'suggestions.none': 'No suggestions right now',
    'suggestions.noneDesc': 'Check back later for AI-powered calendar optimizations!',
    'suggestions.refresh': 'Suggestions refresh every hour based on your calendar changes',
    'suggestions.close': 'Close',
    'suggestions.confidence': '{confidence}% confident',
    'suggestions.details': 'View details',
    
    // Common
    'common.loading': 'Loading...',
    'common.error': 'Error',
    'common.success': 'Success',
    'common.retry': 'Retry',
    'common.close': 'Close',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.add': 'Add',
    'common.search': 'Search',
    'common.filter': 'Filter',
    'common.all': 'All',
    'common.none': 'None',
    'common.quickActions': 'Quick Actions',
    'common.scheduleMeeting': 'Schedule Meeting',
    'common.setReminder': 'Set Reminder',
    
    // Days
    'day.monday': 'Monday',
    'day.tuesday': 'Tuesday',
    'day.wednesday': 'Wednesday',
    'day.thursday': 'Thursday',
    'day.friday': 'Friday',
    'day.saturday': 'Saturday',
    'day.sunday': 'Sunday',
    
    // Months
    'month.january': 'January',
    'month.february': 'February',
    'month.march': 'March',
    'month.april': 'April',
    'month.may': 'May',
    'month.june': 'June',
    'month.july': 'July',
    'month.august': 'August',
    'month.september': 'September',
    'month.october': 'October',
    'month.november': 'November',
    'month.december': 'December',
  },
  
  pl: {
    // Navigation
    'nav.calendar': 'Kalendarz',
    'nav.goals': 'Cele',
    'nav.settings': 'Ustawienia',
    
    // Calendar
    'calendar.title': 'Kalendarz',
    'calendar.today': 'Dziś',
    'calendar.newEvent': 'Nowe Wydarzenie',
    'calendar.day': 'Dzień',
    'calendar.week': 'Tydzień',
    'calendar.month': 'Miesiąc',
    'calendar.year': 'Rok',
    'calendar.agenda': 'Plan',
    
    // Events
    'event.title': 'Tytuł Wydarzenia',
    'event.description': 'Opis',
    'event.location': 'Lokalizacja',
    'event.startTime': 'Czas Rozpoczęcia',
    'event.endTime': 'Czas Zakończenia',
    'event.priority': 'Priorytet',
    'event.category': 'Kategoria',
    'event.save': 'Zapisz Wydarzenie',
    'event.delete': 'Usuń',
    'event.cancel': 'Anuluj',
    'event.edit': 'Edytuj Wydarzenie',
    'event.create': 'Utwórz Wydarzenie',
    
    // Priorities
    'priority.p1': 'Krytyczny',
    'priority.p2': 'Wysoki',
    'priority.p3': 'Średni',
    'priority.p4': 'Niski',
    'priority.p5': 'Opcjonalny',
    
    // Categories
    'category.work': 'Praca',
    'category.personal': 'Osobiste',
    'category.health': 'Zdrowie',
    'category.learning': 'Nauka',
    'category.social': 'Społeczne',
    'category.hobby': 'Hobby',
    'category.errands': 'Sprawy',
    
    // AI Chat
    'chat.title': 'Asystent AI',
    'chat.placeholder': 'Napisz wiadomość...',
    'chat.send': 'Wyślij',
    'chat.listening': 'Słucham...',
    'chat.welcome': 'Cześć! Jestem Twoim asystentem AI',
    'chat.welcomeDesc': 'Mogę pomóc Ci zarządzać kalendarzem, planować spotkania, znajdować wolny czas i optymalizować produktywność.',
    'chat.example1': '"Co mam dzisiaj w harmonogramie?"',
    'chat.example2': '"Zaplanuj spotkanie z Janem na jutro"',
    'chat.example3': '"Znajdź mi 2 godziny na głęboką pracę w tym tygodniu"',
    
    // Settings
    'settings.title': 'Ustawienia',
    'settings.language': 'Język',
    'settings.language.english': 'English',
    'settings.language.polish': 'Polski',
    'settings.theme': 'Motyw',
    'settings.theme.light': 'Jasny',
    'settings.theme.dark': 'Ciemny',
    'settings.theme.system': 'Systemowy',
    'settings.notifications': 'Powiadomienia',
    'settings.notifications.enabled': 'Włącz Powiadomienia',
    'settings.notifications.sound': 'Dźwiękowe Powiadomienia',
    'settings.calendar': 'Ustawienia Kalendarza',
    'settings.calendar.workingHours': 'Godziny Pracy',
    'settings.calendar.startWeek': 'Rozpocznij Tydzień od',
    'settings.calendar.timeFormat': 'Format Czasu',
    'settings.calendar.defaultView': 'Domyślny Widok',
    'settings.ai': 'Ustawienia AI',
    'settings.ai.enabled': 'Włącz Funkcje AI',
    'settings.ai.voiceInput': 'Wprowadzanie Głosowe',
    'settings.ai.suggestions': 'Inteligentne Sugestie',
    'settings.save': 'Zapisz Ustawienia',
    'settings.reset': 'Przywróć Domyślne',
    
    // Goals
    'goals.title': 'Cele',
    'goals.add': 'Dodaj Cel',
    'goals.progress': 'Postęp',
    'goals.completed': 'Ukończone',
    'goals.inProgress': 'W Trakcie',
    'goals.dueSoon': 'Wkrótce Termin',
    'goals.summary': 'Podsumowanie Celów',
    'goals.achievement': 'Świetna robota!',
    'goals.achievementDesc': 'Ukończyłeś {count} cel{s} w tym miesiącu',
    
    // Dashboard
    'dashboard.overview': 'Przegląd',
    'dashboard.totalEvents': 'Wszystkie Wydarzenia',
    'dashboard.completed': 'Ukończone',
    'dashboard.deadlines': 'Terminy',
    'dashboard.productivity': 'Produktywność',
    'dashboard.priorityBreakdown': 'Podział Priorytetów',
    'dashboard.thisWeek': 'W tym tygodniu',
    'dashboard.insights': 'Szybkie Wglądy',
    'dashboard.criticalTasks': 'Masz {count} krytycznych zadań do wykonania w tym tygodniu',
    'dashboard.productivityUp': 'Produktywność wzrosła o {percent}% w porównaniu z ostatnim tygodniem',
    'dashboard.deadlinesApproaching': '{count} terminów zbliża się w ciągu najbliższych 7 dni',
    
    // Suggestions
    'suggestions.title': 'Sugestie AI',
    'suggestions.subtitle': 'Inteligentne rekomendacje dla optymalizacji kalendarza',
    'suggestions.apply': 'Zastosuj Sugestię',
    'suggestions.dismiss': 'Odrzuć',
    'suggestions.applied': 'Zastosowano',
    'suggestions.none': 'Brak sugestii w tej chwili',
    'suggestions.noneDesc': 'Sprawdź później - AI będzie miało nowe optymalizacje kalendarza!',
    'suggestions.refresh': 'Sugestie odświeżają się co godzinę na podstawie zmian w kalendarzu',
    'suggestions.close': 'Zamknij',
    'suggestions.confidence': '{confidence}% pewności',
    'suggestions.details': 'Zobacz szczegóły',
    
    // Common
    'common.loading': 'Ładowanie...',
    'common.error': 'Błąd',
    'common.success': 'Sukces',
    'common.retry': 'Spróbuj ponownie',
    'common.close': 'Zamknij',
    'common.save': 'Zapisz',
    'common.cancel': 'Anuluj',
    'common.delete': 'Usuń',
    'common.edit': 'Edytuj',
    'common.add': 'Dodaj',
    'common.search': 'Szukaj',
    'common.filter': 'Filtruj',
    'common.all': 'Wszystkie',
    'common.none': 'Brak',
    'common.quickActions': 'Szybkie Akcje',
    'common.scheduleMeeting': 'Zaplanuj Spotkanie',
    'common.setReminder': 'Ustaw Przypomnienie',
    
    // Days
    'day.monday': 'Poniedziałek',
    'day.tuesday': 'Wtorek',
    'day.wednesday': 'Środa',
    'day.thursday': 'Czwartek',
    'day.friday': 'Piątek',
    'day.saturday': 'Sobota',
    'day.sunday': 'Niedziela',
    
    // Months
    'month.january': 'Styczeń',
    'month.february': 'Luty',
    'month.march': 'Marzec',
    'month.april': 'Kwiecień',
    'month.may': 'Maj',
    'month.june': 'Czerwiec',
    'month.july': 'Lipiec',
    'month.august': 'Sierpień',
    'month.september': 'Wrzesień',
    'month.october': 'Październik',
    'month.november': 'Listopad',
    'month.december': 'Grudzień',
  }
};

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('calendarpilot-language');
    return (saved as Language) || 'en';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('calendarpilot-language', lang);
  };

  const t = (key: string): string => {
    const translation = (translations[language] as any)?.[key];
    if (!translation) {
      console.warn(`Translation missing for key: ${key} in language: ${language}`);
      return key;
    }
    return translation;
  };

  useEffect(() => {
    // Set document language attribute
    document.documentElement.lang = language;
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};