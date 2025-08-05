import { prisma } from '@/utils/database';
import { logger } from '@/utils/logger';
import { AppError } from '@/middleware/errorHandler';

/**
 * Statistical Analysis Service for Productivity Insights and Trend Detection
 * 
 * This service provides comprehensive statistical analysis including:
 * - Descriptive statistics and distributions
 * - Correlation analysis between variables
 * - Trend detection and seasonal patterns
 * - Statistical significance testing
 * - Productivity pattern analysis
 */

export interface DescriptiveStats {
  mean: number;
  median: number;
  mode: number[];
  standardDeviation: number;
  variance: number;
  min: number;
  max: number;
  range: number;
  quartiles: {
    q1: number;
    q2: number;
    q3: number;
    iqr: number;
  };
  skewness: number;
  kurtosis: number;
  confidenceInterval: {
    lower: number;
    upper: number;
    level: number;
  };
}

export interface CorrelationAnalysis {
  pearsonCorrelation: number;
  spearmanCorrelation: number;
  significance: {
    pValue: number;
    isSignificant: boolean;
    confidenceLevel: number;
  };
  interpretation: string;
}

export interface TrendAnalysis {
  direction: 'increasing' | 'decreasing' | 'stable';
  strength: number; // 0-1, how strong the trend is
  slope: number;
  rSquared: number;
  forecast: {
    nextPeriod: number;
    confidenceInterval: {
      lower: number;
      upper: number;
    };
  };
  significantChangePoints: Array<{
    timestamp: Date;
    value: number;
    type: 'increase' | 'decrease';
    magnitude: number;
  }>;
}

export interface SeasonalPatterns {
  hasSeasonality: boolean;
  seasonalityStrength: number;
  patterns: {
    daily: Array<{
      hour: number;
      averageValue: number;
      confidence: number;
    }>;
    weekly: Array<{
      dayOfWeek: number;
      dayName: string;
      averageValue: number;
      confidence: number;
    }>;
    monthly: Array<{
      dayOfMonth: number;
      averageValue: number;
      confidence: number;
    }>;
  };
  peakTimes: Array<{
    type: 'daily' | 'weekly' | 'monthly';
    period: string;
    value: number;
    rank: number;
  }>;
  recommendations: string[];
}

export interface ProductivityDistribution {
  completionRateDistribution: {
    excellent: number; // 90-100%
    good: number;      // 70-89%
    average: number;   // 50-69%
    poor: number;      // 30-49%
    veryPoor: number;  // 0-29%
  };
  timeUtilizationDistribution: {
    overloaded: number;  // >100%
    optimal: number;     // 80-100%
    moderate: number;    // 60-79%
    light: number;       // 40-59%
    minimal: number;     // 0-39%
  };
  energyLevelDistribution: {
    veryHigh: number; // 5
    high: number;     // 4
    medium: number;   // 3
    low: number;      // 2
    veryLow: number;  // 1
  };
  focusQualityDistribution: {
    excellent: number;
    good: number;
    average: number;
    poor: number;
    veryPoor: number;
  };
}

export interface StatisticalInsight {
  type: 'correlation' | 'trend' | 'anomaly' | 'pattern' | 'distribution';
  title: string;
  description: string;
  confidence: number;
  data: any;
  actionable: boolean;
  priority: 'high' | 'medium' | 'low';
  recommendations: string[];
}

/**
 * Main Statistical Analysis Service
 */
export class StatisticalAnalysisService {
  
  /**
   * Calculate comprehensive descriptive statistics
   */
  static calculateDescriptiveStats(values: number[], confidenceLevel: number = 0.95): DescriptiveStats {
    if (values.length === 0) {
      throw new Error('Cannot calculate statistics for empty dataset');
    }

    const sortedValues = [...values].sort((a, b) => a - b);
    const n = values.length;
    
    // Basic measures
    const mean = values.reduce((sum, val) => sum + val, 0) / n;
    const median = this.calculateMedian(sortedValues);
    const mode = this.calculateMode(values);
    const min = sortedValues[0];
    const max = sortedValues[n - 1];
    const range = max - min;

    // Variance and standard deviation
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / (n - 1);
    const standardDeviation = Math.sqrt(variance);

    // Quartiles
    const q1 = this.calculatePercentile(sortedValues, 25);
    const q2 = median;
    const q3 = this.calculatePercentile(sortedValues, 75);
    const iqr = q3 - q1;

    // Skewness (measure of asymmetry)
    const skewness = this.calculateSkewness(values, mean, standardDeviation);

    // Kurtosis (measure of tail heaviness)
    const kurtosis = this.calculateKurtosis(values, mean, standardDeviation);

    // Confidence interval for mean
    const standardError = standardDeviation / Math.sqrt(n);
    const tValue = this.getTValue(n - 1, confidenceLevel);
    const marginOfError = tValue * standardError;

    return {
      mean,
      median,
      mode,
      standardDeviation,
      variance,
      min,
      max,
      range,
      quartiles: {
        q1,
        q2,
        q3,
        iqr
      },
      skewness,
      kurtosis,
      confidenceInterval: {
        lower: mean - marginOfError,
        upper: mean + marginOfError,
        level: confidenceLevel
      }
    };
  }

  /**
   * Analyze correlation between two variables
   */
  static analyzeCorrelation(x: number[], y: number[]): CorrelationAnalysis {
    if (x.length !== y.length || x.length < 3) {
      throw new Error('Variables must have equal length and at least 3 observations');
    }

    const n = x.length;
    
    // Pearson correlation
    const pearsonCorrelation = this.calculatePearsonCorrelation(x, y);
    
    // Spearman correlation (rank-based)
    const spearmanCorrelation = this.calculateSpearmanCorrelation(x, y);
    
    // Statistical significance testing
    const tStatistic = pearsonCorrelation * Math.sqrt((n - 2) / (1 - pearsonCorrelation ** 2));
    const degreesOfFreedom = n - 2;
    const pValue = this.calculatePValue(tStatistic, degreesOfFreedom);
    const confidenceLevel = 0.05;
    const isSignificant = pValue < confidenceLevel;

    // Interpretation
    const interpretation = this.interpretCorrelation(pearsonCorrelation, isSignificant);

    return {
      pearsonCorrelation,
      spearmanCorrelation,
      significance: {
        pValue,
        isSignificant,
        confidenceLevel
      },
      interpretation
    };
  }

  /**
   * Perform trend analysis on time series data
   */
  static analyzeTrend(timeSeries: Array<{ timestamp: Date; value: number }>): TrendAnalysis {
    if (timeSeries.length < 3) {
      throw new Error('Need at least 3 data points for trend analysis');
    }

    const sortedData = timeSeries.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    const x = sortedData.map((_, index) => index);
    const y = sortedData.map(point => point.value);

    // Linear regression for trend
    const { slope, intercept, rSquared } = this.calculateLinearRegression(x, y);
    
    // Trend direction and strength
    const direction = slope > 0.01 ? 'increasing' : slope < -0.01 ? 'decreasing' : 'stable';
    const strength = Math.min(1, Math.abs(slope) / (Math.max(...y) - Math.min(...y)));

    // Forecast next period
    const nextX = x.length;
    const nextPrediction = slope * nextX + intercept;
    const residuals = y.map((val, i) => val - (slope * x[i] + intercept));
    const residualStd = Math.sqrt(residuals.reduce((sum, r) => sum + r * r, 0) / (residuals.length - 2));
    const forecastError = residualStd * Math.sqrt(1 + 1 / x.length + Math.pow(nextX - x.reduce((sum, val) => sum + val, 0) / x.length, 2) / x.reduce((sum, val) => sum + Math.pow(val - x.reduce((s, v) => s + v, 0) / x.length, 2), 0));

    // Detect significant change points
    const changePoints = this.detectChangePoints(sortedData);

    return {
      direction,
      strength,
      slope,
      rSquared,
      forecast: {
        nextPeriod: Math.max(0, nextPrediction),
        confidenceInterval: {
          lower: Math.max(0, nextPrediction - 1.96 * forecastError),
          upper: nextPrediction + 1.96 * forecastError
        }
      },
      significantChangePoints: changePoints
    };
  }

  /**
   * Analyze seasonal patterns in productivity data
   */
  static async analyzeSeasonalPatterns(userId: string): Promise<SeasonalPatterns> {
    try {
      // Get habit completion data for pattern analysis
      const habits = await prisma.habit.findMany({
        where: {
          userId,
          completedAt: { not: null },
          createdAt: { gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) } // Last 90 days
        },
        include: {
          event: true
        },
        orderBy: { completedAt: 'asc' }
      });

      if (habits.length < 14) {
        throw new AppError('Insufficient data for seasonal analysis (minimum 14 habits required)', 400);
      }

      // Daily patterns (by hour)
      const dailyPatterns = this.analyzeDailyPatterns(habits);
      
      // Weekly patterns (by day of week)
      const weeklyPatterns = this.analyzeWeeklyPatterns(habits);
      
      // Monthly patterns (by day of month)
      const monthlyPatterns = this.analyzeMonthlyPatterns(habits);

      // Calculate seasonality strength
      const seasonalityStrength = this.calculateSeasonalityStrength(dailyPatterns, weeklyPatterns);
      const hasSeasonality = seasonalityStrength > 0.3;

      // Identify peak times
      const peakTimes = this.identifyPeakTimes(dailyPatterns, weeklyPatterns, monthlyPatterns);

      // Generate recommendations
      const recommendations = this.generateSeasonalRecommendations(dailyPatterns, weeklyPatterns, peakTimes);

      return {
        hasSeasonality,
        seasonalityStrength,
        patterns: {
          daily: dailyPatterns,
          weekly: weeklyPatterns,
          monthly: monthlyPatterns
        },
        peakTimes,
        recommendations
      };

    } catch (error) {
      logger.error('Seasonal pattern analysis failed:', error);
      throw error instanceof AppError ? error : new AppError('Failed to analyze seasonal patterns', 500);
    }
  }

  /**
   * Analyze productivity distribution patterns
   */
  static async analyzeProductivityDistribution(userId: string): Promise<ProductivityDistribution> {
    try {
      const [events, habits] = await Promise.all([
        prisma.event.findMany({
          where: {
            userId,
            createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } // Last 30 days
          }
        }),
        prisma.habit.findMany({
          where: {
            userId,
            completedAt: { not: null },
            createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
          }
        })
      ]);

      // Completion rate distribution
      const dailyCompletionRates = this.calculateDailyCompletionRates(events);
      const completionRateDistribution = this.categorizeValues(dailyCompletionRates, [90, 70, 50, 30]);

      // Time utilization distribution
      const dailyTimeUtilization = this.calculateDailyTimeUtilization(events);
      const timeUtilizationDistribution = this.categorizeValues(dailyTimeUtilization, [100, 80, 60, 40]);

      // Energy level distribution
      const energyLevels = habits.filter(h => h.energyLevel).map(h => h.energyLevel!);
      const energyDistribution = this.categorizeDiscreteValues(energyLevels, [5, 4, 3, 2, 1]);

      // Focus quality distribution
      const focusLevels = habits.filter(h => h.focusLevel).map(h => h.focusLevel!);
      const focusDistribution = this.categorizeDiscreteValues(focusLevels, [5, 4, 3, 2, 1]);

      return {
        completionRateDistribution: {
          excellent: completionRateDistribution[0],
          good: completionRateDistribution[1],
          average: completionRateDistribution[2],
          poor: completionRateDistribution[3],
          veryPoor: completionRateDistribution[4]
        },
        timeUtilizationDistribution: {
          overloaded: timeUtilizationDistribution[0],
          optimal: timeUtilizationDistribution[1],
          moderate: timeUtilizationDistribution[2],
          light: timeUtilizationDistribution[3],
          minimal: timeUtilizationDistribution[4]
        },
        energyLevelDistribution: {
          veryHigh: energyDistribution[0],
          high: energyDistribution[1],
          medium: energyDistribution[2],
          low: energyDistribution[3],
          veryLow: energyDistribution[4]
        },
        focusQualityDistribution: {
          excellent: focusDistribution[0],
          good: focusDistribution[1],
          average: focusDistribution[2],
          poor: focusDistribution[3],
          veryPoor: focusDistribution[4]
        }
      };

    } catch (error) {
      logger.error('Productivity distribution analysis failed:', error);
      throw new AppError('Failed to analyze productivity distribution', 500);
    }
  }

  /**
   * Generate comprehensive statistical insights
   */
  static async generateStatisticalInsights(userId: string): Promise<StatisticalInsight[]> {
    try {
      const insights: StatisticalInsight[] = [];

      // Get user data
      const habits = await prisma.habit.findMany({
        where: {
          userId,
          completedAt: { not: null },
          createdAt: { gte: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000) }
        },
        include: { event: true },
        orderBy: { completedAt: 'asc' }
      });

      if (habits.length < 10) {
        return insights;
      }

      // Correlation insights
      const energyQualityInsight = this.analyzeEnergyQualityCorrelation(habits);
      if (energyQualityInsight) insights.push(energyQualityInsight);

      const timeEnergyInsight = this.analyzeTimeEnergyCorrelation(habits);
      if (timeEnergyInsight) insights.push(timeEnergyInsight);

      // Trend insights
      const productivityTrendInsight = await this.analyzeProductivityTrend(userId);
      if (productivityTrendInsight) insights.push(productivityTrendInsight);

      // Seasonal insights
      const seasonalPatterns = await this.analyzeSeasonalPatterns(userId);
      const seasonalInsights = this.generateSeasonalInsights(seasonalPatterns);
      insights.push(...seasonalInsights);

      // Anomaly detection insights
      const anomalyInsights = this.detectProductivityAnomalies(habits);
      insights.push(...anomalyInsights);

      return insights.sort((a, b) => b.confidence - a.confidence);

    } catch (error) {
      logger.error('Statistical insights generation failed:', error);
      throw new AppError('Failed to generate statistical insights', 500);
    }
  }

  // Helper methods for statistical calculations

  private static calculateMedian(sortedValues: number[]): number {
    const n = sortedValues.length;
    if (n % 2 === 0) {
      return (sortedValues[n / 2 - 1] + sortedValues[n / 2]) / 2;
    }
    return sortedValues[Math.floor(n / 2)];
  }

  private static calculateMode(values: number[]): number[] {
    const frequencyMap = new Map<number, number>();
    values.forEach(val => {
      frequencyMap.set(val, (frequencyMap.get(val) || 0) + 1);
    });

    const maxFrequency = Math.max(...frequencyMap.values());
    return Array.from(frequencyMap.entries())
      .filter(([_, freq]) => freq === maxFrequency)
      .map(([val, _]) => val);
  }

  private static calculatePercentile(sortedValues: number[], percentile: number): number {
    const index = (percentile / 100) * (sortedValues.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    
    if (lower === upper) {
      return sortedValues[lower];
    }
    
    const weight = index - lower;
    return sortedValues[lower] * (1 - weight) + sortedValues[upper] * weight;
  }

  private static calculateSkewness(values: number[], mean: number, standardDeviation: number): number {
    const n = values.length;
    const skewness = values.reduce((sum, val) => sum + Math.pow((val - mean) / standardDeviation, 3), 0) / n;
    return skewness;
  }

  private static calculateKurtosis(values: number[], mean: number, standardDeviation: number): number {
    const n = values.length;
    const kurtosis = values.reduce((sum, val) => sum + Math.pow((val - mean) / standardDeviation, 4), 0) / n;
    return kurtosis - 3; // Excess kurtosis (normal distribution = 0)
  }

  private static getTValue(degreesOfFreedom: number, confidenceLevel: number): number {
    // Simplified t-table lookup for common confidence levels
    const alpha = 1 - confidenceLevel;
    if (alpha === 0.05) { // 95% confidence
      if (degreesOfFreedom >= 30) return 1.96;
      if (degreesOfFreedom >= 20) return 2.086;
      if (degreesOfFreedom >= 10) return 2.228;
      return 2.571;
    }
    return 1.96; // Default to normal approximation
  }

  private static calculatePearsonCorrelation(x: number[], y: number[]): number {
    const n = x.length;
    const meanX = x.reduce((sum, val) => sum + val, 0) / n;
    const meanY = y.reduce((sum, val) => sum + val, 0) / n;

    let numerator = 0;
    let sumXSquares = 0;
    let sumYSquares = 0;

    for (let i = 0; i < n; i++) {
      const xDiff = x[i] - meanX;
      const yDiff = y[i] - meanY;
      numerator += xDiff * yDiff;
      sumXSquares += xDiff * xDiff;
      sumYSquares += yDiff * yDiff;
    }

    const denominator = Math.sqrt(sumXSquares * sumYSquares);
    return denominator === 0 ? 0 : numerator / denominator;
  }

  private static calculateSpearmanCorrelation(x: number[], y: number[]): number {
    const n = x.length;
    
    // Create rank arrays
    const rankX = this.getRanks(x);
    const rankY = this.getRanks(y);

    return this.calculatePearsonCorrelation(rankX, rankY);
  }

  private static getRanks(values: number[]): number[] {
    const indexed = values.map((val, index) => ({ val, index }));
    indexed.sort((a, b) => a.val - b.val);
    
    const ranks = new Array(values.length);
    for (let i = 0; i < indexed.length; i++) {
      ranks[indexed[i].index] = i + 1;
    }
    
    return ranks;
  }

  private static calculatePValue(tStatistic: number, degreesOfFreedom: number): number {
    // Simplified p-value calculation (approximation)
    const absT = Math.abs(tStatistic);
    if (absT > 2.576) return 0.01;
    if (absT > 1.96) return 0.05;
    if (absT > 1.645) return 0.10;
    return 0.20;
  }

  private static interpretCorrelation(correlation: number, isSignificant: boolean): string {
    if (!isSignificant) {
      return 'No statistically significant correlation detected';
    }

    const absCorr = Math.abs(correlation);
    const strength = absCorr > 0.7 ? 'strong' : absCorr > 0.3 ? 'moderate' : 'weak';
    const direction = correlation > 0 ? 'positive' : 'negative';
    
    return `${strength} ${direction} correlation (r = ${correlation.toFixed(3)})`;
  }

  private static calculateLinearRegression(x: number[], y: number[]): { slope: number; intercept: number; rSquared: number } {
    const n = x.length;
    const meanX = x.reduce((sum, val) => sum + val, 0) / n;
    const meanY = y.reduce((sum, val) => sum + val, 0) / n;

    let numerator = 0;
    let denominator = 0;

    for (let i = 0; i < n; i++) {
      const xDiff = x[i] - meanX;
      const yDiff = y[i] - meanY;
      numerator += xDiff * yDiff;
      denominator += xDiff * xDiff;
    }

    const slope = denominator === 0 ? 0 : numerator / denominator;
    const intercept = meanY - slope * meanX;

    // Calculate R-squared
    const totalSumSquares = y.reduce((sum, val) => sum + Math.pow(val - meanY, 2), 0);
    const residualSumSquares = y.reduce((sum, val, i) => {
      const predicted = slope * x[i] + intercept;
      return sum + Math.pow(val - predicted, 2);
    }, 0);

    const rSquared = totalSumSquares === 0 ? 0 : 1 - (residualSumSquares / totalSumSquares);

    return { slope, intercept, rSquared };
  }

  private static detectChangePoints(timeSeries: Array<{ timestamp: Date; value: number }>): Array<{
    timestamp: Date;
    value: number;
    type: 'increase' | 'decrease';
    magnitude: number;
  }> {
    const changePoints: Array<{
      timestamp: Date;
      value: number;
      type: 'increase' | 'decrease';
      magnitude: number;
    }> = [];

    if (timeSeries.length < 5) return changePoints;

    const windowSize = Math.max(3, Math.floor(timeSeries.length / 10));
    
    for (let i = windowSize; i < timeSeries.length - windowSize; i++) {
      const beforeWindow = timeSeries.slice(i - windowSize, i);
      const afterWindow = timeSeries.slice(i, i + windowSize);
      
      const beforeMean = beforeWindow.reduce((sum, point) => sum + point.value, 0) / beforeWindow.length;
      const afterMean = afterWindow.reduce((sum, point) => sum + point.value, 0) / afterWindow.length;
      
      const magnitude = Math.abs(afterMean - beforeMean);
      const threshold = this.calculateDynamicThreshold(timeSeries, i);
      
      if (magnitude > threshold) {
        changePoints.push({
          timestamp: timeSeries[i].timestamp,
          value: timeSeries[i].value,
          type: afterMean > beforeMean ? 'increase' : 'decrease',
          magnitude
        });
      }
    }

    return changePoints;
  }

  private static calculateDynamicThreshold(timeSeries: Array<{ timestamp: Date; value: number }>, currentIndex: number): number {
    const recentData = timeSeries.slice(Math.max(0, currentIndex - 10), currentIndex);
    const values = recentData.map(point => point.value);
    const std = Math.sqrt(values.reduce((sum, val) => sum + Math.pow(val - values.reduce((s, v) => s + v, 0) / values.length, 2), 0) / values.length);
    return Math.max(std * 1.5, 0.1); // Minimum threshold to avoid noise
  }

  private static analyzeDailyPatterns(habits: any[]): Array<{
    hour: number;
    averageValue: number;
    confidence: number;
  }> {
    const hourlyData = new Map<number, number[]>();

    habits.forEach(habit => {
      if (habit.completedAt && habit.quality) {
        const hour = new Date(habit.completedAt).getHours();
        if (!hourlyData.has(hour)) {
          hourlyData.set(hour, []);
        }
        hourlyData.get(hour)!.push(habit.quality);
      }
    });

    const patterns: Array<{
      hour: number;
      averageValue: number;
      confidence: number;
    }> = [];

    for (let hour = 0; hour < 24; hour++) {
      const values = hourlyData.get(hour) || [];
      const averageValue = values.length > 0 ? values.reduce((sum, val) => sum + val, 0) / values.length : 0;
      const confidence = Math.min(1, values.length / 5); // Confidence based on sample size
      
      patterns.push({ hour, averageValue, confidence });
    }

    return patterns;
  }

  private static analyzeWeeklyPatterns(habits: any[]): Array<{
    dayOfWeek: number;
    dayName: string;
    averageValue: number;
    confidence: number;
  }> {
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const weeklyData = new Map<number, number[]>();

    habits.forEach(habit => {
      if (habit.completedAt && habit.quality) {
        const dayOfWeek = new Date(habit.completedAt).getDay();
        if (!weeklyData.has(dayOfWeek)) {
          weeklyData.set(dayOfWeek, []);
        }
        weeklyData.get(dayOfWeek)!.push(habit.quality);
      }
    });

    const patterns: Array<{
      dayOfWeek: number;
      dayName: string;
      averageValue: number;
      confidence: number;
    }> = [];

    for (let day = 0; day < 7; day++) {
      const values = weeklyData.get(day) || [];
      const averageValue = values.length > 0 ? values.reduce((sum, val) => sum + val, 0) / values.length : 0;
      const confidence = Math.min(1, values.length / 3);
      
      patterns.push({
        dayOfWeek: day,
        dayName: dayNames[day],
        averageValue,
        confidence
      });
    }

    return patterns;
  }

  private static analyzeMonthlyPatterns(habits: any[]): Array<{
    dayOfMonth: number;
    averageValue: number;
    confidence: number;
  }> {
    const monthlyData = new Map<number, number[]>();

    habits.forEach(habit => {
      if (habit.completedAt && habit.quality) {
        const dayOfMonth = new Date(habit.completedAt).getDate();
        if (!monthlyData.has(dayOfMonth)) {
          monthlyData.set(dayOfMonth, []);
        }
        monthlyData.get(dayOfMonth)!.push(habit.quality);
      }
    });

    const patterns: Array<{
      dayOfMonth: number;
      averageValue: number;
      confidence: number;
    }> = [];

    for (let day = 1; day <= 31; day++) {
      const values = monthlyData.get(day) || [];
      const averageValue = values.length > 0 ? values.reduce((sum, val) => sum + val, 0) / values.length : 0;
      const confidence = Math.min(1, values.length / 2);
      
      patterns.push({ dayOfMonth: day, averageValue, confidence });
    }

    return patterns;
  }

  private static calculateSeasonalityStrength(
    dailyPatterns: Array<{ hour: number; averageValue: number; confidence: number }>,
    weeklyPatterns: Array<{ dayOfWeek: number; dayName: string; averageValue: number; confidence: number }>
  ): number {
    // Calculate coefficient of variation for each pattern type
    const dailyValues = dailyPatterns.filter(p => p.confidence > 0.3).map(p => p.averageValue);
    const weeklyValues = weeklyPatterns.filter(p => p.confidence > 0.3).map(p => p.averageValue);

    const dailyCV = this.calculateCoefficientOfVariation(dailyValues);
    const weeklyCV = this.calculateCoefficientOfVariation(weeklyValues);

    return Math.max(dailyCV, weeklyCV);
  }

  private static calculateCoefficientOfVariation(values: number[]): number {
    if (values.length === 0) return 0;
    
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    if (mean === 0) return 0;
    
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
    const standardDeviation = Math.sqrt(variance);
    
    return standardDeviation / mean;
  }

  private static identifyPeakTimes(
    dailyPatterns: Array<{ hour: number; averageValue: number; confidence: number }>,
    weeklyPatterns: Array<{ dayOfWeek: number; dayName: string; averageValue: number; confidence: number }>,
    monthlyPatterns: Array<{ dayOfMonth: number; averageValue: number; confidence: number }>
  ): Array<{
    type: 'daily' | 'weekly' | 'monthly';
    period: string;
    value: number;
    rank: number;
  }> {
    const peakTimes: Array<{
      type: 'daily' | 'weekly' | 'monthly';
      period: string;
      value: number;
      rank: number;
    }> = [];

    // Daily peaks
    const topDailyHours = dailyPatterns
      .filter(p => p.confidence > 0.3)
      .sort((a, b) => b.averageValue - a.averageValue)
      .slice(0, 3);

    topDailyHours.forEach((pattern, index) => {
      peakTimes.push({
        type: 'daily',
        period: `${pattern.hour}:00`,
        value: pattern.averageValue,
        rank: index + 1
      });
    });

    // Weekly peaks
    const topWeeklyDays = weeklyPatterns
      .filter(p => p.confidence > 0.3)
      .sort((a, b) => b.averageValue - a.averageValue)
      .slice(0, 3);

    topWeeklyDays.forEach((pattern, index) => {
      peakTimes.push({
        type: 'weekly',
        period: pattern.dayName,
        value: pattern.averageValue,
        rank: index + 1
      });
    });

    return peakTimes;
  }

  private static generateSeasonalRecommendations(
    dailyPatterns: Array<{ hour: number; averageValue: number; confidence: number }>,
    weeklyPatterns: Array<{ dayOfWeek: number; dayName: string; averageValue: number; confidence: number }>,
    peakTimes: Array<{ type: 'daily' | 'weekly' | 'monthly'; period: string; value: number; rank: number }>
  ): string[] {
    const recommendations: string[] = [];

    // Daily recommendations
    const bestDailyHours = peakTimes.filter(p => p.type === 'daily' && p.rank <= 2);
    if (bestDailyHours.length > 0) {
      recommendations.push(`Schedule your most important tasks during ${bestDailyHours.map(h => h.period).join(' and ')} for optimal performance.`);
    }

    // Weekly recommendations
    const bestWeeklyDays = peakTimes.filter(p => p.type === 'weekly' && p.rank <= 2);
    if (bestWeeklyDays.length > 0) {
      recommendations.push(`Plan demanding work on ${bestWeeklyDays.map(d => d.period).join(' and ')} when your productivity is typically highest.`);
    }

    // Energy optimization
    const lowEnergyHours = dailyPatterns
      .filter(p => p.confidence > 0.3 && p.averageValue < 3)
      .map(p => p.hour);
    
    if (lowEnergyHours.length > 0) {
      recommendations.push(`Consider lighter tasks or breaks during ${lowEnergyHours.slice(0, 2).map(h => `${h}:00`).join(' and ')} when energy tends to be lower.`);
    }

    return recommendations;
  }

  private static calculateDailyCompletionRates(events: any[]): number[] {
    const dailyRates = new Map<string, { completed: number; total: number }>();

    events.forEach(event => {
      const date = new Date(event.startTime).toDateString();
      if (!dailyRates.has(date)) {
        dailyRates.set(date, { completed: 0, total: 0 });
      }
      
      const dayData = dailyRates.get(date)!;
      dayData.total += 1;
      if (event.status === 'COMPLETED') {
        dayData.completed += 1;
      }
    });

    return Array.from(dailyRates.values()).map(data => 
      data.total > 0 ? (data.completed / data.total) * 100 : 0
    );
  }

  private static calculateDailyTimeUtilization(events: any[]): number[] {
    const dailyUtilization = new Map<string, number>();

    events.forEach(event => {
      const date = new Date(event.startTime).toDateString();
      const duration = (new Date(event.endTime).getTime() - new Date(event.startTime).getTime()) / (1000 * 60); // minutes
      
      dailyUtilization.set(date, (dailyUtilization.get(date) || 0) + duration);
    });

    const dailyAvailableTime = 16 * 60; // 16 hours in minutes
    return Array.from(dailyUtilization.values()).map(time => (time / dailyAvailableTime) * 100);
  }

  private static categorizeValues(values: number[], thresholds: number[]): number[] {
    const categories = new Array(thresholds.length + 1).fill(0);
    
    values.forEach(value => {
      let categoryIndex = thresholds.length; // Default to last category
      
      for (let i = 0; i < thresholds.length; i++) {
        if (value >= thresholds[i]) {
          categoryIndex = i;
          break;
        }
      }
      
      categories[categoryIndex] += 1;
    });

    // Convert to percentages
    const total = values.length;
    return categories.map(count => total > 0 ? (count / total) * 100 : 0);
  }

  private static categorizeDiscreteValues(values: number[], categories: number[]): number[] {
    const counts = new Array(categories.length).fill(0);
    
    values.forEach(value => {
      const index = categories.indexOf(value);
      if (index !== -1) {
        counts[index] += 1;
      }
    });

    // Convert to percentages
    const total = values.length;
    return counts.map(count => total > 0 ? (count / total) * 100 : 0);
  }

  // Insight generation methods

  private static analyzeEnergyQualityCorrelation(habits: any[]): StatisticalInsight | null {
    const validHabits = habits.filter(h => h.energyLevel && h.quality);
    if (validHabits.length < 10) return null;

    const energyLevels = validHabits.map(h => h.energyLevel);
    const qualityRatings = validHabits.map(h => h.quality);

    const correlation = this.analyzeCorrelation(energyLevels, qualityRatings);

    if (correlation.significance.isSignificant && Math.abs(correlation.pearsonCorrelation) > 0.3) {
      return {
        type: 'correlation',
        title: 'Energy-Quality Relationship',
        description: `Strong correlation detected between energy levels and task quality (r = ${correlation.pearsonCorrelation.toFixed(3)})`,
        confidence: Math.abs(correlation.pearsonCorrelation),
        data: correlation,
        actionable: true,
        priority: Math.abs(correlation.pearsonCorrelation) > 0.5 ? 'high' : 'medium',
        recommendations: [
          'Schedule high-priority tasks when your energy levels are typically highest',
          'Track your energy patterns to optimize task scheduling',
          'Consider energy-boosting activities before important work'
        ]
      };
    }

    return null;
  }

  private static analyzeTimeEnergyCorrelation(habits: any[]): StatisticalInsight | null {
    const validHabits = habits.filter(h => h.energyLevel && h.completedAt);
    if (validHabits.length < 10) return null;

    const hours = validHabits.map(h => new Date(h.completedAt).getHours());
    const energyLevels = validHabits.map(h => h.energyLevel);

    const correlation = this.analyzeCorrelation(hours, energyLevels);

    if (correlation.significance.isSignificant && Math.abs(correlation.pearsonCorrelation) > 0.25) {
      const direction = correlation.pearsonCorrelation > 0 ? 'increases' : 'decreases';
      
      return {
        type: 'correlation',
        title: 'Time-Energy Pattern',
        description: `Energy level ${direction} throughout the day (r = ${correlation.pearsonCorrelation.toFixed(3)})`,
        confidence: Math.abs(correlation.pearsonCorrelation),
        data: correlation,
        actionable: true,
        priority: 'medium',
        recommendations: [
          'Align your most demanding tasks with your natural energy cycle',
          'Consider adjusting your daily schedule based on energy patterns',
          'Track the relationship between time of day and your performance'
        ]
      };
    }

    return null;
  }

  private static async analyzeProductivityTrend(userId: string): Promise<StatisticalInsight | null> {
    try {
      const habits = await prisma.habit.findMany({
        where: {
          userId,
          completedAt: { not: null },
          quality: { not: null },
          createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
        },
        orderBy: { completedAt: 'asc' }
      });

      if (habits.length < 10) return null;

      const timeSeries = habits.map(h => ({
        timestamp: h.completedAt!,
        value: h.quality!
      }));

      const trendAnalysis = this.analyzeTrend(timeSeries);

      if (trendAnalysis.rSquared > 0.3 && Math.abs(trendAnalysis.slope) > 0.01) {
        const direction = trendAnalysis.direction;
        const strength = trendAnalysis.strength > 0.5 ? 'strong' : 'moderate';

        return {
          type: 'trend',
          title: `${strength} ${direction} productivity trend`,
          description: `Your productivity has been ${direction} over the past month with ${strength} consistency`,
          confidence: trendAnalysis.rSquared,
          data: trendAnalysis,
          actionable: true,
          priority: direction === 'decreasing' ? 'high' : 'medium',
          recommendations: direction === 'increasing' 
            ? ['Continue with current strategies that are working well', 'Consider what factors are contributing to your improvement']
            : ['Review recent changes that might be affecting your productivity', 'Consider adjusting your schedule or work environment']
        };
      }

      return null;
    } catch (error) {
      logger.error('Productivity trend analysis failed:', error);
      return null;
    }
  }

  private static generateSeasonalInsights(seasonalPatterns: SeasonalPatterns): StatisticalInsight[] {
    const insights: StatisticalInsight[] = [];

    if (seasonalPatterns.hasSeasonality && seasonalPatterns.seasonalityStrength > 0.4) {
      const peakTimes = seasonalPatterns.peakTimes.filter(p => p.rank === 1);
      
      insights.push({
        type: 'pattern',
        title: 'Strong Seasonal Productivity Patterns',
        description: `Significant productivity patterns detected with peak performance during ${peakTimes.map(p => p.period).join(' and ')}`,
        confidence: seasonalPatterns.seasonalityStrength,
        data: seasonalPatterns,
        actionable: true,
        priority: 'high',
        recommendations: seasonalPatterns.recommendations
      });
    }

    return insights;
  }

  private static detectProductivityAnomalies(habits: any[]): StatisticalInsight[] {
    const insights: StatisticalInsight[] = [];

    if (habits.length < 14) return insights;

    const qualityTimeSeries = habits
      .filter(h => h.quality && h.completedAt)
      .map(h => ({
        timestamp: h.completedAt,
        value: h.quality
      }));

    if (qualityTimeSeries.length >= 7) {
      const model = new (require('./machineLearningService').TimeSeriesModel)(7, 7);
      
      try {
        model.train(qualityTimeSeries);
        const anomalies = model.detectAnomalies(qualityTimeSeries, 1.5);

        if (anomalies.length > 0) {
          const recentAnomalies = anomalies.filter(a => 
            new Date(a.timestamp).getTime() > Date.now() - 7 * 24 * 60 * 60 * 1000
          );

          if (recentAnomalies.length > 0) {
            insights.push({
              type: 'anomaly',
              title: 'Unusual Productivity Patterns Detected',
              description: `${recentAnomalies.length} unusual productivity events detected in the past week`,
              confidence: 0.8,
              data: { anomalies: recentAnomalies },
              actionable: true,
              priority: 'medium',
              recommendations: [
                'Review what was different during these unusual periods',
                'Consider external factors that might have influenced performance',
                'Use insights to improve future productivity'
              ]
            });
          }
        }
      } catch (error) {
        // Model training failed, skip anomaly detection
      }
    }

    return insights;
  }
}