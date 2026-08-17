import type { ClusteredRecord, ModelMetrics, FeatureImportance } from '../types';
import { computeStats, preprocessRecord, getFeatureNames } from '../utils/preprocessing';
import type { PreprocessingStats } from '../utils/preprocessing';
import { LinearRegressionModel, RandomForestRegressor, GradientBoostingRegressor, calculateMetrics } from '../utils/models';

export interface TrainedModels {
  globalModels: {
    linear: LinearRegressionModel;
    forest: RandomForestRegressor;
    boosting: GradientBoostingRegressor;
  };
  clusterModels: Record<number, {
    linear: LinearRegressionModel;
    forest: RandomForestRegressor;
    boosting: GradientBoostingRegressor;
    bestAlgo: 'linear' | 'forest' | 'boosting';
  }>;
  globalMetrics: Record<string, ModelMetrics>;
  clusterMetrics: ModelMetrics; // combined metrics of cluster-wise prediction
  featureImportances: Record<string, FeatureImportance[]>;
  stats: PreprocessingStats;
  featureNames: string[];
}

export function trainModels(clusteredData: ClusteredRecord[]): TrainedModels {
  // Downsample to 2000 records for fast browser-based training
  const sampleSize = Math.min(2000, clusteredData.length);
  const shuffled = [...clusteredData].sort(() => 0.5 - Math.random());
  const trainingSample = shuffled.slice(0, sampleSize);

  // Split into train/test (80/20)
  const trainSplit = Math.floor(trainingSample.length * 0.8);
  const trainData = trainingSample.slice(0, trainSplit);
  const testData = trainingSample.slice(trainSplit);

  // Compute stats on training data
  const stats = computeStats(trainData);
  const featureNames = getFeatureNames(stats);

  // Preprocess datasets
  const preprocessSet = (data: ClusteredRecord[]) => {
    const X: number[][] = [];
    const y: number[] = [];
    const clusters: number[] = [];

    for (const r of data) {
      const prep = preprocessRecord(r, stats);
      X.push(prep.features);
      y.push(prep.target || 0);
      clusters.push(r.cluster);
    }
    return { X, y, clusters };
  };

  const trainSet = preprocessSet(trainData);
  const testSet = preprocessSet(testData);

  // --- Train Global Models ---
  const globalLinear = new LinearRegressionModel();
  const globalForest = new RandomForestRegressor(15, 6, 10);
  const globalBoosting = new GradientBoostingRegressor(15, 0.1, 4, 10);

  globalLinear.fit(trainSet.X, trainSet.y);
  globalForest.fit(trainSet.X, trainSet.y);
  globalBoosting.fit(trainSet.X, trainSet.y);

  // Evaluate Global Models
  const predLinear = globalLinear.predict(testSet.X);
  const predForest = globalForest.predict(testSet.X);
  const predBoosting = globalBoosting.predict(testSet.X);

  const metricsLinear = calculateMetrics(testSet.y, predLinear);
  const metricsForest = calculateMetrics(testSet.y, predForest);
  const metricsBoosting = calculateMetrics(testSet.y, predBoosting);

  // --- Train Cluster-Specific Models ---
  const uniqueClusters = Array.from(new Set(clusteredData.map(r => r.cluster)));
  const clusterModels: TrainedModels['clusterModels'] = {};

  for (const c of uniqueClusters) {
    // Filter train/test data for this cluster
    const clusterTrainIdxs = trainSet.clusters.map((val, idx) => val === c ? idx : -1).filter(idx => idx !== -1);
    const clusterTrainX = clusterTrainIdxs.map(idx => trainSet.X[idx]);
    const clusterTrainY = clusterTrainIdxs.map(idx => trainSet.y[idx]);

    // If too few samples, fallback to global models or simple linear model
    const cLinear = new LinearRegressionModel();
    const cForest = new RandomForestRegressor(10, 5, 5);
    const cBoosting = new GradientBoostingRegressor(10, 0.1, 3, 5);

    if (clusterTrainX.length > 5) {
      cLinear.fit(clusterTrainX, clusterTrainY);
      cForest.fit(clusterTrainX, clusterTrainY);
      cBoosting.fit(clusterTrainX, clusterTrainY);
    } else {
      // Fallback
      cLinear.fit(trainSet.X, trainSet.y);
      cForest.fit(trainSet.X, trainSet.y);
      cBoosting.fit(trainSet.X, trainSet.y);
    }

    // Determine the best algorithm for this cluster using validation split or training error
    // For simplicity, we choose based on which performs best on the train subset
    const predL = cLinear.predict(clusterTrainX);
    const predF = cForest.predict(clusterTrainX);
    const predB = cBoosting.predict(clusterTrainX);

    const rmseL = calculateMetrics(clusterTrainY, predL).rmse;
    const rmseF = calculateMetrics(clusterTrainY, predF).rmse;
    const rmseB = calculateMetrics(clusterTrainY, predB).rmse;

    let bestAlgo: 'linear' | 'forest' | 'boosting' = 'forest';
    if (rmseL <= rmseF && rmseL <= rmseB) bestAlgo = 'linear';
    else if (rmseB <= rmseL && rmseB <= rmseF) bestAlgo = 'boosting';

    clusterModels[c] = {
      linear: cLinear,
      forest: cForest,
      boosting: cBoosting,
      bestAlgo,
    };
  }

  // Evaluate Cluster-Wise Prediction Approach on test set
  const clusterPredictions: number[] = [];
  for (let i = 0; i < testSet.X.length; i++) {
    const c = testSet.clusters[i];
    const models = clusterModels[c];
    if (models) {
      const bestModel = models[models.bestAlgo];
      const pred = bestModel.predict([testSet.X[i]])[0];
      clusterPredictions.push(pred);
    } else {
      // Fallback to global forest
      clusterPredictions.push(predForest[i]);
    }
  }
  const clusterMetrics = calculateMetrics(testSet.y, clusterPredictions);

  // Compute Feature Importance for Random Forest & Gradient Boosting
  const fiForest = globalForest.getFeatureImportance(featureNames);
  const fiBoosting = globalBoosting.getFeatureImportance(featureNames);
  const fiLinear = globalLinear.getFeatureImportance(featureNames);

  return {
    globalModels: {
      linear: globalLinear,
      forest: globalForest,
      boosting: globalBoosting,
    },
    clusterModels,
    globalMetrics: {
      'Linear Regression': { name: 'Linear Regression', ...metricsLinear },
      'Random Forest': { name: 'Random Forest', ...metricsForest },
      'Gradient Boosting': { name: 'Gradient Boosting', ...metricsBoosting },
    },
    clusterMetrics: { name: 'Cluster-wise Ensemble', ...clusterMetrics },
    featureImportances: {
      'Random Forest': fiForest,
      'Gradient Boosting': fiBoosting,
      'Linear Regression': fiLinear,
    },
    stats,
    featureNames,
  };
}
