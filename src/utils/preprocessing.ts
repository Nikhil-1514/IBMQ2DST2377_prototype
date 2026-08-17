import type { HousingRecord } from '../types';

export interface PreprocessingStats {
  means: Record<string, number>;
  stds: Record<string, number>;
  oceanCategories: string[];
}

export function computeStats(records: HousingRecord[]): PreprocessingStats {
  const numericKeys: (keyof HousingRecord)[] = [
    'longitude',
    'latitude',
    'housing_median_age',
    'total_rooms',
    'total_bedrooms',
    'population',
    'households',
    'median_income',
  ];

  const means: Record<string, number> = {};
  const stds: Record<string, number> = {};

  // Compute means
  for (const key of numericKeys) {
    let sum = 0;
    let count = 0;
    for (const r of records) {
      const val = r[key];
      if (typeof val === 'number' && !isNaN(val)) {
        sum += val;
        count++;
      }
    }
    means[key as string] = count > 0 ? sum / count : 0;
  }

  // Compute stds
  for (const key of numericKeys) {
    const mean = means[key as string];
    let sumSqDiff = 0;
    let count = 0;
    for (const r of records) {
      const val = r[key];
      if (typeof val === 'number' && !isNaN(val)) {
        sumSqDiff += Math.pow(val - mean, 2);
        count++;
      }
    }
    stds[key as string] = count > 1 ? Math.sqrt(sumSqDiff / (count - 1)) : 1;
  }

  // Get unique ocean_proximity categories
  const categoriesSet = new Set<string>();
  for (const r of records) {
    if (r.ocean_proximity) {
      categoriesSet.add(r.ocean_proximity.trim());
    }
  }
  const oceanCategories = Array.from(categoriesSet).sort();

  return { means, stds, oceanCategories };
}

export function preprocessRecord(
  record: Omit<HousingRecord, 'median_house_value'> & { median_house_value?: number },
  stats: PreprocessingStats
): { features: number[]; target?: number } {
  const numericKeys = [
    'longitude',
    'latitude',
    'housing_median_age',
    'total_rooms',
    'total_bedrooms',
    'population',
    'households',
    'median_income',
  ];

  const features: number[] = [];

  // 1. Standardize numeric columns (with imputation using mean if NaN)
  for (const key of numericKeys) {
    let val = record[key as keyof typeof record] as number;
    const mean = stats.means[key];
    const std = stats.stds[key];

    if (val === undefined || val === null || isNaN(val)) {
      val = mean; // Impute with mean
    }

    features.push((val - mean) / (std || 1));
  }

  // 2. One-hot encode ocean_proximity
  const category = (record.ocean_proximity || '').trim();
  for (const cat of stats.oceanCategories) {
    features.push(category === cat ? 1 : 0);
  }

  return {
    features,
    target: record.median_house_value,
  };
}

export function getFeatureNames(stats: PreprocessingStats): string[] {
  const base = [
    'longitude',
    'latitude',
    'housing_median_age',
    'total_rooms',
    'total_bedrooms',
    'population',
    'households',
    'median_income',
  ];
  const encoded = stats.oceanCategories.map(cat => `ocean_${cat.toLowerCase().replace(/[^a-z0-9]/g, '_')}`);
  return [...base, ...encoded];
}
