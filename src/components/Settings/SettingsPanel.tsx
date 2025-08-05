import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Globe, 
  Calendar as CalendarIcon, 
  Monitor,
  Sun,
  Moon,
  Save,
  RotateCcw,
  Check
} from 'lucide-react';
import { useLanguage, Language } from '@/contexts/LanguageContext';
import { useSettings } from '@/contexts/SettingsContext';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}


const SettingsPanel: React.FC<SettingsPanelProps> = ({ isOpen, onClose }) => {
  const { language, setLanguage, t } = useLanguage();
  const { settings, updateSettings, resetSettings } = useSettings();
  const [hasChanges, setHasChanges] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  const handleLanguageChange = (newLanguage: Language) => {
    setLanguage(newLanguage);
    setHasChanges(true);
  };

  const saveSettings = async () => {
    setSaveStatus('saving');
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 500));
    
    setSaveStatus('saved');
    setHasChanges(false);
    
    setTimeout(() => setSaveStatus('idle'), 2000);
  };


  const formatHour = (hour: number) => {
    if (settings.calendar.timeFormat === '24h') {
      return `${hour.toString().padStart(2, '0')}:00`;
    }
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}:00 ${period}`;
  };

  const SettingSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div className="mb-8">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
      <div className="space-y-4">{children}</div>
    </div>
  );

  const SettingRow: React.FC<{ 
    label: string; 
    description?: string; 
    children: React.ReactNode 
  }> = ({ label, description, children }) => (
    <div className="flex items-center justify-between py-3 border-b border-gray-100 last:border-b-0">
      <div className="flex-1">
        <div className="font-medium text-gray-900">{label}</div>
        {description && (
          <div className="text-sm text-gray-600 mt-1">{description}</div>
        )}
      </div>
      <div className="ml-4">{children}</div>
    </div>
  );

  const Toggle: React.FC<{ 
    checked: boolean; 
    onChange: (checked: boolean) => void; 
    disabled?: boolean 
  }> = ({ checked, onChange, disabled = false }) => (
    <button
      type="button"
      onClick={() => !disabled && onChange(!checked)}
      disabled={disabled}
      className={`
        relative inline-flex h-6 w-11 items-center rounded-full transition-colors
        ${checked ? 'bg-blue-600' : 'bg-gray-200'}
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
      `}
    >
      <span
        className={`
          inline-block h-4 w-4 transform rounded-full bg-white transition-transform
          ${checked ? 'translate-x-6' : 'translate-x-1'}
        `}
      />
    </button>
  );

  const Select: React.FC<{ 
    value: string; 
    onChange: (value: string) => void; 
    options: { value: string; label: string }[];
    disabled?: boolean;
  }> = ({ value, onChange, options, disabled = false }) => (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className="form-input w-auto min-w-[120px] disabled:opacity-50"
    >
      {options.map(option => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-25"
            onClick={onClose}
          />

          {/* Panel */}
          <div className="flex min-h-screen items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-4xl max-h-[80vh] bg-white rounded-xl shadow-strong overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-6 bg-gradient-to-r from-blue-600 to-purple-600 text-white">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-white bg-opacity-20 rounded-lg">
                    <CalendarIcon className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold">{t('settings.title')}</h2>
                    <p className="text-sm opacity-90">Customize your CalendarPilot experience</p>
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
                {/* Language Settings */}
                <SettingSection title={`🌍 ${t('settings.language')}`}>
                  <SettingRow label={t('settings.language')}>
                    <div className="flex items-center space-x-2">
                      <Globe className="h-4 w-4 text-gray-500" />
                      <Select
                        value={language}
                        onChange={(value) => handleLanguageChange(value as Language)}
                        options={[
                          { value: 'en', label: t('settings.language.english') },
                          { value: 'pl', label: t('settings.language.polish') },
                        ]}
                      />
                    </div>
                  </SettingRow>
                </SettingSection>

                {/* Theme Settings */}
                <SettingSection title={`🎨 ${t('settings.theme')}`}>
                  <SettingRow label={t('settings.theme')}>
                    <div className="flex items-center space-x-2">
                      {settings.theme === 'light' && <Sun className="h-4 w-4 text-yellow-500" />}
                      {settings.theme === 'dark' && <Moon className="h-4 w-4 text-blue-500" />}
                      {settings.theme === 'system' && <Monitor className="h-4 w-4 text-gray-500" />}
                      <Select
                        value={settings.theme}
                        onChange={(value) => updateSettings('theme', value as any)}
                        options={[
                          { value: 'light', label: t('settings.theme.light') },
                          { value: 'dark', label: t('settings.theme.dark') },
                          { value: 'system', label: t('settings.theme.system') },
                        ]}
                      />
                    </div>
                  </SettingRow>
                </SettingSection>

                {/* Notification Settings */}
                <SettingSection title={`🔔 ${t('settings.notifications')}`}>
                  <SettingRow 
                    label={t('settings.notifications.enabled')}
                    description="Receive notifications for upcoming events and deadlines"
                  >
                    <Toggle
                      checked={settings.notifications.enabled}
                      onChange={(checked) => updateSettings('notifications', (prev: any) => ({ ...prev, enabled: checked }))}
                    />
                  </SettingRow>
                  <SettingRow 
                    label={t('settings.notifications.sound')}
                    description="Play sounds with notifications"
                  >
                    <Toggle
                      checked={settings.notifications.sound}
                      onChange={(checked) => updateSettings('notifications', (prev: any) => ({ ...prev, sound: checked }))}
                      disabled={!settings.notifications.enabled}
                    />
                  </SettingRow>
                </SettingSection>

                {/* Calendar Settings */}
                <SettingSection title={`📅 ${t('settings.calendar')}`}>
                  <SettingRow label={t('settings.calendar.workingHours')}>
                    <div className="flex items-center space-x-2">
                      <select
                        value={settings.calendar.workingHours.start}
                        onChange={(e) => updateSettings('calendar', (prev: any) => ({
                          ...prev,
                          workingHours: { ...prev.workingHours, start: parseInt(e.target.value) }
                        }))}
                        className="form-input w-20"
                      >
                        {Array.from({ length: 24 }, (_, i) => (
                          <option key={i} value={i}>{formatHour(i)}</option>
                        ))}
                      </select>
                      <span className="text-gray-500">-</span>
                      <select
                        value={settings.calendar.workingHours.end}
                        onChange={(e) => updateSettings('calendar', (prev: any) => ({
                          ...prev,
                          workingHours: { ...prev.workingHours, end: parseInt(e.target.value) }
                        }))}
                        className="form-input w-20"
                      >
                        {Array.from({ length: 24 }, (_, i) => (
                          <option key={i} value={i}>{formatHour(i)}</option>
                        ))}
                      </select>
                    </div>
                  </SettingRow>
                  <SettingRow label={t('settings.calendar.startWeek')}>
                    <Select
                      value={settings.calendar.startWeekOn}
                      onChange={(value) => updateSettings('calendar', (prev: any) => ({ ...prev, startWeekOn: value }))}
                      options={[
                        { value: 'monday', label: t('day.monday') },
                        { value: 'sunday', label: t('day.sunday') },
                      ]}
                    />
                  </SettingRow>
                  <SettingRow label={t('settings.calendar.timeFormat')}>
                    <Select
                      value={settings.calendar.timeFormat}
                      onChange={(value) => updateSettings('calendar', (prev: any) => ({ ...prev, timeFormat: value }))}
                      options={[
                        { value: '12h', label: '12-hour (2:00 PM)' },
                        { value: '24h', label: '24-hour (14:00)' },
                      ]}
                    />
                  </SettingRow>
                  <SettingRow label={t('settings.calendar.defaultView')}>
                    <Select
                      value={settings.calendar.defaultView}
                      onChange={(value) => updateSettings('calendar', (prev: any) => ({ ...prev, defaultView: value }))}
                      options={[
                        { value: 'day', label: t('calendar.day') },
                        { value: 'week', label: t('calendar.week') },
                        { value: 'month', label: t('calendar.month') },
                      ]}
                    />
                  </SettingRow>
                </SettingSection>

                {/* AI Settings */}
                <SettingSection title={`🤖 ${t('settings.ai')}`}>
                  <SettingRow 
                    label={t('settings.ai.enabled')}
                    description="Enable AI-powered features and suggestions"
                  >
                    <Toggle
                      checked={settings.ai.enabled}
                      onChange={(checked) => updateSettings('ai', (prev: any) => ({ ...prev, enabled: checked }))}
                    />
                  </SettingRow>
                  <SettingRow 
                    label={t('settings.ai.voiceInput')}
                    description="Use voice commands to interact with AI"
                  >
                    <Toggle
                      checked={settings.ai.voiceInput}
                      onChange={(checked) => updateSettings('ai', (prev: any) => ({ ...prev, voiceInput: checked }))}
                      disabled={!settings.ai.enabled}
                    />
                  </SettingRow>
                  <SettingRow 
                    label={t('settings.ai.suggestions')}
                    description="Receive smart calendar optimization suggestions"
                  >
                    <Toggle
                      checked={settings.ai.suggestions}
                      onChange={(checked) => updateSettings('ai', (prev: any) => ({ ...prev, suggestions: checked }))}
                      disabled={!settings.ai.enabled}
                    />
                  </SettingRow>
                </SettingSection>
              </div>

              {/* Footer */}
              <div className="border-t border-gray-200 p-4 bg-gray-50">
                <div className="flex items-center justify-between">
                  <button
                    onClick={resetSettings}
                    className="btn-ghost text-gray-600 flex items-center space-x-2"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>{t('settings.reset')}</span>
                  </button>
                  
                  <div className="flex items-center space-x-3">
                    {hasChanges && (
                      <span className="text-sm text-amber-600">Unsaved changes</span>
                    )}
                    <button
                      onClick={saveSettings}
                      disabled={!hasChanges || saveStatus === 'saving'}
                      className="btn-primary flex items-center space-x-2 disabled:opacity-50"
                    >
                      {saveStatus === 'saving' && (
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                      )}
                      {saveStatus === 'saved' && <Check className="h-4 w-4" />}
                      {saveStatus === 'idle' && <Save className="h-4 w-4" />}
                      <span>
                        {saveStatus === 'saving' && 'Saving...'}
                        {saveStatus === 'saved' && 'Saved!'}
                        {saveStatus === 'idle' && t('settings.save')}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default SettingsPanel;