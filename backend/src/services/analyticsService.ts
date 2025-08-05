import { prisma } from '@/utils/database';
import { AppError } from '@/middleware/errorHandler';
import { logger } from '@/utils/logger';
import { getDateRange, calculateCompletionRate, formatDuration } from '@/utils/helpers';

export interface HabitAnalytics {
  totalHabits: number;
  completedHabits: number;
  completionRate: number;
  averageQuality: number;
  totalTimeSpent: number; // in minutes
  timeByCategory: Array<{
    categoryId: string;
    categoryName: string;
    timeSpent: number;
    eventCount: number;
  }>;
  habitTrends: Array<{
    date: string;
    completed: number;
    total: number;
    completionRate: number;
  }>;
}

export interface ProductivityMetrics {
  eventsCompleted: number;
  eventsScheduled: number;
  completionRate: number;
  timeUtilization: number;
  productivityScore: number;
  priorityDistribution: {
    LOW: number;
    MEDIUM: number;
    HIGH: number;
    URGENT: number;
  };
  categoryPerformance: Array<{
    categoryId: string;
    categoryName: string;
    eventsScheduled: number;
    eventsCompleted: number;
    completionRate: number;
  }>;
  dailyPatterns: Array<{
    hour: number;
    eventCount: number;
    completionRate: number;
  }>;
  weeklyPatterns: Array<{
    dayOfWeek: number;
    dayName: string;
    eventCount: number;
    completionRate: number;
  }>;
}

export interface TimeAnalysis {
  totalScheduledTime: number; // in minutes
  totalActualTime: number; // in minutes
  timeVariance: number; // percentage difference
  overruns: number; // events that took longer than expected
  underruns: number; // events that took less time than expected
  averageEventDuration: number;
  longestEvent: {
    title: string;
    duration: number;
  } | null;
  shortestEvent: {
    title: string;
    duration: number;
  } | null;
  timeByPriority: {
    LOW: number;
    MEDIUM: number;
    HIGH: number;
    URGENT: number;
  };
}

/**
 * Analytics service for habit tracking and productivity insights
 */
export class AnalyticsService {
  /**
   * Get comprehensive habit analytics
   */
  static async getHabitAnalytics(
    userId: string,
    period: 'week' | 'month' | 'quarter' | 'year' = 'month'
  ): Promise<HabitAnalytics> {
    const { startDate, endDate } = getDateRange(period);

    try {
      const habits = await prisma.habit.findMany({
        where: {
          userId,
          createdAt: {
            gte: startDate,
            lte: endDate
          }
        },
        include: {
          event: {
            include: {
              category: true
            }
          }
        }
      });

      const totalHabits = habits.length;
      const completedHabits = habits.filter(h => h.completedAt).length;
      const completionRate = calculateCompletionRate(completedHabits, totalHabits);

      // Calculate average quality (only for completed habits with quality ratings)
      const habitsWithQuality = habits.filter(h => h.quality !== null);
      const averageQuality = habitsWithQuality.length > 0
        ? habitsWithQuality.reduce((sum, h) => sum + (h.quality || 0), 0) / habitsWithQuality.length
        : 0;

      // Calculate total time spent
      const totalTimeSpent = habits
        .filter(h => h.actualDuration)
        .reduce((sum, h) => sum + (h.actualDuration || 0), 0);

      // Time by category
      const categoryTimeMap = new Map<string, { name: string; time: number; count: number }>();
      habits.forEach(habit => {
        if (habit.actualDuration && habit.event.category) {
          const categoryId = habit.event.category.id;
          const categoryName = habit.event.category.name;
          const existing = categoryTimeMap.get(categoryId) || { name: categoryName, time: 0, count: 0 };
          existing.time += habit.actualDuration;
          existing.count += 1;
          categoryTimeMap.set(categoryId, existing);
        }
      });

      const timeByCategory = Array.from(categoryTimeMap.entries()).map(([categoryId, data]) => ({
        categoryId,
        categoryName: data.name,
        timeSpent: data.time,
        eventCount: data.count
      }));

      // Habit trends (daily completion rates over the period)
      const habitTrends = await this.calculateHabitTrends(userId, startDate, endDate);

      return {
        totalHabits,
        completedHabits,
        completionRate,
        averageQuality,
        totalTimeSpent,
        timeByCategory,
        habitTrends
      };
    } catch (error) {
      logger.error('Habit analytics error:', error);
      throw new AppError('Failed to retrieve habit analytics', 500);
    }
  }

  /**
   * Get productivity metrics
   */
  static async getProductivityMetrics(
    userId: string,
    period: 'week' | 'month' | 'quarter' | 'year' = 'month'
  ): Promise<ProductivityMetrics> {
    const { startDate, endDate } = getDateRange(period);

    try {
      const events = await prisma.event.findMany({
        where: {
          userId,
          startTime: {
            gte: startDate,
            lte: endDate
          }
        },
        include: {
          category: true
        }
      });

      const eventsScheduled = events.length;
      const eventsCompleted = events.filter(e => e.status === 'COMPLETED').length;
      const completionRate = calculateCompletionRate(eventsCompleted, eventsScheduled);

      // Calculate time utilization (time spent on events vs available time)
      const totalScheduledMinutes = events.reduce((sum, event) => {
        const duration = new Date(event.endTime).getTime() - new Date(event.startTime).getTime();
        return sum + (duration / (1000 * 60));
      }, 0);

      const periodDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
      const availableMinutes = periodDays * 16 * 60; // Assuming 16 productive hours per day
      const timeUtilization = Math.min(100, (totalScheduledMinutes / availableMinutes) * 100);

      // Calculate productivity score (weighted combination of metrics)
      const productivityScore = Math.round(
        (completionRate * 0.4) + (timeUtilization * 0.3) + (eventsScheduled > 0 ? 30 : 0)
      );

      // Priority distribution
      const priorityDistribution = {
        LOW: events.filter(e => e.priority === 'LOW').length,
        MEDIUM: events.filter(e => e.priority === 'MEDIUM').length,
        HIGH: events.filter(e => e.priority === 'HIGH').length,
        URGENT: events.filter(e => e.priority === 'URGENT').length
      };

      // Category performance
      const categoryPerformanceMap = new Map<string, { name: string; scheduled: number; completed: number }>();
      events.forEach(event => {
        const categoryId = event.categoryId || 'uncategorized';
        const categoryName = event.category?.name || 'Uncategorized';
        const existing = categoryPerformanceMap.get(categoryId) || { name: categoryName, scheduled: 0, completed: 0 };
        existing.scheduled += 1;
        if (event.status === 'COMPLETED') {
          existing.completed += 1;
        }
        categoryPerformanceMap.set(categoryId, existing);
      });

      const categoryPerformance = Array.from(categoryPerformanceMap.entries()).map(([categoryId, data]) => ({
        categoryId,
        categoryName: data.name,
        eventsScheduled: data.scheduled,
        eventsCompleted: data.completed,
        completionRate: calculateCompletionRate(data.completed, data.scheduled)
      }));

      // Daily patterns (by hour)
      const dailyPatterns = this.calculateDailyPatterns(events);

      // Weekly patterns (by day of week)
      const weeklyPatterns = this.calculateWeeklyPatterns(events);

      return {
        eventsCompleted,
        eventsScheduled,
        completionRate,
        timeUtilization,
        productivityScore,
        priorityDistribution,
        categoryPerformance,
        dailyPatterns,
        weeklyPatterns
      };
    } catch (error) {
      logger.error('Productivity metrics error:', error);
      throw new AppError('Failed to retrieve productivity metrics', 500);
    }
  }

  /**
   * Get time analysis
   */
  static async getTimeAnalysis(
    userId: string,
    period: 'week' | 'month' | 'quarter' | 'year' = 'month'
  ): Promise<TimeAnalysis> {
    const { startDate, endDate } = getDateRange(period);

    try {
      const events = await prisma.event.findMany({
        where: {
          userId,
          startTime: {
            gte: startDate,
            lte: endDate
          }
        }
      });

      const habits = await prisma.habit.findMany({
        where: {
          userId,
          createdAt: {
            gte: startDate,
            lte: endDate
          }
        },
        include: {
          event: true
        }
      });

      // Calculate scheduled vs actual time
      let totalScheduledTime = 0;
      let totalActualTime = 0;
      let overruns = 0;
      let underruns = 0;

      const eventDurations: number[] = [];
      let longestEvent: { title: string; duration: number } | null = null;
      let shortestEvent: { title: string; duration: number } | null = null;

      events.forEach(event => {
        const scheduledDuration = new Date(event.endTime).getTime() - new Date(event.startTime).getTime();
        const scheduledMinutes = scheduledDuration / (1000 * 60);
        
        totalScheduledTime += scheduledMinutes;
        eventDurations.push(scheduledMinutes);

        // Track longest and shortest events
        if (!longestEvent || scheduledMinutes > longestEvent.duration) {
          longestEvent = { title: event.title, duration: scheduledMinutes };
        }
        if (!shortestEvent || scheduledMinutes < shortestEvent.duration) {
          shortestEvent = { title: event.title, duration: scheduledMinutes };
        }

        // Check for time variance using habit data
        const habit = habits.find(h => h.eventId === event.id);
        if (habit && habit.actualDuration) {
          totalActualTime += habit.actualDuration;
          
          if (habit.actualDuration > scheduledMinutes) {
            overruns++;
          } else if (habit.actualDuration < scheduledMinutes) {
            underruns++;
          }
        }
      });

      const timeVariance = totalScheduledTime > 0 
        ? ((totalActualTime - totalScheduledTime) / totalScheduledTime) * 100 
        : 0;

      const averageEventDuration = eventDurations.length > 0 
        ? eventDurations.reduce((sum, duration) => sum + duration, 0) / eventDurations.length 
        : 0;

      // Time by priority
      const timeByPriority = {
        LOW: 0,
        MEDIUM: 0,
        HIGH: 0,
        URGENT: 0
      };

      events.forEach(event => {
        const duration = new Date(event.endTime).getTime() - new Date(event.startTime).getTime();
        const minutes = duration / (1000 * 60);
        timeByPriority[event.priority] += minutes;
      });

      return {
        totalScheduledTime,
        totalActualTime,
        timeVariance,
        overruns,
        underruns,
        averageEventDuration,
        longestEvent,
        shortestEvent,
        timeByPriority
      };
    } catch (error) {
      logger.error('Time analysis error:', error);
      throw new AppError('Failed to retrieve time analysis', 500);
    }
  }

  /**
   * Get comprehensive dashboard data
   */
  static async getDashboardData(userId: string): Promise<{
    habits: HabitAnalytics;
    productivity: ProductivityMetrics;
    timeAnalysis: TimeAnalysis;
    summary: {
      totalEvents: number;
      completedEvents: number;
      totalHabits: number;
      completedHabits: number;
      productivityScore: number;
      timeUtilization: number;
    };
  }> {
    try {
      const [habits, productivity, timeAnalysis] = await Promise.all([
        this.getHabitAnalytics(userId, 'month'),
        this.getProductivityMetrics(userId, 'month'),
        this.getTimeAnalysis(userId, 'month')
      ]);

      const summary = {
        totalEvents: productivity.eventsScheduled,
        completedEvents: productivity.eventsCompleted,
        totalHabits: habits.totalHabits,
        completedHabits: habits.completedHabits,
        productivityScore: productivity.productivityScore,
        timeUtilization: productivity.timeUtilization
      };

      return {
        habits,
        productivity,
        timeAnalysis,
        summary
      };
    } catch (error) {
      logger.error('Dashboard data error:', error);
      throw new AppError('Failed to retrieve dashboard data', 500);
    }
  }

  /**
   * Calculate daily habit trends
   */
  private static async calculateHabitTrends(
    userId: string,
    startDate: Date,
    endDate: Date
  ): Promise<Array<{ date: string; completed: number; total: number; completionRate: number }>> {
    const trends: Array<{ date: string; completed: number; total: number; completionRate: number }> = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      const dayStart = new Date(currentDate);
      const dayEnd = new Date(currentDate);
      dayEnd.setHours(23, 59, 59, 999);

      const dayHabits = await prisma.habit.findMany({
        where: {
          userId,
          createdAt: {
            gte: dayStart,
            lte: dayEnd
          }
        }
      });

      const total = dayHabits.length;
      const completed = dayHabits.filter(h => h.completedAt).length;
      const completionRate = calculateCompletionRate(completed, total);

      trends.push({
        date: currentDate.toISOString().split('T')[0],
        completed,
        total,
        completionRate
      });

      currentDate.setDate(currentDate.getDate() + 1);
    }

    return trends;
  }

  /**
   * Calculate daily patterns (by hour)
   */
  private static calculateDailyPatterns(events: any[]): Array<{
    hour: number;
    eventCount: number;
    completionRate: number;
  }> {
    const hourlyData = new Map<number, { total: number; completed: number }>();

    events.forEach(event => {
      const hour = new Date(event.startTime).getHours();
      const existing = hourlyData.get(hour) || { total: 0, completed: 0 };
      existing.total += 1;
      if (event.status === 'COMPLETED') {
        existing.completed += 1;
      }
      hourlyData.set(hour, existing);
    });

    const patterns: Array<{ hour: number; eventCount: number; completionRate: number }> = [];
    for (let hour = 0; hour < 24; hour++) {
      const data = hourlyData.get(hour) || { total: 0, completed: 0 };
      patterns.push({
        hour,
        eventCount: data.total,
        completionRate: calculateCompletionRate(data.completed, data.total)
      });
    }

    return patterns;
  }

  /**
   * Calculate weekly patterns (by day of week)
   */
  private static calculateWeeklyPatterns(events: any[]): Array<{
    dayOfWeek: number;
    dayName: string;
    eventCount: number;
    completionRate: number;
  }> {
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const weeklyData = new Map<number, { total: number; completed: number }>();

    events.forEach(event => {
      const dayOfWeek = new Date(event.startTime).getDay();
      const existing = weeklyData.get(dayOfWeek) || { total: 0, completed: 0 };
      existing.total += 1;
      if (event.status === 'COMPLETED') {
        existing.completed += 1;
      }
      weeklyData.set(dayOfWeek, existing);
    });

    const patterns: Array<{ dayOfWeek: number; dayName: string; eventCount: number; completionRate: number }> = [];
    for (let day = 0; day < 7; day++) {
      const data = weeklyData.get(day) || { total: 0, completed: 0 };
      patterns.push({
        dayOfWeek: day,
        dayName: dayNames[day]!,
        eventCount: data.total,
        completionRate: calculateCompletionRate(data.completed, data.total)
      });
    }

    return patterns;
  }
}