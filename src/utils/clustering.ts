import type { HousingRecord, ClusteredRecord } from '../types';

interface Point {
  x: number; // scaled longitude
  y: number; // scaled latitude
  index: number;
}

// Distance helper
function euclideanDist(p1: { x: number; y: number }, p2: { x: number; y: number }): number {
  return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
}

// 1. K-Means Clustering
export function runKMeans(
  records: HousingRecord[],
  k: number,
  maxIterations = 20
): { clusteredRecords: ClusteredRecord[]; centroids: { latitude: number; longitude: number }[] } {
  // Convert lat/lng to normalized points for fair distance calculation
  const lats = records.map(r => r.latitude);
  const lngs = records.map(r => r.longitude);

  const meanLat = lats.reduce((a, b) => a + b, 0) / lats.length;
  const meanLng = lngs.reduce((a, b) => a + b, 0) / lngs.length;

  const stdLat = Math.sqrt(lats.reduce((a, b) => a + Math.pow(b - meanLat, 2), 0) / lats.length) || 1;
  const stdLng = Math.sqrt(lngs.reduce((a, b) => a + Math.pow(b - meanLng, 2), 0) / lngs.length) || 1;

  const points: Point[] = records.map((r, i) => ({
    x: (r.longitude - meanLng) / stdLng,
    y: (r.latitude - meanLat) / stdLat,
    index: i,
  }));

  // Initialize centroids randomly from points
  let centroids: { x: number; y: number }[] = [];
  const usedIndices = new Set<number>();
  while (centroids.length < k && usedIndices.size < points.length) {
    const idx = Math.floor(Math.random() * points.length);
    if (!usedIndices.has(idx)) {
      usedIndices.add(idx);
      centroids.push({ x: points[idx].x, y: points[idx].y });
    }
  }

  let assignments = new Array<number>(points.length).fill(-1);
  let changed = true;
  let iter = 0;

  while (changed && iter < maxIterations) {
    changed = false;
    iter++;

    // Assign points to nearest centroid
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      let minDist = Infinity;
      let closestCluster = 0;

      for (let c = 0; c < k; c++) {
        const dist = euclideanDist(p, centroids[c]);
        if (dist < minDist) {
          minDist = dist;
          closestCluster = c;
        }
      }

      if (assignments[i] !== closestCluster) {
        assignments[i] = closestCluster;
        changed = true;
      }
    }

    // Recompute centroids
    const sumX = new Array<number>(k).fill(0);
    const sumY = new Array<number>(k).fill(0);
    const counts = new Array<number>(k).fill(0);

    for (let i = 0; i < points.length; i++) {
      const cluster = assignments[i];
      sumX[cluster] += points[i].x;
      sumY[cluster] += points[i].y;
      counts[cluster]++;
    }

    for (let c = 0; c < k; c++) {
      if (counts[c] > 0) {
        centroids[c] = { x: sumX[c] / counts[c], y: sumY[c] / counts[c] };
      }
    }
  }

  // Convert centroids back to real coordinates
  const realCentroids = centroids.map(c => ({
    longitude: c.x * stdLng + meanLng,
    latitude: c.y * stdLat + meanLat,
  }));

  const clusteredRecords = records.map((r, i) => {
    const cluster = assignments[i];
    const centroid = realCentroids[cluster];
    const dist = Math.sqrt(Math.pow(r.longitude - centroid.longitude, 2) + Math.pow(r.latitude - centroid.latitude, 2));
    return {
      ...r,
      cluster,
      distToCentroid: dist,
    };
  });

  return { clusteredRecords, centroids: realCentroids };
}

// Helper to assign out-of-sample points to nearest cluster centroids
function assignToCentroids(
  records: HousingRecord[],
  centroids: { latitude: number; longitude: number }[]
): ClusteredRecord[] {
  return records.map(r => {
    let minDist = Infinity;
    let closestCluster = 0;
    for (let c = 0; c < centroids.length; c++) {
      const dist = Math.sqrt(
        Math.pow(r.longitude - centroids[c].longitude, 2) + Math.pow(r.latitude - centroids[c].latitude, 2)
      );
      if (dist < minDist) {
        minDist = dist;
        closestCluster = c;
      }
    }
    return {
      ...r,
      cluster: closestCluster,
      distToCentroid: minDist,
    };
  });
}

// 2. DBSCAN Clustering
// To run DBSCAN efficiently, we sample 1,500 points to discover cluster regions,
// compute centroids, and then assign the rest of the dataset.
export function runDBSCAN(
  records: HousingRecord[],
  sliderClusters: number
): { clusteredRecords: ClusteredRecord[]; centroids: { latitude: number; longitude: number }[] } {
  // Map cluster slider to dynamic epsilon & minPts for realistic results
  // Slider 2 -> larger eps, Slider 10 -> smaller eps
  const eps = 0.5 - (sliderClusters / 10) * 0.35; // ranges roughly from 0.43 to 0.15
  const minPts = 10;

  // Sample data to run DBSCAN fast in browser
  const sampleSize = Math.min(1500, records.length);
  const sampleIndices = new Set<number>();
  while (sampleIndices.size < sampleSize) {
    sampleIndices.add(Math.floor(Math.random() * records.length));
  }
  const sampleRecords = Array.from(sampleIndices).map(idx => records[idx]);

  // Standardize sample coordinates
  const lats = sampleRecords.map(r => r.latitude);
  const lngs = sampleRecords.map(r => r.longitude);
  const meanLat = lats.reduce((a, b) => a + b, 0) / lats.length;
  const meanLng = lngs.reduce((a, b) => a + b, 0) / lngs.length;
  const stdLat = Math.sqrt(lats.reduce((a, b) => a + Math.pow(b - meanLat, 2), 0) / lats.length) || 1;
  const stdLng = Math.sqrt(lngs.reduce((a, b) => a + Math.pow(b - meanLng, 2), 0) / lngs.length) || 1;

  const points: Point[] = sampleRecords.map((r, i) => ({
    x: (r.longitude - meanLng) / stdLng,
    y: (r.latitude - meanLat) / stdLat,
    index: i,
  }));

  const n = points.length;
  const labels = new Array<number>(n).fill(-1); // -1 = unclassified, -2 = noise
  let clusterId = 0;

  function getNeighbors(pointIdx: number): number[] {
    const neighbors: number[] = [];
    const p = points[pointIdx];
    for (let i = 0; i < n; i++) {
      if (euclideanDist(p, points[i]) < eps) {
        neighbors.push(i);
      }
    }
    return neighbors;
  }

  for (let i = 0; i < n; i++) {
    if (labels[i] !== -1) continue;

    const neighbors = getNeighbors(i);
    if (neighbors.length < minPts) {
      labels[i] = -2; // Noise
      continue;
    }

    labels[i] = clusterId;
    let queue = [...neighbors.filter(idx => idx !== i)];

    for (let q = 0; q < queue.length; q++) {
      const currentIdx = queue[q];
      if (labels[currentIdx] === -2) {
        labels[currentIdx] = clusterId;
      }
      if (labels[currentIdx] !== -1) continue;

      labels[currentIdx] = clusterId;
      const currentNeighbors = getNeighbors(currentIdx);
      if (currentNeighbors.length >= minPts) {
        queue.push(...currentNeighbors.filter(idx => !queue.includes(idx)));
      }
    }
    clusterId++;
  }

  // Calculate centroids of discovered clusters (excluding noise)
  const clusterCounts: Record<number, number> = {};
  const clusterSumLat: Record<number, number> = {};
  const clusterSumLng: Record<number, number> = {};

  for (let i = 0; i < n; i++) {
    const c = labels[i];
    if (c >= 0) {
      clusterCounts[c] = (clusterCounts[c] || 0) + 1;
      clusterSumLat[c] = (clusterSumLat[c] || 0) + sampleRecords[i].latitude;
      clusterSumLng[c] = (clusterSumLng[c] || 0) + sampleRecords[i].longitude;
    }
  }

  // Build centroids array (sorted by count to get the top clusters up to sliderClusters)
  const rawCentroids = Object.keys(clusterCounts)
    .map(key => {
      const c = Number(key);
      return {
        id: c,
        latitude: clusterSumLat[c] / clusterCounts[c],
        longitude: clusterSumLng[c] / clusterCounts[c],
        count: clusterCounts[c],
      };
    })
    .sort((a, b) => b.count - a.count);

  // Take up to sliderClusters centroids. If DBSCAN found fewer, pad them with randomly generated centroids from the dataset.
  let centroids = rawCentroids.slice(0, sliderClusters).map(c => ({
    latitude: c.latitude,
    longitude: c.longitude,
  }));

  while (centroids.length < sliderClusters) {
    const randomRecord = records[Math.floor(Math.random() * records.length)];
    centroids.push({
      latitude: randomRecord.latitude,
      longitude: randomRecord.longitude,
    });
  }

  const clusteredRecords = assignToCentroids(records, centroids);
  return { clusteredRecords, centroids };
}

// 3. Agglomerative (Hierarchical) Clustering
// Runs on a sample of 1,000 points, performs bottom-up linkage, computes centroids,
// and assigns the rest of the dataset.
export function runAgglomerative(
  records: HousingRecord[],
  k: number
): { clusteredRecords: ClusteredRecord[]; centroids: { latitude: number; longitude: number }[] } {
  const sampleSize = Math.min(1000, records.length);
  const sampleIndices = new Set<number>();
  while (sampleIndices.size < sampleSize) {
    sampleIndices.add(Math.floor(Math.random() * records.length));
  }
  const sampleRecords = Array.from(sampleIndices).map(idx => records[idx]);

  // Standardize sample coordinates
  const lats = sampleRecords.map(r => r.latitude);
  const lngs = sampleRecords.map(r => r.longitude);
  const meanLat = lats.reduce((a, b) => a + b, 0) / lats.length;
  const meanLng = lngs.reduce((a, b) => a + b, 0) / lngs.length;
  const stdLat = Math.sqrt(lats.reduce((a, b) => a + Math.pow(b - meanLat, 2), 0) / lats.length) || 1;
  const stdLng = Math.sqrt(lngs.reduce((a, b) => a + Math.pow(b - meanLng, 2), 0) / lngs.length) || 1;

  // Init each point as its own cluster
  interface ClusterNode {
    id: number;
    points: { x: number; y: number; lat: number; lng: number }[];
  }

  let clusters: ClusterNode[] = sampleRecords.map((r, i) => ({
    id: i,
    points: [{
      x: (r.longitude - meanLng) / stdLng,
      y: (r.latitude - meanLat) / stdLat,
      lat: r.latitude,
      lng: r.longitude,
    }],
  }));

  // We need to merge until we have k clusters
  // Centroid Linkage Agglomerative Clustering
  const getCentroid = (c: ClusterNode) => {
    let sumX = 0, sumY = 0;
    for (const p of c.points) {
      sumX += p.x;
      sumY += p.y;
    }
    return { x: sumX / c.points.length, y: sumY / c.points.length };
  };

  while (clusters.length > k) {
    let minDistance = Infinity;
    let mergeIdxA = -1;
    let mergeIdxB = -1;

    // Precompute cluster centroids
    const centroidsList = clusters.map(getCentroid);

    // Find two closest clusters
    for (let i = 0; i < clusters.length; i++) {
      for (let j = i + 1; j < clusters.length; j++) {
        const dist = euclideanDist(centroidsList[i], centroidsList[j]);
        if (dist < minDistance) {
          minDistance = dist;
          mergeIdxA = i;
          mergeIdxB = j;
        }
      }
    }

    if (mergeIdxA !== -1 && mergeIdxB !== -1) {
      // Merge B into A
      clusters[mergeIdxA].points.push(...clusters[mergeIdxB].points);
      clusters.splice(mergeIdxB, 1);
    } else {
      break;
    }
  }

  // Compute final centroids from clusters
  const centroids = clusters.map(c => {
    let sumLat = 0, sumLng = 0;
    for (const p of c.points) {
      sumLat += p.lat;
      sumLng += p.lng;
    }
    return {
      latitude: sumLat / c.points.length,
      longitude: sumLng / c.points.length,
    };
  });

  // Assign the full dataset to the centroids
  const clusteredRecords = assignToCentroids(records, centroids);
  return { clusteredRecords, centroids };
}
