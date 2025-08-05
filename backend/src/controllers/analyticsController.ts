import { Request, Response } from 'express';
import { AnalyticsService } from '@/services/analyticsService';
import { asyncHandler } from '@/middleware/errorHandler';

/**
 * Analytics controller class
 */
export class AnalyticsController {
  /**
   * Get habit analytics
   */
  static getHabitAnalytics = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const period = (req.query.period as 'week' | 'month' | 'quarter' | 'year') || 'month';
    const analytics = await AnalyticsService.getHabitAnalytics(req.user.id, period);

    res.json({
      success: true,
      message: 'Habit analytics retrieved successfully',
      data: analytics
    });
  });

  /**
   * Get productivity metrics
   */
  static getProductivityMetrics = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const period = (req.query.period as 'week' | 'month' | 'quarter' | 'year') || 'month';
    const metrics = await AnalyticsService.getProductivityMetrics(req.user.id, period);

    res.json({
      success: true,
      message: 'Productivity metrics retrieved successfully',
      data: metrics
    });
  });

  /**
   * Get time analysis
   */
  static getTimeAnalysis = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const period = (req.query.period as 'week' | 'month' | 'quarter' | 'year') || 'month';
    const analysis = await AnalyticsService.getTimeAnalysis(req.user.id, period);

    res.json({
      success: true,
      message: 'Time analysis retrieved successfully',
      data: analysis
    });
  });

  /**
   * Get comprehensive dashboard data
   */
  static getDashboardData = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const dashboardData = await AnalyticsService.getDashboardData(req.user.id);

    res.json({
      success: true,
      message: 'Dashboard data retrieved successfully',
      data: dashboardData
    });
  });

  /**
   * Get analytics summary for quick overview
   */
  static getAnalyticsSummary = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const period = (req.query.period as 'week' | 'month' | 'quarter' | 'year') || 'week';
    
    const [habits, productivity] = await Promise.all([
      AnalyticsService.getHabitAnalytics(req.user.id, period),
      AnalyticsService.getProductivityMetrics(req.user.id, period)
    ]);

    const summary = {
      period,
      habits: {
        totalHabits: habits.totalHabits,
        completedHabits: habits.completedHabits,
        completionRate: habits.completionRate,
        averageQuality: habits.averageQuality
      },
      productivity: {
        eventsScheduled: productivity.eventsScheduled,
        eventsCompleted: productivity.eventsCompleted,
        completionRate: productivity.completionRate,
        productivityScore: productivity.productivityScore,
        timeUtilization: productivity.timeUtilization
      },
      insights: [
        {
          type: 'completion_rate',
          message: productivity.completionRate >= 80 
            ? 'Excellent task completion rate!' 
            : productivity.completionRate >= 60 
              ? 'Good task completion rate, room for improvement'
              : 'Consider reviewing your task planning and prioritization',
          value: productivity.completionRate,
          trend: 'stable' // This could be calculated by comparing with previous periods
        },
        {
          type: 'time_utilization',
          message: productivity.timeUtilization >= 70 
            ? 'High time utilization - great schedule management!' 
            : productivity.timeUtilization >= 50 
              ? 'Moderate time utilization'
              : 'Consider optimizing your schedule for better time usage',
          value: productivity.timeUtilization,
          trend: 'stable'
        },
        {
          type: 'habit_quality',
          message: habits.averageQuality >= 4 
            ? 'High quality habit execution!' 
            : habits.averageQuality >= 3 
              ? 'Good habit quality'
              : 'Focus on improving habit execution quality',
          value: habits.averageQuality,
          trend: 'stable'
        }
      ]
    };

    res.json({
      success: true,
      message: 'Analytics summary retrieved successfully',
      data: summary
    });
  });

  /**
   * Export analytics data
   */
  static exportAnalytics = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const period = (req.query.period as 'week' | 'month' | 'quarter' | 'year') || 'month';
    const format = (req.query.format as 'json' | 'csv') || 'json';

    const [habits, productivity, timeAnalysis] = await Promise.all([
      AnalyticsService.getHabitAnalytics(req.user.id, period),
      AnalyticsService.getProductivityMetrics(req.user.id, period),
      AnalyticsService.getTimeAnalysis(req.user.id, period)
    ]);

    const exportData = {
      exportedAt: new Date().toISOString(),
      period,
      userId: req.user.id,
      habits,
      productivity,
      timeAnalysis
    };

    if (format === 'csv') {
      // For CSV export, we'll flatten the data structure
      const csvData = [
        'Metric,Value,Period',
        `Total Events,${productivity.eventsScheduled},${period}`,
        `Completed Events,${productivity.eventsCompleted},${period}`,
        `Event Completion Rate,${productivity.completionRate}%,${period}`,
        `Total Habits,${habits.totalHabits},${period}`,
        `Completed Habits,${habits.completedHabits},${period}`,
        `Habit Completion Rate,${habits.completionRate}%,${period}`,
        `Average Habit Quality,${habits.averageQuality},${period}`,
        `Productivity Score,${productivity.productivityScore},${period}`,
        `Time Utilization,${productivity.timeUtilization}%,${period}`,
        `Total Scheduled Time,${timeAnalysis.totalScheduledTime} minutes,${period}`,
        `Total Actual Time,${timeAnalysis.totalActualTime} minutes,${period}`,
        `Time Variance,${timeAnalysis.timeVariance}%,${period}`
      ].join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="analytics-${period}-${new Date().toISOString().split('T')[0]}.csv"`);
      res.send(csvData);
    } else {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="analytics-${period}-${new Date().toISOString().split('T')[0]}.json"`);
      res.json(exportData);
    }
  });
}