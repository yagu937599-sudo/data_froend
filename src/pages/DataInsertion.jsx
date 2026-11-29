import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { DatasetAPI, ProfilingAPI } from '../services/api';
import {
  UploadCloud,
  FileSpreadsheet,
  FileText,
  FileCode,
  ArrowRight,
  Database,
  CheckCircle,
  AlertCircle,
  Sparkles,
  Layers,
  Search,
  Eye,
  Edit2,
  Trash2,
  RefreshCw
} from 'lucide-react';

export const DataInsertion = () => {
  const { setCurrentDataset, addToast, markWorkflowStep } = useApp();
  const navigate = useNavigate();

  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedResult, setUploadedResult] = useState(null);
  const [sheetNames, setSheetNames] = useState([]);
  const [selectedSheet, setSelectedSheet] = useState('');
  
  // Preview table state
  const [previewData, setPreviewData] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingColumn, setEditingColumn] = useState(null);
  const [newColumnName, setNewColumnName] = useState('');
  const [columnTypeOverrides, setColumnTypeOverrides] = useState({});

  const fileInputRef = useRef(null);

  const sampleDatasets = [
    { key: 'regression_housing', name: 'Housing Price Prediction', task: 'Regression', size: '300 rows &bull; 7 cols', desc: 'Square feet, bedrooms, neighborhood, price.' },
    { key: 'classification_churn', name: 'Customer Churn Risk', task: 'Classification', size: '300 rows &bull; 7 cols', desc: 'Tenure, charges, internet service, churn flag.' },
    { key: 'clustering_customers', name: 'Customer Segmentation', task: 'Clustering', size: '300 rows &bull; 4 cols', desc: 'Age, annual income, spending score.' },
    { key: 'hypothesis_ab_test', name: 'Marketing A/B Test', task: 'Hypothesis Testing', size: '300 rows &bull; 5 cols', desc: 'Control vs Treatment group, conversion, order values.' },
    { key: 'dirty_retail', name: 'Retail Dirty Data Demo', task: 'Data Cleaning', size: '315 rows &bull; 6 cols', desc: 'Missing values, exact duplicates, outliers, whitespace.' },
  ];

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelected(e.target.files[0]);
    }
  };

  const handleFileSelected = (file) => {
    setSelectedFile(file);
    uploadFile(file);
  };

  const uploadFile = async (file, sheet = null) => {
    setUploading(true);
    setUploadProgress(20);
    const formData = new FormData();
    formData.append('file', file);
    if (sheet) {
      formData.append('sheet_name', sheet);
    }

    try {
      setUploadProgress(60);
      const res = await DatasetAPI.upload(formData);
      setUploadProgress(100);
      setUploadedResult(res.data);
      if (res.data.sheets && res.data.sheets.length > 0) {
        setSheetNames(res.data.sheets);
        setSelectedSheet(res.data.sheets[0]);
      }
      addToast(`Dataset '${res.data.name}' parsed successfully!`, 'success');
      loadPreview(res.data.dataset_id);
    } catch (err) {
      addToast(err.message, 'error');
      setSelectedFile(null);
    } finally {
      setUploading(false);
    }
  };

  const handleLoadSample = async (sampleKey) => {
    setUploading(true);
    try {
      const res = await DatasetAPI.loadSample(sampleKey);
      setUploadedResult(res.data);
      addToast(`Loaded demonstration dataset '${res.data.name}'!`, 'success');
      loadPreview(res.data.dataset_id);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const loadPreview = async (datasetId) => {
    setLoadingPreview(true);
    try {
      const res = await DatasetAPI.preview(datasetId, { page: 1, page_size: 20 });
      setPreviewData(res.data);
    } catch (err) {
      addToast('Failed to load dataset preview: ' + err.message, 'error');
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleStartAnalysis = () => {
    if (!uploadedResult) return;
    setCurrentDataset({
      id: uploadedResult.dataset_id,
      name: uploadedResult.name,
      original_filename: uploadedResult.filename,
      file_format: uploadedResult.format,
      total_rows: uploadedResult.total_rows,
      total_columns: uploadedResult.total_columns,
      quality_score: uploadedResult.quality_score,
      current_version_id: uploadedResult.version_id,
    });
    markWorkflowStep('uploaded');
    navigate('/overview');
  };

  const handleRenameColumn = async (oldName) => {
    if (!newColumnName || newColumnName === oldName) {
      setEditingColumn(null);
      return;
    }
    try {
      await ProfilingAPI.updateColumns(uploadedResult.dataset_id, {
        rename_columns: { [oldName]: newColumnName }
      });
      addToast(`Renamed '${oldName}' to '${newColumnName}'`, 'success');
      setEditingColumn(null);
      setNewColumnName('');
      loadPreview(uploadedResult.dataset_id);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleTypeChange = async (colName, newType) => {
    try {
      await ProfilingAPI.updateColumns(uploadedResult.dataset_id, {
        cast_types: { [colName]: newType }
      });
      setColumnTypeOverrides(prev => ({ ...prev, [colName]: newType }));
      addToast(`Updated semantic type for '${colName}' to ${newType}`, 'success');
      loadPreview(uploadedResult.dataset_id);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-10">
      {/* Hero Header */}
      <div className="text-center space-y-3 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-400 text-xs font-semibold border border-indigo-200 dark:border-indigo-800">
          <Sparkles className="w-3.5 h-3.5" />
          Autonomous Data Science & Machine Learning
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Start Your Data Science Journey
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          Upload your dataset and let DataLens AI transform raw data into meaningful insights, 
          rigorous statistical conclusions, and production-ready predictive models.
        </p>
      </div>

      {/* Main Drag-and-Drop Area */}
      {!uploadedResult ? (
        <div className="space-y-6">
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all ${
              dragActive
                ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/20 scale-[1.01]'
                : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 bg-white dark:bg-slate-900'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileChange}
              accept=".csv,.xlsx,.xls,.json,.jsonl,.ndjson,.parquet,.tsv,.txt"
              className="hidden"
            />
            <div className="w-16 h-16 mx-auto rounded-full bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4 shadow-xs">
              <UploadCloud className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {uploading ? 'Processing & Ingesting Dataset...' : 'Drag and drop your dataset here, or browse files'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 max-w-md mx-auto">
              Supported formats: CSV, Excel (.xlsx, .xls), JSON, JSON Lines (.jsonl), Parquet, TSV, and text-delimited files up to 100MB.
            </p>

            {uploading && (
              <div className="w-64 mx-auto mt-4">
                <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold mt-1 inline-block">
                  Parsing tabular records & inferring schema...
                </span>
              </div>
            )}
          </div>

          {/* Sample Datasets Row */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Database className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Or Load a Pre-configured Demonstration Dataset
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {sampleDatasets.map((sample) => (
                <div
                  key={sample.key}
                  onClick={() => handleLoadSample(sample.key)}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-400 dark:hover:border-indigo-500 hover:shadow-md cursor-pointer transition-all group"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                      {sample.name}
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {sample.task}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {sample.desc}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
                    <span dangerouslySetInnerHTML={{ __html: sample.size }} />
                    <span className="group-hover:translate-x-1 transition-transform">&rarr;</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Post-Upload Ingestion View with Interactive Preview Table */
        <div className="space-y-6">
          {/* Metadata Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="text-[11px] text-slate-500 font-medium uppercase">File Name</div>
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5" title={uploadedResult.filename}>
                {uploadedResult.filename}
              </div>
            </div>
            <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="text-[11px] text-slate-500 font-medium uppercase">Total Rows</div>
              <div className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                {uploadedResult.total_rows.toLocaleString()}
              </div>
            </div>
            <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="text-[11px] text-slate-500 font-medium uppercase">Columns</div>
              <div className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                {uploadedResult.total_columns}
              </div>
            </div>
            <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="text-[11px] text-slate-500 font-medium uppercase">Format</div>
              <div className="text-sm font-bold text-indigo-600 dark:text-indigo-400 uppercase mt-0.5">
                {uploadedResult.format}
              </div>
            </div>
            <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="text-[11px] text-slate-500 font-medium uppercase">Quality Score</div>
              <div className={`text-lg font-bold mt-0.5 ${
                uploadedResult.quality_score >= 80 ? 'text-emerald-600' : 'text-amber-600'
              }`}>
                {uploadedResult.quality_score}%
              </div>
            </div>
            <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-center">
              <button
                onClick={() => { setUploadedResult(null); setPreviewData(null); }}
                className="text-xs text-rose-600 hover:text-rose-700 flex items-center gap-1 font-semibold"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Change File
              </button>
            </div>
          </div>

          {/* Worksheet selector for Excel */}
          {sheetNames.length > 1 && (
            <div className="flex items-center gap-3 p-3 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl border border-indigo-200 dark:border-indigo-800">
              <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Excel Worksheet:
              </span>
              <select
                value={selectedSheet}
                onChange={(e) => {
                  setSelectedSheet(e.target.value);
                  uploadFile(selectedFile, e.target.value);
                }}
                className="text-xs px-2.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-medium"
              >
                {sheetNames.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          )}

          {/* Interactive Preview Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Interactive Dataset Preview (First 20 Records)
                </h3>
                <p className="text-xs text-slate-500">
                  Inspect column names, review detected types, or override semantic classifications.
                </p>
              </div>

              {/* Search input */}
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter preview rows..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {loadingPreview ? (
              <div className="py-12 text-center text-xs text-slate-500">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-indigo-600" />
                Loading preview records...
              </div>
            ) : previewData ? (
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="p-3 w-10 text-center font-bold text-slate-400">#</th>
                      {previewData.columns.map((col) => (
                        <th key={col} className="p-3 font-semibold whitespace-nowrap min-w-[140px]">
                          <div className="flex items-center justify-between gap-2">
                            {editingColumn === col ? (
                              <div className="flex items-center gap-1">
                                <input
                                  type="text"
                                  value={newColumnName}
                                  onChange={(e) => setNewColumnName(e.target.value)}
                                  className="px-1.5 py-0.5 text-xs border border-indigo-400 rounded bg-white text-slate-900 w-24"
                                  autoFocus
                                />
                                <button
                                  onClick={() => handleRenameColumn(col)}
                                  className="text-[10px] text-emerald-600 font-bold"
                                >
                                  ✓
                                </button>
                                <button
                                  onClick={() => setEditingColumn(null)}
                                  className="text-[10px] text-slate-400"
                                >
                                  ✕
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 group">
                                <span className="font-bold text-slate-900 dark:text-slate-100">{col}</span>
                                <Edit2
                                  onClick={() => { setEditingColumn(col); setNewColumnName(col); }}
                                  className="w-3 h-3 text-slate-400 hover:text-indigo-600 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
                                />
                              </div>
                            )}

                            {/* Type selector */}
                            <select
                              value={columnTypeOverrides[col] || (previewData.column_types[col]?.includes('int') || previewData.column_types[col]?.includes('float') ? 'numeric' : 'categorical')}
                              onChange={(e) => handleTypeChange(col, e.target.value)}
                              className="text-[10px] py-0.5 px-1 rounded bg-slate-200/70 dark:bg-slate-700 font-mono text-slate-600 dark:text-slate-300"
                            >
                              <option value="numeric">numeric</option>
                              <option value="categorical">categorical</option>
                              <option value="datetime">datetime</option>
                              <option value="text">text</option>
                            </select>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {previewData.rows
                      .filter(row => {
                        if (!searchTerm) return true;
                        return Object.values(row).some(v => String(v).toLowerCase().includes(searchTerm.toLowerCase()));
                      })
                      .map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                          <td className="p-3 text-center text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                          {previewData.columns.map((col) => {
                            const val = row[col];
                            const isNull = val === null || val === undefined || val === '';
                            return (
                              <td key={col} className="p-3 whitespace-nowrap">
                                {isNull ? (
                                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400">
                                    null
                                  </span>
                                ) : (
                                  <span className="text-slate-800 dark:text-slate-200">
                                    {String(val)}
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            ) : null}

            {/* Primary Action Button */}
            <div className="pt-4 flex items-center justify-between border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs text-slate-500">
                Ready to explore distributions, formulate research hypotheses, and train models.
              </span>
              <button
                onClick={handleStartAnalysis}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md shadow-indigo-600/20 flex items-center gap-2 transition-transform hover:scale-[1.02] cursor-pointer"
              >
                <span>Start Analysis</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
