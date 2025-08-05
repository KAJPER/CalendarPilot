import { prisma } from '@/utils/database';
import { logger } from '@/utils/logger';
import { AppError } from '@/middleware/errorHandler';

/**
 * Machine Learning Service for Habit Pattern Recognition and Prediction
 * 
 * This service implements various ML algorithms for:
 * - Pattern recognition in user behavior
 * - Predictive modeling for task completion
 * - Energy level forecasting
 * - Optimal scheduling recommendations
 */

export interface TrainingData {
  features: number[][];
  labels: number[];
  timestamps: Date[];
  metadata?: Record<string, any>;
}

export interface ModelPerformance {
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  meanAbsoluteError?: number;
  rootMeanSquareError?: number;
  lastValidated: Date;
  sampleSize: number;
}

export interface PredictionResult {
  prediction: number | number[];
  confidence: number;
  features: string[];
  explanation?: string;
  alternativeScenarios?: Array<{
    scenario: string;
    prediction: number;
    confidence: number;
  }>;
}

/**
 * Linear Regression Model for time estimation and duration prediction
 */
export class LinearRegressionModel {
  private weights: number[] = [];
  private bias: number = 0;
  private trained: boolean = false;
  private featureNames: string[] = [];
  
  constructor(featureNames: string[] = []) {
    this.featureNames = featureNames;
  }

  /**
   * Train the linear regression model using gradient descent
   */
  train(X: number[][], y: number[], learningRate: number = 0.01, iterations: number = 1000): ModelPerformance {
    if (X.length === 0 || X[0].length === 0) {
      throw new Error('Training data cannot be empty');
    }

    const nFeatures = X[0].length;
    const nSamples = X.length;

    // Initialize weights and bias
    this.weights = new Array(nFeatures).fill(0);
    this.bias = 0;

    // Normalize features
    const normalizedX = this.normalizeFeatures(X);

    // Gradient descent
    for (let iter = 0; iter < iterations; iter++) {
      const predictions = normalizedX.map(sample => this.predict(sample).prediction as number);
      
      // Calculate gradients
      const dWeights = new Array(nFeatures).fill(0);
      let dBias = 0;

      for (let i = 0; i < nSamples; i++) {
        const error = predictions[i] - y[i];
        dBias += error;
        
        for (let j = 0; j < nFeatures; j++) {
          dWeights[j] += error * normalizedX[i][j];
        }
      }

      // Update weights and bias
      for (let j = 0; j < nFeatures; j++) {
        this.weights[j] -= (learningRate * dWeights[j]) / nSamples;
      }
      this.bias -= (learningRate * dBias) / nSamples;
    }

    this.trained = true;
    return this.evaluate(X, y);
  }

  /**
   * Make a prediction using the trained model
   */
  predict(features: number[]): PredictionResult {
    if (!this.trained) {
      throw new Error('Model must be trained before making predictions');
    }

    const normalizedFeatures = this.normalizeFeatures([features])[0];
    
    let prediction = this.bias;
    for (let i = 0; i < this.weights.length; i++) {
      prediction += this.weights[i] * normalizedFeatures[i];
    }

    // Calculate confidence based on feature consistency with training data
    const confidence = this.calculateConfidence(features);

    return {
      prediction: Math.max(0, prediction), // Ensure non-negative predictions for durations
      confidence,
      features: this.featureNames,
      explanation: this.generateExplanation(features, prediction)
    };
  }

  /**
   * Evaluate model performance
   */
  private evaluate(X: number[][], y: number[]): ModelPerformance {
    const predictions = X.map(sample => this.predict(sample).prediction as number);
    
    const mae = predictions.reduce((sum, pred, i) => sum + Math.abs(pred - y[i]), 0) / predictions.length;
    const rmse = Math.sqrt(predictions.reduce((sum, pred, i) => sum + Math.pow(pred - y[i], 2), 0) / predictions.length);
    
    // For regression, we calculate R² as accuracy metric
    const yMean = y.reduce((sum, val) => sum + val, 0) / y.length;
    const totalSumSquares = y.reduce((sum, val) => sum + Math.pow(val - yMean, 2), 0);
    const residualSumSquares = predictions.reduce((sum, pred, i) => sum + Math.pow(y[i] - pred, 2), 0);
    const rSquared = 1 - (residualSumSquares / totalSumSquares);

    return {
      accuracy: Math.max(0, rSquared),
      precision: rSquared, // R² for regression
      recall: rSquared,
      f1Score: rSquared,
      meanAbsoluteError: mae,
      rootMeanSquareError: rmse,
      lastValidated: new Date(),
      sampleSize: y.length
    };
  }

  private normalizeFeatures(X: number[][]): number[][] {
    if (X.length === 0) return [];
    
    const nFeatures = X[0].length;
    const means = new Array(nFeatures).fill(0);
    const stds = new Array(nFeatures).fill(0);

    // Calculate means
    for (let j = 0; j < nFeatures; j++) {
      means[j] = X.reduce((sum, sample) => sum + sample[j], 0) / X.length;
    }

    // Calculate standard deviations
    for (let j = 0; j < nFeatures; j++) {
      const variance = X.reduce((sum, sample) => sum + Math.pow(sample[j] - means[j], 2), 0) / X.length;
      stds[j] = Math.sqrt(variance) || 1; // Avoid division by zero
    }

    // Normalize
    return X.map(sample => 
      sample.map((value, j) => (value - means[j]) / stds[j])
    );
  }

  private calculateConfidence(features: number[]): number {
    // Simple confidence calculation based on feature magnitudes
    const avgFeature = features.reduce((sum, f) => sum + Math.abs(f), 0) / features.length;
    return Math.min(0.95, Math.max(0.1, 1 / (1 + avgFeature * 0.1)));
  }

  private generateExplanation(features: number[], prediction: number): string {
    const significantFeatures = features
      .map((value, index) => ({ name: this.featureNames[index] || `Feature ${index}`, value, weight: this.weights[index] }))
      .sort((a, b) => Math.abs(b.weight * b.value) - Math.abs(a.weight * a.value))
      .slice(0, 3);

    return `Prediction based on: ${significantFeatures.map(f => f.name).join(', ')}`;
  }

  serialize(): string {
    return JSON.stringify({
      weights: this.weights,
      bias: this.bias,
      trained: this.trained,
      featureNames: this.featureNames
    });
  }

  static deserialize(data: string): LinearRegressionModel {
    const parsed = JSON.parse(data);
    const model = new LinearRegressionModel(parsed.featureNames);
    model.weights = parsed.weights;
    model.bias = parsed.bias;
    model.trained = parsed.trained;
    return model;
  }
}

/**
 * Decision Tree Model for classification tasks (completion prediction, energy levels)
 */
export class DecisionTreeModel {
  private tree: any = null;
  private trained: boolean = false;
  private featureNames: string[] = [];
  private maxDepth: number;
  private minSamplesSplit: number;

  constructor(featureNames: string[] = [], maxDepth: number = 10, minSamplesSplit: number = 2) {
    this.featureNames = featureNames;
    this.maxDepth = maxDepth;
    this.minSamplesSplit = minSamplesSplit;
  }

  /**
   * Train the decision tree model
   */
  train(X: number[][], y: number[]): ModelPerformance {
    if (X.length === 0 || X[0].length === 0) {
      throw new Error('Training data cannot be empty');
    }

    this.tree = this.buildTree(X, y, 0);
    this.trained = true;
    
    return this.evaluate(X, y);
  }

  /**
   * Make a prediction using the trained model
   */
  predict(features: number[]): PredictionResult {
    if (!this.trained) {
      throw new Error('Model must be trained before making predictions');
    }

    const prediction = this.traverseTree(this.tree, features);
    const confidence = this.calculateNodeConfidence(this.tree, features);

    return {
      prediction,
      confidence,
      features: this.featureNames,
      explanation: this.generateTreeExplanation(this.tree, features)
    };
  }

  private buildTree(X: number[][], y: number[], depth: number): any {
    const nSamples = X.length;

    // Check stopping criteria
    if (depth >= this.maxDepth || nSamples < this.minSamplesSplit || this.isHomogeneous(y)) {
      return this.createLeafNode(y);
    }

    // Find best split
    const bestSplit = this.findBestSplit(X, y);
    if (!bestSplit) {
      return this.createLeafNode(y);
    }

    // Split data
    const { leftIndices, rightIndices } = this.splitData(X, bestSplit.featureIndex, bestSplit.threshold);
    
    if (leftIndices.length === 0 || rightIndices.length === 0) {
      return this.createLeafNode(y);
    }

    // Recursively build left and right subtrees
    const leftX = leftIndices.map(i => X[i]);
    const leftY = leftIndices.map(i => y[i]);
    const rightX = rightIndices.map(i => X[i]);
    const rightY = rightIndices.map(i => y[i]);

    return {
      featureIndex: bestSplit.featureIndex,
      threshold: bestSplit.threshold,
      left: this.buildTree(leftX, leftY, depth + 1),
      right: this.buildTree(rightX, rightY, depth + 1),
      samples: nSamples,
      gini: this.calculateGini(y)
    };
  }

  private findBestSplit(X: number[][], y: number[]): { featureIndex: number; threshold: number; gain: number } | null {
    let bestGain = 0;
    let bestSplit = null;
    const nFeatures = X[0].length;

    for (let featureIndex = 0; featureIndex < nFeatures; featureIndex++) {
      const featureValues = X.map(sample => sample[featureIndex]);
      const uniqueValues = [...new Set(featureValues)].sort((a, b) => a - b);

      for (let i = 0; i < uniqueValues.length - 1; i++) {
        const threshold = (uniqueValues[i] + uniqueValues[i + 1]) / 2;
        const gain = this.calculateInformationGain(X, y, featureIndex, threshold);

        if (gain > bestGain) {
          bestGain = gain;
          bestSplit = { featureIndex, threshold, gain };
        }
      }
    }

    return bestSplit;
  }

  private calculateInformationGain(X: number[][], y: number[], featureIndex: number, threshold: number): number {
    const parentGini = this.calculateGini(y);
    const { leftIndices, rightIndices } = this.splitData(X, featureIndex, threshold);

    if (leftIndices.length === 0 || rightIndices.length === 0) {
      return 0;
    }

    const leftY = leftIndices.map(i => y[i]);
    const rightY = rightIndices.map(i => y[i]);
    
    const leftGini = this.calculateGini(leftY);
    const rightGini = this.calculateGini(rightY);
    
    const leftWeight = leftIndices.length / y.length;
    const rightWeight = rightIndices.length / y.length;
    
    const weightedChildrenGini = leftWeight * leftGini + rightWeight * rightGini;
    
    return parentGini - weightedChildrenGini;
  }

  private calculateGini(y: number[]): number {
    if (y.length === 0) return 0;

    const classCounts = new Map<number, number>();
    y.forEach(label => {
      classCounts.set(label, (classCounts.get(label) || 0) + 1);
    });

    let gini = 1;
    const total = y.length;
    
    classCounts.forEach(count => {
      const probability = count / total;
      gini -= probability * probability;
    });

    return gini;
  }

  private splitData(X: number[][], featureIndex: number, threshold: number): { leftIndices: number[]; rightIndices: number[] } {
    const leftIndices: number[] = [];
    const rightIndices: number[] = [];

    X.forEach((sample, index) => {
      if (sample[featureIndex] <= threshold) {
        leftIndices.push(index);
      } else {
        rightIndices.push(index);
      }
    });

    return { leftIndices, rightIndices };
  }

  private createLeafNode(y: number[]): any {
    const classCounts = new Map<number, number>();
    y.forEach(label => {
      classCounts.set(label, (classCounts.get(label) || 0) + 1);
    });

    // Find majority class
    let majorityClass = 0;
    let maxCount = 0;
    classCounts.forEach((count, label) => {
      if (count > maxCount) {
        maxCount = count;
        majorityClass = label;
      }
    });

    return {
      isLeaf: true,
      prediction: majorityClass,
      samples: y.length,
      confidence: maxCount / y.length,
      classCounts
    };
  }

  private isHomogeneous(y: number[]): boolean {
    if (y.length <= 1) return true;
    const firstLabel = y[0];
    return y.every(label => label === firstLabel);
  }

  private traverseTree(node: any, features: number[]): number {
    if (node.isLeaf) {
      return node.prediction;
    }

    if (features[node.featureIndex] <= node.threshold) {
      return this.traverseTree(node.left, features);
    } else {
      return this.traverseTree(node.right, features);
    }
  }

  private calculateNodeConfidence(node: any, features: number[]): number {
    if (node.isLeaf) {
      return node.confidence;
    }

    if (features[node.featureIndex] <= node.threshold) {
      return this.calculateNodeConfidence(node.left, features);
    } else {
      return this.calculateNodeConfidence(node.right, features);
    }
  }

  private generateTreeExplanation(node: any, features: number[]): string {
    const path: string[] = [];
    let current = node;

    while (!current.isLeaf) {
      const featureName = this.featureNames[current.featureIndex] || `Feature ${current.featureIndex}`;
      const condition = features[current.featureIndex] <= current.threshold ? '<=' : '>';
      path.push(`${featureName} ${condition} ${current.threshold.toFixed(2)}`);
      
      current = features[current.featureIndex] <= current.threshold ? current.left : current.right;
    }

    return `Decision path: ${path.join(' → ')}`;
  }

  private evaluate(X: number[][], y: number[]): ModelPerformance {
    const predictions = X.map(sample => this.predict(sample).prediction as number);
    
    const correctPredictions = predictions.filter((pred, i) => pred === y[i]).length;
    const accuracy = correctPredictions / predictions.length;

    // Calculate precision, recall, and F1-score for each class
    const classes = [...new Set(y)];
    let avgPrecision = 0;
    let avgRecall = 0;

    classes.forEach(cls => {
      const truePositives = predictions.filter((pred, i) => pred === cls && y[i] === cls).length;
      const falsePositives = predictions.filter((pred, i) => pred === cls && y[i] !== cls).length;
      const falseNegatives = predictions.filter((pred, i) => pred !== cls && y[i] === cls).length;

      const precision = truePositives / (truePositives + falsePositives) || 0;
      const recall = truePositives / (truePositives + falseNegatives) || 0;
      
      avgPrecision += precision;
      avgRecall += recall;
    });

    avgPrecision /= classes.length;
    avgRecall /= classes.length;
    const f1Score = 2 * (avgPrecision * avgRecall) / (avgPrecision + avgRecall) || 0;

    return {
      accuracy,
      precision: avgPrecision,
      recall: avgRecall,
      f1Score,
      lastValidated: new Date(),
      sampleSize: y.length
    };
  }

  serialize(): string {
    return JSON.stringify({
      tree: this.tree,
      trained: this.trained,
      featureNames: this.featureNames,
      maxDepth: this.maxDepth,
      minSamplesSplit: this.minSamplesSplit
    });
  }

  static deserialize(data: string): DecisionTreeModel {
    const parsed = JSON.parse(data);
    const model = new DecisionTreeModel(parsed.featureNames, parsed.maxDepth, parsed.minSamplesSplit);
    model.tree = parsed.tree;
    model.trained = parsed.trained;
    return model;
  }
}

/**
 * Time Series Model for pattern recognition and trend analysis
 */
export class TimeSeriesModel {
  private model: any = null;
  private trained: boolean = false;
  private windowSize: number;
  private seasonality: number;

  constructor(windowSize: number = 7, seasonality: number = 7) {
    this.windowSize = windowSize;
    this.seasonality = seasonality;
  }

  /**
   * Train the time series model using exponential smoothing
   */
  train(timeSeries: { timestamp: Date; value: number }[]): ModelPerformance {
    if (timeSeries.length < this.windowSize) {
      throw new Error(`Time series data must have at least ${this.windowSize} points`);
    }

    // Sort by timestamp
    const sortedData = timeSeries.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    const values = sortedData.map(d => d.value);

    // Simple exponential smoothing parameters
    const alpha = 0.3; // Level smoothing
    const beta = 0.1;  // Trend smoothing
    const gamma = 0.1; // Seasonal smoothing

    // Initialize components
    let level = values[0];
    let trend = 0;
    const seasonal = new Array(this.seasonality).fill(0);
    
    // Calculate initial seasonal components
    if (values.length >= this.seasonality) {
      for (let i = 0; i < this.seasonality; i++) {
        const seasonalSum = values
          .filter((_, index) => index % this.seasonality === i)
          .reduce((sum, val) => sum + val, 0);
        const seasonalCount = Math.floor(values.length / this.seasonality);
        seasonal[i] = seasonalCount > 0 ? seasonalSum / seasonalCount - level : 0;
      }
    }

    // Train the model
    const fittedValues: number[] = [];
    
    for (let i = 0; i < values.length; i++) {
      const seasonalIndex = i % this.seasonality;
      const forecast = level + trend + seasonal[seasonalIndex];
      fittedValues.push(forecast);

      if (i > 0) {
        // Update components
        const newLevel = alpha * (values[i] - seasonal[seasonalIndex]) + (1 - alpha) * (level + trend);
        const newTrend = beta * (newLevel - level) + (1 - beta) * trend;
        seasonal[seasonalIndex] = gamma * (values[i] - newLevel) + (1 - gamma) * seasonal[seasonalIndex];
        
        level = newLevel;
        trend = newTrend;
      }
    }

    this.model = { level, trend, seasonal, alpha, beta, gamma };
    this.trained = true;

    return this.evaluate(values, fittedValues);
  }

  /**
   * Forecast future values
   */
  forecast(steps: number = 1): PredictionResult {
    if (!this.trained) {
      throw new Error('Model must be trained before forecasting');
    }

    const predictions: number[] = [];
    let currentLevel = this.model.level;
    let currentTrend = this.model.trend;

    for (let i = 0; i < steps; i++) {
      const seasonalIndex = i % this.seasonality;
      const prediction = currentLevel + (i + 1) * currentTrend + this.model.seasonal[seasonalIndex];
      predictions.push(Math.max(0, prediction));
      
      // Update for next prediction (simple progression)
      currentLevel += currentTrend;
    }

    return {
      prediction: steps === 1 ? predictions[0] : predictions,
      confidence: this.calculateForecastConfidence(steps),
      features: ['level', 'trend', 'seasonality'],
      explanation: `Forecast based on level=${currentLevel.toFixed(2)}, trend=${currentTrend.toFixed(2)}`
    };
  }

  /**
   * Detect anomalies in the time series
   */
  detectAnomalies(timeSeries: { timestamp: Date; value: number }[], threshold: number = 2): Array<{
    timestamp: Date;
    value: number;
    expected: number;
    anomalyScore: number;
  }> {
    if (!this.trained) {
      throw new Error('Model must be trained before detecting anomalies');
    }

    const anomalies: Array<{
      timestamp: Date;
      value: number;
      expected: number;
      anomalyScore: number;
    }> = [];

    timeSeries.forEach((point, index) => {
      const seasonalIndex = index % this.seasonality;
      const expected = this.model.level + this.model.trend * index + this.model.seasonal[seasonalIndex];
      const anomalyScore = Math.abs(point.value - expected) / Math.max(1, expected);

      if (anomalyScore > threshold) {
        anomalies.push({
          timestamp: point.timestamp,
          value: point.value,
          expected,
          anomalyScore
        });
      }
    });

    return anomalies;
  }

  private evaluate(actual: number[], fitted: number[]): ModelPerformance {
    const n = actual.length;
    const mae = actual.reduce((sum, val, i) => sum + Math.abs(val - fitted[i]), 0) / n;
    const rmse = Math.sqrt(actual.reduce((sum, val, i) => sum + Math.pow(val - fitted[i], 2), 0) / n);
    
    // Mean Absolute Percentage Error
    const mape = actual.reduce((sum, val, i) => {
      if (val !== 0) {
        return sum + Math.abs((val - fitted[i]) / val);
      }
      return sum;
    }, 0) / n;

    const accuracy = Math.max(0, 1 - mape);

    return {
      accuracy,
      precision: accuracy,
      recall: accuracy,
      f1Score: accuracy,
      meanAbsoluteError: mae,
      rootMeanSquareError: rmse,
      lastValidated: new Date(),
      sampleSize: n
    };
  }

  private calculateForecastConfidence(steps: number): number {
    // Confidence decreases with forecast horizon
    return Math.max(0.1, 0.9 - (steps - 1) * 0.1);
  }

  serialize(): string {
    return JSON.stringify({
      model: this.model,
      trained: this.trained,
      windowSize: this.windowSize,
      seasonality: this.seasonality
    });
  }

  static deserialize(data: string): TimeSeriesModel {
    const parsed = JSON.parse(data);
    const model = new TimeSeriesModel(parsed.windowSize, parsed.seasonality);
    model.model = parsed.model;
    model.trained = parsed.trained;
    return model;
  }
}

/**
 * Main Machine Learning Service
 */
export class MachineLearningService {
  /**
   * Create and train a time estimation model
   */
  static async createTimeEstimationModel(userId: string): Promise<string> {
    try {
      const habits = await prisma.habit.findMany({
        where: {
          userId,
          actualDuration: { not: null },
          expectedDuration: { not: null },
          completedAt: { not: null }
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

      if (habits.length < 10) {
        throw new AppError('Insufficient data for model training (minimum 10 completed habits required)', 400);
      }

      // Extract features
      const features: number[][] = [];
      const labels: number[] = [];

      habits.forEach(habit => {
        if (habit.actualDuration && habit.expectedDuration && habit.event) {
          const eventStart = new Date(habit.event.startTime);
          const hourOfDay = eventStart.getHours();
          const dayOfWeek = eventStart.getDay();
          const priorityValue = { 'LOW': 1, 'MEDIUM': 2, 'HIGH': 3, 'URGENT': 4 }[habit.event.priority] || 2;
          
          features.push([
            habit.expectedDuration,
            hourOfDay,
            dayOfWeek,
            priorityValue,
            habit.energyLevel || 3,
            habit.focusLevel || 3,
            habit.interruptions || 0,
            habit.difficultyRating || 3
          ]);
          
          labels.push(habit.actualDuration);
        }
      });

      const featureNames = [
        'expected_duration', 'hour_of_day', 'day_of_week', 'priority',
        'energy_level', 'focus_level', 'interruptions', 'difficulty'
      ];

      // Train model
      const model = new LinearRegressionModel(featureNames);
      const performance = model.train(features, labels);

      // Save model to database
      await prisma.userLearningModel.upsert({
        where: {
          userId_modelType: {
            userId,
            modelType: 'time_estimation'
          }
        },
        create: {
          userId,
          modelType: 'time_estimation',
          modelData: { serialized: model.serialize() },
          performance: performance,
          trainingData: {
            sampleSize: features.length,
            featureNames,
            lastTrainingDate: new Date()
          }
        },
        update: {
          modelData: { serialized: model.serialize() },
          performance: performance,
          trainingData: {
            sampleSize: features.length,
            featureNames,
            lastTrainingDate: new Date()
          },
          lastTrained: new Date(),
          version: { increment: 1 }
        }
      });

      logger.info(`Time estimation model trained for user ${userId}`, { performance });
      return model.serialize();

    } catch (error) {
      logger.error('Time estimation model training failed:', error);
      throw error instanceof AppError ? error : new AppError('Failed to train time estimation model', 500);
    }
  }

  /**
   * Create and train a completion probability model
   */
  static async createCompletionProbabilityModel(userId: string): Promise<string> {
    try {
      const events = await prisma.event.findMany({
        where: {
          userId,
          createdAt: { gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) } // Last 90 days
        },
        include: {
          category: true,
          habits: true
        },
        orderBy: { startTime: 'asc' }
      });

      if (events.length < 20) {
        throw new AppError('Insufficient data for model training (minimum 20 events required)', 400);
      }

      // Extract features and labels
      const features: number[][] = [];
      const labels: number[] = [];

      events.forEach(event => {
        const eventStart = new Date(event.startTime);
        const eventEnd = new Date(event.endTime);
        const duration = (eventEnd.getTime() - eventStart.getTime()) / (1000 * 60); // minutes
        const hourOfDay = eventStart.getHours();
        const dayOfWeek = eventStart.getDay();
        const priorityValue = { 'LOW': 1, 'MEDIUM': 2, 'HIGH': 3, 'URGENT': 4 }[event.priority] || 2;
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6 ? 1 : 0;
        
        // Get average energy and focus from habits if available
        const habit = event.habits[0];
        const energyLevel = habit?.energyLevel || 3;
        const focusLevel = habit?.focusLevel || 3;

        features.push([
          duration,
          hourOfDay,
          dayOfWeek,
          priorityValue,
          isWeekend,
          energyLevel,
          focusLevel,
          event.isAllDay ? 1 : 0
        ]);

        labels.push(event.status === 'COMPLETED' ? 1 : 0);
      });

      const featureNames = [
        'duration', 'hour_of_day', 'day_of_week', 'priority',
        'is_weekend', 'energy_level', 'focus_level', 'is_all_day'
      ];

      // Train model
      const model = new DecisionTreeModel(featureNames);
      const performance = model.train(features, labels);

      // Save model to database
      await prisma.userLearningModel.upsert({
        where: {
          userId_modelType: {
            userId,
            modelType: 'completion_probability'
          }
        },
        create: {
          userId,
          modelType: 'completion_probability',
          modelData: { serialized: model.serialize() },
          performance: performance,
          trainingData: {
            sampleSize: features.length,
            featureNames,
            lastTrainingDate: new Date()
          }
        },
        update: {
          modelData: { serialized: model.serialize() },
          performance: performance,
          trainingData: {
            sampleSize: features.length,
            featureNames,
            lastTrainingDate: new Date()
          },
          lastTrained: new Date(),
          version: { increment: 1 }
        }
      });

      logger.info(`Completion probability model trained for user ${userId}`, { performance });
      return model.serialize();

    } catch (error) {
      logger.error('Completion probability model training failed:', error);
      throw error instanceof AppError ? error : new AppError('Failed to train completion probability model', 500);
    }
  }

  /**
   * Create and train an energy prediction model
   */
  static async createEnergyPredictionModel(userId: string): Promise<string> {
    try {
      const habits = await prisma.habit.findMany({
        where: {
          userId,
          energyLevel: { not: null },
          completedAt: { not: null }
        },
        include: {
          event: true
        },
        orderBy: { completedAt: 'asc' }
      });

      if (habits.length < 15) {
        throw new AppError('Insufficient data for model training (minimum 15 habits with energy ratings required)', 400);
      }

      // Convert to time series format
      const timeSeries = habits.map(habit => ({
        timestamp: habit.completedAt!,
        value: habit.energyLevel!
      }));

      // Train time series model
      const model = new TimeSeriesModel(7, 7); // Weekly patterns
      const performance = model.train(timeSeries);

      // Save model to database
      await prisma.userLearningModel.upsert({
        where: {
          userId_modelType: {
            userId,
            modelType: 'energy_prediction'
          }
        },
        create: {
          userId,
          modelType: 'energy_prediction',
          modelData: { serialized: model.serialize() },
          performance: performance,
          trainingData: {
            sampleSize: timeSeries.length,
            lastTrainingDate: new Date()
          }
        },
        update: {
          modelData: { serialized: model.serialize() },
          performance: performance,
          trainingData: {
            sampleSize: timeSeries.length,
            lastTrainingDate: new Date()
          },
          lastTrained: new Date(),
          version: { increment: 1 }
        }
      });

      logger.info(`Energy prediction model trained for user ${userId}`, { performance });
      return model.serialize();

    } catch (error) {
      logger.error('Energy prediction model training failed:', error);
      throw error instanceof AppError ? error : new AppError('Failed to train energy prediction model', 500);
    }
  }

  /**
   * Get or train all models for a user
   */
  static async trainAllModels(userId: string): Promise<{
    timeEstimation: string;
    completionProbability: string;
    energyPrediction: string;
  }> {
    try {
      const [timeEstimation, completionProbability, energyPrediction] = await Promise.all([
        this.createTimeEstimationModel(userId),
        this.createCompletionProbabilityModel(userId),
        this.createEnergyPredictionModel(userId)
      ]);

      return {
        timeEstimation,
        completionProbability,
        energyPrediction
      };
    } catch (error) {
      logger.error('Failed to train all models:', error);
      throw error instanceof AppError ? error : new AppError('Failed to train machine learning models', 500);
    }
  }

  /**
   * Get a trained model from the database
   */
  static async getModel(userId: string, modelType: string): Promise<LinearRegressionModel | DecisionTreeModel | TimeSeriesModel | null> {
    try {
      const modelRecord = await prisma.userLearningModel.findFirst({
        where: {
          userId,
          modelType,
          isActive: true
        },
        orderBy: { lastTrained: 'desc' }
      });

      if (!modelRecord) {
        return null;
      }

      const serializedModel = (modelRecord.modelData as any).serialized;
      
      switch (modelType) {
        case 'time_estimation':
          return LinearRegressionModel.deserialize(serializedModel);
        case 'completion_probability':
          return DecisionTreeModel.deserialize(serializedModel);
        case 'energy_prediction':
          return TimeSeriesModel.deserialize(serializedModel);
        default:
          throw new Error(`Unknown model type: ${modelType}`);
      }
    } catch (error) {
      logger.error('Failed to get model:', error);
      return null;
    }
  }

  /**
   * Make a prediction using a trained model
   */
  static async makePrediction(
    userId: string,
    modelType: string,
    features: number[] | { timestamp: Date; value: number }[]
  ): Promise<PredictionResult | null> {
    try {
      const model = await this.getModel(userId, modelType);
      if (!model) {
        return null;
      }

      if (modelType === 'energy_prediction' && model instanceof TimeSeriesModel) {
        return model.forecast(1);
      } else if (Array.isArray(features) && typeof features[0] === 'number') {
        return (model as LinearRegressionModel | DecisionTreeModel).predict(features as number[]);
      }

      return null;
    } catch (error) {
      logger.error('Prediction failed:', error);
      return null;
    }
  }
}