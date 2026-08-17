import React, { useMemo } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  ScatterChart, 
  Scatter, 
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { Home, DollarSign, Layers, ShieldCheck } from 'lucide-react';
import type { ClusteredRecord, ClusterInfo } from '../types';
import type { TrainedModels } from '../services/mlService';

interface DashboardProps {
  rawData: any[];
  clusteredData: ClusteredRecord[];
  clusterInfo: ClusterInfo[];
  trainedML: TrainedModels | null;
}

export const Dashboard: React.FC<DashboardProps> = ({
  rawData,
  clusteredData,
  clusterInfo,
  trainedML
}) => {
  // 1. KPI Calculations
  const totalHouses = rawData.length;
  
  const avgPrice = useMemo(() => {
    if (rawData.length === 0) return 0;
    const sum = rawData.reduce((acc, r) => acc + r.median_house_value, 0);
    return sum / rawData.length;
  }, [rawData]);

  const bestModel = useMemo(() => {
    if (!trainedML) return { name: 'N/A', rmse: 0 };
    
    let best = { name: 'Cluster-wise Ensemble', rmse: trainedML.clusterMetrics.rmse };
    
    Object.entries(trainedML.globalMetrics).forEach(([name, metrics]) => {
      if (metrics.rmse < best.rmse) {
        best = { name, rmse: metrics.rmse };
      }
    });

    return best;
  }, [trainedML]);

  // 2. Sample data for scatter plots (high performance rendering)
  const sampledScatterData = useMemo(() => {
    if (clusteredData.length === 0) return [];
    // Shuffle and pick 1000 points to keep Recharts snappy
    const shuffled = [...clusteredData].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, 800);
  }, [clusteredData]);

  // 3. Histogram of Price Distribution
  const histogramData = useMemo(() => {
    if (rawData.length === 0) return [];
    const numBins = 10;
    const minVal = 15000;
    const maxVal = 500001; // California Housing caps house value at 500001
    const range = maxVal - minVal;
    const binSize = range / numBins;

    const bins = Array.from({ length: numBins }, (_, i) => {
      const start = minVal + i * binSize;
      const end = start + binSize;
      return {
        binLabel: `${Math.round(start / 1000)}k-${Math.round(end / 1000)}k`,
        count: 0,
      };
    });

    for (const r of rawData) {
      const val = r.median_house_value;
      const binIdx = Math.min(numBins - 1, Math.floor((val - minVal) / binSize));
      if (binIdx >= 0 && binIdx < numBins) {
        bins[binIdx].count++;
      }
    }

    return bins;
  }, [rawData]);

  // 4. Pie Chart data for Cluster distribution
  const pieData = useMemo(() => {
    return clusterInfo.map((info) => ({
      name: `Market ${info.id + 1}`,
      value: info.count,
    }));
  }, [clusterInfo]);

  // 5. Harmonized Color Palette for clusters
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
      <div>
        <h2 className="text-3xl font-heading font-bold text-white tracking-tight">Market Overview</h2>
        <p className="text-gray-400 text-sm mt-1">Real-time machine learning statistics compiled from the California Housing dataset.</p>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Card 1: Total Houses */}
        <div className="bg-[#15161A] border border-[#222329] rounded-2xl p-5 relative overflow-hidden group hover:border-[#3B82F6]/30 transition-all duration-300">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Total Properties</span>
            <div className="h-8 w-8 rounded-lg bg-blue-500/10 flex items-center justify-center border border-blue-500/20 text-blue-400">
              <Home className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold font-heading text-white">{totalHouses.toLocaleString()}</h3>
            <p className="text-[11px] text-gray-500 mt-1 flex items-center gap-1">
              <span>California dataset size</span>
            </p>
          </div>
        </div>

        {/* Card 2: Average Price */}
        <div className="bg-[#15161A] border border-[#222329] rounded-2xl p-5 relative overflow-hidden group hover:border-[#3B82F6]/30 transition-all duration-300">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Average Value</span>
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 text-emerald-400">
              <DollarSign className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold font-heading text-white">${Math.round(avgPrice).toLocaleString()}</h3>
            <p className="text-[11px] text-gray-500 mt-1">Mean median household price</p>
          </div>
        </div>

        {/* Card 3: Number of Clusters */}
        <div className="bg-[#15161A] border border-[#222329] rounded-2xl p-5 relative overflow-hidden group hover:border-[#3B82F6]/30 transition-all duration-300">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Micro-Markets</span>
            <div className="h-8 w-8 rounded-lg bg-purple-500/10 flex items-center justify-center border border-purple-500/20 text-purple-400">
              <Layers className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold font-heading text-white">{clusterInfo.length}</h3>
            <p className="text-[11px] text-gray-500 mt-1">Geographic pricing clusters</p>
          </div>
        </div>

        {/* Card 4: Best Model RMSE */}
        <div className="bg-[#15161A] border border-[#222329] rounded-2xl p-5 relative overflow-hidden group hover:border-[#3B82F6]/30 transition-all duration-300">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Optimized RMSE</span>
            <div className="h-8 w-8 rounded-lg bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 text-indigo-400">
              <ShieldCheck className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold font-heading text-white">${Math.round(bestModel.rmse).toLocaleString()}</h3>
            <p className="text-[11px] text-gray-500 mt-1 truncate">Best: {bestModel.name}</p>
          </div>
        </div>

      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Geographic Scatter Plot Map */}
        <div className="bg-[#15161A] border border-[#222329] rounded-2xl p-6 flex flex-col h-[400px]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-heading font-semibold text-[15px] text-white">Geographic Micro-Market Map</h3>
              <p className="text-[11px] text-gray-500">Spatial positioning of micro-markets (sampled {sampledScatterData.length} records)</p>
            </div>
            <span className="text-[10px] bg-blue-600/10 border border-blue-500/20 text-blue-400 px-2 py-0.5 rounded">Latitude vs Longitude</span>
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
                      const data = payload[0].payload as ClusteredRecord;
                      return (
                        <div className="bg-[#111216] border border-[#2B2C35] p-3 rounded-lg text-xs space-y-1 shadow-xl">
                          <p className="font-semibold text-white">Location: ({data.latitude.toFixed(2)}, {data.longitude.toFixed(2)})</p>
                          <p className="text-gray-400">Value: <span className="text-emerald-400">${data.median_house_value.toLocaleString()}</span></p>
                          <p className="text-gray-400">Market: <span style={{ color: clusterColors[data.cluster] }}>#{data.cluster + 1}</span></p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Scatter name="Properties" data={sampledScatterData}>
                  {sampledScatterData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={clusterColors[entry.cluster % clusterColors.length]} 
                      fillOpacity={0.65}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* House Price Distribution Histogram */}
        <div className="bg-[#15161A] border border-[#222329] rounded-2xl p-6 flex flex-col h-[400px]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-heading font-semibold text-[15px] text-white">House Price Distribution</h3>
              <p className="text-[11px] text-gray-500">Frequency of property valuations (capped at $500k)</p>
            </div>
            <span className="text-[10px] bg-emerald-600/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded">Bins</span>
          </div>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={histogramData} margin={{ top: 10, right: 10, left: -10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222329" vertical={false} />
                <XAxis 
                  dataKey="binLabel" 
                  tick={{ fill: '#9CA3AF', fontSize: 10 }}
                  stroke="#222329"
                />
                <YAxis 
                  tick={{ fill: '#9CA3AF', fontSize: 10 }}
                  stroke="#222329"
                />
                <Tooltip 
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const item = payload[0].payload;
                      return (
                        <div className="bg-[#111216] border border-[#2B2C35] p-3 rounded-lg text-xs shadow-xl">
                          <p className="font-semibold text-white">Range: {item.binLabel}</p>
                          <p className="text-blue-400">Properties: {Number(payload[0].value || 0).toLocaleString()}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="count" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Secondary Row of Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Pie Chart: Market Sizes */}
        <div className="bg-[#15161A] border border-[#222329] rounded-2xl p-6 flex flex-col h-[350px]">
          <h3 className="font-heading font-semibold text-[15px] text-white mb-2">Market Size Share</h3>
          <p className="text-[11px] text-gray-500 mb-4">Volume allocation per micro-market cluster</p>
          <div className="flex-1 min-h-0 flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {pieData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={clusterColors[index % clusterColors.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const total = pieData.reduce((acc, curr) => acc + curr.value, 0);
                      const val = payload[0].value as number;
                      const percent = (val / total * 100).toFixed(1);
                      return (
                        <div className="bg-[#111216] border border-[#2B2C35] p-3 rounded-lg text-xs shadow-xl">
                          <p className="font-semibold text-white">{payload[0].name}</p>
                          <p className="text-gray-400">Houses: {val.toLocaleString()} ({percent}%)</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[10px] text-gray-500 uppercase tracking-widest">Total Size</span>
              <span className="text-lg font-bold text-white">{(totalHouses).toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Income vs House Price Scatter */}
        <div className="bg-[#15161A] border border-[#222329] rounded-2xl p-6 flex flex-col h-[350px] lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-heading font-semibold text-[15px] text-white">Income vs House Price</h3>
              <p className="text-[11px] text-gray-500">Median income vs median house value (sampled)</p>
            </div>
            <span className="text-[10px] bg-purple-600/10 border border-purple-500/20 text-purple-400 px-2 py-0.5 rounded">R² Correlated</span>
          </div>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 10, bottom: 20, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222329" />
                <XAxis 
                  type="number" 
                  dataKey="median_income" 
                  name="Median Income" 
                  unit=" $10k"
                  tick={{ fill: '#9CA3AF', fontSize: 10 }}
                  stroke="#222329"
                />
                <YAxis 
                  type="number" 
                  dataKey="median_house_value" 
                  name="House Value" 
                  unit="" 
                  tickFormatter={(val) => `$${Math.round(val/1000)}k`}
                  tick={{ fill: '#9CA3AF', fontSize: 10 }}
                  stroke="#222329"
                />
                <Tooltip 
                  cursor={{ strokeDasharray: '3 3' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload as ClusteredRecord;
                      return (
                        <div className="bg-[#111216] border border-[#2B2C35] p-3 rounded-lg text-xs shadow-xl">
                          <p className="font-semibold text-white">Market {data.cluster + 1}</p>
                          <p className="text-gray-400">Income: ${(data.median_income * 10000).toLocaleString()}</p>
                          <p className="text-gray-400">Value: <span className="text-emerald-400">${data.median_house_value.toLocaleString()}</span></p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Scatter name="Properties" data={sampledScatterData}>
                  {sampledScatterData.map((_, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={clusterColors[sampledScatterData[index].cluster % clusterColors.length]} 
                      fillOpacity={0.65}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

    </div>
  );
};
export default Dashboard;
