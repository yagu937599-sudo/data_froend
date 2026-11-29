import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { EDAAPI, ProfilingAPI } from '../services/api';
import {
  BarChart3,
  ScatterChart as ScatterIcon,
  PieChart as PieIcon,
  TrendingUp,
  Table,
  Sparkles,
  Layers,
  ArrowRight,
  Filter,
  RefreshCw
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ScatterChart,
  Scatter,
  Line,
  ComposedChart
} from 'recharts';

export const EDA = () => {
  const { currentDataset, addToast, markWorkflowStep } = useApp();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('univariate');
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Univariate state
  const [selectedCol, setSelectedCol] = useState('');
  const [univariateData, setUnivariateData] = useState(null);
  const [loadingUni, setLoadingUni] = useState(false);

  // Bivariate state
  const [colX, setColX] = useState('');
  const [colY, setColY] = useState('');
  const [bivariateData, setBivariateData] = useState(null);
  const [loadingBi, setLoadingBi] = useState(false);

  // Correlation & PCA state
  const [corrMethod, setCorrMethod] = useState('pearson');
  const [corrData, setCorrData] = useState(null);
  const [pcaData, setPcaData] = useState(null);

  // Statistics state
  const [descriptiveStats, setDescriptiveStats] = useState(null);

  useEffect(() => {
    if (!currentDataset?.id) {
      navigate('/');
      return;
    }

    const init = async () => {
      setLoading(true);
      try {
        const [profRes, statsRes, corrRes, pcaRes] = await Promise.all([
          ProfilingAPI.getProfile(currentDataset.id),
          EDAAPI.getStatistics(currentDataset.id),
          EDAAPI.correlation(currentDataset.id, { method: corrMethod }),
          EDAAPI.pca(currentDataset.id)
        ]);

        setProfile(profRes.data);
        setDescriptiveStats(statsRes.data);
        setCorrData(corrRes.data);
        setPcaData(pcaRes.data);

        if (profRes.data.columns?.length > 0) {
          const firstCol = profRes.data.columns[0].name;
          setSelectedCol(firstCol);
          fetchUnivariate(firstCol);

          if (profRes.data.columns.length > 1) {
            setColX(profRes.data.columns[0].name);
            setColY(profRes.data.columns[1].name);
            fetchBivariate(profRes.data.columns[0].name, profRes.data.columns[1].name);
          }
        }
        markWorkflowStep('eda');
      } catch (err) {
        addToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    };

    init();
  }, [currentDataset?.id]);

  const fetchUnivariate = async (col) => {
    if (!col) return;
    setLoadingUni(true);
    try {
      const res = await EDAAPI.univariate(currentDataset.id, { column: col, bins: 20 });
      setUnivariateData(res.data);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoadingUni(false);
    }
  };

  const fetchBivariate = async (x, y) => {
    if (!x || !y) return;
    setLoadingBi(true);
    try {
      const res = await EDAAPI.bivariate(currentDataset.id, { column_x: x, column_y: y });
      setBivariateData(res.data);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoadingBi(false);
    }
  };

  const handleCorrelationMethodChange = async (method) => {
    setCorrMethod(method);
    try {
      const res = await EDAAPI.correlation(currentDataset.id, { method });
      setCorrData(res.data);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-slate-500">
        <RefreshCw className="w-6 h-6 animate-spin text-indigo-600 mb-2" />
        <span className="text-sm font-medium">Computing exploratory distributions and correlations...</span>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Exploratory Data Analysis (EDA)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Uncover distribution shapes, skewness, bivariate dependencies, and correlation matrices.
          </p>
        </div>

        <button
          onClick={() => navigate('/hypotheses')}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-2 shadow-xs cursor-pointer transition-colors"
        >
          <span>Hypothesis Lab</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Tabs Bar */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
        {[
          { id: 'univariate', label: 'Univariate Analysis', icon: BarChart3 },
          { id: 'bivariate', label: 'Bivariate Analysis', icon: ScatterIcon },
          { id: 'correlation', label: 'Correlation Matrix', icon: TrendingUp },
          { id: 'pca', label: 'PCA Projection', icon: Layers },
          { id: 'statistics', label: 'Descriptive Statistics', icon: Table },
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. Univariate Tab */}
      {activeTab === 'univariate' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Select Column to Inspect
            </label>
            <div className="space-y-1 max-h-[460px] overflow-y-auto pr-1">
              {profile?.columns.map(c => (
                <div
                  key={c.name}
                  onClick={() => { setSelectedCol(c.name); fetchUnivariate(c.name); }}
                  className={`p-2.5 rounded-xl cursor-pointer text-xs flex items-center justify-between transition-colors ${
                    selectedCol === c.name
                      ? 'bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-400 font-bold'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span className="truncate">{c.name}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-slate-500">
                    {c.inferred_type}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Distribution of '{selectedCol}'
                </h3>
                {univariateData?.distribution_shape && (
                  <span className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold">
                    Shape: {univariateData.distribution_shape}
                  </span>
                )}
              </div>
            </div>

            {loadingUni ? (
              <div className="py-20 text-center text-xs text-slate-500">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-indigo-600" />
                Rendering distribution chart...
              </div>
            ) : univariateData?.type === 'numerical' ? (
              <div className="space-y-5">
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={univariateData.histogram}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis dataKey="bin_label" textAnchor="end" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Boxplot Metrics */}
                {univariateData.boxplot && (
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl text-xs">
                    <div><span className="text-slate-400 text-[10px] block">Min</span><strong>{univariateData.boxplot.min}</strong></div>
                    <div><span className="text-slate-400 text-[10px] block">Q1 (25%)</span><strong>{univariateData.boxplot.q1}</strong></div>
                    <div><span className="text-slate-400 text-[10px] block">Median</span><strong className="text-indigo-600">{univariateData.boxplot.median}</strong></div>
                    <div><span className="text-slate-400 text-[10px] block">Q3 (75%)</span><strong>{univariateData.boxplot.q3}</strong></div>
                    <div><span className="text-slate-400 text-[10px] block">Max</span><strong>{univariateData.boxplot.max}</strong></div>
                    <div><span className="text-slate-400 text-[10px] block">Outliers</span><strong className="text-rose-500">{univariateData.boxplot.outlier_count}</strong></div>
                  </div>
                )}
              </div>
            ) : univariateData?.type === 'categorical' ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={univariateData.categories} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis type="number" tick={{ fontSize: 10 }} />
                    <YAxis dataKey="category" type="category" width={100} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* 2. Bivariate Tab */}
      {activeTab === 'bivariate' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="w-full sm:w-1/2">
              <label className="text-xs font-semibold text-slate-500 block mb-1">Variable X</label>
              <select
                value={colX}
                onChange={(e) => { setColX(e.target.value); fetchBivariate(e.target.value, colY); }}
                className="w-full text-xs p-2 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
              >
                {profile?.columns.map(c => <option key={c.name} value={c.name}>{c.name} ({c.inferred_type})</option>)}
              </select>
            </div>
            <div className="w-full sm:w-1/2">
              <label className="text-xs font-semibold text-slate-500 block mb-1">Variable Y</label>
              <select
                value={colY}
                onChange={(e) => { setColY(e.target.value); fetchBivariate(colX, e.target.value); }}
                className="w-full text-xs p-2 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
              >
                {profile?.columns.map(c => <option key={c.name} value={c.name}>{c.name} ({c.inferred_type})</option>)}
              </select>
            </div>
          </div>

          {loadingBi ? (
            <div className="py-20 text-center text-xs text-slate-500">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-indigo-600" />
              Computing bivariate relationship...
            </div>
          ) : bivariateData?.type === 'num_vs_num' ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4 text-xs bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl">
                <span>Pearson r: <strong className="text-indigo-600 font-mono">{bivariateData.pearson_r}</strong></span>
                <span>R²: <strong className="text-indigo-600 font-mono">{bivariateData.r_squared}</strong></span>
                <span>Slope: <strong className="font-mono">{bivariateData.slope}</strong></span>
                <span>p-value: <strong className="font-mono">{bivariateData.p_value?.toExponential(3)}</strong></span>
              </div>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis type="number" dataKey="x" name={bivariateData.column_x} tick={{ fontSize: 10 }} />
                    <YAxis type="number" dataKey="y" name={bivariateData.column_y} tick={{ fontSize: 10 }} />
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                    <Scatter name="Observations" data={bivariateData.scatter} fill="#6366f1" opacity={0.6} />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : bivariateData?.type === 'num_vs_cat' ? (
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bivariateData.groups}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="mean" name="Group Mean" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="median" name="Group Median" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : bivariateData?.type === 'cat_vs_cat' ? (
            <div className="space-y-3">
              <div className="text-xs text-slate-500">
                Chi-Square Statistic: <strong className="text-indigo-600">{bivariateData.chi2}</strong> (p = {bivariateData.p_value?.toExponential(3)}, dof = {bivariateData.dof})
              </div>
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
                    <tr>
                      <th className="p-2.5">{bivariateData.column_x} \ {bivariateData.column_y}</th>
                      {bivariateData.categories_y.map(cat => <th key={cat} className="p-2.5">{cat}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                    {bivariateData.matrix.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="p-2.5 font-bold text-slate-900 dark:text-white">{row.x_category}</td>
                        {bivariateData.categories_y.map(cat => <td key={cat} className="p-2.5">{row[cat]}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* 3. Correlation Matrix Tab */}
      {activeTab === 'correlation' && corrData && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Correlation Matrix</h3>
              <p className="text-xs text-slate-500">Pairwise correlation coefficients across continuous numerical variables.</p>
            </div>
            <div className="flex gap-1.5">
              {['pearson', 'spearman', 'kendall'].map(m => (
                <button
                  key={m}
                  onClick={() => handleCorrelationMethodChange(m)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize ${
                    corrMethod === m ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
                <tr>
                  <th className="p-2.5">Feature</th>
                  {corrData.columns.map(c => <th key={c} className="p-2.5 whitespace-nowrap">{c}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                {corrData.matrix.map((row, i) => (
                  <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="p-2.5 font-bold text-slate-900 dark:text-white">{row.column}</td>
                    {corrData.columns.map(c => {
                      const val = row[c];
                      const abs = Math.abs(val || 0);
                      const bg = val > 0 ? `rgba(99, 102, 241, ${abs * 0.7})` : `rgba(239, 68, 68, ${abs * 0.7})`;
                      return (
                        <td
                          key={c}
                          style={{ backgroundColor: bg }}
                          className="p-2.5 text-center font-bold text-slate-900 dark:text-white"
                        >
                          {val !== null ? val.toFixed(2) : '-'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Strong Pairs Alert */}
          {corrData.strong_pairs?.length > 0 && (
            <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-xl space-y-2">
              <span className="text-xs font-bold text-indigo-900 dark:text-indigo-300">
                Identified Highly Correlated Pairs (|r| &ge; 0.50):
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                {corrData.strong_pairs.map((p, idx) => (
                  <div key={idx} className="p-2 bg-white dark:bg-slate-900 rounded-lg border border-indigo-100 dark:border-indigo-900 flex justify-between">
                    <span>{p.col1} &harr; {p.col2}</span>
                    <strong className={p.correlation > 0 ? 'text-indigo-600' : 'text-rose-600'}>
                      {p.correlation}
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. PCA Tab */}
      {activeTab === 'pca' && pcaData?.supported && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Principal Component Analysis (PCA)</h3>
              <p className="text-xs text-slate-500">
                2D Projection capturing {pcaData.total_variance_explained}% of total dataset variance.
              </p>
            </div>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis type="number" dataKey="pc1" name="Principal Component 1" tick={{ fontSize: 10 }} />
                <YAxis type="number" dataKey="pc2" name="Principal Component 2" tick={{ fontSize: 10 }} />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                <Scatter data={pcaData.points} fill="#8b5cf6" opacity={0.7} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 5. Descriptive Statistics Tab */}
      {activeTab === 'statistics' && descriptiveStats && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Numerical Features Descriptive Table</h3>
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
                <tr>
                  <th className="p-2.5">Feature</th>
                  <th className="p-2.5">Count</th>
                  <th className="p-2.5">Mean</th>
                  <th className="p-2.5">Std</th>
                  <th className="p-2.5">Min</th>
                  <th className="p-2.5">Q1</th>
                  <th className="p-2.5">Median</th>
                  <th className="p-2.5">Q3</th>
                  <th className="p-2.5">Max</th>
                  <th className="p-2.5">Skewness</th>
                  <th className="p-2.5">Kurtosis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                {Object.entries(descriptiveStats.numerical || {}).map(([col, s]) => (
                  <tr key={col} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="p-2.5 font-bold text-slate-900 dark:text-white">{col}</td>
                    <td className="p-2.5">{s.count}</td>
                    <td className="p-2.5">{s.mean}</td>
                    <td className="p-2.5">{s.std}</td>
                    <td className="p-2.5">{s.min}</td>
                    <td className="p-2.5">{s.q1}</td>
                    <td className="p-2.5 font-bold text-indigo-600">{s.median}</td>
                    <td className="p-2.5">{s.q3}</td>
                    <td className="p-2.5">{s.max}</td>
                    <td className="p-2.5">{s.skewness}</td>
                    <td className="p-2.5">{s.kurtosis}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
