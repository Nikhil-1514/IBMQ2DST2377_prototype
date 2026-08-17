import Papa from 'papaparse';
import type { HousingRecord } from '../types';

export interface RawCSVRow {
  longitude?: string;
  latitude?: string;
  housing_median_age?: string;
  total_rooms?: string;
  total_bedrooms?: string;
  population?: string;
  households?: string;
  median_income?: string;
  median_house_value?: string;
  ocean_proximity?: string;
}

export function loadHousingData(): Promise<HousingRecord[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<RawCSVRow>('/data_set.csv', {
      download: true,
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          const cleanedData: HousingRecord[] = [];

          for (const row of results.data) {
            const longitude = parseFloat(row.longitude || '');
            const latitude = parseFloat(row.latitude || '');
            const housing_median_age = parseFloat(row.housing_median_age || '');
            const total_rooms = parseFloat(row.total_rooms || '');
            
            // Allow total_bedrooms to be parsed, handle potentially missing or invalid
            const total_bedrooms = parseFloat(row.total_bedrooms || '');
            const population = parseFloat(row.population || '');
            const households = parseFloat(row.households || '');
            const median_income = parseFloat(row.median_income || '');
            const median_house_value = parseFloat(row.median_house_value || '');
            const ocean_proximity = (row.ocean_proximity || '').trim();

            // Validate that required fields are present and are valid numbers
            if (
              isNaN(longitude) ||
              isNaN(latitude) ||
              isNaN(housing_median_age) ||
              isNaN(total_rooms) ||
              isNaN(total_bedrooms) || // drop if missing as per clean requirement
              isNaN(population) ||
              isNaN(households) ||
              isNaN(median_income) ||
              isNaN(median_house_value) ||
              !ocean_proximity
            ) {
              // Skip invalid rows
              continue;
            }

            cleanedData.push({
              longitude,
              latitude,
              housing_median_age,
              total_rooms,
              total_bedrooms,
              population,
              households,
              median_income,
              median_house_value,
              ocean_proximity,
            });
          }

          resolve(cleanedData);
        } catch (error) {
          reject(error);
        }
      },
      error: (error) => {
        reject(error);
      },
    });
  });
}
