import { useState, useEffect, useCallback } from 'react';
import type { HousingRecord, ClusteredRecord, ClusterInfo, PredictionInput } from '../types';
import { loadHousingData } from '../utils/dataLoader';
import { runKMeans, runDBSCAN, runAgglomerative } from '../utils/clustering';
import { trainModels } from '../services/mlService';
import type { TrainedModels } from '../services/mlService';
import { preprocessRecord } from '../utils/preprocessing';

export function useDataState() {
  const [rawData, setRawData] = useState<HousingRecord[]>([]);
  const [clusteredData, setClusteredData] = useState<ClusteredRecord[]>([]);
  const [centroids, setCentroids] = useState<{ latitude: number; longitude: number }[]>([]);
  const [clusterInfo, setClusterInfo] = useState<ClusterInfo[]>([]);
  
  const [clusterAlgorithm, setClusterAlgorithm] = useState<'kmeans' | 'dbscan' | 'agglomerative'>('kmeans');
  const [numClusters, setNumClusters] = useState<number>(5);
  
  const [trainedML, setTrainedML] = useState<TrainedModels | null>(null);
  
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Load initial CSV data
  useEffect(() => {
    let active = true;
    loadHousingData()
      .then((data) => {
        if (!active) return;
        setRawData(data);
      })
      .catch((err) => {
        if (!active) return;
        console.error(err);
        setError('Failed to load dataset. Please ensure data_set.csv is present in the project root.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Compute clustering and train models
  const executeClusteringAndML = useCallback((data: HousingRecord[], algo: typeof clusterAlgorithm, k: number) => {
    setLoading(true);
    // Execute clustering on a microtask to allow UI rendering of loading spinner
    setTimeout(() => {
      try {
        let result: { clusteredRecords: ClusteredRecord[]; centroids: { latitude: number; longitude: number }[] };
        
        if (algo === 'kmeans') {
          result = runKMeans(data, k);
        } else if (algo === 'dbscan') {
          result = runDBSCAN(data, k);
        } else {
          result = runAgglomerative(data, k);
        }

        const { clusteredRecords, centroids } = result;

        // Compute ClusterInfo (averages per cluster)
        const info: ClusterInfo[] = centroids.map((cent, cId) => {
          const clusterPoints = clusteredRecords.filter(r => r.cluster === cId);
          const count = clusterPoints.length;
          const avgIncome = count > 0 ? clusterPoints.reduce((acc, r) => acc + r.median_income, 0) / count : 0;
          const avgAge = count > 0 ? clusterPoints.reduce((acc, r) => acc + r.housing_median_age, 0) / count : 0;
          const avgPrice = count > 0 ? clusterPoints.reduce((acc, r) => acc + r.median_house_value, 0) / count : 0;

          return {
            id: cId,
            centroid: cent,
            avgIncome,
            avgAge,
            avgPrice,
            count,
          };
        });

        // Train ML Models on this clustering
        const mlModels = trainModels(clusteredRecords);

        setClusteredData(clusteredRecords);
        setCentroids(centroids);
        setClusterInfo(info);
        setTrainedML(mlModels);
        setLoading(false);
      } catch (err) {
        console.error(err);
        setError('Error performing clustering or training machine learning models.');
        setLoading(false);
      }
    }, 50);
  }, []);

  // Trigger when rawData finishes loading, or algorithms change
  useEffect(() => {
    if (rawData.length > 0) {
      executeClusteringAndML(rawData, clusterAlgorithm, numClusters);
    }
  }, [rawData, clusterAlgorithm, numClusters, executeClusteringAndML]);

  const changeClustering = useCallback((algo: typeof clusterAlgorithm, k: number) => {
    setClusterAlgorithm(algo);
    setNumClusters(k);
  }, []);

  // Predict utility function
  const predictPrice = useCallback((input: PredictionInput): {
    predictedPrice: number;
    assignedCluster: number;
    confidenceScore: number;
    similarHomesCount: number;
  } => {
    if (!trainedML || centroids.length === 0) {
      return { predictedPrice: 0, assignedCluster: 0, confidenceScore: 0, similarHomesCount: 0 };
    }

    // 1. Assign to closest cluster centroid
    let minDist = Infinity;
    let assignedCluster = 0;
    for (let i = 0; i < centroids.length; i++) {
      const dist = Math.sqrt(
        Math.pow(input.longitude - centroids[i].longitude, 2) +
        Math.pow(input.latitude - centroids[i].latitude, 2)
      );
      if (dist < minDist) {
        minDist = dist;
        assignedCluster = i;
      }
    }

    // 2. Preprocess input
    const stats = trainedML.stats;
    const { features } = preprocessRecord(input, stats);

    // 3. Make prediction using closest cluster's best model
    const clusterModelSet = trainedML.clusterModels[assignedCluster];
    let predictedPrice = 0;

    if (clusterModelSet) {
      const bestModel = clusterModelSet[clusterModelSet.bestAlgo];
      predictedPrice = bestModel.predict([features])[0];
    } else {
      // Fallback
      predictedPrice = trainedML.globalModels.forest.predict([features])[0];
    }

    // Clip predicted price to reasonable positive limits
    predictedPrice = Math.max(15000, Math.round(predictedPrice));

    // 4. Calculate similar homes count
    // Homes in same cluster with income +/- 1.5 and age +/- 5
    const similarHomes = clusteredData.filter(r => {
      return (
        r.cluster === assignedCluster &&
        Math.abs(r.median_income - input.median_income) <= 1.5 &&
        Math.abs(r.housing_median_age - input.housing_median_age) <= 5
      );
    });

    // 5. Confidence score
    // Based on distance to centroid compared to average distances inside this cluster
    const clusterPoints = clusteredData.filter(r => r.cluster === assignedCluster);
    const avgClusterDist = clusterPoints.reduce((acc, r) => acc + (r.distToCentroid || 0), 0) / (clusterPoints.length || 1);
    
    // Closer to centroid -> higher confidence (base it on normal deviaton)
    const ratio = minDist / (avgClusterDist || 1);
    let confidenceScore = Math.round(95 - ratio * 20);
    confidenceScore = Math.max(45, Math.min(98, confidenceScore));

    return {
      predictedPrice,
      assignedCluster,
      confidenceScore,
      similarHomesCount: similarHomes.length,
    };
  }, [trainedML, centroids, clusteredData]);

  return {
    rawData,
    clusteredData,
    centroids,
    clusterInfo,
    clusterAlgorithm,
    numClusters,
    trainedML,
    loading,
    error,
    changeClustering,
    predictPrice,
  };
}
export type DataState = ReturnType<typeof useDataState>;
