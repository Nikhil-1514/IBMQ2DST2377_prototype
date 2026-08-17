// TypeScript implementations of Linear Regression, Random Forest, and Gradient Boosting.

// Basic Matrix Transpose & Multiply for Linear Regression
function transpose(A: number[][]): number[][] {
  const m = A.length;
  const n = A[0].length;
  const AT: number[][] = Array.from({ length: n }, () => new Array(m));
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      AT[j][i] = A[i][j];
    }
  }
  return AT;
}

function multiply(A: number[][], B: number[][]): number[][] {
  const m = A.length;
  const n = A[0].length;
  const p = B[0].length;
  const C: number[][] = Array.from({ length: m }, () => new Array(p).fill(0));
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < p; j++) {
      let sum = 0;
      for (let k = 0; k < n; k++) {
        sum += A[i][k] * B[k][j];
      }
      C[i][j] = sum;
    }
  }
  return C;
}

// Invert matrix using Gaussian elimination with pivoting
function invert(A: number[][]): number[][] | null {
  const n = A.length;
  const B: number[][] = Array.from({ length: n }, (_, i) => {
    const row = [...A[i]];
    const identity = new Array(n).fill(0);
    identity[i] = 1;
    return [...row, ...identity];
  });

  for (let i = 0; i < n; i++) {
    // Find pivot row
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(B[k][i]) > Math.abs(B[maxRow][i])) {
        maxRow = k;
      }
    }

    // Swap rows
    const temp = B[i];
    B[i] = B[maxRow];
    B[maxRow] = temp;

    const pivot = B[i][i];
    if (Math.abs(pivot) < 1e-10) {
      return null; // Singular matrix
    }

    // Normalize pivot row
    for (let j = i; j < 2 * n; j++) {
      B[i][j] /= pivot;
    }

    // Eliminate column elements in other rows
    for (let k = 0; k < n; k++) {
      if (k !== i) {
        const factor = B[k][i];
        for (let j = i; j < 2 * n; j++) {
          B[k][j] -= factor * B[i][j];
        }
      }
    }
  }

  // Extract inverted matrix
  return B.map(row => row.slice(n));
}

// Interface for regression models
export interface Regressor {
  fit(X: number[][], y: number[]): void;
  predict(X: number[][]): number[];
  getFeatureImportance?(featureNames: string[]): { feature: string; importance: number }[];
}

// 1. Linear Regression (Ordinary Least Squares) with L2 Ridge Regularization (to avoid singularity)
export class LinearRegressionModel implements Regressor {
  private weights: number[] = [];

  fit(X: number[][], y: number[]): void {
    if (X.length === 0 || X[0].length === 0) return;

    // Add bias column
    const X_bias = X.map(row => [1, ...row]);

    // Compute (XT * X + lambda * I)^-1 * XT * y
    const XT = transpose(X_bias);
    const XTX = multiply(XT, X_bias);

    // Ridge regularization lambda
    const lambda = 0.1;
    for (let i = 0; i < XTX.length; i++) {
      XTX[i][i] += lambda;
    }

    const invXTX = invert(XTX);
    if (!invXTX) {
      // Fallback to Gradient Descent if matrix inversion fails
      this.fitGradientDescent(X_bias, y);
      return;
    }

    const y_mat = y.map(val => [val]);
    const XT_y = multiply(XT, y_mat);
    const weights_mat = multiply(invXTX, XT_y);

    this.weights = weights_mat.map(row => row[0]);
  }

  private fitGradientDescent(X_bias: number[][], y: number[]) {
    const p = X_bias[0].length;
    this.weights = new Array(p).fill(0);
    const lr = 0.01;
    const iterations = 500;

    for (let iter = 0; iter < iterations; iter++) {
      const grads = new Array(p).fill(0);
      for (let i = 0; i < X_bias.length; i++) {
        let pred = 0;
        for (let j = 0; j < p; j++) pred += X_bias[i][j] * this.weights[j];
        const diff = pred - y[i];
        for (let j = 0; j < p; j++) grads[j] += diff * X_bias[i][j];
      }
      for (let j = 0; j < p; j++) {
        this.weights[j] -= (lr * grads[j]) / X_bias.length;
      }
    }
  }

  predict(X: number[][]): number[] {
    return X.map(row => {
      let pred = this.weights[0]; // bias
      for (let i = 0; i < row.length; i++) {
        pred += row[i] * (this.weights[i + 1] || 0);
      }
      return pred;
    });
  }

  getFeatureImportance(featureNames: string[]): { feature: string; importance: number }[] {
    const importances = featureNames.map((name, i) => {
      // Importance in linear regression can be approximated by magnitude of weights
      return {
        feature: name,
        importance: Math.abs(this.weights[i + 1] || 0),
      };
    });
    const sum = importances.reduce((a, b) => a + b.importance, 0) || 1;
    return importances.map(imp => ({
      feature: imp.feature,
      importance: imp.importance / sum,
    })).sort((a, b) => b.importance - a.importance);
  }
}

// 2. Decision Tree Node & Regressor
class TreeNode {
  featureIdx = -1;
  threshold = 0;
  value = 0; // Leaf node value (average target)
  left: TreeNode | null = null;
  right: TreeNode | null = null;
  isLeaf = false;
}

export class DecisionTreeRegressor implements Regressor {
  private root: TreeNode | null = null;
  private featureImportances: number[] = [];
  maxDepth: number;
  minSamplesSplit: number;

  constructor(maxDepth = 6, minSamplesSplit = 10) {
    this.maxDepth = maxDepth;
    this.minSamplesSplit = minSamplesSplit;
  }

  fit(X: number[][], y: number[]): void {
    if (X.length === 0) return;
    this.featureImportances = new Array(X[0].length).fill(0);
    this.root = this.buildTree(X, y, 0);
    // Normalize feature importances
    const sum = this.featureImportances.reduce((a, b) => a + b, 0) || 1;
    this.featureImportances = this.featureImportances.map(val => val / sum);
  }

  private buildTree(X: number[][], y: number[], depth: number): TreeNode {
    const node = new TreeNode();
    const nSamples = X.length;
    const nFeatures = X[0].length;

    // Check stopping conditions
    if (depth >= this.maxDepth || nSamples < this.minSamplesSplit || new Set(y).size === 1) {
      node.isLeaf = true;
      node.value = y.reduce((a, b) => a + b, 0) / nSamples;
      return node;
    }

    // Find best split
    let bestFeature = -1;
    let bestThreshold = 0;
    let bestMseReduction = -1;
    let bestLeftIndices: number[] = [];
    let bestRightIndices: number[] = [];

    const currentMean = y.reduce((a, b) => a + b, 0) / nSamples;
    const currentMse = y.reduce((acc, val) => acc + Math.pow(val - currentMean, 2), 0) / nSamples;

    // Sample random features for splits
    const featureIndices = Array.from({ length: nFeatures }, (_, i) => i);
    
    for (const f of featureIndices) {
      // Collect unique values for threshold candidates
      const vals = X.map(row => row[f]);
      const thresholds = Array.from(new Set(vals)).sort();

      // Sample a subset of thresholds if there are too many unique values
      const step = Math.max(1, Math.floor(thresholds.length / 15));
      for (let tIdx = 0; tIdx < thresholds.length; tIdx += step) {
        const threshold = thresholds[tIdx];
        const leftIdx: number[] = [];
        const rightIdx: number[] = [];

        for (let i = 0; i < nSamples; i++) {
          if (X[i][f] <= threshold) {
            leftIdx.push(i);
          } else {
            rightIdx.push(i);
          }
        }

        if (leftIdx.length === 0 || rightIdx.length === 0) continue;

        // Calculate split MSE
        const leftY = leftIdx.map(idx => y[idx]);
        const rightY = rightIdx.map(idx => y[idx]);

        const leftMean = leftY.reduce((a, b) => a + b, 0) / leftY.length;
        const rightMean = rightY.reduce((a, b) => a + b, 0) / rightY.length;

        const leftMse = leftY.reduce((acc, val) => acc + Math.pow(val - leftMean, 2), 0) / leftY.length;
        const rightMse = rightY.reduce((acc, val) => acc + Math.pow(val - rightMean, 2), 0) / rightY.length;

        const splitMse = (leftY.length / nSamples) * leftMse + (rightY.length / nSamples) * rightMse;
        const mseReduction = currentMse - splitMse;

        if (mseReduction > bestMseReduction) {
          bestMseReduction = mseReduction;
          bestFeature = f;
          bestThreshold = threshold;
          bestLeftIndices = leftIdx;
          bestRightIndices = rightIdx;
        }
      }
    }

    // If no split was helpful
    if (bestFeature === -1 || bestMseReduction <= 0) {
      node.isLeaf = true;
      node.value = currentMean;
      return node;
    }

    // Accumulate feature importance
    this.featureImportances[bestFeature] += bestMseReduction * nSamples;

    node.featureIdx = bestFeature;
    node.threshold = bestThreshold;

    const leftX = bestLeftIndices.map(idx => X[idx]);
    const leftY = bestLeftIndices.map(idx => y[idx]);
    const rightX = bestRightIndices.map(idx => X[idx]);
    const rightY = bestRightIndices.map(idx => y[idx]);

    node.left = this.buildTree(leftX, leftY, depth + 1);
    node.right = this.buildTree(rightX, rightY, depth + 1);

    return node;
  }

  predict(X: number[][]): number[] {
    return X.map(row => this.predictRow(this.root, row));
  }

  private predictRow(node: TreeNode | null, row: number[]): number {
    if (!node) return 0;
    if (node.isLeaf) return node.value;
    if (row[node.featureIdx] <= node.threshold) {
      return this.predictRow(node.left, row);
    } else {
      return this.predictRow(node.right, row);
    }
  }

  getFeatureImportance(featureNames: string[]): { feature: string; importance: number }[] {
    return featureNames.map((name, i) => ({
      feature: name,
      importance: this.featureImportances[i] || 0,
    })).sort((a, b) => b.importance - a.importance);
  }
}

// 3. Random Forest Regressor
export class RandomForestRegressor implements Regressor {
  private trees: DecisionTreeRegressor[] = [];
  nEstimators: number;
  maxDepth: number;
  minSamplesSplit: number;

  constructor(nEstimators = 15, maxDepth = 6, minSamplesSplit = 10) {
    this.nEstimators = nEstimators;
    this.maxDepth = maxDepth;
    this.minSamplesSplit = minSamplesSplit;
  }

  fit(X: number[][], y: number[]): void {
    this.trees = [];
    const nSamples = X.length;

    for (let i = 0; i < this.nEstimators; i++) {
      // Bootstrapping: draw random sample with replacement
      const bootX: number[][] = [];
      const bootY: number[] = [];

      for (let j = 0; j < nSamples; j++) {
        const idx = Math.floor(Math.random() * nSamples);
        bootX.push(X[idx]);
        bootY.push(y[idx]);
      }

      const tree = new DecisionTreeRegressor(this.maxDepth, this.minSamplesSplit);
      tree.fit(bootX, bootY);
      this.trees.push(tree);
    }
  }

  predict(X: number[][]): number[] {
    if (this.trees.length === 0) return X.map(() => 0);
    const preds = this.trees.map(tree => tree.predict(X));
    const finalPreds = new Array<number>(X.length).fill(0);

    for (let i = 0; i < X.length; i++) {
      let sum = 0;
      for (let t = 0; t < this.trees.length; t++) {
        sum += preds[t][i];
      }
      finalPreds[i] = sum / this.trees.length;
    }
    return finalPreds;
  }

  getFeatureImportance(featureNames: string[]): { feature: string; importance: number }[] {
    const importances = new Array<number>(featureNames.length).fill(0);
    for (const tree of this.trees) {
      const treeImp = tree.getFeatureImportance(featureNames);
      for (const item of treeImp) {
        const idx = featureNames.indexOf(item.feature);
        if (idx !== -1) {
          importances[idx] += item.importance;
        }
      }
    }
    const sum = importances.reduce((a, b) => a + b, 0) || 1;
    return featureNames.map((name, i) => ({
      feature: name,
      importance: importances[i] / sum,
    })).sort((a, b) => b.importance - a.importance);
  }
}

// 4. Gradient Boosting Regressor
export class GradientBoostingRegressor implements Regressor {
  private trees: DecisionTreeRegressor[] = [];
  private basePrediction = 0;
  nEstimators: number;
  learningRate: number;
  maxDepth: number;
  minSamplesSplit: number;

  constructor(nEstimators = 15, learningRate = 0.1, maxDepth = 4, minSamplesSplit = 10) {
    this.nEstimators = nEstimators;
    this.learningRate = learningRate;
    this.maxDepth = maxDepth;
    this.minSamplesSplit = minSamplesSplit;
  }

  fit(X: number[][], y: number[]): void {
    this.trees = [];
    const nSamples = X.length;
    if (nSamples === 0) return;

    // Base prediction is the mean target
    this.basePrediction = y.reduce((a, b) => a + b, 0) / nSamples;

    // Set initial predictions
    const currentPreds = new Array<number>(nSamples).fill(this.basePrediction);

    for (let i = 0; i < this.nEstimators; i++) {
      // Calculate residuals
      const residuals = y.map((val, idx) => val - currentPreds[idx]);

      // Fit a tree on residuals
      const tree = new DecisionTreeRegressor(this.maxDepth, this.minSamplesSplit);
      tree.fit(X, residuals);

      // Update predictions
      const treePreds = tree.predict(X);
      for (let j = 0; j < nSamples; j++) {
        currentPreds[j] += this.learningRate * treePreds[j];
      }

      this.trees.push(tree);
    }
  }

  predict(X: number[][]): number[] {
    const finalPreds = X.map(() => this.basePrediction);
    for (const tree of this.trees) {
      const treePreds = tree.predict(X);
      for (let i = 0; i < X.length; i++) {
        finalPreds[i] += this.learningRate * treePreds[i];
      }
    }
    return finalPreds;
  }

  getFeatureImportance(featureNames: string[]): { feature: string; importance: number }[] {
    const importances = new Array<number>(featureNames.length).fill(0);
    for (const tree of this.trees) {
      const treeImp = tree.getFeatureImportance(featureNames);
      for (const item of treeImp) {
        const idx = featureNames.indexOf(item.feature);
        if (idx !== -1) {
          importances[idx] += item.importance;
        }
      }
    }
    const sum = importances.reduce((a, b) => a + b, 0) || 1;
    return featureNames.map((name, i) => ({
      feature: name,
      importance: importances[i] / sum,
    })).sort((a, b) => b.importance - a.importance);
  }
}

// Compute standard regression metrics
export function calculateMetrics(actual: number[], predicted: number[]): { rmse: number; mae: number; r2: number } {
  const n = actual.length;
  if (n === 0) return { rmse: 0, mae: 0, r2: 0 };

  let sumAbsoluteError = 0;
  let sumSquaredError = 0;
  let sumActual = 0;

  for (let i = 0; i < n; i++) {
    const diff = actual[i] - predicted[i];
    sumAbsoluteError += Math.abs(diff);
    sumSquaredError += Math.pow(diff, 2);
    sumActual += actual[i];
  }

  const mae = sumAbsoluteError / n;
  const rmse = Math.sqrt(sumSquaredError / n);

  const meanActual = sumActual / n;
  let totalSumSquares = 0;
  for (let i = 0; i < n; i++) {
    totalSumSquares += Math.pow(actual[i] - meanActual, 2);
  }

  const r2 = totalSumSquares > 0 ? 1 - sumSquaredError / totalSumSquares : 0;

  return { rmse, mae, r2 };
}
