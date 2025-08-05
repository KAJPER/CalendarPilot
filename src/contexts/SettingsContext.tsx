import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface Settings {
  theme: 'light' | 'dark' | 'system';
  notifications: {
    enabled: boolean;
    sound: boolean;
  };
  calendar: {
    workingHours: {
      start: number;
      end: number;
    };
    startWeekOn: 'monday' | 'sunday';
    timeFormat: '12h' | '24h';
    defaultView: 'month' | 'week' | 'day' | 'agenda';
  };
  ai: {
    enabled: boolean;
    voiceInput: boolean;
    suggestions: boolean;
  };
}

const defaultSettings: Settings = {
  theme: 'light',
  notifications: {
    enabled: true,
    sound: false,
  },
  calendar: {
    workingHours: {
      start: 9,
      end: 17,
    },
    startWeekOn: 'monday',
    timeFormat: '12h',
    defaultView: 'month',
  },
  ai: {
    enabled: true,
    voiceInput: true,
    suggestions: true,
  },
};

interface SettingsContextType {
  settings: Settings;
  updateSettings: (category: keyof Settings, updater: (prev: any) => any) => void;
  formatTime: (date: Date) => string;
  resetSettings: () => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<Settings>(() => {
    const saved = localStorage.getItem('calendarpilot-settings');
    if (saved) {
      try {
        const parsedSettings = JSON.parse(saved);
        return { ...defaultSettings, ...parsedSettings };
      } catch (error) {
        console.error('Error parsing saved settings:', error);
        return defaultSettings;
      }
    }
    return defaultSettings;
  });

  const updateSettings = (category: keyof Settings, updater: (prev: any) => any) => {
    setSettings(prev => {
      const newSettings = {
        ...prev,
        [category]: updater(prev[category])
      };
      localStorage.setItem('calendarpilot-settings', JSON.stringify(newSettings));
      return newSettings;
    });
  };

  const formatTime = (date: Date): string => {
    const is24h = settings.calendar.timeFormat === '24h';
    
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: !is24h,
    }).format(date);
  };

  const resetSettings = () => {
    setSettings(defaultSettings);
    localStorage.setItem('calendarpilot-settings', JSON.stringify(defaultSettings));
  };

  // Sync settings to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('calendarpilot-settings', JSON.stringify(settings));
  }, [settings]);

  return (
    <SettingsContext.Provider value={{ settings, updateSettings, formatTime, resetSettings }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = (): SettingsContextType => {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};