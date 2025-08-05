import React, { useState, useEffect } from 'react';
import { Calendar, CheckCircle, TrendingUp, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import { isAfter, isBefore, addDays, startOfWeek, endOfWeek } from 'date-fns';
import type { DashboardStats, Priority, CalendarEvent } from '@/types';

interface StatsWidgetProps {
  className?: string;
}

const StatsWidget: React.FC<StatsWidgetProps> = ({ className = '' }) => {
  const { t } = useLanguage();
  const [stats, setStats] = useState<DashboardStats>({
    totalEvents: 0,
    completedTasks: 0,
    upcomingDeadlines: 0,
    weeklyProductivity: 0,
    priorityBreakdown: {
      p1: 0,
      p2: 0,
      p3: 0,
      p4: 0,
      p5: 0,
    },
  });

  // Calculate real stats from localStorage events
  useEffect(() => {
    const calculateStats = () => {
      try {
        const savedEvents = localStorage.getItem('calendarpilot-events');
        if (!savedEvents) {
          return;
        }

        const events: CalendarEvent[] = JSON.parse(savedEvents).map((event: any) => ({
          ...event,
          start: new Date(event.start),
          end: new Date(event.end),
          createdAt: new Date(event.createdAt),
          updatedAt: new Date(event.updatedAt),
        }));

        const now = new Date();
        const weekStart = startOfWeek(now);
        const weekEnd = endOfWeek(now);
        const nextWeek = addDays(now, 7);

        // Calculate stats
        const totalEvents = events.length;
        
        // Count events by priority
        const priorityBreakdown = events.reduce((acc, event) => {
          acc[event.priority] = (acc[event.priority] || 0) + 1;
          return acc;
        }, {} as Record<Priority, number>);

        // Fill missing priorities with 0
        ['p1', 'p2', 'p3', 'p4', 'p5'].forEach(priority => {
          if (!priorityBreakdown[priority as Priority]) {
            priorityBreakdown[priority as Priority] = 0;
          }
        });

        // Count upcoming deadlines (next 7 days)
        const upcomingDeadlines = events.filter(event => 
          isAfter(event.start, now) && isBefore(event.start, nextWeek)
        ).length;

        // Mock completed tasks and productivity for now
        const completedTasks = Math.floor(totalEvents * 0.7); // 70% completion rate
        const weeklyProductivity = totalEvents > 0 ? Math.min(100, 60 + (totalEvents * 2)) : 0;

        setStats({
          totalEvents,
          completedTasks,
          upcomingDeadlines,
          weeklyProductivity,
          priorityBreakdown: priorityBreakdown as Record<Priority, number>,
        });
      } catch (error) {
        console.error('Error calculating stats:', error);
      }
    };

    calculateStats();

    // Only listen for custom events when events are updated in the same tab
    const handleEventsUpdate = () => {
      setTimeout(calculateStats, 100);
    };
    window.addEventListener('events-updated', handleEventsUpdate);

    return () => {
      window.removeEventListener('events-updated', handleEventsUpdate);
    };
  }, []);
  
  const priorityColors = {
    p1: { bg: 'bg-priority-p1-500', text: 'text-priority-p1-600', light: 'bg-priority-p1-100' },
    p2: { bg: 'bg-priority-p2-500', text: 'text-priority-p2-600', light: 'bg-priority-p2-100' },
    p3: { bg: 'bg-priority-p3-500', text: 'text-priority-p3-600', light: 'bg-priority-p3-100' },
    p4: { bg: 'bg-priority-p4-500', text: 'text-priority-p4-600', light: 'bg-priority-p4-100' },
    p5: { bg: 'bg-priority-p5-500', text: 'text-priority-p5-600', light: 'bg-priority-p5-100' },
  };

  const priorityLabels = {
    p1: t('priority.p1'),
    p2: t('priority.p2'),
    p3: t('priority.p3'),
    p4: t('priority.p4'),
    p5: t('priority.p5'),
  };

  const getProductivityColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getProductivityBg = (score: number) => {
    if (score >= 80) return 'bg-green-100';
    if (score >= 60) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <h3 className="text-sm font-medium text-text-secondary">{t('dashboard.overview')}</h3>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        {/* Total Events */}
        <motion.div
          whileHover={{ scale: 1.02 }}
          className="card p-3 hover:shadow-medium transition-shadow cursor-pointer"
        >
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
              <Calendar className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm text-text-secondary">{t('dashboard.totalEvents')}</p>
              <p className="text-lg font-semibold text-text-primary">{stats.totalEvents}</p>
            </div>
          </div>
        </motion.div>

        {/* Completed Tasks */}
        <motion.div
          whileHover={{ scale: 1.02 }}
          className="card p-3 hover:shadow-medium transition-shadow cursor-pointer"
        >
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-green-100 text-green-600 rounded-lg">
              <CheckCircle className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm text-text-secondary">{t('dashboard.completed')}</p>
              <p className="text-lg font-semibold text-text-primary">{stats.completedTasks}</p>
            </div>
          </div>
        </motion.div>

        {/* Upcoming Deadlines */}
        <motion.div
          whileHover={{ scale: 1.02 }}
          className="card p-3 hover:shadow-medium transition-shadow cursor-pointer"
        >
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-orange-100 text-orange-600 rounded-lg">
              <AlertCircle className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm text-text-secondary">{t('dashboard.deadlines')}</p>
              <p className="text-lg font-semibold text-text-primary">{stats.upcomingDeadlines}</p>
            </div>
          </div>
        </motion.div>

        {/* Weekly Productivity */}
        <motion.div
          whileHover={{ scale: 1.02 }}
          className="card p-3 hover:shadow-medium transition-shadow cursor-pointer"
        >
          <div className="flex items-center space-x-3">
            <div className={`p-2 rounded-lg ${getProductivityBg(stats.weeklyProductivity)} ${getProductivityColor(stats.weeklyProductivity)}`}>
              <TrendingUp className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm text-text-secondary">{t('dashboard.productivity')}</p>
              <p className={`text-lg font-semibold ${getProductivityColor(stats.weeklyProductivity)}`}>
                {stats.weeklyProductivity}%
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Priority Breakdown */}
      <div className="card p-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="font-medium text-text-primary">{t('dashboard.priorityBreakdown')}</h4>
          <span className="text-xs text-text-secondary">{t('dashboard.thisWeek')}</span>
        </div>

        <div className="space-y-3">
          {(Object.entries(stats.priorityBreakdown) as [Priority, number][]).map(([priority, count]) => {
            const total = Object.values(stats.priorityBreakdown).reduce((sum, val) => sum + val, 0);
            const percentage = total > 0 ? (count / total) * 100 : 0;
            const colors = priorityColors[priority];

            return (
              <div key={priority} className="flex items-center space-x-3">
                <div className="flex items-center space-x-2 flex-1">
                  <div className={`w-3 h-3 rounded-full ${colors.bg}`} />
                  <span className="text-sm text-text-primary font-medium">
                    {priorityLabels[priority]}
                  </span>
                </div>
                
                <div className="flex items-center space-x-2 flex-1">
                  <div className="flex-1 bg-gray-200 rounded-full h-2">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{ duration: 0.8, delay: 0.2 }}
                      className={`h-2 rounded-full ${colors.bg}`}
                    />
                  </div>
                  <span className="text-sm font-medium text-text-primary w-6 text-right">
                    {count}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Total Events Summary */}
        <div className="mt-4 pt-3 border-t border-border-light">
          <div className="flex items-center justify-between text-sm">
            <span className="text-text-secondary">{t('dashboard.totalEvents')}</span>
            <span className="font-semibold text-text-primary">
              {Object.values(stats.priorityBreakdown).reduce((sum, val) => sum + val, 0)}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Insights */}
      <div className="card p-4">
        <h4 className="font-medium text-text-primary mb-3">{t('dashboard.insights')}</h4>
        <div className="space-y-2">
          <div className="flex items-start space-x-2">
            <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0" />
            <p className="text-sm text-text-secondary">
              {t('dashboard.criticalTasks').replace('{count}', stats.priorityBreakdown.p1.toString())}
            </p>
          </div>
          <div className="flex items-start space-x-2">
            <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0" />
            <p className="text-sm text-text-secondary">
              {t('dashboard.productivityUp').replace('{percent}', Math.abs(stats.weeklyProductivity - 80).toString())}
            </p>
          </div>
          <div className="flex items-start space-x-2">
            <div className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0" />
            <p className="text-sm text-text-secondary">
              {t('dashboard.deadlinesApproaching').replace('{count}', stats.upcomingDeadlines.toString())}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatsWidget;