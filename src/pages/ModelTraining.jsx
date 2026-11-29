import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ModelAPI, ProfilingAPI } from '../services/api';
import {
  Play,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Layers,
  ArrowRight,
  Sparkles,
  Award,
  RefreshCw,
  Sliders,
  ShieldAlert
} from 'lucide-react';

export const ModelTraining = () => {
  const { currentDataset, addToast, markWorkflowStep } = useApp();
  const navigate = useNavigate();

  const [columnsList, setColumnsList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Configuration options
  const [targetCol, setTargetCol] = useState('');
  const [problemType, setProblemType] = useState('regression');
  const [selectedAlgs, setSelectedAlgs] = useState(['random_forest_regressor', 'ridge_regression']);
  const [splitRatio, setSplitRatio] = useState(0.8);
  const [cvFolds, setCvFolds] = useState(5);
  const [imputationStrategy, setImputationStrategy] = useState('median');
  const [scalingMethod, setScalingMethod] = useState('standard');
  const [imbalanceHandling, setImbalanceHandling] = useState('none');
  const [tuneHyperparameters, setTuneHyperparameters] = useState(false);

  // Training execution state
  const [trainingJobId, setTrainingJobId] = useState(null);
  const [jobStatus, setJobStatus] = useState(null);
  const [isTraining, setIsTraining] = useState(false);
  const [trainedModelsList, setTrainedModelsList] = useState([]);

  useEffect(() => {
    if (!currentDataset?.id) {
      navigate('/');
      return;
    }

    const init = async () => {
      setLoading(true);
      try {
        const [colRes, modelsRes] = await Promise.all([
          ProfilingAPI.getColumns(currentDataset.id),
          ModelAPI.listModels(currentDataset.id)
        ]);
        const cols = colRes.data.columns || [];
        setColumnsList(cols);
        setTrainedModelsList(modelsRes.data || []);

        // Load pre-configured options from session if available
        const savedConfig = sessionStorage.getItem('datalens_training_config');
        if (savedConfig) {
          const cfg = JSON.parse(savedConfig);
          if (cfg.target_column) setTargetCol(cfg.target_column);
          if (cfg.problem_type) setProblemType(cfg.problem_type);
          if (cfg.algorithms?.length > 0) setSelectedAlgs(cfg.algorithms);
        } else if (cols.length > 0) {
          const defaultTarget = cols[cols.length - 1].name;
          setTargetCol(defaultTarget);
          const isNum = cols[cols.length - 1].inferred_type === 'numeric';
          setProblemType(isNum ? 'regression' : 'binary_classification');
          setSelectedAlgs(isNum ? ['random_forest_regressor', 'ridge_regression'] : ['random_forest_classifier', 'logistic_regression']);
        }
      } catch (err) {
        addToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    };

    init();
  }, [currentDataset?.id]);

  // Poll job status while running
  useEffect(() => {
    let interval = null;
    if (trainingJobId && isTraining) {
      interval = setInterval(async () => {
        try {
          const res = await ModelAPI.getTrainingStatus(trainingJobId);
          setJobStatus(res.data);
          if (res.data.status === 'completed') {
            setIsTraining(false);
            addToast('All selected machine learning models trained successfully!', 'success');
            markWorkflowStep('trained');
            // Refresh models list
            const mRes = await ModelAPI.listModels(currentDataset.id);
            setTrainedModelsList(mRes.data);
          } else if (res.data.status === 'failed') {
            setIsTraining(false);
            addToast('Training job failed: ' + res.data.error_message, 'error');
          }
        } catch (err) {
          console.error(err);
        }
      }, 1500);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [trainingJobId, isTraining]);

  const handleStartTraining = async (e) => {
    e.preventDefault();
    if (selectedAlgs.length === 0) {
      addToast('Please select at least one algorithm to train.', 'error');
      return;
    }

    setIsTraining(true);
    setJobStatus({ progress: 10, status: 'starting', current_model: selectedAlgs[0] });

    try {
      const res = await ModelAPI.startTraining(currentDataset.id, {
        target_column: targetCol,
        problem_type: problemType,
        algorithms: selectedAlgs,
        train_test_split: splitRatio,
        cv_folds: cvFolds,
        imputation_strategy: imputationStrategy,
        scaling_method: scalingMethod,
        handle_imbalance: imbalanceHandling,
        tune_hyperparameters: tuneHyperparameters
      });
      setTrainingJobId(res.data.job_id);
      addToast(res.data.message, 'info');
    } catch (err) {
      setIsTraining(false);
      addToast(err.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-slate-500">
        <RefreshCw className="w-6 h-6 animate-spin text-indigo-600 mb-2" />
        <span className="text-sm font-medium">Preparing model training studio...</span>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Model Training Studio
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Build robust Scikit-learn pipelines with cross-validation, hyperparameter tuning, and zero data leakage.
          </p>
        </div>

        {trainedModelsList.length > 0 && (
          <button
            onClick={() => navigate('/evaluation')}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-2 shadow-xs cursor-pointer"
          >
            <span>Model Evaluation & Comparison</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Training Configuration Form (Col 1-5) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Pipeline Configuration
          </h3>

          <form onSubmit={handleStartTraining} className="space-y-3.5 text-xs">
            <div>
              <label className="font-semibold block mb-1">Target Column (Y)</label>
              <select
                value={targetCol}
                onChange={(e) => setTargetCol(e.target.value)}
                className="w-full p-2.5 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
              >
                {columnsList.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
              </select>
            </div>

            <div>
              <label className="font-semibold block mb-1">Train / Test Split Ratio: {(splitRatio * 100).toFixed(0)}% Train / {((1 - splitRatio) * 100).toFixed(0)}% Test</label>
              <input
                type="range"
                min="0.6"
                max="0.9"
                step="0.05"
                value={splitRatio}
                onChange={(e) => setSplitRatio(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1">K-Fold CV</label>
                <select
                  value={cvFolds}
                  onChange={(e) => setCvFolds(Number(e.target.value))}
                  className="w-full p-2 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
                >
                  <option value={3}>3 Folds</option>
                  <option value={5}>5 Folds (Recommended)</option>
                  <option value={10}>10 Folds</option>
                </select>
              </div>

              <div>
                <label className="font-semibold block mb-1">Scaling Strategy</label>
                <select
                  value={scalingMethod}
                  onChange={(e) => setScalingMethod(e.target.value)}
                  className="w-full p-2 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
                >
                  <option value="standard">StandardScaler (Z-Score)</option>
                  <option value="minmax">MinMaxScaler (0 - 1)</option>
                  <option value="robust">RobustScaler (Median/IQR)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1">Imputation</label>
                <select
                  value={imputationStrategy}
                  onChange={(e) => setImputationStrategy(e.target.value)}
                  className="w-full p-2 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
                >
                  <option value="median">Median</option>
                  <option value="mean">Mean</option>
                  <option value="most_frequent">Mode</option>
                </select>
              </div>

              <div>
                <label className="font-semibold block mb-1">Class Imbalance</label>
                <select
                  value={imbalanceHandling}
                  onChange={(e) => setImbalanceHandling(e.target.value)}
                  className="w-full p-2 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
                >
                  <option value="none">None (Standard)</option>
                  <option value="smote">SMOTE (Over-sampling)</option>
                  <option value="undersample">Random Under-sampling</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={tuneHyperparameters}
                onChange={(e) => setTuneHyperparameters(e.target.checked)}
                className="rounded accent-indigo-600"
              />
              <span className="font-semibold">Enable GridSearchCV Hyperparameter Tuning</span>
            </label>

            <button
              type="submit"
              disabled={isTraining}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-colors"
            >
              <Play className="w-4 h-4" />
              <span>{isTraining ? 'Training in Progress...' : 'Start Model Training'}</span>
            </button>
          </form>
        </div>

        {/* Right Status & Trained Models Table (Col 6-12) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center justify-between">
            <span>Training Jobs & Trained Artifacts</span>
            {isTraining && (
              <span className="text-xs text-indigo-600 font-semibold animate-pulse">
                Active Training Job: {jobStatus?.progress}%
              </span>
            )}
          </h3>

          {/* Progress bar */}
          {isTraining && (
            <div className="space-y-1.5 p-3.5 bg-indigo-50/50 dark:bg-indigo-950/40 rounded-xl border border-indigo-100 dark:border-indigo-900">
              <div className="flex justify-between text-xs font-semibold text-indigo-900 dark:text-indigo-300">
                <span>Currently Training: <strong>{jobStatus?.current_model || 'Pipeline'}</strong></span>
                <span>{jobStatus?.progress || 0}%</span>
              </div>
              <div className="h-2 w-full bg-indigo-200 dark:bg-indigo-900/60 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                  style={{ width: `${jobStatus?.progress || 10}%` }}
                />
              </div>
            </div>
          )}

          {/* Trained Models List */}
          {trainedModelsList.length === 0 && !isTraining ? (
            <div className="p-12 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
              Configure parameters on the left and click "Start Model Training" to fit models with cross-validation.
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
                  <tr>
                    <th className="p-2.5">Model Name</th>
                    <th className="p-2.5">Test Score</th>
                    <th className="p-2.5">Train Score</th>
                    <th className="p-2.5">CV Score</th>
                    <th className="p-2.5">Training Time</th>
                    <th className="p-2.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                  {trainedModelsList.map(m => (
                    <tr key={m.model_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="p-2.5 font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        {m.is_best && <Award className="w-3.5 h-3.5 text-amber-500" />}
                        <span>{m.model_name}</span>
                      </td>
                      <td className="p-2.5 text-indigo-600 dark:text-indigo-400 font-bold">
                        {m.test_score !== null ? m.test_score.toFixed(4) : 'N/A'}
                      </td>
                      <td className="p-2.5 text-slate-500">
                        {m.train_score !== null ? m.train_score.toFixed(4) : 'N/A'}
                      </td>
                      <td className="p-2.5 text-slate-500">
                        {m.cv_mean !== null ? `${m.cv_mean.toFixed(3)} ± ${m.cv_std?.toFixed(3)}` : 'N/A'}
                      </td>
                      <td className="p-2.5 text-slate-400 font-sans">
                        {m.training_time_seconds}s
                      </td>
                      <td className="p-2.5 font-sans">
                        <button
                          onClick={() => navigate('/evaluation')}
                          className="text-[11px] font-bold text-indigo-600 hover:underline"
                        >
                          Evaluate &rarr;
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
