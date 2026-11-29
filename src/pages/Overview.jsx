import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ProfilingAPI, DatasetAPI } from '../services/api';
import {
  Layers,
  Database,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  ArrowRight,
  Sparkles,
  BarChart,
  Wand2,
  FileSearch,
  RefreshCw
} from 'lucide-react';

export const Overview = () => {
  const { currentDataset, addToast } = useApp();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [previewRows, setPreviewRows] = useState([]);

  useEffect(() => {
    if (!currentDataset?.id) {
      navigate('/');
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      try {
        const [profRes, prevRes] = await Promise.all([
          ProfilingAPI.getProfile(currentDataset.id),
          DatasetAPI.preview(currentDataset.id, { page: 1, page_size: 10 })
        ]);
        setProfile(profRes.data);
        setPreviewRows(prevRes.data.rows || []);
      } catch (err) {
        addToast('Failed to load overview data: ' + err.message, 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [currentDataset?.id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-slate-500">
        <RefreshCw className="w-6 h-6 animate-spin text-indigo-600 mb-2" />
        <span className="text-sm font-medium">Computing comprehensive statistical overview...</span>
      </div>
    );
  }

  if (!profile) return null;

  const qualityScore = profile.quality_score ?? 100;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Page Title & Quick Nav */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Data Overview: {currentDataset?.name}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            System metadata, structural dimensions, quality score audit, and initial previews.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/cleaning')}
            className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-500 flex items-center gap-1.5 transition-colors"
          >
            <Wand2 className="w-3.5 h-3.5 text-indigo-600" />
            Clean Data
          </button>
          <button
            onClick={() => navigate('/eda')}
            className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <span>Proceed to EDA</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-[10px] font-bold text-slate-400 uppercase">Total Rows</div>
          <div className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
            {profile.total_rows.toLocaleString()}
          </div>
        </div>

        <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-[10px] font-bold text-slate-400 uppercase">Columns</div>
          <div className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
            {profile.total_columns}
          </div>
        </div>

        <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-[10px] font-bold text-slate-400 uppercase">Missing Cells</div>
          <div className={`text-base font-extrabold mt-0.5 ${profile.missing_cells > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white'}`}>
            {profile.missing_cells} ({profile.missing_percentage}%)
          </div>
        </div>

        <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-[10px] font-bold text-slate-400 uppercase">Duplicate Rows</div>
          <div className={`text-base font-extrabold mt-0.5 ${profile.duplicate_rows > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>
            {profile.duplicate_rows}
          </div>
        </div>

        <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-[10px] font-bold text-slate-400 uppercase">Numerical</div>
          <div className="text-base font-extrabold text-indigo-600 dark:text-indigo-400 mt-0.5">
            {profile.numerical_columns?.length || 0}
          </div>
        </div>

        <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-[10px] font-bold text-slate-400 uppercase">Categorical</div>
          <div className="text-base font-extrabold text-blue-600 dark:text-blue-400 mt-0.5">
            {profile.categorical_columns?.length || 0}
          </div>
        </div>

        <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-[10px] font-bold text-slate-400 uppercase">Datetime</div>
          <div className="text-base font-extrabold text-purple-600 dark:text-purple-400 mt-0.5">
            {profile.datetime_columns?.length || 0}
          </div>
        </div>

        <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-[10px] font-bold text-slate-400 uppercase">Memory</div>
          <div className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
            {profile.memory_usage_mb} MB
          </div>
        </div>
      </div>

      {/* Transparent Quality Score Banner */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xl text-white shadow-md ${
            qualityScore >= 80 ? 'bg-gradient-to-tr from-emerald-600 to-teal-500' :
            qualityScore >= 50 ? 'bg-gradient-to-tr from-amber-600 to-orange-500' : 'bg-gradient-to-tr from-rose-600 to-red-500'
          }`}>
            {qualityScore}%
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Dataset Health & Quality Score
              </h3>
              <span className="text-xs px-2 py-0.5 rounded-full font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                Transparent Formula
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Calculated deterministically: <code className="text-indigo-600 dark:text-indigo-400 font-mono">100 - (Missing_Ratio &times; 40 + Duplicate_Ratio &times; 30 + Constant_Cols &times; 30)</code>.
            </p>
          </div>
        </div>

        {qualityScore < 80 ? (
          <button
            onClick={() => navigate('/cleaning')}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center gap-2 cursor-pointer shadow-xs whitespace-nowrap"
          >
            <span>Resolve Quality Issues</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-4 h-4" />
            <span>Clean & Modeling-Ready</span>
          </div>
        )}
      </div>

      {/* Dataset Preview Snapshot */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Data Sample (10 Records)
            </h3>
            <p className="text-xs text-slate-500">
              Immediate inspection of ingested rows and feature values.
            </p>
          </div>
          <button
            onClick={() => navigate('/profiling')}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
          >
            View Full Column Profiles &rarr;
          </button>
        </div>

        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-2.5 w-10 text-center font-bold text-slate-400">#</th>
                {profile.columns.map(c => (
                  <th key={c.name} className="p-2.5 font-bold whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <span>{c.name}</span>
                      <span className="text-[10px] px-1 py-0.2 rounded font-normal bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                        {c.inferred_type}
                      </span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {previewRows.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                  <td className="p-2.5 text-center text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                  {profile.columns.map(c => (
                    <td key={c.name} className="p-2.5 whitespace-nowrap text-slate-700 dark:text-slate-300">
                      {row[c.name] !== null && row[c.name] !== undefined ? String(row[c.name]) : <span className="text-rose-500 font-mono">null</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
