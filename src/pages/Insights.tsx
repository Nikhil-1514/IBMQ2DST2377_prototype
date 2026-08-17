import React, { useMemo } from 'react';
import { 
  Sparkles, 
  TrendingUp, 
  MapPin, 
  Binary, 
  ArrowUpRight, 
  Lightbulb 
} from 'lucide-react';
import type { ClusterInfo } from '../types';
import type { TrainedModels } from '../services/mlService';
import { motion } from 'framer-motion';

interface InsightsProps {
  rawData: any[];
  clusterInfo: ClusterInfo[];
  trainedML: TrainedModels | null;
}

export const Insights: React.FC<InsightsProps> = ({
  rawData,
  clusterInfo,
  trainedML
}) => {
  
  const stats = useMemo(() => {
    if (rawData.length === 0 || clusterInfo.length === 0 || !trainedML) {
      return null;
    }

    // 1. Highest vs Lowest Income Cluster comparison
    const sortedByIncome = [...clusterInfo].sort((a, b) => b.avgIncome - a.avgIncome);
    const highestIncomeCluster = sortedByIncome[0];
    const lowestIncomeCluster = sortedByIncome[sortedByIncome.length - 1];

    // 2. Coastal vs Inland pricing comparison
    const inlandPrices = rawData.filter(r => r.ocean_proximity === 'INLAND').map(r => r.median_house_value);
    const coastalPrices = rawData.filter(r => r.ocean_proximity !== 'INLAND').map(r => r.median_house_value);

    const avgInland = inlandPrices.reduce((a, b) => a + b, 0) / (inlandPrices.length || 1);
    const avgCoastal = coastalPrices.reduce((a, b) => a + b, 0) / (coastalPrices.length || 1);
    const coastalMultiplier = avgCoastal / (avgInland || 1);

    // 3. Cluster-specific model improvement
    const globalLinearRmse = trainedML.globalMetrics['Linear Regression']?.rmse || 1;
    const ensembleRmse = trainedML.clusterMetrics.rmse;
    const rmseImprovement = ((globalLinearRmse - ensembleRmse) / globalLinearRmse) * 100;

    return {
      highestIncomeCluster: {
        id: highestIncomeCluster.id + 1,
        income: highestIncomeCluster.avgIncome * 10000,
        price: highestIncomeCluster.avgPrice,
      },
      lowestIncomeCluster: {
        id: lowestIncomeCluster.id + 1,
        income: lowestIncomeCluster.avgIncome * 10000,
        price: lowestIncomeCluster.avgPrice,
      },
      coastalVsInland: {
        avgInland,
        avgCoastal,
        multiplier: coastalMultiplier,
      },
      modelImprovement: {
        globalLinearRmse,
        ensembleRmse,
        percent: Math.max(0, rmseImprovement),
      }
    };
  }, [rawData, clusterInfo, trainedML]);

  if (!stats) {
    return (
      <div className="bg-[#15161A] border border-[#222329] rounded-2xl p-8 text-center py-16 animate-pulse">
        <Lightbulb className="h-10 w-10 text-gray-500 mx-auto animate-bounce mb-4" />
        <h3 className="font-heading font-semibold text-white">Extracting dynamic insights...</h3>
        <p className="text-gray-500 text-xs mt-1">Reading CSV metadata structures and regression metrics.</p>
      </div>
    );
  }

  const cards = [
    {
      title: 'Income - Price Correlation',
      icon: TrendingUp,
      iconColor: 'text-blue-400',
      iconBg: 'bg-blue-500/10 border-blue-500/20',
      description: `Markets with higher median income exhibit directly proportional housing premiums. Market Cluster #${stats.highestIncomeCluster.id} (avg income: $${Math.round(stats.highestIncomeCluster.income).toLocaleString()}) commands a median value of $${Math.round(stats.highestIncomeCluster.price).toLocaleString()}, whereas Cluster #${stats.lowestIncomeCluster.id} (avg income: $${Math.round(stats.lowestIncomeCluster.income).toLocaleString()}) averages $${Math.round(stats.lowestIncomeCluster.price).toLocaleString()}.`,
      stat: `+${Math.round((stats.highestIncomeCluster.price / stats.highestIncomeCluster.income) * 10)}x Ratio`,
      metricText: 'Value to income index'
    },
    {
      title: 'Geographic Premium (Coastal Effect)',
      icon: MapPin,
      iconColor: 'text-emerald-400',
      iconBg: 'bg-emerald-500/10 border-emerald-500/20',
      description: `Coastal clusters display distinct pricing resilience. Inland properties average $${Math.round(stats.coastalVsInland.avgInland).toLocaleString()} across California, while near-coast and bay properties average a significant premium of $${Math.round(stats.coastalVsInland.avgCoastal).toLocaleString()}.`,
      stat: `${stats.coastalVsInland.multiplier.toFixed(1)}x Premium`,
      metricText: 'Coastal vs Inland price factor'
    },
    {
      title: 'Ensemble Performance Lift',
      icon: Binary,
      iconColor: 'text-purple-400',
      iconBg: 'bg-purple-500/10 border-purple-500/20',
      description: `Cluster-specific regression models outperform single global estimators. By segmenting the geography into micro-markets, our cluster-wise ensemble model reduced testing root mean squared error (RMSE) by ${stats.modelImprovement.percent.toFixed(1)}% compared to a single global linear regression model.`,
      stat: `${stats.modelImprovement.percent.toFixed(1)}% Error Reduction`,
      metricText: 'Compared to global OLS model'
    }
  ];

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div>
        <h2 className="text-3xl font-heading font-bold text-white tracking-tight">Geographic Insights</h2>
        <p className="text-gray-400 text-sm mt-1">
          Dynamic pricing signals and spatial analytics generated by analyzing California Housing values.
        </p>
      </div>

      {/* Insights Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.1 }}
              className="bg-[#15161A] border border-[#222329] rounded-2xl p-6 flex flex-col justify-between hover:border-gray-800 transition-colors group"
            >
              <div className="space-y-4">
                {/* Header icon + Title */}
                <div className="flex items-center gap-3">
                  <div className={`h-9 w-9 rounded-xl border flex items-center justify-center ${card.iconBg} ${card.iconColor}`}>
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <h3 className="font-heading font-semibold text-[15px] text-white group-hover:text-blue-400 transition-colors">
                    {card.title}
                  </h3>
                </div>

                {/* Description */}
                <p className="text-xs text-gray-400 leading-relaxed font-light">
                  {card.description}
                </p>
              </div>

              {/* Stat footer */}
              <div className="mt-6 pt-4 border-t border-[#222329] flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">{card.metricText}</span>
                  <span className="text-base font-bold text-white mt-0.5 block">{card.stat}</span>
                </div>
                <div className="h-7 w-7 rounded-lg bg-[#1C1D24] border border-[#2B2C35] flex items-center justify-center text-gray-400 group-hover:text-white transition-colors">
                  <ArrowUpRight className="h-4 w-4" />
                </div>
              </div>

            </motion.div>
          );
        })}
      </div>

      {/* Additional Stats Details Card */}
      <div className="bg-[#15161A] border border-[#222329] rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-blue-500" />
          <h3 className="font-heading font-semibold text-[15px] text-white">Algorithmic Insight Rationale</h3>
        </div>
        <p className="text-xs text-gray-400 leading-relaxed">
          The California housing dataset demonstrates strong spatial stratification. Price profiles vary drastically based on location coordinates, which is why a single global regression model is often dragged down by local anomalies. By segmenting the dataset geographically using centroid-based clustering (like K-Means or Agglomerative Linkage), we partition the state into isolated micro-markets. Fitting independent, dedicated models (Linear, Random Forest, or Gradient Boosting) to each cluster yields highly localized weights that better represent the pricing behaviors of specific markets, directly boosting regression accuracy.
        </p>
      </div>

    </div>
  );
};
export default Insights;
