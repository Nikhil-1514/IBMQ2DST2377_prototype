import { useState } from 'react';
import { useDataState } from './hooks/useDataState';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { ClusteringPage } from './pages/ClusteringPage';
import { PredictionPage } from './pages/PredictionPage';
import { ModelPerformance } from './pages/ModelPerformance';
import { Insights } from './pages/Insights';
import { RefreshCw, AlertOctagon } from 'lucide-react';

function App() {
  const {
    rawData,
    clusteredData,
    centroids,
    clusterInfo,
    clusterAlgorithm,
    numClusters,
    trainedML,
    loading,
    error,
    changeClustering,
    predictPrice,
  } = useDataState();

  const [activeTab, setActiveTab] = useState<string>('dashboard');

  // 1. Loading State
  if (loading && rawData.length === 0) {
    return (
      <div className="min-h-screen bg-[#0A0A0B] text-gray-100 flex flex-col items-center justify-center font-sans px-4">
        <div className="bg-[#15161A] border border-[#222329] p-8 rounded-2xl max-w-sm w-full flex flex-col items-center text-center space-y-4 shadow-2xl">
          <div className="h-10 w-10 rounded-xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-500 animate-spin">
            <RefreshCw className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-heading font-bold text-white text-lg">Initializing Aether Engine</h2>
            <p className="text-xs text-gray-500 mt-1 leading-relaxed">
              Parsing 20,640 California Housing dataset coordinates & executing clustering layers...
            </p>
          </div>
        </div>
      </div>
    );
  }

  // 2. Error State
  if (error && rawData.length === 0) {
    return (
      <div className="min-h-screen bg-[#0A0A0B] text-gray-100 flex flex-col items-center justify-center font-sans px-4">
        <div className="bg-[#15161A] border border-red-500/20 p-8 rounded-2xl max-w-md w-full flex flex-col items-center text-center space-y-4 shadow-2xl">
          <div className="h-12 w-12 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500">
            <AlertOctagon className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-heading font-bold text-white text-lg">Dataset Parsing Error</h2>
            <p className="text-xs text-gray-500 mt-2 leading-relaxed">
              {error}
            </p>
            <p className="text-[10px] text-gray-600 mt-4 leading-relaxed bg-[#1c1d24] border border-[#2b2c35] p-2.5 rounded-lg">
              Place the California Housing dataset at <strong>./data_set.csv</strong> in the root project folder.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Determine ocean categories for prediction page dropdown
  const oceanCategories = trainedML?.stats.oceanCategories || ['NEAR BAY', 'INLAND', '<1H OCEAN', 'NEAR OCEAN', 'ISLAND'];

  return (
    <Layout
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      datasetStatus={rawData.length > 0 ? "Loaded: data_set.csv" : "Not Loaded"}
      rowCount={rawData.length}
    >
      {activeTab === 'dashboard' && (
        <Dashboard
          rawData={rawData}
          clusteredData={clusteredData}
          clusterInfo={clusterInfo}
          trainedML={trainedML}
        />
      )}

      {activeTab === 'clustering' && (
        <ClusteringPage
          clusteredData={clusteredData}
          centroids={centroids}
          clusterInfo={clusterInfo}
          clusterAlgorithm={clusterAlgorithm}
          numClusters={numClusters}
          changeClustering={changeClustering}
          loading={loading}
        />
      )}

      {activeTab === 'prediction' && (
        <PredictionPage
          predictPrice={predictPrice}
          oceanCategories={oceanCategories}
        />
      )}

      {activeTab === 'performance' && (
        <ModelPerformance
          trainedML={trainedML}
        />
      )}

      {activeTab === 'insights' && (
        <Insights
          rawData={rawData}
          clusterInfo={clusterInfo}
          trainedML={trainedML}
        />
      )}
    </Layout>
  );
}

export default App;
