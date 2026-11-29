import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ProfilingAPI } from '../services/api';
import {
  Search,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Info,
  Calendar,
  Layers,
  Wand2,
  RefreshCw
} from 'lucide-react';

export const Profiling = () => {
  const { currentDataset, addToast } = useApp();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all');
  const [searchCol, setSearchCol] = useState('');
  const [selectedColumn, setSelectedColumn] = useState(null);

  useEffect(() => {
    if (!currentDataset?.id) {
      navigate('/');
      return;
    }

    const fetchProfile = async () => {
      setLoading(true);
      try {
        const res = await ProfilingAPI.getProfile(currentDataset.id);
        setProfile(res.data);
        if (res.data.columns?.length > 0) {
          setSelectedColumn(res.data.columns[0]);
        }
      } catch (err) {
        addToast('Failed to load column profiling: ' + err.message, 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [currentDataset?.id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-slate-500">
        <RefreshCw className="w-6 h-6 animate-spin text-indigo-600 mb-2" />
        <span className="text-sm font-medium">Profiling all dataset columns and checking anomalies...</span>
      </div>
    );
  }

  if (!profile) return null;

  const filteredColumns = profile.columns.filter(col => {
    const matchesSearch = col.name.toLowerCase().includes(searchCol.toLowerCase());
    const matchesType = filterType === 'all' || col.inferred_type === filterType;
    return matchesSearch && matchesType;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Column-Level Data Profiling
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Examine completeness, unique cardinality, range, skewness, and anomalous flags across each feature.
          </p>
        </div>

        <button
          onClick={() => navigate('/cleaning')}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
        >
          <Wand2 className="w-3.5 h-3.5" />
          <span>Launch Data Cleaning Studio</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          {['all', 'numeric', 'categorical', 'datetime', 'text', 'boolean'].map(t => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize whitespace-nowrap transition-colors ${
                filterType === t
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              {t} ({t === 'all' ? profile.columns.length : profile.columns.filter(c => c.inferred_type === t).length})
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search column names..."
            value={searchCol}
            onChange={(e) => setSearchCol(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Columns Profiling Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-3 font-bold">Feature Name</th>
                <th className="p-3 font-bold">Semantic Type</th>
                <th className="p-3 font-bold">Completeness</th>
                <th className="p-3 font-bold">Cardinality</th>
                <th className="p-3 font-bold">Summary Stats (Min / Median / Max)</th>
                <th className="p-3 font-bold">Anomalies & Warnings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredColumns.map((col) => {
                const hasWarning = col.is_constant || col.is_near_constant || col.is_high_cardinality || col.suspicious_mixed || col.missing_percentage > 20;
                return (
                  <tr
                    key={col.name}
                    onClick={() => setSelectedColumn(col)}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                  >
                    <td className="p-3 font-bold text-slate-900 dark:text-white">
                      {col.name}
                    </td>

                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                        col.inferred_type === 'numeric'
                          ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400'
                          : col.inferred_type === 'categorical'
                          ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-400'
                          : col.inferred_type === 'datetime'
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}>
                        {col.inferred_type}
                      </span>
                    </td>

                    <td className="p-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              col.missing_percentage === 0 ? 'bg-emerald-500' : 'bg-amber-500'
                            }`}
                            style={{ width: `${100 - col.missing_percentage}%` }}
                          />
                        </div>
                        <span className="font-mono text-slate-600 dark:text-slate-400">
                          {col.missing_count === 0 ? '100%' : `${(100 - col.missing_percentage).toFixed(1)}%`}
                        </span>
                      </div>
                    </td>

                    <td className="p-3 whitespace-nowrap">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {col.unique_count.toLocaleString()} unique
                      </span>
                      <span className="text-slate-400 text-[10px] ml-1">
                        ({col.unique_percentage}%)
                      </span>
                    </td>

                    <td className="p-3 whitespace-nowrap text-slate-600 dark:text-slate-400 font-mono">
                      {col.inferred_type === 'numeric' ? (
                        <span>
                          {col.min ?? 'N/A'} &bull; <strong className="text-slate-900 dark:text-white">{col.median ?? 'N/A'}</strong> &bull; {col.max ?? 'N/A'}
                        </span>
                      ) : (
                        <span>Top: <strong className="text-slate-900 dark:text-white">{String(col.mode || 'N/A')}</strong></span>
                      )}
                    </td>

                    <td className="p-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {col.is_constant && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 text-[10px] font-bold">
                            Constant
                          </span>
                        )}
                        {col.is_near_constant && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 text-[10px] font-bold">
                            Near Constant (&gt;95%)
                          </span>
                        )}
                        {col.is_high_cardinality && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 text-[10px] font-bold">
                            High Cardinality
                          </span>
                        )}
                        {col.is_potential_id && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 text-[10px] font-bold">
                            Potential ID Key
                          </span>
                        )}
                        {col.suspicious_mixed && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 text-[10px] font-bold">
                            Mixed Data Types
                          </span>
                        )}
                        {!hasWarning && (
                          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Normal
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
