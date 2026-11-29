import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ModelAPI } from '../services/api';
import {
  Award,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  Download,
  Sliders,
  TrendingUp,
  Cpu,
  Layers,
  RefreshCw,
  Info
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
  ScatterChart,
  Scatter
} from 'recharts';

export const ModelEvaluation = () => {
  const { currentDataset, addToast, markWorkflowStep } = useApp();
  const navigate = useNavigate();

  const [modelsList, setModelsList] = useState([]);
  const [selectedModelId, setSelectedModelId] = useState(null);
  const [evaluation, setEvaluation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingEval, setLoadingEval] = useState(false);

  useEffect(() => {
    if (!currentDataset?.id) {
      navigate('/');
      return;
    }

    const load = async () => {
      setLoading(true);
      try {
        const res = await ModelAPI.listModels(currentDataset.id);
        const models = res.data || [];
        setModelsList(models);
        if (models.length > 0) {
          // Find best model or first
          const best = models.find(m => m.is_best) || models[0];
          setSelectedModelId(best.model_id);
          fetchEvaluation(best.model_id);
        }
        markWorkflowStep('evaluated');
      } catch (err) {
        addToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [currentDataset?.id]);

  const fetchEvaluation = async (modelId) => {
    if (!modelId) return;
    setLoadingEval(true);
    try {
      const res = await ModelAPI.getEvaluation(modelId);
      setEvaluation(res.data);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoadingEval(false);
    }
  };

  const handleSelectModel = (modelId) => {
    setSelectedModelId(modelId);
    fetchEvaluation(modelId);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-slate-500">
        <RefreshCw className="w-6 h-6 animate-spin text-indigo-600 mb-2" />
        <span className="text-sm font-medium">Loading model evaluation diagnostics...</span>
      </div>
    );
  }

  if (modelsList.length === 0) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 mx-auto flex items-center justify-center">
          <Cpu className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">No Trained Models Found</h2>
        <p className="text-xs text-slate-500">
          Train models in the Model Training Studio before viewing evaluation metrics, ROC curves, and explainability.
        </p>
        <button
          onClick={() => navigate('/training')}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs"
        >
          Go to Model Training Studio
        </button>
      </div>
    );
  }

  const isRegression = evaluation?.problem_type === 'regression';
  const isClassification = evaluation?.problem_type?.includes('classification');

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Model Evaluation & Benchmarking
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Examine train vs test generalization gaps, confusion matrices, residuals, and feature explainability.
          </p>
        </div>

        {selectedModelId && (
          <a
            href={ModelAPI.downloadModelUrl(selectedModelId)}
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-2 shadow-xs cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Model Artifact (.joblib)</span>
          </a>
        )}
      </div>

      {/* Model Comparison Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
          Trained Models Benchmark Table
        </h3>
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
              <tr>
                <th className="p-2.5">Model Name</th>
                <th className="p-2.5">Problem Type</th>
                <th className="p-2.5">Holdout Test Score</th>
                <th className="p-2.5">Train Score</th>
                <th className="p-2.5">CV Mean ± Std</th>
                <th className="p-2.5">Training Time</th>
                <th className="p-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
              {modelsList.map(m => {
                const isSelected = m.model_id === selectedModelId;
                return (
                  <tr
                    key={m.model_id}
                    onClick={() => handleSelectModel(m.model_id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-indigo-50/70 dark:bg-indigo-950/60 font-semibold'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="p-2.5 font-bold text-slate-900 dark:text-white flex items-center gap-1.5 font-sans">
                      {m.is_best && <Award className="w-4 h-4 text-amber-500" title="Best Performing Model" />}
                      <span>{m.model_name}</span>
                    </td>
                    <td className="p-2.5 text-slate-500 font-sans">{m.problem_type}</td>
                    <td className="p-2.5 text-indigo-600 dark:text-indigo-400 font-bold">
                      {m.test_score !== null ? m.test_score.toFixed(4) : 'N/A'}
                    </td>
                    <td className="p-2.5 text-slate-500">
                      {m.train_score !== null ? m.train_score.toFixed(4) : 'N/A'}
                    </td>
                    <td className="p-2.5 text-slate-500">
                      {m.cv_mean !== null ? `${m.cv_mean.toFixed(3)} ± ${m.cv_std?.toFixed(3)}` : 'N/A'}
                    </td>
                    <td className="p-2.5 text-slate-400 font-sans">{m.training_time_seconds}s</td>
                    <td className="p-2.5 font-sans">
                      {isSelected ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-600 text-white">Selected</span>
                      ) : (
                        <span className="text-[10px] text-slate-400">Click to inspect</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Model Deep Dive */}
      {evaluation && (
        <div className="space-y-5">
          {/* Overfitting / Underfitting Diagnosis Banner */}
          {evaluation.diagnosis && (
            <div className={`p-4 rounded-2xl border flex items-start gap-3 ${
              evaluation.diagnosis.is_overfitting
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                : evaluation.diagnosis.is_underfitting
                ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300'
                : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
            }`}>
              {evaluation.diagnosis.is_overfitting ? (
                <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-600" />
              ) : (
                <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600" />
              )}
              <div className="text-xs space-y-0.5">
                <span className="font-extrabold uppercase tracking-wide block">
                  Generalization Audit: Gap = {evaluation.diagnosis.generalization_gap}
                </span>
                <p className="leading-relaxed">
                  {evaluation.diagnosis.recommendation}
                </p>
              </div>
            </div>
          )}

          {/* Metric Cards Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {Object.entries(evaluation.test_metrics || {}).map(([metric, val]) => (
              <div key={metric} className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
                <div className="text-[10px] font-bold uppercase text-slate-400 truncate">
                  {metric.replace('_', ' ')}
                </div>
                <div className="text-lg font-mono font-bold text-slate-900 dark:text-white mt-0.5">
                  {val !== null ? (typeof val === 'number' ? val.toFixed(4) : String(val)) : 'N/A'}
                </div>
              </div>
            ))}
          </div>

          {/* Visual Diagnostics Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Regression Residuals OR Classification Confusion Matrix */}
            {isRegression && evaluation.residuals && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Residual Plot (Actual vs Residual Error)
                </h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis type="number" dataKey="actual" name="Actual Value" tick={{ fontSize: 10 }} />
                      <YAxis type="number" dataKey="residual" name="Residual Error" tick={{ fontSize: 10 }} />
                      <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                      <Scatter data={evaluation.residuals} fill="#ef4444" opacity={0.6} />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {isClassification && evaluation.confusion_matrix && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Confusion Matrix Heatmap
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-center border-collapse">
                    <thead>
                      <tr>
                        <th className="p-2 text-slate-400">Actual \ Predicted</th>
                        {evaluation.confusion_matrix.classes?.map(c => (
                          <th key={c} className="p-2 font-bold text-slate-700 dark:text-slate-300">{c}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {evaluation.confusion_matrix.matrix?.map((row, i) => (
                        <tr key={i}>
                          <td className="p-2 font-bold text-slate-700 dark:text-slate-300 text-left">
                            {evaluation.confusion_matrix.classes?.[i]}
                          </td>
                          {row.map((count, j) => {
                            const isDiagonal = i === j;
                            return (
                              <td
                                key={j}
                                className={`p-4 font-mono font-bold text-sm border border-slate-100 dark:border-slate-800 ${
                                  isDiagonal
                                    ? 'bg-emerald-100/80 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200'
                                    : 'bg-rose-50/50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                                }`}
                              >
                                {count}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ROC Curve for binary classification */}
            {isClassification && evaluation.roc_curve && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-3">
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">ROC Curve</h3>
                  <span className="text-xs font-mono font-bold text-indigo-600">
                    AUC = {evaluation.test_metrics?.roc_auc}
                  </span>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={evaluation.roc_curve} margin={{ top: 10, right: 20, bottom: 20, left: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis dataKey="fpr" type="number" domain={[0, 1]} tick={{ fontSize: 10 }} label={{ value: 'False Positive Rate', position: 'bottom', offset: -10, fontSize: 10 }} />
                      <YAxis type="number" domain={[0, 1]} tick={{ fontSize: 10 }} label={{ value: 'True Positive Rate', angle: -90, position: 'left', fontSize: 10 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="tpr" stroke="#6366f1" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Feature Importance / Explainability Bar Chart */}
            {evaluation.feature_importances?.length > 0 && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Model Explainability (Top Influential Features)
                </h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={evaluation.feature_importances} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis type="number" tick={{ fontSize: 10 }} />
                      <YAxis dataKey="feature" type="category" width={110} tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar dataKey="importance" fill="#6366f1" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
