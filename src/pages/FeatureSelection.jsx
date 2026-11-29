import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { FeatureAPI, ProfilingAPI } from '../services/api';
import {
  Filter,
  CheckCircle2,
  XCircle,
  BarChart3,
  Sliders,
  ArrowRight,
  RefreshCw,
  Award
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';

export const FeatureSelection = () => {
  const { currentDataset, addToast, markWorkflowStep } = useApp();
  const navigate = useNavigate();

  const [columnsList, setColumnsList] = useState([]);
  const [targetCol, setTargetCol] = useState('');
  const [method, setMethod] = useState('rf_importance');
  const [numToSelect, setNumToSelect] = useState(5);
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);
  const [selectionResult, setSelectionResult] = useState(null);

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
          // Default target to last column
          const last = cols[cols.length - 1].name;
          setTargetCol(last);
          runSelection(last, method, numToSelect);
        }
      } catch (err) {
        addToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [currentDataset?.id]);

  const runSelection = async (target, meth, count) => {
    setEvaluating(true);
    try {
      const res = await FeatureAPI.select(currentDataset.id, {
        target_column: target,
        method: meth,
        n_features_to_select: count
      });
      setSelectionResult(res.data);
      markWorkflowStep('features');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setEvaluating(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    runSelection(targetCol, method, numToSelect);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-slate-500">
        <RefreshCw className="w-6 h-6 animate-spin text-indigo-600 mb-2" />
        <span className="text-sm font-medium">Loading feature selector...</span>
      </div>
    );
  }

  const chartData = selectionResult?.rankings?.map(r => ({
    name: r.feature,
    score: Number(r.score.toFixed(4)),
    selected: r.selected
  })) || [];

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Feature Selection Studio
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Filter, wrapper, and tree-based embedded importance ranking without data leakage.
          </p>
        </div>

        <button
          onClick={() => navigate('/models')}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-2 shadow-xs cursor-pointer"
        >
          <span>Model Selection</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Configuration Controls */}
      <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs items-end">
          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Target Variable (Y)</label>
            <select
              value={targetCol}
              onChange={(e) => setTargetCol(e.target.value)}
              className="w-full p-2 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
            >
              {columnsList.map(c => <option key={c.name} value={c.name}>{c.name} ({c.inferred_type})</option>)}
            </select>
          </div>

          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Selection Technique</label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="w-full p-2 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
            >
              <option value="rf_importance">Random Forest Importance (MDI)</option>
              <option value="anova_f">ANOVA F-test Filter</option>
              <option value="mutual_info">Mutual Information</option>
              <option value="rfe">RFE (Recursive Feature Elimination)</option>
              <option value="correlation">Correlation with Target</option>
              <option value="variance_threshold">Variance Threshold</option>
            </select>
          </div>

          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Top Features: {numToSelect}</label>
            <input
              type="range"
              min="1"
              max={Math.max(columnsList.length - 1, 2)}
              value={numToSelect}
              onChange={(e) => setNumToSelect(Number(e.target.value))}
              className="w-full accent-indigo-600 mt-2"
            />
          </div>

          <button
            type="submit"
            disabled={evaluating}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-colors"
          >
            <Filter className="w-4 h-4" />
            <span>{evaluating ? 'Ranking...' : 'Execute Feature Ranking'}</span>
          </button>
        </form>
      </div>

      {/* Results View */}
      {selectionResult && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Feature Importance Bar Chart (Col 1-7) */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-indigo-600" />
              <span>Feature Importance Scores ({selectionResult.method})</span>
            </h3>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis type="number" tick={{ fontSize: 10 }} />
                  <YAxis dataKey="name" type="category" width={110} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="score" fill="#6366f1" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Selected vs Removed Breakdown Table (Col 8-12) */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Ranking & Decision Summary
            </h3>
            <div className="overflow-y-auto max-h-72 pr-1 space-y-1.5">
              {selectionResult.rankings.map(r => (
                <div
                  key={r.feature}
                  className={`p-2.5 rounded-xl border text-xs flex items-center justify-between ${
                    r.selected
                      ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/30'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/20 opacity-70'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {r.selected ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <XCircle className="w-4 h-4 text-slate-400" />
                    )}
                    <span className="font-bold text-slate-900 dark:text-white">{r.feature}</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-slate-500">Score: {r.score}</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${r.selected ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                      {r.selected ? 'Selected' : 'Filtered Out'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
