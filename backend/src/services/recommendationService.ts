import { prisma } from '@/utils/database';
import { logger } from '@/utils/logger';
import { AppError } from '@/middleware/errorHandler';
import { StatisticalAnalysisService } from './statisticalAnalysisService';
import { MachineLearningService } from './machineLearningService';

/**
 * Intelligent Recommendation Service for Personalized Productivity Suggestions
 * 
 * This service generates actionable recommendations based on:
 * - Historical productivity patterns
 * - Machine learning predictions
 * - Statistical analysis insights
 * - User behavior patterns
 * - Contextual factors
 */

export interface RecommendationContext {
  userId: string;
  currentTime?: Date;
  upcomingEvents?: Array<{
    id: string;
    title: string;
    startTime: Date;
    endTime: Date;
    priority: string;
  }>;
  recentHabits?: Array<{
    quality: number;
    energyLevel: number;
    focusLevel: number;
    completedAt: Date;
  }>;
  userPreferences?: Record<string, any>;
  environmentalFactors?: {
    dayOfWeek: number;
    hourOfDay: number;
    isWeekend: boolean;
    seasonalPeriod: string;
  };
}

export interface PersonalizedRecommendation {
  id: string;
  type: 'schedule_optimization' | 'task_timing' | 'break_suggestion' | 'habit_formation' | 'energy_management' | 'focus_enhancement';
  title: string;
  description: string;
  reasoning: string;
  actionData: {
    action: string;
    parameters: Record<string, any>;
    expectedOutcome: string;
    timeframe: string;
  };
  confidence: number;
  priority: 'high' | 'medium' | 'low';
  estimatedBenefit: {
    metric: string;
    improvement: number;
    unit: string;
  };
  conditions: {
    triggers: string[];
    constraints: string[];
    prerequisites: string[];
  };
  alternativeOptions?: Array<{
    title: string;
    description: string;
    confidence: number;
  }>;
  expiresAt: Date;
  createdAt: Date;
}

/**
 * Main Recommendation Service
 */
export class RecommendationService {
  
  /**
   * Generate comprehensive personalized recommendations
   */
  static async generatePersonalizedRecommendations(context: RecommendationContext): Promise<PersonalizedRecommendation[]> {
    try {
      const recommendations: PersonalizedRecommendation[] = [];

      // Get user data and patterns
      const [habits, events, patterns, insights] = await Promise.all([
        this.getUserHabits(context.userId),
        this.getUserEvents(context.userId),
        this.getProductivityPatterns(context.userId),
        StatisticalAnalysisService.generateStatisticalInsights(context.userId)
      ]);

      // Generate different types of recommendations
      const scheduleRecommendations = await this.generateScheduleOptimizationRecommendations(context, habits, events, patterns);
      const timingRecommendations = await this.generateTaskTimingRecommendations(context, habits, patterns);
      const energyRecommendations = await this.generateEnergyManagementRecommendations(context, habits, insights);
      const breakRecommendations = await this.generateBreakSuggestions(context, habits, events);
      const habitRecommendations = await this.generateHabitFormationRecommendations(context, habits, insights);
      const focusRecommendations = await this.generateFocusEnhancementRecommendations(context, habits, insights);

      recommendations.push(
        ...scheduleRecommendations,
        ...timingRecommendations,
        ...energyRecommendations,
        ...breakRecommendations,
        ...habitRecommendations,
        ...focusRecommendations
      );

      // Sort by priority and confidence
      const sortedRecommendations = recommendations
        .sort((a, b) => {
          const priorityWeight = { high: 3, medium: 2, low: 1 };
          const aScore = priorityWeight[a.priority] * a.confidence;
          const bScore = priorityWeight[b.priority] * b.confidence;
          return bScore - aScore;
        })
        .slice(0, 10); // Limit to top 10 recommendations

      // Save recommendations to database
      await this.saveRecommendations(context.userId, sortedRecommendations);

      logger.info(`Generated ${sortedRecommendations.length} recommendations for user ${context.userId}`);
      return sortedRecommendations;

    } catch (error) {
      logger.error('Failed to generate personalized recommendations:', error);
      throw error instanceof AppError ? error : new AppError('Failed to generate recommendations', 500);
    }
  }

  /**
   * Generate schedule optimization recommendations
   */
  private static async generateScheduleOptimizationRecommendations(
    context: RecommendationContext,
    habits: any[],
    events: any[],
    patterns: any[]
  ): Promise<PersonalizedRecommendation[]> {
    const recommendations: PersonalizedRecommendation[] = [];

    // Analyze schedule density and gaps
    const scheduleAnalysis = this.analyzeScheduleDensity(events);
    
    if (scheduleAnalysis.overloadedDays > 0) {
      recommendations.push({
        id: this.generateId(),
        type: 'schedule_optimization',
        title: 'Redistribute Overloaded Schedule',
        description: `You have ${scheduleAnalysis.overloadedDays} days with excessive workload. Consider redistributing tasks for better work-life balance.`,
        reasoning: 'Analysis shows schedule density exceeding optimal levels on certain days, which may lead to burnout and reduced productivity.',
        actionData: {
          action: 'redistribute_tasks',
          parameters: {
            overloadedDays: scheduleAnalysis.overloadedDays,
            suggestedRedistribution: scheduleAnalysis.redistributionSuggestions
          },
          expectedOutcome: 'Improved productivity and reduced stress',
          timeframe: 'Next 2 weeks'
        },
        confidence: 0.8,
        priority: 'high',
        estimatedBenefit: {
          metric: 'productivity_score',
          improvement: 15,
          unit: 'percentage'
        },
        conditions: {
          triggers: ['high_schedule_density', 'low_completion_rates'],
          constraints: ['must_maintain_deadlines'],
          prerequisites: ['flexible_task_scheduling']
        },
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 1 week
        createdAt: new Date()
      });
    }

    // Identify optimal time blocks for deep work
    if (patterns.length > 0) {
      const deepWorkPattern = patterns.find(p => p.patternType === 'daily' && p.confidence > 0.7);
      if (deepWorkPattern) {
        const optimalHours = (deepWorkPattern.data as any).peakHours || [];
        
        recommendations.push({
          id: this.generateId(),
          type: 'schedule_optimization',
          title: 'Schedule Deep Work During Peak Hours',
          description: `Block ${optimalHours.join(', ')} for your most challenging tasks based on your productivity patterns.`,
          reasoning: 'Historical data shows significantly higher focus and completion rates during these hours.',
          actionData: {
            action: 'create_deep_work_blocks',
            parameters: {
              optimalHours,
              blockDuration: 90,
              bufferTime: 15
            },
            expectedOutcome: 'Increased task completion quality and reduced time to completion',
            timeframe: 'Immediate implementation'
          },
          confidence: deepWorkPattern.confidence,
          priority: 'high',
          estimatedBenefit: {
            metric: 'task_quality',
            improvement: 25,
            unit: 'percentage'
          },
          conditions: {
            triggers: ['upcoming_high_priority_tasks'],
            constraints: ['existing_commitments'],
            prerequisites: ['calendar_availability']
          },
          expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 2 weeks
          createdAt: new Date()
        });
      }
    }

    return recommendations;
  }

  /**
   * Generate task timing recommendations
   */
  private static async generateTaskTimingRecommendations(
    context: RecommendationContext,
    habits: any[],
    patterns: any[]
  ): Promise<PersonalizedRecommendation[]> {
    const recommendations: PersonalizedRecommendation[] = [];

    // Use ML model to predict optimal timing
    const timeEstimationModel = await MachineLearningService.getModel(context.userId, 'time_estimation');
    const completionModel = await MachineLearningService.getModel(context.userId, 'completion_probability');

    if (timeEstimationModel && completionModel && context.upcomingEvents) {
      for (const event of context.upcomingEvents.slice(0, 3)) { // Analyze top 3 upcoming events
        const eventHour = new Date(event.startTime).getHours();
        const eventDay = new Date(event.startTime).getDay();
        const priorityValue = { 'LOW': 1, 'MEDIUM': 2, 'HIGH': 3, 'URGENT': 4 }[event.priority] || 2;

        // Predict completion probability at current scheduled time
        const currentFeatures = [
          (new Date(event.endTime).getTime() - new Date(event.startTime).getTime()) / (1000 * 60), // duration
          eventHour,
          eventDay,
          priorityValue,
          eventDay === 0 || eventDay === 6 ? 1 : 0, // is_weekend
          3, // default energy
          3, // default focus
          0  // is_all_day
        ];

        const currentPrediction = completionModel.predict(currentFeatures);

        // Test alternative time slots
        const alternativeSlots = this.generateAlternativeTimeSlots(event.startTime, event.endTime);
        let bestAlternative = null;
        let bestProbability = currentPrediction.prediction as number;

        for (const slot of alternativeSlots) {
          const slotHour = slot.hour;
          const slotDay = new Date(event.startTime).getDay(); // Same day
          
          const altFeatures = [
            (new Date(event.endTime).getTime() - new Date(event.startTime).getTime()) / (1000 * 60),
            slotHour,
            slotDay,
            priorityValue,
            slotDay === 0 || slotDay === 6 ? 1 : 0,
            3, 3, 0
          ];

          const altPrediction = completionModel.predict(altFeatures);
          const altProbability = altPrediction.prediction as number;

          if (altProbability > bestProbability + 0.1) { // Significant improvement
            bestAlternative = slot;
            bestProbability = altProbability;
          }
        }

        if (bestAlternative && bestProbability > (currentPrediction.prediction as number) + 0.15) {
          recommendations.push({
            id: this.generateId(),
            type: 'task_timing',
            title: `Reschedule "${event.title}" for Better Success Rate`,
            description: `Moving this task to ${bestAlternative.hour}:00 could increase completion probability by ${((bestProbability - (currentPrediction.prediction as number)) * 100).toFixed(1)}%.`,
            reasoning: 'Machine learning analysis suggests this time slot aligns better with your productivity patterns.',
            actionData: {
              action: 'reschedule_event',
              parameters: {
                eventId: event.id,
                newStartTime: bestAlternative.startTime,
                newEndTime: bestAlternative.endTime,
                probabilityImprovement: bestProbability - (currentPrediction.prediction as number)
              },
              expectedOutcome: 'Higher likelihood of task completion',
              timeframe: 'Before scheduled time'
            },
            confidence: bestProbability,
            priority: event.priority === 'URGENT' || event.priority === 'HIGH' ? 'high' : 'medium',
            estimatedBenefit: {
              metric: 'completion_probability',
              improvement: (bestProbability - (currentPrediction.prediction as number)) * 100,
              unit: 'percentage_points'
            },
            conditions: {
              triggers: ['low_completion_probability'],
              constraints: ['no_conflicts', 'within_working_hours'],
              prerequisites: ['schedule_flexibility']
            },
            alternativeOptions: [
              {
                title: 'Keep current timing but add preparation buffer',
                description: 'Add 15 minutes before the task for mental preparation',
                confidence: 0.6
              }
            ],
            expiresAt: new Date(event.startTime.getTime() - 24 * 60 * 60 * 1000), // 1 day before event
            createdAt: new Date()
          });
        }
      }
    }

    return recommendations;
  }

  /**
   * Generate energy management recommendations
   */
  private static async generateEnergyManagementRecommendations(
    context: RecommendationContext,
    habits: any[],
    insights: any[]
  ): Promise<PersonalizedRecommendation[]> {
    const recommendations: PersonalizedRecommendation[] = [];

    // Analyze energy patterns
    const energyPattern = this.analyzeEnergyPatterns(habits);
    
    if (energyPattern.hasPatterns) {
      // Low energy period recommendations
      if (energyPattern.lowEnergyPeriods.length > 0) {
        const lowPeriod = energyPattern.lowEnergyPeriods[0];
        
        recommendations.push({
          id: this.generateId(),
          type: 'energy_management',
          title: 'Strategic Energy Break Scheduling',
          description: `Schedule 15-minute energizing breaks around ${lowPeriod.time} when your energy typically dips.`,
          reasoning: `Analysis shows consistent energy decline during ${lowPeriod.time} with average energy level of ${lowPeriod.averageEnergy.toFixed(1)}.`,
          actionData: {
            action: 'schedule_energy_breaks',
            parameters: {
              breakTime: lowPeriod.time,
              duration: 15,
              activities: ['light_exercise', 'meditation', 'fresh_air', 'healthy_snack']
            },
            expectedOutcome: 'Maintained energy levels throughout the day',
            timeframe: 'Starting tomorrow'
          },
          confidence: lowPeriod.confidence,
          priority: 'medium',
          estimatedBenefit: {
            metric: 'sustained_energy',
            improvement: 20,
            unit: 'percentage'
          },
          conditions: {
            triggers: ['approaching_low_energy_period'],
            constraints: ['calendar_availability'],
            prerequisites: ['willingness_to_take_breaks']
          },
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 1 month
          createdAt: new Date()
        });
      }

      // High energy period optimization
      if (energyPattern.highEnergyPeriods.length > 0) {
        const highPeriod = energyPattern.highEnergyPeriods[0];
        
        recommendations.push({
          id: this.generateId(),
          type: 'energy_management',
          title: 'Maximize Peak Energy Windows',
          description: `Reserve your most challenging and important tasks for ${highPeriod.time} when your energy peaks.`,
          reasoning: `Data shows consistently high energy levels (avg: ${highPeriod.averageEnergy.toFixed(1)}) during this period.`,
          actionData: {
            action: 'optimize_peak_energy_usage',
            parameters: {
              peakTime: highPeriod.time,
              recommendedTaskTypes: ['complex_problem_solving', 'creative_work', 'important_decisions'],
              avoidTaskTypes: ['routine_admin', 'simple_data_entry']
            },
            expectedOutcome: 'Maximum productivity during peak energy periods',
            timeframe: 'Ongoing scheduling practice'
          },
          confidence: highPeriod.confidence,
          priority: 'high',
          estimatedBenefit: {
            metric: 'task_quality',
            improvement: 30,
            unit: 'percentage'
          },
          conditions: {
            triggers: ['high_priority_tasks_available'],
            constraints: ['energy_period_available'],
            prerequisites: ['task_prioritization']
          },
          expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 2 months
          createdAt: new Date()
        });
      }
    }

    return recommendations;
  }

  /**
   * Generate break suggestions
   */
  private static async generateBreakSuggestions(
    context: RecommendationContext,
    habits: any[],
    events: any[]
  ): Promise<PersonalizedRecommendation[]> {
    const recommendations: PersonalizedRecommendation[] = [];

    // Analyze current break patterns
    const breakAnalysis = this.analyzeBreakPatterns(events, habits);
    
    if (breakAnalysis.needsImprovement) {
      recommendations.push({
        id: this.generateId(),
        type: 'break_suggestion',
        title: 'Implement Strategic Break System',
        description: `Your current break pattern shows ${breakAnalysis.issueDescription}. Implementing structured breaks could improve focus and productivity.`,
        reasoning: 'Research shows that strategic breaks improve cognitive performance and reduce mental fatigue.',
        actionData: {
          action: 'implement_break_system',
          parameters: {
            technique: breakAnalysis.recommendedTechnique,
            frequency: breakAnalysis.recommendedFrequency,
            duration: breakAnalysis.recommendedDuration,
            activities: breakAnalysis.recommendedActivities
          },
          expectedOutcome: 'Improved focus, reduced fatigue, and sustained productivity',
          timeframe: 'Start with next work session'
        },
        confidence: 0.75,
        priority: breakAnalysis.priority,
        estimatedBenefit: {
          metric: 'sustained_focus',
          improvement: 25,
          unit: 'percentage'
        },
        conditions: {
          triggers: ['long_work_sessions', 'declining_focus'],
          constraints: ['schedule_flexibility'],
          prerequisites: ['commitment_to_break_discipline']
        },
        alternativeOptions: [
          {
            title: 'Micro-breaks every 25 minutes',
            description: 'Pomodoro Technique with 5-minute breaks',
            confidence: 0.7
          },
          {
            title: 'Movement-based breaks',
            description: 'Physical activity breaks every hour',
            confidence: 0.65
          }
        ],
        expiresAt: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000), // 3 weeks
        createdAt: new Date()
      });
    }

    return recommendations;
  }

  /**
   * Generate habit formation recommendations
   */
  private static async generateHabitFormationRecommendations(
    context: RecommendationContext,
    habits: any[],
    insights: any[]
  ): Promise<PersonalizedRecommendation[]> {
    const recommendations: PersonalizedRecommendation[] = [];

    // Identify habits that could benefit from modification
    const habitAnalysis = this.analyzeHabitPotential(habits, insights);

    for (const opportunity of habitAnalysis.opportunities.slice(0, 2)) { // Top 2 opportunities
      recommendations.push({
        id: this.generateId(),
        type: 'habit_formation',
        title: opportunity.title,
        description: opportunity.description,
        reasoning: opportunity.reasoning,
        actionData: {
          action: 'form_new_habit',
          parameters: {
            habitType: opportunity.habitType,
            frequency: opportunity.frequency,
            trigger: opportunity.trigger,
            reward: opportunity.reward,
            startSmall: opportunity.startSmall
          },
          expectedOutcome: opportunity.expectedOutcome,
          timeframe: opportunity.timeframe
        },
        confidence: opportunity.confidence,
        priority: opportunity.priority,
        estimatedBenefit: opportunity.estimatedBenefit,
        conditions: {
          triggers: opportunity.triggers,
          constraints: opportunity.constraints,
          prerequisites: opportunity.prerequisites
        },
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 1 month
        createdAt: new Date()
      });
    }

    return recommendations;
  }

  /**
   * Generate focus enhancement recommendations
   */
  private static async generateFocusEnhancementRecommendations(
    context: RecommendationContext,
    habits: any[],
    insights: any[]
  ): Promise<PersonalizedRecommendation[]> {
    const recommendations: PersonalizedRecommendation[] = [];

    // Analyze focus patterns and interruptions
    const focusAnalysis = this.analyzeFocusPatterns(habits);

    if (focusAnalysis.hasIssues) {
      recommendations.push({
        id: this.generateId(),
        type: 'focus_enhancement',
        title: 'Reduce Interruptions and Improve Focus',
        description: `You experience an average of ${focusAnalysis.averageInterruptions} interruptions per task. Implementing focus strategies could significantly improve your concentration.`,
        reasoning: 'High interruption rates correlate with reduced task quality and increased completion time.',
        actionData: {
          action: 'implement_focus_strategies',
          parameters: {
            strategies: focusAnalysis.recommendedStrategies,
            environmentChanges: focusAnalysis.environmentRecommendations,
            digitalTools: focusAnalysis.toolRecommendations
          },
          expectedOutcome: 'Reduced interruptions and improved task focus',
          timeframe: 'Implement gradually over 2 weeks'
        },
        confidence: 0.8,
        priority: 'high',
        estimatedBenefit: {
          metric: 'focus_quality',
          improvement: 35,
          unit: 'percentage'
        },
        conditions: {
          triggers: ['high_interruption_tasks'],
          constraints: ['environmental_control'],
          prerequisites: ['commitment_to_focus_discipline']
        },
        expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 2 weeks
        createdAt: new Date()
      });
    }

    return recommendations;
  }

  // Helper methods for analysis and data processing

  private static async getUserHabits(userId: string) {
    return await prisma.habit.findMany({
      where: {
        userId,
        createdAt: { gte: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000) } // Last 60 days
      },
      include: { event: true },
      orderBy: { createdAt: 'desc' }
    });
  }

  private static async getUserEvents(userId: string) {
    return await prisma.event.findMany({
      where: {
        userId,
        startTime: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } // Last 30 days
      },
      orderBy: { startTime: 'desc' }
    });
  }

  private static async getProductivityPatterns(userId: string) {
    return await prisma.productivityPattern.findMany({
      where: {
        userId,
        isActive: true
      },
      orderBy: { confidence: 'desc' }
    });
  }

  private static analyzeScheduleDensity(events: any[]) {
    const dailyWorkload = new Map<string, number>();
    
    events.forEach(event => {
      const date = new Date(event.startTime).toDateString();
      const duration = (new Date(event.endTime).getTime() - new Date(event.startTime).getTime()) / (1000 * 60 * 60); // hours
      dailyWorkload.set(date, (dailyWorkload.get(date) || 0) + duration);
    });

    const overloadedDays = Array.from(dailyWorkload.values()).filter(hours => hours > 10).length;
    
    return {
      overloadedDays,
      redistributionSuggestions: overloadedDays > 0 ? ['Move non-urgent tasks to lighter days', 'Consider extending deadlines for flexible tasks'] : []
    };
  }

  private static generateAlternativeTimeSlots(startTime: Date, endTime: Date) {
    const duration = endTime.getTime() - startTime.getTime();
    const alternatives = [];
    const baseDate = new Date(startTime);

    // Generate alternatives for same day at different hours
    for (let hourOffset of [-3, -2, -1, 1, 2, 3]) {
      const newStart = new Date(baseDate);
      newStart.setHours(baseDate.getHours() + hourOffset);
      
      if (newStart.getHours() >= 7 && newStart.getHours() <= 19) { // Within reasonable working hours
        alternatives.push({
          hour: newStart.getHours(),
          startTime: newStart,
          endTime: new Date(newStart.getTime() + duration)
        });
      }
    }

    return alternatives;
  }

  private static analyzeEnergyPatterns(habits: any[]) {
    const hourlyEnergy = new Map<number, number[]>();
    
    habits.forEach(habit => {
      if (habit.energyLevel && habit.completedAt) {
        const hour = new Date(habit.completedAt).getHours();
        if (!hourlyEnergy.has(hour)) {
          hourlyEnergy.set(hour, []);
        }
        hourlyEnergy.get(hour)!.push(habit.energyLevel);
      }
    });

    const hourlyAverages = new Map<number, { average: number; confidence: number }>();
    hourlyEnergy.forEach((energyLevels, hour) => {
      const average = energyLevels.reduce((sum, level) => sum + level, 0) / energyLevels.length;
      const confidence = Math.min(1, energyLevels.length / 5); // Based on sample size
      hourlyAverages.set(hour, { average, confidence });
    });

    const lowEnergyPeriods = Array.from(hourlyAverages.entries())
      .filter(([_, data]) => data.average < 3 && data.confidence > 0.3)
      .map(([hour, data]) => ({
        time: `${hour}:00`,
        averageEnergy: data.average,
        confidence: data.confidence
      }))
      .sort((a, b) => a.averageEnergy - b.averageEnergy);

    const highEnergyPeriods = Array.from(hourlyAverages.entries())
      .filter(([_, data]) => data.average > 3.5 && data.confidence > 0.3)
      .map(([hour, data]) => ({
        time: `${hour}:00`,
        averageEnergy: data.average,
        confidence: data.confidence
      }))
      .sort((a, b) => b.averageEnergy - a.averageEnergy);

    return {
      hasPatterns: hourlyAverages.size > 0,
      lowEnergyPeriods,
      highEnergyPeriods
    };
  }

  private static analyzeBreakPatterns(events: any[], habits: any[]) {
    const workSessions = events.filter(event => {
      const duration = (new Date(event.endTime).getTime() - new Date(event.startTime).getTime()) / (1000 * 60); // minutes
      return duration > 30; // Only consider sessions longer than 30 minutes
    });

    const longSessions = workSessions.filter(session => {
      const duration = (new Date(session.endTime).getTime() - new Date(session.startTime).getTime()) / (1000 * 60);
      return duration > 120; // Sessions longer than 2 hours
    });

    const averageInterruptions = habits.length > 0 
      ? habits.reduce((sum, habit) => sum + (habit.interruptions || 0), 0) / habits.length 
      : 0;

    const needsImprovement = longSessions.length > workSessions.length * 0.3 || averageInterruptions > 2;

    let recommendedTechnique = 'pomodoro';
    let recommendedFrequency = '25 minutes';
    let recommendedDuration = '5 minutes';
    let priority: 'high' | 'medium' | 'low' = 'medium';
    let issueDescription = 'good break patterns';

    if (longSessions.length > workSessions.length * 0.5) {
      priority = 'high';
      issueDescription = 'too many long work sessions without breaks';
      recommendedTechnique = 'ultradian_rhythms';
      recommendedFrequency = '90 minutes';
      recommendedDuration = '15-20 minutes';
    } else if (averageInterruptions > 3) {
      priority = 'high';
      issueDescription = 'high interruption rates during work';
      recommendedTechnique = 'time_blocking';
      recommendedFrequency = '60 minutes';
      recommendedDuration = '10 minutes';
    }

    return {
      needsImprovement,
      issueDescription,
      recommendedTechnique,
      recommendedFrequency,
      recommendedDuration,
      recommendedActivities: ['stretch', 'walk', 'hydrate', 'deep_breathing'],
      priority
    };
  }

  private static analyzeHabitPotential(habits: any[], insights: any[]) {
    const opportunities = [];

    // Analyze completion consistency
    const completionRate = habits.filter(h => h.completedAt).length / habits.length;
    if (completionRate < 0.8) {
      opportunities.push({
        title: 'Build Consistent Task Completion Habit',
        description: `Your current completion rate is ${(completionRate * 100).toFixed(1)}%. Building a stronger completion habit could significantly improve your productivity.`,
        reasoning: 'Consistent task completion creates positive momentum and builds self-confidence.',
        habitType: 'completion_consistency',
        frequency: 'daily',
        trigger: 'start_of_workday',
        reward: 'track_progress',
        startSmall: 'Complete one small task each morning',
        expectedOutcome: 'Improved completion rates and productivity momentum',
        timeframe: '21 days to establish habit',
        confidence: 0.85,
        priority: 'high' as const,
        estimatedBenefit: {
          metric: 'completion_rate',
          improvement: 25,
          unit: 'percentage'
        },
        triggers: ['low_completion_rate'],
        constraints: ['time_availability'],
        prerequisites: ['task_prioritization_system']
      });
    }

    // Analyze quality consistency
    const qualityHabits = habits.filter(h => h.quality);
    if (qualityHabits.length > 0) {
      const averageQuality = qualityHabits.reduce((sum, h) => sum + h.quality, 0) / qualityHabits.length;
      if (averageQuality < 4) {
        opportunities.push({
          title: 'Establish Quality Review Habit',
          description: `Your average task quality is ${averageQuality.toFixed(1)}/5. Implementing a quality review habit could help raise your standards.`,
          reasoning: 'Regular quality assessment leads to continuous improvement and higher output standards.',
          habitType: 'quality_review',
          frequency: 'after_each_task',
          trigger: 'task_completion',
          reward: 'quality_improvement_tracking',
          startSmall: 'Rate task quality immediately after completion',
          expectedOutcome: 'Higher quality work output and continuous improvement',
          timeframe: '14 days to establish habit',
          confidence: 0.75,
          priority: 'medium' as const,
          estimatedBenefit: {
            metric: 'task_quality',
            improvement: 20,
            unit: 'percentage'
          },
          triggers: ['below_average_quality'],
          constraints: ['time_for_reflection'],
          prerequisites: ['quality_standards_definition']
        });
      }
    }

    return { opportunities };
  }

  private static analyzeFocusPatterns(habits: any[]) {
    const habitsWithInterruptions = habits.filter(h => h.interruptions !== null);
    
    if (habitsWithInterruptions.length === 0) {
      return { hasIssues: false, averageInterruptions: 0 };
    }

    const averageInterruptions = habitsWithInterruptions.reduce((sum, h) => sum + h.interruptions, 0) / habitsWithInterruptions.length;
    const hasIssues = averageInterruptions > 2;

    const recommendedStrategies = [
      'Use "Do Not Disturb" mode during focused work',
      'Batch similar tasks together',
      'Set specific times for checking messages'
    ];

    const environmentRecommendations = [
      'Create a dedicated workspace',
      'Remove distracting items from view',
      'Use noise-cancelling headphones'
    ];

    const toolRecommendations = [
      'Website blockers during work sessions',
      'Focus apps with notification blocking',
      'Time-tracking tools for awareness'
    ];

    return {
      hasIssues,
      averageInterruptions,
      recommendedStrategies,
      environmentRecommendations,
      toolRecommendations
    };
  }

  private static async saveRecommendations(userId: string, recommendations: PersonalizedRecommendation[]) {
    for (const rec of recommendations) {
      await prisma.recommendation.create({
        data: {
          userId,
          recommendationType: rec.type,
          title: rec.title,
          description: rec.description,
          actionData: rec.actionData,
          reasoning: rec.reasoning,
          confidence: rec.confidence,
          priority: rec.priority.toUpperCase() as any,
          estimatedBenefit: `${rec.estimatedBenefit.improvement}% ${rec.estimatedBenefit.metric} improvement`,
          expiresAt: rec.expiresAt
        }
      });
    }
  }

  private static generateId(): string {
    return Math.random().toString(36).substring(2) + Date.now().toString(36);
  }

  /**
   * Get active recommendations for a user
   */
  static async getActiveRecommendations(userId: string): Promise<any[]> {
    try {
      return await prisma.recommendation.findMany({
        where: {
          userId,
          isDismissed: false,
          expiresAt: { gt: new Date() }
        },
        orderBy: [
          { priority: 'desc' },
          { confidence: 'desc' },
          { createdAt: 'desc' }
        ],
        take: 10
      });
    } catch (error) {
      logger.error('Failed to get active recommendations:', error);
      throw new AppError('Failed to retrieve recommendations', 500);
    }
  }

  /**
   * Apply a recommendation
   */
  static async applyRecommendation(userId: string, recommendationId: string): Promise<void> {
    try {
      await prisma.recommendation.update({
        where: { id: recommendationId, userId },
        data: {
          isApplied: true,
          appliedAt: new Date(),
          isAccepted: true
        }
      });

      logger.info(`Recommendation ${recommendationId} applied by user ${userId}`);
    } catch (error) {
      logger.error('Failed to apply recommendation:', error);
      throw new AppError('Failed to apply recommendation', 500);
    }
  }

  /**
   * Dismiss a recommendation
   */
  static async dismissRecommendation(userId: string, recommendationId: string): Promise<void> {
    try {
      await prisma.recommendation.update({
        where: { id: recommendationId, userId },
        data: { isDismissed: true }
      });

      logger.info(`Recommendation ${recommendationId} dismissed by user ${userId}`);
    } catch (error) {
      logger.error('Failed to dismiss recommendation:', error);
      throw new AppError('Failed to dismiss recommendation', 500);
    }
  }
}