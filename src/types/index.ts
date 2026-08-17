export interface HousingRecord {
  longitude: number;
  latitude: number;
  housing_median_age: number;
  total_rooms: number;
  total_bedrooms: number;
  population: number;
  households: number;
  median_income: number;
  median_house_value: number;
  ocean_proximity: string;
}

export interface ClusteredRecord extends HousingRecord {
  cluster: number;
  distToCentroid?: number;
}

export interface ClusterInfo {
  id: number;
  centroid: { latitude: number; longitude: number };
  avgIncome: number;
  avgAge: number;
  avgPrice: number;
  count: number;
}

export interface PreprocessedData {
  features: number[][]; // normalized numerical features
  targets: number[];    // target prices (median_house_value)
  featureNames: string[];
}

export interface ModelMetrics {
  name: string;
  rmse: number;
  mae: number;
  r2: number;
}

export interface FeatureImportance {
  feature: string;
  importance: number;
}

export interface PredictionInput {
  longitude: number;
  latitude: number;
  housing_median_age: number;
  total_rooms: number;
  total_bedrooms: number;
  population: number;
  households: number;
  median_income: number;
  ocean_proximity: string;
}
