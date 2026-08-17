import React, { useMemo } from 'react';
import { 
  ScatterChart, 
  Scatter, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Cell, 
  ResponsiveContainer 
} from 'recharts';
import { Sliders, RefreshCw } from 'lucide-react';
import type { ClusteredRecord, ClusterInfo } from '../types';

interface ClusteringPageProps {
  clusteredData: ClusteredRecord[];
  centroids: { latitude: number; longitude: number }[];
  clusterInfo: ClusterInfo[];
  clusterAlgorithm: 'kmeans' | 'dbscan' | 'agglomerative';
  numClusters: number;
  changeClustering: (algo: 'kmeans' | 'dbscan' | 'agglomerative', k: number) => void;
  loading: boolean;
}

export const ClusteringPage: React.FC<ClusteringPageProps> = ({
  clusteredData,
  centroids,
  clusterInfo,
  clusterAlgorithm,
  numClusters,
  changeClustering,
  loading
}) => {
  // Sample data for performance
  const sampledScatterData = useMemo(() => {
    if (clusteredData.length === 0) return [];
    // Shuffle and pick 1200 points
    const shuffled = [...clusteredData].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, 1000);
  }, [clusteredData]);

  const clusterColors = [
    '#3B82F6', // Blue
    '#10B981', // Emerald
    '#8B5CF6', // Purple
    '#F59E0B', // Amber
    '#EF4444', // Red
    '#EC4899', // Pink
    '#06B6D4', // Cyan
    '#14B8A6', // Teal
    '#84CC16', // Lime
    '#6366F1'  // Indigo
  ];

  return (
    <div className="space-y-6">
      
      {/* Overview Intro */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-heading font-bold text-white tracking-tight">Micro-Market Clustering</h2>
          <p className="text-gray-400 text-sm mt-1">Configure spatial segmentation parameters and watch clustering compute at runtime.</p>
        </div>
      </div>

      {/* Control Panel Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Controls Card */}
        <div className="bg-[#15161A] border border-[#222329] rounded-2xl p-6 h-fit space-y-6">
          <div className="flex items-center gap-2 pb-4 border-b border-[#222329]">
            <Sliders className="h-5 w-5 text-blue-500" />
            <h3 className="font-heading font-semibold text-[15px] text-white">Clustering Engine Config</h3>
          </div>

          {/* Algorithm Selector */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Segmentation Algorithm</label>
            <div className="grid grid-cols-1 gap-2">
              {[
                { id: 'kmeans', name: 'K-Means Centroid', desc: 'Partition space by average coordinate distance' },
                { id: 'dbscan', name: 'DBSCAN Density', desc: 'Discover high-density pricing cores (sampled)' },
                { id: 'agglomerative', name: 'Agglomerative Linkage', desc: 'Bottom-up hierarchical clustering' }
              ].map((algo) => (
                <button
                  key={algo.id}
                  onClick={() => changeClustering(algo.id as any, numClusters)}
                  className={`
                    w-full text-left p-3.5 rounded-xl border text-xs tracking-wide transition-all duration-200
                    ${clusterAlgorithm === algo.id 
                      ? 'bg-blue-600/10 border-blue-500/40 text-white shadow-lg shadow-blue-500/5' 
                      : 'bg-[#1C1D24]/50 border-transparent text-gray-400 hover:border-gray-700 hover:text-gray-200'}
                  `}
                >
                  <p className="font-bold">{algo.name}</p>
                  <p className="text-[10px] text-gray-500 mt-1">{algo.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Cluster count Slider */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Number of Clusters</label>
              <span className="text-sm font-bold text-blue-400 px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20">{numClusters}</span>
            </div>
            <input
              type="range"
              min="2"
              max="10"
              value={numClusters}
              onChange={(e) => changeClustering(clusterAlgorithm, parseInt(e.target.value))}
              disabled={loading}
              className="w-full h-1.5 bg-[#1F2028] rounded-lg appearance-none cursor-pointer accent-blue-500 disabled:opacity-40"
            />
            <div className="flex justify-between text-[10px] text-gray-600 font-semibold">
              <span>2 Clusters</span>
              <span>10 Clusters</span>
            </div>
          </div>

          {loading && (
            <div className="flex items-center justify-center gap-2 py-2 text-xs text-blue-400 font-semibold animate-pulse">
              <RefreshCw className="h-4 w-4 animate-spin" />
              Recalculating micro-markets...
            </div>
          )}
        </div>

        {/* Spatial Map Visualizer */}
        <div className="bg-[#15161A] border border-[#222329] rounded-2xl p-6 lg:col-span-2 flex flex-col h-[480px]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-heading font-semibold text-[15px] text-white">Spatial Micro-Market Map</h3>
              <p className="text-[11px] text-gray-500">Visualizing property clusters and pricing regions (centroids shown in gold)</p>
            </div>
            <span className="text-[10px] bg-blue-600/10 border border-blue-500/20 text-blue-400 px-2 py-0.5 rounded uppercase tracking-wider font-semibold">
              {clusterAlgorithm} mode
            </span>
          </div>

          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 10, bottom: 20, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222329" />
                <XAxis 
                  type="number" 
                  dataKey="longitude" 
                  name="Longitude" 
                  unit="°" 
                  domain={['auto', 'auto']}
                  tick={{ fill: '#9CA3AF', fontSize: 10 }}
                  stroke="#222329"
                />
                <YAxis 
                  type="number" 
                  dataKey="latitude" 
                  name="Latitude" 
                  unit="°" 
                  domain={['auto', 'auto']}
                  tick={{ fill: '#9CA3AF', fontSize: 10 }}
                  stroke="#222329"
                />
                <Tooltip 
                  cursor={{ strokeDasharray: '3 3' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      const isCentroid = data.isCentroid;
                      return (
                        <div className="bg-[#111216] border border-[#2B2C35] p-3 rounded-lg text-xs space-y-1 shadow-xl">
                          {isCentroid ? (
                            <>
                              <p className="font-bold text-amber-400">Centroid: Market {data.id + 1}</p>
                              <p className="text-gray-400">Lat: {data.latitude.toFixed(4)}</p>
                              <p className="text-gray-400">Lng: {data.longitude.toFixed(4)}</p>
                            </>
                          ) : (
                            <>
                              <p className="font-semibold text-white">Location: ({data.latitude.toFixed(2)}, {data.longitude.toFixed(2)})</p>
                              <p className="text-gray-400">Price: <span className="text-emerald-400">${data.median_house_value.toLocaleString()}</span></p>
                              <p className="text-gray-400">Market: <span style={{ color: clusterColors[data.cluster] }}>#{data.cluster + 1}</span></p>
                            </>
                          )}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                
                {/* Render Properties */}
                <Scatter name="Properties" data={sampledScatterData}>
                  {sampledScatterData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={clusterColors[entry.cluster % clusterColors.length]} 
                      fillOpacity={0.6}
                    />
                  ))}
                </Scatter>

                {/* Render Centroids as bigger yellow stars/diamonds */}
                <Scatter 
                  name="Centroids" 
                  data={centroids.map((c, i) => ({ ...c, isCentroid: true, id: i }))}
                  shape="diamond"
                >
                  {centroids.map((_, index) => (
                    <Cell 
                      key={`centroid-${index}`} 
                      fill="#F59E0B" 
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                      r={7}
                    />
                  ))}
                </Scatter>

              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Cluster Metrics Grid */}
      <div className="space-y-4">
        <div>
          <h3 className="font-heading font-bold text-lg text-white">Cluster Segmentation Metrics</h3>
          <p className="text-gray-500 text-xs mt-0.5">Summary parameters and calculated stats per segmented micro-market.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {clusterInfo.map((cluster) => (
            <div 
              key={cluster.id} 
              className="bg-[#15161A] border border-[#222329] rounded-xl p-5 hover:border-gray-700 transition-colors"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#222329] mb-4">
                <div className="flex items-center gap-2">
                  <div 
                    className="h-3 w-3 rounded-full" 
                    style={{ backgroundColor: clusterColors[cluster.id % clusterColors.length] }}
                  />
                  <h4 className="font-heading font-semibold text-white">Market Cluster {cluster.id + 1}</h4>
                </div>
                <span className="text-[10px] text-gray-500 font-semibold uppercase">{cluster.count.toLocaleString()} homes</span>
              </div>

              <div className="grid grid-cols-2 gap-y-3 gap-x-2 text-xs">
                <div>
                  <span className="text-gray-500 block">Avg Price</span>
                  <span className="text-emerald-400 font-semibold">${Math.round(cluster.avgPrice).toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Avg Income</span>
                  <span className="text-gray-200 font-semibold">${Math.round(cluster.avgIncome * 10000).toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Avg House Age</span>
                  <span className="text-gray-200 font-semibold">{Math.round(cluster.avgAge)} years</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Centroid</span>
                  <span className="text-gray-400 text-[10px] truncate block">
                    {cluster.centroid.latitude.toFixed(3)}°N, {cluster.centroid.longitude.toFixed(3)}°W
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
export default ClusteringPage;
