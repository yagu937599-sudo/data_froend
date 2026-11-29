import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';

// Pages
import { DataInsertion } from './pages/DataInsertion';
import { Overview } from './pages/Overview';
import { Profiling } from './pages/Profiling';
import { DataCleaning } from './pages/DataCleaning';
import { EDA } from './pages/EDA';
import { HypothesisLab } from './pages/HypothesisLab';
import { FeatureEngineering } from './pages/FeatureEngineering';
import { FeatureSelection } from './pages/FeatureSelection';
import { ModelSelection } from './pages/ModelSelection';
import { ModelTraining } from './pages/ModelTraining';
import { ModelEvaluation } from './pages/ModelEvaluation';
import { AIDataScientist } from './pages/AIDataScientist';
import { Reports } from './pages/Reports';

export default function App() {
  return (
    <AppProvider>
      <Router>
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors">
          <Header />
          <div className="flex flex-1 overflow-hidden">
            <Sidebar />
            <main className="flex-1 overflow-y-auto p-2 sm:p-6">
              <Routes>
                {/* VERY IMPORTANT: Data Insertion is the first page */}
                <Route path="/" element={<DataInsertion />} />
                <Route path="/overview" element={<Overview />} />
                <Route path="/profiling" element={<Profiling />} />
                <Route path="/cleaning" element={<DataCleaning />} />
                <Route path="/eda" element={<EDA />} />
                <Route path="/hypotheses" element={<HypothesisLab />} />
                <Route path="/features" element={<FeatureEngineering />} />
                <Route path="/feature-selection" element={<FeatureSelection />} />
                <Route path="/models" element={<ModelSelection />} />
                <Route path="/training" element={<ModelTraining />} />
                <Route path="/evaluation" element={<ModelEvaluation />} />
                <Route path="/ai-assistant" element={<AIDataScientist />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </div>
        </div>
      </Router>
    </AppProvider>
  );
}
