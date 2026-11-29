import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { CleaningAPI, ProfilingAPI, DatasetAPI, ReportAPI } from '../services/api';
import {
  Wand2,
  Undo2,
  Redo2,
  RotateCcw,
  Download,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Layers,
  ArrowRight,
  Eye,
  Trash2,
  Sliders,
  Filter,
  Check,
  RefreshCw
} from 'lucide-react';

export const DataCleaning = () => {
  const { currentDataset, refreshCurrentDataset, addToast, markWorkflowStep } = useApp();
  const navigate = useNavigate();

  const [activeCategory, setActiveCategory] = useState('missing');
  const [columnsList, setColumnsList] = useState([]);
  const [selectedColumns, setSelectedColumns] = useState([]);
  
  // Operation configurations
  const [missingStrategy, setMissingStrategy] = useState('mean');
  const [missingConstant, setMissingConstant] = useState('Unknown');
  const [missingThreshold, setMissingThreshold] = useState(50);
  
  const [duplicateKeep, setDuplicateKeep] = useState('first');
  const [duplicateSubset, setDuplicateSubset] = useState(false);

  const [outlierMethod, setOutlierMethod] = useState('iqr');
  const [outlierMultiplier, setOutlierMultiplier] = useState(1.5);
  const [outlierTreatment, setOutlierTreatment] = useState('cap');

  const [castTypeMap, setCastTypeMap] = useState({});
  const [textActions, setTextActions] = useState(['trim_whitespace', 'normalize_case']);
  const [textCase, setTextCase] = useState('lower');

  const [transformType, setTransformType] = useState('standard_scale');

  // Preview & Impact state
  const [previewResult, setPreviewResult] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [applying, setApplying] = useState(false);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (!currentDataset?.id) {
      navigate('/');
      return;
    }
    loadData();
  }, [currentDataset?.id]);

  const loadData = async () => {
    try {
      const [colRes, histRes] = await Promise.all([
        ProfilingAPI.getColumns(currentDataset.id),
        CleaningAPI.getHistory(currentDataset.id)
      ]);
      setColumnsList(colRes.data.columns || []);
      setHistory(histRes.data || []);
      if (colRes.data.columns?.length > 0 && selectedColumns.length === 0) {
        setSelectedColumns([colRes.data.columns[0].name]);
      }
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handlePreview = async () => {
    setLoadingPreview(true);
    let opType = 'impute_missing';
    let params = {};

    if (activeCategory === 'missing') {
      if (missingStrategy === 'drop_rows') {
        opType = 'drop_missing_rows';
      } else if (missingStrategy === 'drop_columns') {
        opType = 'drop_missing_columns';
        params = { threshold_pct: missingThreshold };
      } else {
        opType = 'impute_missing';
        params = { strategy: missingStrategy, constant_value: missingConstant };
      }
    } else if (activeCategory === 'duplicates') {
      opType = 'drop_duplicates';
      params = { keep: duplicateKeep, use_subset: duplicateSubset };
    } else if (activeCategory === 'outliers') {
      opType = 'handle_outliers';
      params = { method: outlierMethod, multiplier: outlierMultiplier, treatment: outlierTreatment };
    } else if (activeCategory === 'types') {
      opType = 'cast_types';
      params = { type_mapping: castTypeMap };
    } else if (activeCategory === 'text') {
      opType = 'clean_text';
      params = { actions: textActions, case: textCase };
    } else if (activeCategory === 'transforms') {
      opType = 'transform_scale_encode';
      params = { transform: transformType };
    }

    try {
      const res = await CleaningAPI.preview(currentDataset.id, {
        operation_type: opType,
        columns: selectedColumns,
        parameters: params
      });
      setPreviewResult(res.data);
      addToast('Generated before/after operation preview.', 'info');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleApply = async () => {
    if (!previewResult) return;
    setApplying(true);
    try {
      let opType = previewResult.operation_type;
      let params = previewResult.impact_summary || {};

      const res = await CleaningAPI.apply(currentDataset.id, {
        operation_type: opType,
        columns: selectedColumns,
        parameters: params,
        description: `Applied ${opType.replace('_', ' ').title()}`
      });

      addToast(`Cleaning operation applied! Created Dataset Version v${res.data.version_number}.`, 'success');
      setPreviewResult(null);
      markWorkflowStep('cleaned');
      await refreshCurrentDataset();
      loadData();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setApplying(false);
    }
  };

  const handleUndo = async () => {
    try {
      const res = await CleaningAPI.undo(currentDataset.id);
      addToast(`Undone. Restored to version v${res.data.version_number}.`, 'info');
      await refreshCurrentDataset();
      loadData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleRedo = async () => {
    try {
      const res = await CleaningAPI.redo(currentDataset.id);
      addToast(`Redone. Advanced to version v${res.data.version_number}.`, 'info');
      await refreshCurrentDataset();
      loadData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const toggleColumnSelection = (colName) => {
    setSelectedColumns(prev =>
      prev.includes(colName) ? prev.filter(c => c !== colName) : [...prev, colName]
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Header with Undo / Redo / Export */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Data Cleaning Studio
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Three-panel interactive studio. Select transforms, preview effects before applying, and track immutable versions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleUndo}
            className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            title="Undo Last Transformation"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Undo</span>
          </button>
          <button
            onClick={handleRedo}
            className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            title="Redo Transformation"
          >
            <Redo2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Redo</span>
          </button>
          <a
            href={ReportAPI.exportDatasetUrl(currentDataset?.id, 'csv')}
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Cleaned (CSV)</span>
          </a>
        </div>
      </div>

      {/* Three Panel Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT PANEL: Cleaning Categories (Col 1-3) */}
        <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-2">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 mb-2">
            Operations
          </div>
          {[
            { id: 'missing', label: 'Missing Values', icon: Filter, desc: 'Impute or drop NA cells' },
            { id: 'duplicates', label: 'Duplicates', icon: Layers, desc: 'Exact & subset deduplication' },
            { id: 'outliers', label: 'Outlier Treatment', icon: Sliders, desc: 'IQR / Z-score capping & winsorization' },
            { id: 'types', label: 'Type Casting', icon: Sliders, desc: 'Cast numeric, datetime, string' },
            { id: 'text', label: 'Text Cleaning', icon: Wand2, desc: 'Trim whitespace, case normalization' },
            { id: 'transforms', label: 'Scaling & Encoding', icon: Sparkles, desc: 'StandardScaler, One-Hot, Ordinal' },
          ].map(cat => {
            const Icon = cat.icon;
            return (
              <div
                key={cat.id}
                onClick={() => { setActiveCategory(cat.id); setPreviewResult(null); }}
                className={`p-3 rounded-xl cursor-pointer transition-all ${
                  activeCategory === cat.id
                    ? 'bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-400'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2.5 font-bold text-xs">
                  <Icon className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>{cat.label}</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 ml-6">
                  {cat.desc}
                </div>
              </div>
            );
          })}

          {/* Target Columns Picker */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              <span>Target Columns ({selectedColumns.length})</span>
              <button
                onClick={() => setSelectedColumns(columnsList.map(c => c.name))}
                className="text-[10px] text-indigo-600 hover:underline"
              >
                Select All
              </button>
            </div>
            <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
              {columnsList.map(col => {
                const isSelected = selectedColumns.includes(col.name);
                return (
                  <div
                    key={col.name}
                    onClick={() => toggleColumnSelection(col.name)}
                    className={`px-2.5 py-1 rounded text-xs flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-100/70 dark:bg-indigo-950/80 text-indigo-800 dark:text-indigo-300 font-semibold'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <span className="truncate">{col.name}</span>
                    <span className="text-[10px] text-slate-400 font-mono">{col.inferred_type}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* CENTER PANEL: Configuration & Before/After Previews (Col 4-8) */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white capitalize">
              Configure {activeCategory} Transformation
            </h3>
            <button
              onClick={handlePreview}
              disabled={loadingPreview}
              className="px-4 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{loadingPreview ? 'Previewing...' : 'Preview Changes'}</span>
            </button>
          </div>

          {/* Dynamic Configuration Forms */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            {activeCategory === 'missing' && (
              <div className="space-y-3">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                  Imputation Strategy
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { key: 'mean', label: 'Mean (Numeric)' },
                    { key: 'median', label: 'Median (Robust)' },
                    { key: 'mode', label: 'Mode (Categorical)' },
                    { key: 'constant', label: 'Constant Value' },
                    { key: 'ffill', label: 'Forward Fill' },
                    { key: 'bfill', label: 'Backward Fill' },
                    { key: 'knn', label: 'KNN Imputer' },
                    { key: 'drop_rows', label: 'Drop Missing Rows' },
                    { key: 'drop_columns', label: 'Drop Columns (> Thresh)' },
                  ].map(st => (
                    <button
                      key={st.key}
                      onClick={() => setMissingStrategy(st.key)}
                      className={`p-2 rounded-lg text-xs font-semibold border text-left transition-colors ${
                        missingStrategy === st.key
                          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
                {missingStrategy === 'constant' && (
                  <input
                    type="text"
                    value={missingConstant}
                    onChange={(e) => setMissingConstant(e.target.value)}
                    placeholder="Replacement constant value..."
                    className="w-full text-xs p-2 rounded border bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700"
                  />
                )}
                {missingStrategy === 'drop_columns' && (
                  <div className="space-y-1">
                    <span className="text-[11px] text-slate-500">Missing Threshold: {missingThreshold}%</span>
                    <input
                      type="range"
                      min="10"
                      max="90"
                      value={missingThreshold}
                      onChange={(e) => setMissingThreshold(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>
                )}
              </div>
            )}

            {activeCategory === 'duplicates' && (
              <div className="space-y-3">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                  Duplicate Row Treatment
                </label>
                <div className="flex gap-2">
                  {['first', 'last'].map(k => (
                    <button
                      key={k}
                      onClick={() => setDuplicateKeep(k)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border capitalize ${
                        duplicateKeep === k
                          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950 text-indigo-700'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800'
                      }`}
                    >
                      Keep {k} occurrence
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={duplicateSubset}
                    onChange={(e) => setDuplicateSubset(e.target.checked)}
                    className="rounded accent-indigo-600"
                  />
                  <span>Match duplicates on selected columns only</span>
                </label>
              </div>
            )}

            {activeCategory === 'outliers' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Detection Method
                    </label>
                    <select
                      value={outlierMethod}
                      onChange={(e) => setOutlierMethod(e.target.value)}
                      className="w-full text-xs p-2 rounded border bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700"
                    >
                      <option value="iqr">IQR (Interquartile Range)</option>
                      <option value="zscore">Z-Score (|z| &gt; 3)</option>
                      <option value="isolation_forest">Isolation Forest (Multivariate)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Treatment
                    </label>
                    <select
                      value={outlierTreatment}
                      onChange={(e) => setOutlierTreatment(e.target.value)}
                      className="w-full text-xs p-2 rounded border bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700"
                    >
                      <option value="cap">Cap Values (Winsorization)</option>
                      <option value="drop">Remove Outlier Rows</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {activeCategory === 'transforms' && (
              <div className="space-y-3">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                  Select Transformation
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: 'standard_scale', label: 'StandardScaler (Z-Score)' },
                    { key: 'minmax_scale', label: 'MinMaxScaler (0 to 1)' },
                    { key: 'robust_scale', label: 'RobustScaler (IQR based)' },
                    { key: 'log1p', label: 'Log Transform (log(1+x))' },
                    { key: 'onehot', label: 'One-Hot Encoding' },
                    { key: 'ordinal', label: 'Ordinal Encoding' },
                  ].map(t => (
                    <button
                      key={t.key}
                      onClick={() => setTransformType(t.key)}
                      className={`p-2 rounded-lg text-xs font-semibold border text-left ${
                        transformType === t.key
                          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Before & After Interactive Preview Table */}
          {previewResult ? (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-900 dark:text-white">
                  Preview Transformation Impact
                </span>
                <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                  Affected Rows: {previewResult.affected_rows} &bull; Affected Columns: {previewResult.affected_columns}
                </span>
              </div>

              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                <table className="w-full text-[11px] text-left">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
                    <tr>
                      <th className="p-2 text-center w-8">#</th>
                      {Object.keys(previewResult.preview_rows_after[0] || {}).slice(0, 6).map(k => (
                        <th key={k} className="p-2 whitespace-nowrap">{k}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {previewResult.preview_rows_after.slice(0, 5).map((row, i) => (
                      <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 font-mono">
                        <td className="p-2 text-center text-slate-400">{i + 1}</td>
                        {Object.keys(row).slice(0, 6).map(k => (
                          <td key={k} className="p-2 whitespace-nowrap">
                            {row[k] !== null && row[k] !== undefined ? String(row[k]) : <span className="text-rose-500">null</span>}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Confirm / Apply Button */}
              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  onClick={() => setPreviewResult(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-700"
                >
                  Discard Preview
                </button>
                <button
                  onClick={handleApply}
                  disabled={applying}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-2 shadow-xs cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{applying ? 'Applying...' : 'Confirm & Apply Transformation'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
              Configure parameters above and click "Preview Changes" to inspect live before-and-after records without modifying the dataset.
            </div>
          )}
        </div>

        {/* RIGHT PANEL: AI Recommendations & Impact Summary (Col 9-12) */}
        <div className="lg:col-span-3 space-y-4">
          {/* AI Recommended Cleaning */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>AI Cleaning Recommendations</span>
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300 space-y-2">
              <div className="p-2.5 rounded-lg bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/40 text-[11px]">
                <strong className="text-indigo-700 dark:text-indigo-300 block mb-0.5">Missing Value Best Practice</strong>
                Median imputation is recommended for skewed numerical features; mode for categorical variables.
              </div>
              <div className="p-2.5 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/40 text-[11px]">
                <strong className="text-emerald-700 dark:text-emerald-300 block mb-0.5">Outlier Guardrails</strong>
                Winsorizing (capping) retains valid observations while preventing gradient explosion during linear & neural training.
              </div>
            </div>
          </div>

          {/* Version History */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white">
              <span>Dataset Versions ({history.length})</span>
            </div>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {history.map(item => (
                <div
                  key={item.version_id}
                  className={`p-2.5 rounded-lg border text-xs transition-colors ${
                    item.is_current
                      ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/50 font-semibold'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-900 dark:text-white">v{item.version_number}</span>
                    <span className="text-slate-400">{item.row_count} rows</span>
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    {item.description}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
