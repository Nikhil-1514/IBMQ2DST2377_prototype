import React, { useState } from 'react';
import { Sparkles, Compass, Calculator, Home, AlertCircle } from 'lucide-react';
import type { PredictionInput } from '../types';
import { motion, AnimatePresence } from 'framer-motion';

interface PredictionPageProps {
  predictPrice: (input: PredictionInput) => {
    predictedPrice: number;
    assignedCluster: number;
    confidenceScore: number;
    similarHomesCount: number;
  };
  oceanCategories: string[];
}

export const PredictionPage: React.FC<PredictionPageProps> = ({
  predictPrice,
  oceanCategories
}) => {
  const [formData, setFormData] = useState<Omit<PredictionInput, 'ocean_proximity'> & { ocean_proximity: string }>({
    longitude: -122.23,
    latitude: 37.88,
    housing_median_age: 41,
    total_rooms: 880,
    total_bedrooms: 129,
    population: 322,
    households: 126,
    median_income: 8.3,
    ocean_proximity: oceanCategories[0] || 'NEAR BAY'
  });

  const [result, setResult] = useState<{
    predictedPrice: number;
    assignedCluster: number;
    confidenceScore: number;
    similarHomesCount: number;
  } | null>(null);

  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    // Simulate inference delay for premium UX feel
    setTimeout(() => {
      const pred = predictPrice({
        ...formData,
        longitude: Number(formData.longitude),
        latitude: Number(formData.latitude),
        housing_median_age: Number(formData.housing_median_age),
        total_rooms: Number(formData.total_rooms),
        total_bedrooms: Number(formData.total_bedrooms),
        population: Number(formData.population),
        households: Number(formData.households),
        median_income: Number(formData.median_income),
      });
      setResult(pred);
      setLoading(false);
    }, 450);
  };

  const handleReset = () => {
    setResult(null);
  };

  // Preset location helper
  const applyPreset = (preset: string) => {
    if (preset === 'bayarea') {
      setFormData({
        longitude: -122.25,
        latitude: 37.85,
        housing_median_age: 52,
        total_rooms: 1627,
        total_bedrooms: 280,
        population: 565,
        households: 259,
        median_income: 3.84,
        ocean_proximity: 'NEAR BAY'
      });
    } else if (preset === 'la') {
      setFormData({
        longitude: -118.24,
        latitude: 34.05,
        housing_median_age: 30,
        total_rooms: 2500,
        total_bedrooms: 500,
        population: 1800,
        households: 450,
        median_income: 5.5,
        ocean_proximity: '<1H OCEAN'
      });
    } else if (preset === 'inland') {
      setFormData({
        longitude: -119.78,
        latitude: 36.74,
        housing_median_age: 18,
        total_rooms: 3100,
        total_bedrooms: 600,
        population: 2000,
        households: 550,
        median_income: 2.2,
        ocean_proximity: 'INLAND'
      });
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div>
        <h2 className="text-3xl font-heading font-bold text-white tracking-tight">Price Predictor</h2>
        <p className="text-gray-400 text-sm mt-1">
          Perform realtime pricing prediction by routing coordinates to local micro-market clusters and querying their optimized regression model.
        </p>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        
        {/* Input Form Panel (Left 3 cols) */}
        <div className="bg-[#15161A] border border-[#222329] rounded-2xl p-6 lg:col-span-3 h-fit">
          <div className="flex items-center justify-between pb-4 border-b border-[#222329] mb-5">
            <div className="flex items-center gap-2">
              <Calculator className="h-5 w-5 text-blue-500" />
              <h3 className="font-heading font-semibold text-[15px] text-white">Property Specifications</h3>
            </div>
            
            {/* Presets */}
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-gray-500 font-bold uppercase mr-1">Presets:</span>
              <button 
                type="button" 
                onClick={() => applyPreset('bayarea')}
                className="text-[10px] bg-[#1D1E24] hover:bg-[#2A2B35] text-gray-300 px-2 py-1 rounded border border-[#2B2C35] transition-colors"
              >
                Bay Area
              </button>
              <button 
                type="button" 
                onClick={() => applyPreset('la')}
                className="text-[10px] bg-[#1D1E24] hover:bg-[#2A2B35] text-gray-300 px-2 py-1 rounded border border-[#2B2C35] transition-colors"
              >
                L.A. Basin
              </button>
              <button 
                type="button" 
                onClick={() => applyPreset('inland')}
                className="text-[10px] bg-[#1D1E24] hover:bg-[#2A2B35] text-gray-300 px-2 py-1 rounded border border-[#2B2C35] transition-colors"
              >
                Central Valley
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* 2-Column Row for Geography */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                  Longitude
                </label>
                <input
                  type="number"
                  step="0.0001"
                  required
                  value={formData.longitude}
                  onChange={(e) => setFormData({ ...formData, longitude: parseFloat(e.target.value) || 0 })}
                  className="w-full bg-[#1C1D24] border border-[#222329] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                  Latitude
                </label>
                <input
                  type="number"
                  step="0.0001"
                  required
                  value={formData.latitude}
                  onChange={(e) => setFormData({ ...formData, latitude: parseFloat(e.target.value) || 0 })}
                  className="w-full bg-[#1C1D24] border border-[#222329] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20"
                />
              </div>
            </div>

            {/* Income & Age */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                  Median Income (units of $10,000)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.median_income}
                  onChange={(e) => setFormData({ ...formData, median_income: parseFloat(e.target.value) || 0 })}
                  className="w-full bg-[#1C1D24] border border-[#222329] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                  Median House Age (years)
                </label>
                <input
                  type="number"
                  step="1"
                  required
                  value={formData.housing_median_age}
                  onChange={(e) => setFormData({ ...formData, housing_median_age: parseInt(e.target.value) || 0 })}
                  className="w-full bg-[#1C1D24] border border-[#222329] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20"
                />
              </div>
            </div>

            {/* Rooms & Bedrooms */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                  Total Rooms in Block
                </label>
                <input
                  type="number"
                  step="1"
                  required
                  value={formData.total_rooms}
                  onChange={(e) => setFormData({ ...formData, total_rooms: parseInt(e.target.value) || 0 })}
                  className="w-full bg-[#1C1D24] border border-[#222329] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                  Total Bedrooms in Block
                </label>
                <input
                  type="number"
                  step="1"
                  required
                  value={formData.total_bedrooms}
                  onChange={(e) => setFormData({ ...formData, total_bedrooms: parseInt(e.target.value) || 0 })}
                  className="w-full bg-[#1C1D24] border border-[#222329] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20"
                />
              </div>
            </div>

            {/* Population & Households */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                  Block Population
                </label>
                <input
                  type="number"
                  step="1"
                  required
                  value={formData.population}
                  onChange={(e) => setFormData({ ...formData, population: parseInt(e.target.value) || 0 })}
                  className="w-full bg-[#1C1D24] border border-[#222329] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                  Total Households
                </label>
                <input
                  type="number"
                  step="1"
                  required
                  value={formData.households}
                  onChange={(e) => setFormData({ ...formData, households: parseInt(e.target.value) || 0 })}
                  className="w-full bg-[#1C1D24] border border-[#222329] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20"
                />
              </div>
            </div>

            {/* Ocean Proximity */}
            <div>
              <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                Ocean Proximity Location
              </label>
              <select
                value={formData.ocean_proximity}
                onChange={(e) => setFormData({ ...formData, ocean_proximity: e.target.value })}
                className="w-full bg-[#1C1D24] border border-[#222329] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20"
              >
                {oceanCategories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="pt-2 flex gap-3">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-3 text-xs font-semibold shadow-lg shadow-blue-500/10 flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RefreshIcon />
                    Processing model weights...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Estimate Pricing
                  </>
                )}
              </button>
              
              {result && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-5 bg-[#1C1D24] hover:bg-[#2A2B35] border border-[#222329] text-gray-400 hover:text-white rounded-xl text-xs font-semibold transition-colors"
                >
                  Reset
                </button>
              )}
            </div>

          </form>
        </div>

        {/* Results Visual Panel (Right 2 cols) */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          <AnimatePresence mode="wait">
            {!result ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-[#15161A] border border-[#222329] rounded-2xl p-6 flex flex-col items-center justify-center text-center h-full min-h-[300px]"
              >
                <div className="h-12 w-12 rounded-full bg-[#1A1B24] border border-[#2A2C35] flex items-center justify-center text-gray-500 mb-4 animate-bounce">
                  <Compass className="h-6 w-6 text-gray-400" />
                </div>
                <h4 className="font-heading font-semibold text-white">Awaiting Valuation Request</h4>
                <p className="text-gray-500 text-xs mt-1.5 max-w-[220px]">
                  Fill out the parameters on the left and submit to trigger spatial classification and regression models.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="result"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-[#15161A] border border-blue-500/20 rounded-2xl p-6 flex flex-col justify-between h-full min-h-[400px] shadow-2xl shadow-blue-500/5"
              >
                
                {/* Result header */}
                <div className="pb-4 border-b border-[#222329]">
                  <span className="text-[10px] font-bold text-blue-400 uppercase tracking-widest bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded">
                    Valuation Output
                  </span>
                  
                  {/* Huge animated price */}
                  <div className="mt-4">
                    <span className="text-[10px] text-gray-500 uppercase tracking-wider block font-semibold">Predicted Market Price</span>
                    <span className="text-4xl md:text-5xl font-bold font-heading text-white tracking-tight block mt-1">
                      ${result.predictedPrice.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Metrics Breakdown */}
                <div className="py-4 space-y-4 flex-1">
                  
                  {/* Row: Micro Market Cluster */}
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Home className="h-4.5 w-4.5 text-purple-400" />
                      <span className="text-gray-400">Assigned Micro-Market</span>
                    </div>
                    <span className="text-white font-bold bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 rounded">
                      Market Cluster #{result.assignedCluster + 1}
                    </span>
                  </div>

                  {/* Row: Confidence Score */}
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4.5 w-4.5 text-amber-400" />
                      <span className="text-gray-400">Confidence Score</span>
                    </div>
                    <span className="text-white font-bold bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">
                      {result.confidenceScore}%
                    </span>
                  </div>

                  {/* Row: Similar Homes */}
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Calculator className="h-4.5 w-4.5 text-blue-400" />
                      <span className="text-gray-400">Database Neighbors</span>
                    </div>
                    <span className="text-white font-bold bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded">
                      {result.similarHomesCount} similar properties
                    </span>
                  </div>

                </div>

                {/* Footer notes */}
                <div className="bg-[#1C1D24] border border-[#2B2C35] rounded-xl p-3 text-[10px] text-gray-500 flex items-start gap-2">
                  <AlertCircle className="h-3.5 w-3.5 text-blue-500 shrink-0 mt-0.5" />
                  <p>
                    This price is generated by loading cluster #{result.assignedCluster + 1}'s specific regression model. Accuracy metrics for this market partition can be inspected on the Performance Tab.
                  </p>
                </div>

              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>

    </div>
  );
};

const RefreshIcon = () => (
  <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
  </svg>
);

export default PredictionPage;
