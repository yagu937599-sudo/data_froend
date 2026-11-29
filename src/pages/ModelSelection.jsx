import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ModelAPI, ProfilingAPI } from '../services/api';
import {
  Cpu,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Zap,
  Clock,
  Layers,
  RefreshCw,
  Check
} from 'lucide-react';

export const ModelSelection = () => {
  const { currentDataset, addToast, markWorkflowStep } = useApp();
  const navigate = useNavigate();

  const [columnsList, setColumnsList] = useState([]);
  const [targetCol, setTargetCol] = useState('');
  const [problemTypeOverride, setProblemTypeOverride] = useState('');
  const [recommendations, setRecommendations] = useState(null);
  const [selectedAlgorithms, setSelectedAlgorithms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentDataset?.id) {
      navigate('/');
      return;
    }

    const load = async () => {
      setLoading(true);
      try {
        const res = await ProfilingAPI.getColumns(currentDataset.id);
        const cols = res.data.columns || [];
        setColumnsList(cols);
        if (cols.length > 0) {
          const defaultTarget = cols[cols.length - 1].name;
          setTargetCol(defaultTarget);
          fetchRecommendations(defaultTarget, '');
        }
      } catch (err) {
        addToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [currentDataset?.id]);

  const fetchRecommendations = async (target, pType) => {
    try {
      const res = await ModelAPI.recommend(currentDataset.id, {
        target_column: target,
        problem_type: pType || undefined
      });
      setRecommendations(res.data);
      // Auto-select first 2-3 recommended algorithms by default
      if (res.data.recommended_models?.length > 0) {
        setSelectedAlgorithms(res.data.recommended_models.slice(0, 3).map(m => m.key));
      }
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleTargetChange = (e) => {
    const val = e.target.value;
    setTargetCol(val);
    fetchRecommendations(val, problemTypeOverride);
  };

  const handleProblemTypeChange = (e) => {
    const val = e.target.value;
    setProblemTypeOverride(val);
    fetchRecommendations(targetCol, val);
  };

  const toggleAlgorithm = (key) => {
    setSelectedAlgorithms(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const handleProceedToTraining = () => {
    if (selectedAlgorithms.length === 0) {
      addToast('Select at least one algorithm for training.', 'error');
      return;
    }
    // Store training pre-configuration in sessionStorage
    sessionStorage.setItem('datalens_training_config', JSON.stringify({
      target_column: targetCol,
      problem_type: recommendations?.problem_type,
      algorithms: selectedAlgorithms
    }));
    navigate('/training');
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-slate-500">
        <RefreshCw className="w-6 h-6 animate-spin text-indigo-600 mb-2" />
        <span className="text-sm font-medium">Analyzing dataset properties & generating algorithm catalog...</span>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Model Recommendation Assistant
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Task detection, algorithmic suitability ranking, hyperparameter blueprints, and computational cost estimation.
          </p>
        </div>

        <button
          onClick={handleProceedToTraining}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-2 shadow-xs cursor-pointer transition-transform hover:scale-[1.02]"
        >
          <span>Configure & Train Models ({selectedAlgorithms.length})</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Target & Task Detection Controls */}
      <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
        <div>
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
            Target Column (Supervised)
          </label>
          <select
            value={targetCol}
            onChange={handleTargetChange}
            className="w-full text-xs p-2.5 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
          >
            {columnsList.map(c => <option key={c.name} value={c.name}>{c.name} ({c.inferred_type})</option>)}
          </select>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
            Problem Type (Auto-Detected)
          </label>
          <select
            value={problemTypeOverride || recommendations?.problem_type || 'regression'}
            onChange={handleProblemTypeChange}
            className="w-full text-xs p-2.5 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 font-bold text-indigo-600 dark:text-indigo-400 capitalize"
          >
            <option value="regression">Regression</option>
            <option value="binary_classification">Binary Classification</option>
            <option value="multiclass_classification">Multiclass Classification</option>
            <option value="clustering">Clustering (Unsupervised)</option>
          </select>
        </div>

        <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-xl text-xs">
          <span className="text-[11px] font-bold text-indigo-900 dark:text-indigo-300 block">
            Automatic Type Inference
          </span>
          <span className="text-slate-600 dark:text-slate-400">
            Detected: <strong className="uppercase">{recommendations?.problem_type}</strong> based on target cardinality & data distribution.
          </span>
        </div>
      </div>

      {/* Recommended Algorithms Cards Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
            Available & Compatible Algorithms ({recommendations?.recommended_models?.length || 0})
          </h3>
          <span className="text-xs text-slate-500">
            Select one or multiple algorithms to benchmark in parallel.
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {recommendations?.recommended_models?.map(model => {
            const isSelected = selectedAlgorithms.includes(model.key);
            return (
              <div
                key={model.key}
                onClick={() => toggleAlgorithm(model.key)}
                className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/40 ring-1 ring-indigo-500 shadow-sm'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                        {model.category}
                      </span>
                      <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                        {model.name}
                      </h4>
                    </div>
                    <div className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                      isSelected
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}>
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {model.why_recommended}
                  </p>

                  <div className="space-y-1 pt-1 text-[11px]">
                    <div className="text-emerald-700 dark:text-emerald-400">
                      <strong>Strengths:</strong> {model.strengths.join(', ')}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      <strong>Limitations:</strong> {model.limitations.join(', ')}
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Cost: <strong>{model.computational_cost}</strong>
                  </span>
                  <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                    {model.suitability}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
