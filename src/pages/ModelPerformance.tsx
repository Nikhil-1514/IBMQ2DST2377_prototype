import React, { useState, useMemo } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';
import { Activity } from 'lucide-react';
import type { TrainedModels } from '../services/mlService';

interface ModelPerformanceProps {
  trainedML: TrainedModels | null;
}

export const ModelPerformance: React.FC<ModelPerformanceProps> = ({
  trainedML
}) => {
  const [selectedAlgoForImportance, setSelectedAlgoForImportance] = useState<'Random Forest' | 'Gradient Boosting' | 'Linear Regression'>('Random Forest');

  // 1. Compile model metrics for comparison
  const metricsData = useMemo(() => {
    if (!trainedML) return [];
    
    const list = Object.values(trainedML.globalMetrics);
    
    // Add cluster-specific model metrics
    list.push(trainedML.clusterMetrics);

    return list.map(m => ({
      name: m.name,
      rmse: Math.round(m.rmse),
      mae: Math.round(m.mae),
      r2: Number(m.r2.toFixed(3)),
    }));
  }, [trainedML]);

  // 2. Identify the best model (lowest RMSE)
  const bestModel = useMemo(() => {
    if (metricsData.length === 0) return null;
    let best = metricsData[0];
    for (const m of metricsData) {
      if (m.rmse < best.rmse) {
        best = m;
      }
    }
    return best;
  }, [metricsData]);

  // 3. Compile Feature Importance data for selected algorithm
  const importanceData = useMemo(() => {
    if (!trainedML) return [];
    
    const rawList = trainedML.featureImportances[selectedAlgoForImportance] || [];
    // Sort and return top 10 features
    return rawList
      .slice(0, 10)
      .map(item => ({
        feature: item.feature.replace('ocean_', 'Ocean: ').replace('_', ' '),
        value: Number((item.importance * 100).toFixed(1)),
      }));
  }, [trainedML, selectedAlgoForImportance]);

  if (!trainedML) {
    return (
      <div className="bg-[#15161A] border border-[#222329] rounded-2xl p-8 text-center py-16 animate-pulse">
        <Activity className="h-10 w-10 text-gray-500 mx-auto animate-spin mb-4" />
        <h3 className="font-heading font-semibold text-white">Models training in progress...</h3>
        <p className="text-gray-500 text-xs mt-1">Estimating weights and compiling performance coefficients.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div>
        <h2 className="text-3xl font-heading font-bold text-white tracking-tight">Model Performance</h2>
        <p className="text-gray-400 text-sm mt-1">
          Real performance statistics computed from the split test set (80/20).
        </p>
      </div>

      {/* Highlights & Best Model Header */}
      {bestModel && (
        <div className="bg-[#15161A] border border-[#3B82F6]/30 bg-gradient-to-r from-blue-600/5 to-purple-600/5 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
              <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">Optimized Leader</span>
            </div>
            <h3 className="font-heading font-bold text-xl text-white mt-1.5">
              {bestModel.name} is the best-performing model
            </h3>
            <p className="text-gray-400 text-xs mt-0.5">
              Achieved lowest error rate on testing samples.
            </p>
          </div>
          
          <div className="flex gap-6 text-center">
            <div className="bg-[#0A0A0B] border border-[#222329] px-4 py-2.5 rounded-xl min-w-[90px]">
              <span className="text-[9px] text-gray-500 font-bold block uppercase tracking-wider">Test RMSE</span>
              <span className="text-emerald-400 font-bold font-heading text-lg mt-0.5 block">${bestModel.rmse.toLocaleString()}</span>
            </div>
            <div className="bg-[#0A0A0B] border border-[#222329] px-4 py-2.5 rounded-xl min-w-[90px]">
              <span className="text-[9px] text-gray-500 font-bold block uppercase tracking-wider">Coeff. R²</span>
              <span className="text-white font-bold font-heading text-lg mt-0.5 block">{bestModel.r2}</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Grid of Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Metric Comparison Bar Chart */}
        <div className="bg-[#15161A] border border-[#222329] rounded-2xl p-6 flex flex-col h-[400px]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-heading font-semibold text-[15px] text-white">Root Mean Squared Error (RMSE)</h3>
              <p className="text-[11px] text-gray-500">Lower is better. Measures sample deviation in USD.</p>
            </div>
            <span className="text-[10px] bg-red-600/10 border border-red-500/20 text-red-400 px-2 py-0.5 rounded">USD ($)</span>
          </div>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metricsData} margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222329" vertical={false} />
                <XAxis 
                  dataKey="name" 
                  tick={{ fill: '#9CA3AF', fontSize: 10 }}
                  stroke="#222329"
                />
                <YAxis 
                  tickFormatter={(val) => `$${Math.round(val/1000)}k`}
                  tick={{ fill: '#9CA3AF', fontSize: 10 }}
                  stroke="#222329"
                />
                <Tooltip 
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const item = payload[0].payload;
                      const val = payload[0].value;
                      return (
                        <div className="bg-[#111216] border border-[#2B2C35] p-3 rounded-lg text-xs shadow-xl">
                          <p className="font-semibold text-white">{item?.name}</p>
                          <p className="text-red-400">RMSE: ${Number(val || 0).toLocaleString()}</p>
                          <p className="text-gray-400">MAE: ${Number(item?.mae || 0).toLocaleString()}</p>
                          <p className="text-blue-400">R² Coefficient: {item?.r2}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="rmse" fill="#3B82F6" radius={[4, 4, 0, 0]}>
                  {metricsData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.name === bestModel?.name ? '#10B981' : '#3B82F6'} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Feature Importance Bar Chart */}
        <div className="bg-[#15161A] border border-[#222329] rounded-2xl p-6 flex flex-col h-[400px]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-heading font-semibold text-[15px] text-white">Dynamic Feature Importance</h3>
              <p className="text-[11px] text-gray-500">Calculated weights showing influence on property pricing</p>
            </div>
            
            {/* Algorithm Selector for Feature Importance */}
            <select
              value={selectedAlgoForImportance}
              onChange={(e) => setSelectedAlgoForImportance(e.target.value as any)}
              className="bg-[#1C1D24] border border-[#222329] rounded-xl px-3 py-1.5 text-[10px] text-gray-200 focus:outline-none"
            >
              <option value="Random Forest">Random Forest</option>
              <option value="Gradient Boosting">Gradient Boosting</option>
              <option value="Linear Regression">Linear Regression (weights)</option>
            </select>
          </div>

          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart 
                data={importanceData} 
                layout="vertical"
                margin={{ top: 10, right: 10, left: 20, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#222329" horizontal={false} />
                <XAxis 
                  type="number"
                  unit="%"
                  tick={{ fill: '#9CA3AF', fontSize: 10 }}
                  stroke="#222329"
                />
                <YAxis 
                  type="category"
                  dataKey="feature" 
                  tick={{ fill: '#9CA3AF', fontSize: 10 }}
                  stroke="#222329"
                  width={90}
                />
                <Tooltip 
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-[#111216] border border-[#2B2C35] p-3 rounded-lg text-xs shadow-xl">
                          <p className="font-semibold text-white">{payload[0].payload.feature}</p>
                          <p className="text-blue-400">Relative Weight: {payload[0].value}%</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="value" fill="#8B5CF6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Detailed Metrics Table */}
      <div className="space-y-4">
        <div>
          <h3 className="font-heading font-bold text-lg text-white">Full Metric Summary Table</h3>
          <p className="text-gray-500 text-xs mt-0.5">Coefficient breakdown comparing each model's regression properties.</p>
        </div>

        <div className="bg-[#15161A] border border-[#222329] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#222329] bg-[#0E0F12] text-gray-400 font-semibold">
                  <th className="p-4">Regressor Algorithm</th>
                  <th className="p-4">RMSE (Error USD)</th>
                  <th className="p-4">MAE (Abs. Error)</th>
                  <th className="p-4">R² Coefficient</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222329] text-gray-300">
                {metricsData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#1C1D24]/30">
                    <td className="p-4 font-medium text-white">{row.name}</td>
                    <td className="p-4">${row.rmse.toLocaleString()}</td>
                    <td className="p-4">${row.mae.toLocaleString()}</td>
                    <td className="p-4">{row.r2}</td>
                    <td className="p-4">
                      {row.name === bestModel?.name ? (
                        <span className="text-[10px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded font-bold uppercase">
                          Best Model
                        </span>
                      ) : (
                        <span className="text-[10px] text-gray-500">Evaluated</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

    </div>
  );
};
export default ModelPerformance;
