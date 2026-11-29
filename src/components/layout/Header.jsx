import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { 
  Sparkles, Database, Sun, Moon, CheckCircle2, Circle, AlertCircle, ChevronDown, Layers
} from 'lucide-react';

export const Header = () => {
  const { 
    currentDataset, 
    setCurrentDataset, 
    datasetsList, 
    aiStatus, 
    theme, 
    toggleTheme,
    workflowStatus
  } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const handleDatasetChange = (e) => {
    const selectedId = e.target.value;
    if (selectedId === 'NEW') {
      navigate('/');
      return;
    }
    const found = datasetsList.find(d => d.id === selectedId);
    if (found) {
      setCurrentDataset(found);
    }
  };

  const workflowSteps = [
    { key: 'uploaded', label: 'Data Ingestion', path: '/' },
    { key: 'cleaned', label: 'Cleaning', path: '/cleaning' },
    { key: 'eda', label: 'EDA', path: '/eda' },
    { key: 'hypotheses', label: 'Hypotheses', path: '/hypotheses' },
    { key: 'features', label: 'Features', path: '/feature-selection' },
    { key: 'trained', label: 'Model Training', path: '/training' },
    { key: 'evaluated', label: 'Evaluation', path: '/evaluation' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-6 py-3 transition-colors">
      <div className="flex items-center justify-between gap-4">
        {/* Left: Brand & Tagline */}
        <div className="flex items-center gap-3">
          <div 
            onClick={() => navigate('/')} 
            className="flex items-center gap-2 cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-blue-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-lg tracking-tight text-slate-900 dark:text-white">DataLens</span>
                <span className="text-xs px-1.5 py-0.5 rounded font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-400">AI</span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 hidden sm:block">From Raw Data to Research Insights & Predictive Intelligence</p>
            </div>
          </div>
        </div>

        {/* Center: Dataset Selector & Version */}
        {currentDataset && (
          <div className="flex items-center gap-3">
            <div className="relative flex items-center">
              <Database className="w-4 h-4 text-indigo-600 dark:text-indigo-400 absolute left-3 pointer-events-none" />
              <select
                value={currentDataset.id}
                onChange={handleDatasetChange}
                className="pl-9 pr-8 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer appearance-none"
              >
                {datasetsList.map(ds => (
                  <option key={ds.id} value={ds.id}>
                    {ds.name} ({ds.total_rows || ds.row_count} rows)
                  </option>
                ))}
                <option value="NEW">+ Upload Another Dataset</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 pointer-events-none" />
            </div>

            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold">
              <span>Quality:</span>
              <span className={`font-bold ${
                currentDataset.quality_score >= 80 ? 'text-emerald-600 dark:text-emerald-400' :
                currentDataset.quality_score >= 50 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'
              }`}>
                {currentDataset.quality_score}%
              </span>
            </div>
          </div>
        )}

        {/* Right: AI Status & Theme Toggle */}
        <div className="flex items-center gap-3">
          {/* AI Status pill */}
          <div 
            onClick={() => navigate('/ai-assistant')}
            className={`cursor-pointer flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
              aiStatus.gemini_available 
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
            }`}
            title={aiStatus.message}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden md:inline">
              {aiStatus.gemini_available ? `Gemini Active (${aiStatus.model})` : 'Offline Mode'}
            </span>
          </div>

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
            title="Toggle Light/Dark Theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Workflow Progress Breadcrumb Bar */}
      {currentDataset && (
        <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between overflow-x-auto text-xs py-1 gap-4">
          <div className="flex items-center gap-2 text-slate-400">
            <span className="font-semibold text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">Workflow:</span>
          </div>
          <div className="flex items-center gap-4 flex-nowrap">
            {workflowSteps.map((step, idx) => {
              const isCurrent = location.pathname === step.path;
              const isCompleted = workflowStatus[step.key];
              return (
                <div 
                  key={step.key}
                  onClick={() => navigate(step.path)}
                  className={`flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                    isCurrent 
                      ? 'text-indigo-600 dark:text-indigo-400 font-bold' 
                      : isCompleted
                      ? 'text-slate-700 dark:text-slate-300 font-medium hover:text-indigo-500'
                      : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  ) : isCurrent ? (
                    <Circle className="w-3.5 h-3.5 text-indigo-500 fill-indigo-500/20" />
                  ) : (
                    <Circle className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600" />
                  )}
                  <span>{step.label}</span>
                  {idx < workflowSteps.length - 1 && (
                    <span className="text-slate-300 dark:text-slate-700 ml-2">→</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
};
