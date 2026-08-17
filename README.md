# IBM AI Internship Prototype — Real Estate Pricing & Geographic Micro-Market Clustering Dashboard

**Intern:** Nikhil  
**Project ID:** IBMQ2DST2377_prototype  
**Role:** AI & Machine Learning Research Intern  
**Organization:** IBM AI Research & Systems Lab  

---

## Project Overview

This repository contains a production-ready **Real Estate Pricing & Geographic Micro-Market Clustering Dashboard** built during the IBM Internship in AI. It serves as an interactive machine learning prototype for spatial segmentation and localized real estate valuations across California.

Rather than relying on static or mocked data, the entire analytics and inference pipeline operates on the live **California Housing Prices Dataset** (`data_set.csv`) loaded and parsed dynamically at runtime.

---

## Key Features

1. **Micro-Market Spatial Segmentation**:
   - Implements **K-Means**, **DBSCAN**, and **Agglomerative Hierarchical** clustering algorithms from scratch in pure TypeScript.
   - Segments geographic coordinates (longitude/latitude) into discrete pricing micro-markets.
2. **Localized Regressor Training**:
   - Implements dedicated regression architectures: **Linear Regression (OLS)**, **Decision Tree Regressor**, **Random Forest**, and **Gradient Boosting Regressor** in TypeScript.
   - Evaluates independent regression models for each micro-market cluster in real-time, providing localized coefficients.
3. **Interactive Valuations**:
   - Assigns user input parameters dynamically to the closest cluster centroid.
   - Queries the cluster's specific regressor ensemble to forecast valuations, returning a confidence index and database neighbor count.
4. **Interactive Visualization**:
   - Renders animated Recharts plotting geographic scatter maps, price distribution histograms, market size pies, and income-correlation graphs.
5. **Dynamic Insights Module**:
   - Analyzes pricing indexes, income ratios, and coastal multipliers dynamically from raw CSV values.

---

## Technical Architecture & File Directory

- `src/types/index.ts`: TypeScript structures for data records, metrics, and configurations.
- `src/utils/dataLoader.ts`: PapaParse implementation loading, cleaning, and validating CSV records at runtime.
- `src/utils/preprocessing.ts`: Standard scaling functions, one-hot category encoders, and mean-imputers.
- `src/utils/clustering.ts`: Clean, optimized implementations of K-Means, DBSCAN, and Agglomerative Linkage.
- `src/utils/models.ts`: Core OLS Ridge matrix solver, Decision Tree, Random Forest, and Gradient Boosting regressors.
- `src/services/mlService.ts`: Evaluates global vs cluster-wise ensemble metrics (RMSE, MAE, R²) and gathers dynamic feature importances.
- `src/hooks/useDataState.ts`: Custom state hook unifying parsing flows, recalculating clusters, training models, and predicting prices.
- `src/components/Layout.tsx`: Left sidebar and top headers styled in premium glassmorphic dark mode.
- `src/pages/`:
  - `Dashboard.tsx`: High-level KPIs and responsive charts.
  - `ClusteringPage.tsx`: Live cluster config sliders and spatial maps.
  - `PredictionPage.tsx`: Interactive specifications form for instant property valuations.
  - `ModelPerformance.tsx`: Comparative graphs and feature importances.
  - `Insights.tsx`: Dynamic geographic analytics.

---

## Getting Started

### Prerequisites

Ensure you have **Node.js** installed (v18.0.0+ recommended).

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/Nikhil-1514/IBMQ2DST2377_prototype.git
   cd IBMQ2DST2377_prototype
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:5173/](http://localhost:5173/) in your browser.

4. Build for production:
   ```bash
   npm run build
   ```
