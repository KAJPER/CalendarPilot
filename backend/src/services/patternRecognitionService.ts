import { prisma } from '@/utils/database';
import { logger } from '@/utils/logger';
import { AppError } from '@/middleware/errorHandler';
import { MachineLearningService, TimeSeriesModel, DecisionTreeModel } from './machineLearningService';
import { StatisticalAnalysisService } from './statisticalAnalysisService';

/**
 * Advanced Pattern Recognition Service for Habit Learning and Analytics
 * 
 * This service implements sophisticated pattern recognition algorithms to:
 * - Detect optimal scheduling windows for different task types
 * - Identify task sequences that lead to better productivity
 * - Analyze break patterns and their impact on performance
 * - Recognize seasonal and weekly productivity cycles
 * - Predict completion likelihood based on contextual factors
 */

export interface ProductivityPattern {
  id: string;
  type: 'optimal_time_slot' | 'task_sequence' | 'break_impact' | 'energy_cycle' | 'completion_prediction';
  confidence: number;
  strength: number;
  description: string;
  data: any;
  recommendations: string[];
  validityPeriod: {
    start: Date;
    end: Date;
  };
  metadata: {
    sampleSize: number;
    lastUpdated: Date;
    version: number;
  };
}

export interface OptimalTimeSlot {
  taskType: string;
  categoryId?: string;
  priority: string;
  optimalHours: Array<{
    hour: number;
    dayOfWeek: number;
    successRate: number;
    averageQuality: number;
    averageCompletionTime: number;
    confidence: number;
  }>;
  alternativeSlots: Array<{
    hour: number;
    dayOfWeek: number;
    successRate: number;
    rank: number;
  }>;
}

export interface TaskSequencePattern {
  sequence: Array<{
    taskType: string;
    categoryId?: string;
    priority: string;
    position: number;
  }>;
  successMetrics: {
    completionRate: number;
    averageQuality: number;
    totalDuration: number;
    energyRetention: number;
  };
  contextFactors: {
    timeOfDay: number[];
    dayOfWeek: number[];
    breakIntervals: number[];
  };
  confidence: number;
}

export interface BreakImpactAnalysis {
  breakDuration: number;
  breakType: 'short' | 'medium' | 'long' | 'meal' | 'exercise' | 'social';
  beforeTaskMetrics: {
    averageQuality: number;
    averageEnergy: number;
    averageFocus: number;
  };
  afterTaskMetrics: {
    averageQuality: number;
    averageEnergy: number;
    averageFocus: number;
  };
  improvement: {
    qualityImprovement: number;
    energyImprovement: number;
    focusImprovement: number;
    overallBenefit: number;
  };
  optimalTiming: {
    afterMinutes: number;
    confidence: number;
  };
}

export interface EnergyPredictionModel {
  predictions: Array<{
    timestamp: Date;
    predictedEnergy: number;
    confidence: number;
    factors: {
      timeOfDay: number;
      dayOfWeek: number;
      sleepQuality?: number;
      recentActivity: string;
      weatherImpact?: number;
    };
  }>;
  patterns: {
    dailyCycle: Array<{
      hour: number;
      averageEnergy: number;
      variance: number;
    }>;
    weeklyCycle: Array<{
      dayOfWeek: number;
      averageEnergy: number;
      variance: number;
    }>;
    seasonalFactors: {
      hasSeasonality: boolean;
      strength: number;
      patterns: any[];
    };
  };
}

/**
 * Main Pattern Recognition Service
 */
export class PatternRecognitionService {
  
  /**
   * Detect optimal scheduling windows for different task types
   */
  static async detectOptimalTimeSlots(userId: string): Promise<OptimalTimeSlot[]> {
    try {
      const habits = await prisma.habit.findMany({
        where: {
          userId,
          completedAt: { not: null },
          quality: { not: null },
          createdAt: { gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) }
        },
        include: {
          event: {
            include: {
              category: true
            }
          }
        },
        orderBy: { completedAt: 'asc' }
      });

      if (habits.length < 20) {
        throw new AppError('Insufficient data for optimal time slot detection (minimum 20 completed habits required)', 400);
      }

      // Group habits by task characteristics
      const taskGroups = this.groupTasksByCharacteristics(habits);
      const optimalSlots: OptimalTimeSlot[] = [];

      for (const [taskKey, taskHabits] of taskGroups.entries()) {
        if (taskHabits.length < 5) continue; // Need sufficient data per task type

        const timeSlotAnalysis = this.analyzeTimeSlotPerformance(taskHabits);
        const taskInfo = this.parseTaskKey(taskKey);

        const optimalHours = timeSlotAnalysis
          .filter(slot => slot.confidence > 0.3)
          .sort((a, b) => b.successRate - a.successRate)
          .slice(0, 5); // Top 5 time slots

        const alternativeSlots = timeSlotAnalysis
          .filter(slot => slot.confidence > 0.2 && !optimalHours.includes(slot))
          .sort((a, b) => b.successRate - a.successRate)
          .slice(0, 3)
          .map((slot, index) => ({
            hour: slot.hour,
            dayOfWeek: slot.dayOfWeek,
            successRate: slot.successRate,
            rank: index + 1
          }));

        optimalSlots.push({
          taskType: taskInfo.type,
          categoryId: taskInfo.categoryId,
          priority: taskInfo.priority,
          optimalHours,
          alternativeSlots
        });
      }

      // Save patterns to database
      await this.saveProductivityPatterns(userId, optimalSlots.map(slot => ({
        type: 'optimal_time_slot' as const,
        confidence: this.calculateOverallConfidence(slot.optimalHours),
        strength: this.calculatePatternStrength(slot.optimalHours),
        description: `Optimal scheduling windows detected for ${slot.taskType} tasks`,
        data: slot,
        recommendations: this.generateTimeSlotRecommendations(slot),
        validityPeriod: {
          start: new Date(),
          end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // Valid for 30 days
        },
        metadata: {
          sampleSize: taskGroups.get(this.createTaskKey(slot.taskType, slot.categoryId, slot.priority))?.length || 0,
          lastUpdated: new Date(),
          version: 1
        }
      })));

      logger.info(`Detected optimal time slots for ${optimalSlots.length} task types for user ${userId}`);
      return optimalSlots;

    } catch (error) {
      logger.error('Optimal time slot detection failed:', error);
      throw error instanceof AppError ? error : new AppError('Failed to detect optimal time slots', 500);
    }
  }

  /**
   * Identify task sequences that lead to better productivity
   */
  static async identifyProductiveTaskSequences(userId: string): Promise<TaskSequencePattern[]> {
    try {
      const events = await prisma.event.findMany({
        where: {
          userId,
          status: 'COMPLETED',
          startTime: { gte: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000) }
        },
        include: {
          category: true,
          habits: true
        },
        orderBy: { startTime: 'asc' }
      });

      if (events.length < 30) {
        throw new AppError('Insufficient data for sequence pattern analysis (minimum 30 completed events required)', 400);
      }

      // Group events by day and identify sequences
      const dailySequences = this.groupEventsByDay(events);
      const sequencePatterns: TaskSequencePattern[] = [];

      for (const [date, dayEvents] of dailySequences.entries()) {
        if (dayEvents.length < 3) continue; // Need at least 3 tasks for meaningful sequences

        const sequences = this.extractTaskSequences(dayEvents, 3); // Extract 3-task sequences
        
        for (const sequence of sequences) {
          const existingPattern = sequencePatterns.find(p => 
            this.areSequencesSimilar(p.sequence, sequence.sequence)
          );

          if (existingPattern) {
            // Update existing pattern with new data
            this.updateSequencePattern(existingPattern, sequence);
          } else {
            // Create new pattern
            sequencePatterns.push(sequence);
          }
        }
      }

      // Filter and rank patterns by success metrics
      const rankedPatterns = sequencePatterns
        .filter(pattern => pattern.confidence > 0.4)
        .sort((a, b) => {
          const aScore = a.successMetrics.completionRate * 0.4 + 
                        a.successMetrics.averageQuality * 0.3 + 
                        a.confidence * 0.3;
          const bScore = b.successMetrics.completionRate * 0.4 + 
                        b.successMetrics.averageQuality * 0.3 + 
                        b.confidence * 0.3;
          return bScore - aScore;
        })
        .slice(0, 10); // Top 10 patterns

      // Save patterns to database
      await this.saveProductivityPatterns(userId, rankedPatterns.map(pattern => ({
        type: 'task_sequence' as const,
        confidence: pattern.confidence,
        strength: this.calculateSequenceStrength(pattern),
        description: `Productive task sequence: ${pattern.sequence.map(t => t.taskType).join(' → ')}`,
        data: pattern,
        recommendations: this.generateSequenceRecommendations(pattern),
        validityPeriod: {
          start: new Date(),
          end: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000) // Valid for 45 days
        },
        metadata: {
          sampleSize: this.countSequenceOccurrences(pattern, dailySequences),
          lastUpdated: new Date(),
          version: 1
        }
      })));

      logger.info(`Identified ${rankedPatterns.length} productive task sequences for user ${userId}`);
      return rankedPatterns;

    } catch (error) {
      logger.error('Task sequence pattern identification failed:', error);
      throw error instanceof AppError ? error : new AppError('Failed to identify task sequence patterns', 500);
    }
  }

  /**
   * Analyze break patterns and their impact on performance
   */
  static async analyzeBreakImpact(userId: string): Promise<BreakImpactAnalysis[]> {
    try {
      const events = await prisma.event.findMany({
        where: {
          userId,
          status: 'COMPLETED',
          startTime: { gte: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000) }
        },
        include: {
          habits: true
        },
        orderBy: { startTime: 'asc' }
      });

      if (events.length < 20) {
        throw new AppError('Insufficient data for break impact analysis (minimum 20 completed events required)', 400);
      }

      // Identify break periods between tasks
      const breakPeriods = this.identifyBreakPeriods(events);
      const breakAnalyses: BreakImpactAnalysis[] = [];

      // Group breaks by duration and type
      const breakGroups = this.groupBreaksByDurationAndType(breakPeriods);

      for (const [breakKey, breaks] of breakGroups.entries()) {
        if (breaks.length < 3) continue; // Need sufficient data

        const { duration, type } = this.parseBreakKey(breakKey);
        
        // Analyze task performance before and after breaks
        const beforeMetrics = this.calculateTaskMetrics(breaks.map(b => b.taskBefore).filter(Boolean));
        const afterMetrics = this.calculateTaskMetrics(breaks.map(b => b.taskAfter).filter(Boolean));

        if (beforeMetrics && afterMetrics) {
          const improvement = {
            qualityImprovement: afterMetrics.averageQuality - beforeMetrics.averageQuality,
            energyImprovement: afterMetrics.averageEnergy - beforeMetrics.averageEnergy,
            focusImprovement: afterMetrics.averageFocus - beforeMetrics.averageFocus,
            overallBenefit: 0
          };

          improvement.overallBenefit = (
            improvement.qualityImprovement * 0.4 +
            improvement.energyImprovement * 0.3 +
            improvement.focusImprovement * 0.3
          );

          // Calculate optimal timing
          const optimalTiming = this.calculateOptimalBreakTiming(breaks);

          breakAnalyses.push({
            breakDuration: duration,
            breakType: type,
            beforeTaskMetrics: beforeMetrics,
            afterTaskMetrics: afterMetrics,
            improvement,
            optimalTiming
          });
        }
      }

      // Save patterns to database
      await this.saveProductivityPatterns(userId, breakAnalyses.map(analysis => ({
        type: 'break_impact' as const,
        confidence: this.calculateBreakAnalysisConfidence(analysis),
        strength: Math.abs(analysis.improvement.overallBenefit),
        description: `Break impact analysis: ${analysis.breakDuration}min ${analysis.breakType} breaks`,
        data: analysis,
        recommendations: this.generateBreakRecommendations(analysis),
        validityPeriod: {
          start: new Date(),
          end: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000) // Valid for 60 days
        },
        metadata: {
          sampleSize: breakGroups.get(this.createBreakKey(analysis.breakDuration, analysis.breakType))?.length || 0,
          lastUpdated: new Date(),
          version: 1
        }
      })));

      logger.info(`Analyzed break impact patterns for ${breakAnalyses.length} break types for user ${userId}`);
      return breakAnalyses;

    } catch (error) {
      logger.error('Break impact analysis failed:', error);
      throw error instanceof AppError ? error : new AppError('Failed to analyze break impact', 500);
    }
  }

  /**
   * Predict energy levels for future time slots
   */
  static async predictEnergyLevels(userId: string, forecastDays: number = 7): Promise<EnergyPredictionModel> {
    try {
      const habits = await prisma.habit.findMany({
        where: {
          userId,
          energyLevel: { not: null },
          completedAt: { not: null },
          createdAt: { gte: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000) }
        },
        orderBy: { completedAt: 'asc' }
      });

      if (habits.length < 14) {
        throw new AppError('Insufficient data for energy prediction (minimum 14 energy readings required)', 400);
      }

      // Prepare time series data
      const energyTimeSeries = habits.map(habit => ({
        timestamp: habit.completedAt!,
        value: habit.energyLevel!
      }));

      // Train time series model for energy prediction
      const energyModel = new TimeSeriesModel(7, 7); // 7-day window, 7-day seasonality
      const performance = energyModel.train(energyTimeSeries);

      // Generate predictions for future time slots
      const predictions: Array<{
        timestamp: Date;
        predictedEnergy: number;
        confidence: number;
        factors: any;
      }> = [];

      const currentTime = new Date();
      const hoursToPredict = forecastDays * 24;

      for (let h = 1; h <= hoursToPredict; h++) {
        const futureTime = new Date(currentTime.getTime() + h * 60 * 60 * 1000);
        const forecast = energyModel.forecast(1);
        
        const factors = {
          timeOfDay: futureTime.getHours(),
          dayOfWeek: futureTime.getDay(),
          recentActivity: 'normal', // This could be enhanced with more contextual data
        };

        predictions.push({
          timestamp: futureTime,
          predictedEnergy: Math.max(1, Math.min(5, forecast.prediction as number)),
          confidence: forecast.confidence,
          factors
        });
      }

      // Analyze energy patterns
      const dailyCycle = this.analyzeDailyEnergyPattern(habits);
      const weeklyCycle = this.analyzeWeeklyEnergyPattern(habits);
      const seasonalFactors = await StatisticalAnalysisService.analyzeSeasonalPatterns(userId);

      const predictionModel: EnergyPredictionModel = {
        predictions,
        patterns: {
          dailyCycle,
          weeklyCycle,
          seasonalFactors: {
            hasSeasonality: seasonalFactors.hasSeasonality,
            strength: seasonalFactors.seasonalityStrength,
            patterns: seasonalFactors.patterns.daily
          }
        }
      };

      // Save the energy prediction model
      await this.saveProductivityPatterns(userId, [{
        type: 'energy_cycle' as const,
        confidence: performance.accuracy,
        strength: seasonalFactors.seasonalityStrength,
        description: `Energy level prediction model with ${forecastDays}-day forecast`,
        data: predictionModel,
        recommendations: this.generateEnergyPredictionRecommendations(predictionModel),
        validityPeriod: {
          start: new Date(),
          end: new Date(Date.now() + forecastDays * 24 * 60 * 60 * 1000)
        },
        metadata: {
          sampleSize: habits.length,
          lastUpdated: new Date(),
          version: 1
        }
      }]);

      logger.info(`Generated energy predictions for ${predictions.length} time slots for user ${userId}`);
      return predictionModel;

    } catch (error) {
      logger.error('Energy level prediction failed:', error);
      throw error instanceof AppError ? error : new AppError('Failed to predict energy levels', 500);
    }
  }

  /**
   * Predict task completion likelihood based on schedule density and context
   */
  static async predictCompletionLikelihood(
    userId: string,
    eventId: string,
    contextFactors: {
      currentEnergy?: number;
      recentCompletions?: number;
      scheduleDensity?: number;
      timeOfDay?: number;
      dayOfWeek?: number;
    }
  ): Promise<{
    completionProbability: number;
    confidence: number;
    riskFactors: string[];
    recommendations: string[];
    alternativeSchedules?: Array<{
      startTime: Date;
      endTime: Date;
      improvedProbability: number;
      reasoning: string;
    }>;
  }> {
    try {
      // Get the event details
      const event = await prisma.event.findUnique({
        where: { id: eventId },
        include: {
          category: true,
          habits: true
        }
      });

      if (!event || event.userId !== userId) {
        throw new AppError('Event not found or unauthorized', 404);
      }

      // Get completion prediction model
      const completionModel = await MachineLearningService.getModel(userId, 'completion_probability');
      
      if (!completionModel) {
        // Train the model if it doesn't exist
        await MachineLearningService.createCompletionProbabilityModel(userId);
        const newModel = await MachineLearningService.getModel(userId, 'completion_probability');
        if (!newModel) {
          throw new AppError('Unable to create completion prediction model', 500);
        }
      }

      // Prepare features for prediction
      const eventStart = new Date(event.startTime);
      const eventEnd = new Date(event.endTime);
      const duration = (eventEnd.getTime() - eventStart.getTime()) / (1000 * 60); // minutes
      const hourOfDay = contextFactors.timeOfDay || eventStart.getHours();
      const dayOfWeek = contextFactors.dayOfWeek || eventStart.getDay();
      const priorityValue = { 'LOW': 1, 'MEDIUM': 2, 'HIGH': 3, 'URGENT': 4 }[event.priority] || 2;
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6 ? 1 : 0;

      const features = [
        duration,
        hourOfDay,
        dayOfWeek,
        priorityValue,
        isWeekend,
        contextFactors.currentEnergy || 3,
        3, // default focus level
        event.isAllDay ? 1 : 0
      ];

      // Make prediction
      const prediction = completionModel!.predict(features);
      const completionProbability = prediction.prediction as number;

      // Analyze risk factors
      const riskFactors = this.identifyRiskFactors(event, contextFactors, completionProbability);

      // Generate recommendations
      const recommendations = this.generateCompletionRecommendations(event, contextFactors, completionProbability, riskFactors);

      // Generate alternative schedules if probability is low
      let alternativeSchedules: Array<{
        startTime: Date;
        endTime: Date;
        improvedProbability: number;
        reasoning: string;
      }> | undefined;

      if (completionProbability < 0.7) {
        alternativeSchedules = await this.generateAlternativeSchedules(userId, event, completionModel!);
      }

      // Save prediction pattern
      await this.saveProductivityPatterns(userId, [{
        type: 'completion_prediction' as const,
        confidence: prediction.confidence,
        strength: Math.abs(completionProbability - 0.5) * 2, // How far from 50/50
        description: `Completion likelihood prediction for event: ${event.title}`,
        data: {
          eventId,
          completionProbability,
          contextFactors,
          riskFactors,
          alternativeSchedules
        },
        recommendations,
        validityPeriod: {
          start: new Date(),
          end: event.startTime
        },
        metadata: {
          sampleSize: 1,
          lastUpdated: new Date(),
          version: 1
        }
      }]);

      return {
        completionProbability,
        confidence: prediction.confidence,
        riskFactors,
        recommendations,
        alternativeSchedules
      };

    } catch (error) {
      logger.error('Completion likelihood prediction failed:', error);
      throw error instanceof AppError ? error : new AppError('Failed to predict completion likelihood', 500);
    }
  }

  /**
   * Get all productivity patterns for a user
   */
  static async getUserProductivityPatterns(userId: string): Promise<ProductivityPattern[]> {
    try {
      const patterns = await prisma.productivityPattern.findMany({
        where: {
          userId,
          isActive: true,
          validUntil: { gt: new Date() }
        },
        orderBy: [
          { confidence: 'desc' },
          { createdAt: 'desc' }
        ]
      });

      return patterns.map(pattern => ({
        id: pattern.id,
        type: pattern.patternType as any,
        confidence: pattern.confidence,
        strength: (pattern.metadata as any)?.strength || 0,
        description: (pattern.metadata as any)?.description || '',
        data: pattern.data,
        recommendations: (pattern.metadata as any)?.recommendations || [],
        validityPeriod: {
          start: pattern.createdAt,
          end: pattern.validUntil || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        },
        metadata: {
          sampleSize: (pattern.metadata as any)?.sampleSize || 0,
          lastUpdated: pattern.updatedAt,
          version: (pattern.metadata as any)?.version || 1
        }
      }));

    } catch (error) {
      logger.error('Failed to get user productivity patterns:', error);
      throw new AppError('Failed to retrieve productivity patterns', 500);
    }
  }

  // Private helper methods

  private static groupTasksByCharacteristics(habits: any[]): Map<string, any[]> {
    const groups = new Map<string, any[]>();

    habits.forEach(habit => {
      if (habit.event) {
        const key = this.createTaskKey(
          habit.event.category?.name || 'uncategorized',
          habit.event.categoryId,
          habit.event.priority
        );
        
        if (!groups.has(key)) {
          groups.set(key, []);
        }
        groups.get(key)!.push(habit);
      }
    });

    return groups;
  }

  private static createTaskKey(taskType: string, categoryId?: string, priority?: string): string {
    return `${taskType}|${categoryId || 'none'}|${priority || 'MEDIUM'}`;
  }

  private static parseTaskKey(key: string): { type: string; categoryId?: string; priority: string } {
    const [type, categoryId, priority] = key.split('|');
    return {
      type,
      categoryId: categoryId !== 'none' ? categoryId : undefined,
      priority
    };
  }

  private static analyzeTimeSlotPerformance(habits: any[]): Array<{
    hour: number;
    dayOfWeek: number;
    successRate: number;
    averageQuality: number;
    averageCompletionTime: number;
    confidence: number;
  }> {
    const timeSlots = new Map<string, {
      total: number;
      completed: number;
      qualitySum: number;
      qualityCount: number;
      completionTimeSum: number;
      completionTimeCount: number;
    }>();

    habits.forEach(habit => {
      if (habit.completedAt && habit.event) {
        const completedTime = new Date(habit.completedAt);
        const hour = completedTime.getHours();
        const dayOfWeek = completedTime.getDay();
        const key = `${hour}|${dayOfWeek}`;

        if (!timeSlots.has(key)) {
          timeSlots.set(key, {
            total: 0,
            completed: 0,
            qualitySum: 0,
            qualityCount: 0,
            completionTimeSum: 0,
            completionTimeCount: 0
          });
        }

        const slot = timeSlots.get(key)!;
        slot.total += 1;
        slot.completed += 1; // Only completed habits are in this dataset

        if (habit.quality) {
          slot.qualitySum += habit.quality;
          slot.qualityCount += 1;
        }

        if (habit.actualDuration) {
          slot.completionTimeSum += habit.actualDuration;
          slot.completionTimeCount += 1;
        }
      }
    });

    return Array.from(timeSlots.entries()).map(([key, data]) => {
      const [hourStr, dayOfWeekStr] = key.split('|');
      const hour = parseInt(hourStr);
      const dayOfWeek = parseInt(dayOfWeekStr);

      return {
        hour,
        dayOfWeek,
        successRate: data.total > 0 ? data.completed / data.total : 0,
        averageQuality: data.qualityCount > 0 ? data.qualitySum / data.qualityCount : 0,
        averageCompletionTime: data.completionTimeCount > 0 ? data.completionTimeSum / data.completionTimeCount : 0,
        confidence: Math.min(1, data.total / 5) // Confidence based on sample size
      };
    });
  }

  private static calculateOverallConfidence(slots: any[]): number {
    if (slots.length === 0) return 0;
    return slots.reduce((sum, slot) => sum + slot.confidence, 0) / slots.length;
  }

  private static calculatePatternStrength(slots: any[]): number {
    if (slots.length === 0) return 0;
    const successRates = slots.map(slot => slot.successRate);
    const maxRate = Math.max(...successRates);
    const minRate = Math.min(...successRates);
    return maxRate - minRate; // Higher difference indicates stronger pattern
  }

  private static generateTimeSlotRecommendations(slot: OptimalTimeSlot): string[] {
    const recommendations: string[] = [];
    
    if (slot.optimalHours.length > 0) {
      const bestSlot = slot.optimalHours[0];
      const dayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][bestSlot.dayOfWeek];
      
      recommendations.push(
        `Schedule ${slot.taskType} tasks on ${dayName} at ${bestSlot.hour}:00 for optimal performance`,
        `This time slot shows ${(bestSlot.successRate * 100).toFixed(1)}% success rate with ${bestSlot.averageQuality.toFixed(1)}/5 average quality`
      );

      if (slot.alternativeSlots.length > 0) {
        recommendations.push(
          `Alternative good times: ${slot.alternativeSlots.map(alt => {
            const altDay = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][alt.dayOfWeek];
            return `${altDay} ${alt.hour}:00`;
          }).join(', ')}`
        );
      }
    }

    return recommendations;
  }

  private static groupEventsByDay(events: any[]): Map<string, any[]> {
    const groups = new Map<string, any[]>();

    events.forEach(event => {
      const date = new Date(event.startTime).toDateString();
      if (!groups.has(date)) {
        groups.set(date, []);
      }
      groups.get(date)!.push(event);
    });

    return groups;
  }

  private static extractTaskSequences(events: any[], sequenceLength: number): TaskSequencePattern[] {
    const sequences: TaskSequencePattern[] = [];

    for (let i = 0; i <= events.length - sequenceLength; i++) {
      const sequenceEvents = events.slice(i, i + sequenceLength);
      
      const sequence = sequenceEvents.map((event, index) => ({
        taskType: event.category?.name || 'uncategorized',
        categoryId: event.categoryId,
        priority: event.priority,
        position: index
      }));

      const successMetrics = this.calculateSequenceMetrics(sequenceEvents);
      const contextFactors = this.extractContextFactors(sequenceEvents);
      const confidence = this.calculateSequenceConfidence(sequenceEvents);

      sequences.push({
        sequence,
        successMetrics,
        contextFactors,
        confidence
      });
    }

    return sequences;
  }

  private static calculateSequenceMetrics(events: any[]): {
    completionRate: number;
    averageQuality: number;
    totalDuration: number;
    energyRetention: number;
  } {
    const completedEvents = events.filter(e => e.status === 'COMPLETED');
    const completionRate = events.length > 0 ? completedEvents.length / events.length : 0;

    const qualitySum = events.reduce((sum, event) => {
      const habit = event.habits?.[0];
      return sum + (habit?.quality || 0);
    }, 0);
    const averageQuality = events.length > 0 ? qualitySum / events.length : 0;

    const totalDuration = events.reduce((sum, event) => {
      const startTime = new Date(event.startTime);
      const endTime = new Date(event.endTime);
      return sum + (endTime.getTime() - startTime.getTime()) / (1000 * 60); // minutes
    }, 0);

    // Calculate energy retention (how energy changes across the sequence)
    const energyLevels = events.map(event => event.habits?.[0]?.energyLevel).filter(Boolean);
    const energyRetention = energyLevels.length > 1 
      ? 1 - Math.abs(energyLevels[energyLevels.length - 1] - energyLevels[0]) / 4
      : 0.5;

    return {
      completionRate,
      averageQuality,
      totalDuration,
      energyRetention
    };
  }

  private static extractContextFactors(events: any[]): {
    timeOfDay: number[];
    dayOfWeek: number[];
    breakIntervals: number[];
  } {
    const timeOfDay = events.map(event => new Date(event.startTime).getHours());
    const dayOfWeek = events.map(event => new Date(event.startTime).getDay());
    
    const breakIntervals: number[] = [];
    for (let i = 1; i < events.length; i++) {
      const prevEnd = new Date(events[i - 1].endTime);
      const currentStart = new Date(events[i].startTime);
      const breakDuration = (currentStart.getTime() - prevEnd.getTime()) / (1000 * 60); // minutes
      breakIntervals.push(breakDuration);
    }

    return {
      timeOfDay,
      dayOfWeek,
      breakIntervals
    };
  }

  private static calculateSequenceConfidence(events: any[]): number {
    // Confidence based on data quality and sample size
    const hasQualityData = events.some(e => e.habits?.[0]?.quality);
    const hasEnergyData = events.some(e => e.habits?.[0]?.energyLevel);
    const dataQuality = (hasQualityData ? 0.5 : 0) + (hasEnergyData ? 0.5 : 0);
    
    return Math.min(1, dataQuality * (events.length / 3)); // Normalize by expected sequence length
  }

  private static areSequencesSimilar(seq1: any[], seq2: any[]): boolean {
    if (seq1.length !== seq2.length) return false;
    
    return seq1.every((task, index) => {
      const other = seq2[index];
      return task.taskType === other.taskType && 
             task.priority === other.priority;
    });
  }

  private static updateSequencePattern(existing: TaskSequencePattern, newData: TaskSequencePattern): void {
    // Update metrics with weighted average
    const weight = 0.3; // Weight for new data
    existing.successMetrics.completionRate = 
      existing.successMetrics.completionRate * (1 - weight) + newData.successMetrics.completionRate * weight;
    existing.successMetrics.averageQuality = 
      existing.successMetrics.averageQuality * (1 - weight) + newData.successMetrics.averageQuality * weight;
    existing.confidence = Math.min(1, existing.confidence + 0.1); // Increase confidence with more data
  }

  private static calculateSequenceStrength(pattern: TaskSequencePattern): number {
    // Strength based on how much better this sequence performs compared to random
    const baselineCompletion = 0.7; // Assumed baseline completion rate
    const baselineQuality = 3.0; // Assumed baseline quality
    
    const completionImprovement = Math.max(0, pattern.successMetrics.completionRate - baselineCompletion);
    const qualityImprovement = Math.max(0, pattern.successMetrics.averageQuality - baselineQuality) / 2; // Normalize to 0-1
    
    return (completionImprovement + qualityImprovement) / 2;
  }

  private static generateSequenceRecommendations(pattern: TaskSequencePattern): string[] {
    const recommendations: string[] = [];
    const sequence = pattern.sequence.map(t => t.taskType).join(' → ');
    
    recommendations.push(
      `Use the sequence "${sequence}" for improved productivity`,
      `This sequence achieves ${(pattern.successMetrics.completionRate * 100).toFixed(1)}% completion rate`,
      `Average quality rating: ${pattern.successMetrics.averageQuality.toFixed(1)}/5`
    );

    if (pattern.contextFactors.breakIntervals.length > 0) {
      const avgBreak = pattern.contextFactors.breakIntervals.reduce((sum, b) => sum + b, 0) / pattern.contextFactors.breakIntervals.length;
      recommendations.push(`Optimal break duration between tasks: ${Math.round(avgBreak)} minutes`);
    }

    return recommendations;
  }

  private static countSequenceOccurrences(pattern: TaskSequencePattern, dailySequences: Map<string, any[]>): number {
    let count = 0;
    for (const [_, dayEvents] of dailySequences) {
      const sequences = this.extractTaskSequences(dayEvents, pattern.sequence.length);
      count += sequences.filter(seq => this.areSequencesSimilar(seq.sequence, pattern.sequence)).length;
    }
    return count;
  }

  private static identifyBreakPeriods(events: any[]): Array<{
    duration: number;
    type: 'short' | 'medium' | 'long' | 'meal' | 'exercise' | 'social';
    taskBefore?: any;
    taskAfter?: any;
    timestamp: Date;
  }> {
    const breaks: Array<{
      duration: number;
      type: 'short' | 'medium' | 'long' | 'meal' | 'exercise' | 'social';
      taskBefore?: any;
      taskAfter?: any;
      timestamp: Date;
    }> = [];

    for (let i = 1; i < events.length; i++) {
      const prevEvent = events[i - 1];
      const currentEvent = events[i];
      
      const prevEnd = new Date(prevEvent.endTime);
      const currentStart = new Date(currentEvent.startTime);
      const breakDuration = (currentStart.getTime() - prevEnd.getTime()) / (1000 * 60); // minutes

      // Only consider breaks between 5 minutes and 4 hours
      if (breakDuration >= 5 && breakDuration <= 240) {
        const breakType = this.classifyBreakType(breakDuration, prevEnd);
        
        breaks.push({
          duration: breakDuration,
          type: breakType,
          taskBefore: prevEvent,
          taskAfter: currentEvent,
          timestamp: prevEnd
        });
      }
    }

    return breaks;
  }

  private static classifyBreakType(duration: number, timestamp: Date): 'short' | 'medium' | 'long' | 'meal' | 'exercise' | 'social' {
    const hour = timestamp.getHours();
    
    // Meal times
    if ((hour >= 11 && hour <= 14) || (hour >= 17 && hour <= 20)) {
      if (duration >= 30 && duration <= 90) {
        return 'meal';
      }
    }
    
    // Exercise breaks (typically longer and at specific times)
    if (duration >= 45 && duration <= 120) {
      if ((hour >= 6 && hour <= 9) || (hour >= 17 && hour <= 20)) {
        return 'exercise';
      }
    }
    
    // Social breaks (longer breaks during social hours)
    if (duration >= 60 && (hour >= 15 && hour <= 17)) {
      return 'social';
    }
    
    // Duration-based classification
    if (duration <= 15) return 'short';
    if (duration <= 45) return 'medium';
    return 'long';
  }

  private static groupBreaksByDurationAndType(breaks: any[]): Map<string, any[]> {
    const groups = new Map<string, any[]>();

    breaks.forEach(breakPeriod => {
      // Round duration to nearest 5 minutes for grouping
      const roundedDuration = Math.round(breakPeriod.duration / 5) * 5;
      const key = this.createBreakKey(roundedDuration, breakPeriod.type);
      
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key)!.push(breakPeriod);
    });

    return groups;
  }

  private static createBreakKey(duration: number, type: string): string {
    return `${duration}|${type}`;
  }

  private static parseBreakKey(key: string): { duration: number; type: 'short' | 'medium' | 'long' | 'meal' | 'exercise' | 'social' } {
    const [durationStr, type] = key.split('|');
    return {
      duration: parseInt(durationStr),
      type: type as any
    };
  }

  private static calculateTaskMetrics(tasks: any[]): {
    averageQuality: number;
    averageEnergy: number;
    averageFocus: number;
  } | null {
    if (tasks.length === 0) return null;

    const validTasks = tasks.filter(task => task.habits && task.habits.length > 0);
    if (validTasks.length === 0) return null;

    const qualitySum = validTasks.reduce((sum, task) => sum + (task.habits[0]?.quality || 0), 0);
    const energySum = validTasks.reduce((sum, task) => sum + (task.habits[0]?.energyLevel || 0), 0);
    const focusSum = validTasks.reduce((sum, task) => sum + (task.habits[0]?.focusLevel || 0), 0);

    return {
      averageQuality: qualitySum / validTasks.length,
      averageEnergy: energySum / validTasks.length,
      averageFocus: focusSum / validTasks.length
    };
  }

  private static calculateOptimalBreakTiming(breaks: any[]): { afterMinutes: number; confidence: number } {
    // Analyze when breaks are most effective relative to task start times
    const taskDurations = breaks
      .map(b => b.taskBefore)
      .filter(Boolean)
      .map(task => {
        const start = new Date(task.startTime);
        const end = new Date(task.endTime);
        return (end.getTime() - start.getTime()) / (1000 * 60); // minutes
      });

    const averageDuration = taskDurations.length > 0 
      ? taskDurations.reduce((sum, d) => sum + d, 0) / taskDurations.length 
      : 60;

    return {
      afterMinutes: Math.round(averageDuration * 0.8), // Breaks seem most effective after 80% of average task duration
      confidence: Math.min(1, breaks.length / 5)
    };
  }

  private static calculateBreakAnalysisConfidence(analysis: BreakImpactAnalysis): number {
    // Confidence based on improvement magnitude and data quality
    const improvementMagnitude = Math.abs(analysis.improvement.overallBenefit);
    const dataQuality = analysis.optimalTiming.confidence;
    
    return Math.min(1, (improvementMagnitude + dataQuality) / 2);
  }

  private static generateBreakRecommendations(analysis: BreakImpactAnalysis): string[] {
    const recommendations: string[] = [];
    
    if (analysis.improvement.overallBenefit > 0.2) {
      recommendations.push(
        `Take ${analysis.breakDuration}-minute ${analysis.breakType} breaks to improve performance`,
        `Expected improvements: Quality +${(analysis.improvement.qualityImprovement * 100).toFixed(1)}%, Energy +${(analysis.improvement.energyImprovement * 100).toFixed(1)}%`
      );
    } else if (analysis.improvement.overallBenefit < -0.2) {
      recommendations.push(
        `Consider avoiding ${analysis.breakDuration}-minute ${analysis.breakType} breaks`,
        `These breaks tend to reduce performance by ${Math.abs(analysis.improvement.overallBenefit * 100).toFixed(1)}%`
      );
    }

    if (analysis.optimalTiming.confidence > 0.5) {
      recommendations.push(
        `Optimal timing: Take breaks after ${analysis.optimalTiming.afterMinutes} minutes of work`
      );
    }

    return recommendations;
  }

  private static analyzeDailyEnergyPattern(habits: any[]): Array<{
    hour: number;
    averageEnergy: number;
    variance: number;
  }> {
    const hourlyData = new Map<number, number[]>();

    habits.forEach(habit => {
      if (habit.energyLevel && habit.completedAt) {
        const hour = new Date(habit.completedAt).getHours();
        if (!hourlyData.has(hour)) {
          hourlyData.set(hour, []);
        }
        hourlyData.get(hour)!.push(habit.energyLevel);
      }
    });

    const pattern: Array<{ hour: number; averageEnergy: number; variance: number }> = [];

    for (let hour = 0; hour < 24; hour++) {
      const values = hourlyData.get(hour) || [];
      const averageEnergy = values.length > 0 ? values.reduce((sum, val) => sum + val, 0) / values.length : 3;
      const variance = values.length > 1 
        ? values.reduce((sum, val) => sum + Math.pow(val - averageEnergy, 2), 0) / (values.length - 1)
        : 0;
      
      pattern.push({ hour, averageEnergy, variance });
    }

    return pattern;
  }

  private static analyzeWeeklyEnergyPattern(habits: any[]): Array<{
    dayOfWeek: number;
    averageEnergy: number;
    variance: number;
  }> {
    const weeklyData = new Map<number, number[]>();

    habits.forEach(habit => {
      if (habit.energyLevel && habit.completedAt) {
        const dayOfWeek = new Date(habit.completedAt).getDay();
        if (!weeklyData.has(dayOfWeek)) {
          weeklyData.set(dayOfWeek, []);
        }
        weeklyData.get(dayOfWeek)!.push(habit.energyLevel);
      }
    });

    const pattern: Array<{ dayOfWeek: number; averageEnergy: number; variance: number }> = [];

    for (let day = 0; day < 7; day++) {
      const values = weeklyData.get(day) || [];
      const averageEnergy = values.length > 0 ? values.reduce((sum, val) => sum + val, 0) / values.length : 3;
      const variance = values.length > 1 
        ? values.reduce((sum, val) => sum + Math.pow(val - averageEnergy, 2), 0) / (values.length - 1)
        : 0;
      
      pattern.push({ dayOfWeek: day, averageEnergy, variance });
    }

    return pattern;
  }

  private static generateEnergyPredictionRecommendations(model: EnergyPredictionModel): string[] {
    const recommendations: string[] = [];

    // Find peak energy times
    const peakDailyHours = model.patterns.dailyCycle
      .sort((a, b) => b.averageEnergy - a.averageEnergy)
      .slice(0, 3);

    const peakWeeklyDays = model.patterns.weeklyCycle
      .sort((a, b) => b.averageEnergy - a.averageEnergy)
      .slice(0, 2);

    if (peakDailyHours.length > 0) {
      recommendations.push(
        `Your peak energy hours are typically ${peakDailyHours.map(h => `${h.hour}:00`).join(', ')}`,
        `Schedule your most demanding tasks during these high-energy periods`
      );
    }

    if (peakWeeklyDays.length > 0) {
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      recommendations.push(
        `Your highest energy days are ${peakWeeklyDays.map(d => dayNames[d.dayOfWeek]).join(' and ')}`,
        `Plan important work and challenging projects for these days`
      );
    }

    // Low energy warnings
    const lowEnergyPredictions = model.predictions.filter(p => p.predictedEnergy < 2.5);
    if (lowEnergyPredictions.length > 0) {
      recommendations.push(
        `${lowEnergyPredictions.length} low-energy periods predicted in the coming days`,
        `Consider lighter tasks, breaks, or energy-boosting activities during these times`
      );
    }

    return recommendations;
  }

  private static identifyRiskFactors(
    event: any, 
    contextFactors: any, 
    completionProbability: number
  ): string[] {
    const riskFactors: string[] = [];

    if (completionProbability < 0.3) {
      riskFactors.push('Very low completion probability');
    } else if (completionProbability < 0.6) {
      riskFactors.push('Below average completion probability');
    }

    if (contextFactors.currentEnergy && contextFactors.currentEnergy < 3) {
      riskFactors.push('Low current energy level');
    }

    if (contextFactors.scheduleDensity && contextFactors.scheduleDensity > 0.8) {
      riskFactors.push('High schedule density may cause fatigue');
    }

    const eventHour = new Date(event.startTime).getHours();
    if (eventHour < 7 || eventHour > 20) {
      riskFactors.push('Scheduled outside typical productive hours');
    }

    const duration = (new Date(event.endTime).getTime() - new Date(event.startTime).getTime()) / (1000 * 60);
    if (duration > 180) { // More than 3 hours
      riskFactors.push('Very long task duration may lead to fatigue');
    }

    if (event.priority === 'URGENT' && completionProbability < 0.7) {
      riskFactors.push('High-priority task with concerning completion probability');
    }

    return riskFactors;
  }

  private static generateCompletionRecommendations(
    event: any,
    contextFactors: any,
    completionProbability: number,
    riskFactors: string[]
  ): string[] {
    const recommendations: string[] = [];

    if (completionProbability < 0.6) {
      recommendations.push('Consider rescheduling this task to a more optimal time');
      
      if (contextFactors.currentEnergy && contextFactors.currentEnergy < 3) {
        recommendations.push('Take an energy-boosting break before starting this task');
      }
    }

    if (riskFactors.includes('High schedule density may cause fatigue')) {
      recommendations.push('Consider moving some tasks to reduce schedule density');
      recommendations.push('Plan for adequate breaks between tasks');
    }

    if (riskFactors.includes('Very long task duration may lead to fatigue')) {
      recommendations.push('Break this task into smaller, manageable chunks');
      recommendations.push('Schedule regular breaks during task execution');
    }

    if (completionProbability > 0.8) {
      recommendations.push('Excellent conditions for task completion - proceed as planned');
    }

    return recommendations;
  }

  private static async generateAlternativeSchedules(
    userId: string,
    event: any,
    completionModel: any
  ): Promise<Array<{
    startTime: Date;
    endTime: Date;
    improvedProbability: number;
    reasoning: string;
  }>> {
    const alternatives: Array<{
      startTime: Date;
      endTime: Date;
      improvedProbability: number;
      reasoning: string;
    }> = [];

    const originalStart = new Date(event.startTime);
    const originalEnd = new Date(event.endTime);
    const duration = originalEnd.getTime() - originalStart.getTime();

    // Try different hours on the same day
    for (let hourOffset of [-3, -2, -1, 1, 2, 3]) {
      const newStart = new Date(originalStart);
      newStart.setHours(originalStart.getHours() + hourOffset);
      
      if (newStart.getHours() >= 7 && newStart.getHours() <= 19) { // Within reasonable hours
        const newEnd = new Date(newStart.getTime() + duration);
        
        // Predict completion probability for new time
        const features = [
          duration / (1000 * 60), // duration in minutes
          newStart.getHours(),
          newStart.getDay(),
          { 'LOW': 1, 'MEDIUM': 2, 'HIGH': 3, 'URGENT': 4 }[event.priority] || 2,
          newStart.getDay() === 0 || newStart.getDay() === 6 ? 1 : 0,
          3, // default energy
          3, // default focus
          event.isAllDay ? 1 : 0
        ];

        const prediction = completionModel.predict(features);
        const newProbability = prediction.prediction as number;
        
        if (newProbability > 0.7) {
          alternatives.push({
            startTime: newStart,
            endTime: newEnd,
            improvedProbability: newProbability,
            reasoning: `${newStart.getHours()}:00 shows higher success rate based on your patterns`
          });
        }
      }
    }

    // Try next day at same time
    const nextDayStart = new Date(originalStart);
    nextDayStart.setDate(nextDayStart.getDate() + 1);
    const nextDayEnd = new Date(nextDayStart.getTime() + duration);

    const nextDayFeatures = [
      duration / (1000 * 60),
      nextDayStart.getHours(),
      nextDayStart.getDay(),
      { 'LOW': 1, 'MEDIUM': 2, 'HIGH': 3, 'URGENT': 4 }[event.priority] || 2,
      nextDayStart.getDay() === 0 || nextDayStart.getDay() === 6 ? 1 : 0,
      3, 3, event.isAllDay ? 1 : 0
    ];

    const nextDayPrediction = completionModel.predict(nextDayFeatures);
    const nextDayProbability = nextDayPrediction.prediction as number;

    if (nextDayProbability > 0.7) {
      alternatives.push({
        startTime: nextDayStart,
        endTime: nextDayEnd,
        improvedProbability: nextDayProbability,
        reasoning: 'Tomorrow may offer better completion conditions'
      });
    }

    return alternatives.sort((a, b) => b.improvedProbability - a.improvedProbability).slice(0, 3);
  }

  private static async saveProductivityPatterns(userId: string, patterns: Array<{
    type: string;
    confidence: number;
    strength: number;
    description: string;
    data: any;
    recommendations: string[];
    validityPeriod: { start: Date; end: Date };
    metadata: any;
  }>): Promise<void> {
    for (const pattern of patterns) {
      await prisma.productivityPattern.upsert({
        where: {
          userId_patternType: {
            userId,
            patternType: pattern.type
          }
        },
        create: {
          userId,
          patternType: pattern.type,
          timeFrame: 'dynamic',
          confidence: pattern.confidence,
          data: pattern.data,
          metadata: {
            strength: pattern.strength,
            description: pattern.description,
            recommendations: pattern.recommendations,
            ...pattern.metadata
          },
          validUntil: pattern.validityPeriod.end
        },
        update: {
          confidence: pattern.confidence,
          data: pattern.data,
          metadata: {
            strength: pattern.strength,
            description: pattern.description,
            recommendations: pattern.recommendations,
            ...pattern.metadata
          },
          validUntil: pattern.validityPeriod.end,
          updatedAt: new Date()
        }
      });
    }
  }
}