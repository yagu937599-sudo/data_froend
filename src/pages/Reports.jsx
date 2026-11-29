import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ReportAPI, ModelAPI } from '../services/api';
import {
  FileText,
  Download,
  CheckCircle2,
  FileSpreadsheet,
  FileCode,
  FileCheck,
  RefreshCw,
  Sparkles,
  Layers,
  Award
} from 'lucide-react';

export const Reports = () => {
  const { currentDataset, addToast } = useApp();
  const navigate = useNavigate();

  const [reportTitle, setReportTitle] = useState('DataLens AI Comprehensive Data Science Report');
  const [selectedFormat, setSelectedFormat] = useState('html');
  const [sections, setSections] = useState([
    'overview',
    'cleaning',
    'eda',
    'hypotheses',
    'models',
    'recommendations'
  ]);
  const [generating, setGenerating] = useState(false);
  const [generatedReport, setGeneratedReport] = useState(null);
  const [modelsList, setModelsList] = useState([]);

  useEffect(() => {
    if (!currentDataset?.id) {
      navigate('/');
      return;
    }

    ModelAPI.listModels(currentDataset.id)
      .then(res => setModelsList(res.data || []))
      .catch(() => {});
  }, [currentDataset?.id]);

  const toggleSection = (s) => {
    setSections(prev =>
      prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]
    );
  };

  const handleGenerateReport = async (e) => {
    e.preventDefault();
    if (!currentDataset?.id) return;
    setGenerating(true);
    try {
      const res = await ReportAPI.generate(currentDataset.id, {
        title: reportTitle,
        format: selectedFormat,
        include_sections: sections
      });
      setGeneratedReport(res.data);
      addToast(`Generated ${selectedFormat.toUpperCase()} analytical report!`, 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Reports & Export Center
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Compile publication-ready analytical reports, download cleaned datasets in standard tabular formats, and export serialized model pipelines.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Report Generator Form (Col 1-7) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-600" />
            <span>Configure Comprehensive Analytical Report</span>
          </h3>

          <form onSubmit={handleGenerateReport} className="space-y-4 text-xs">
            <div>
              <label className="font-semibold block mb-1">Report Title</label>
              <input
                type="text"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                className="w-full p-2.5 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 font-medium"
              />
            </div>

            <div>
              <label className="font-semibold block mb-1.5">Export Format</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { id: 'html', label: 'HTML Interactive', icon: FileCode },
                  { id: 'pdf', label: 'PDF Document', icon: FileText },
                  { id: 'excel', label: 'Excel Workbook', icon: FileSpreadsheet },
                  { id: 'json', label: 'JSON Data', icon: FileCheck },
                ].map(fmt => {
                  const Icon = fmt.icon;
                  return (
                    <button
                      type="button"
                      key={fmt.id}
                      onClick={() => setSelectedFormat(fmt.id)}
                      className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                        selectedFormat === fmt.id
                          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 font-bold'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="w-5 h-5 mx-auto mb-1 text-indigo-600 dark:text-indigo-400" />
                      <span className="block">{fmt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="font-semibold block mb-1.5">Select Report Sections</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'overview', label: 'Executive Overview & Data Quality' },
                  { id: 'cleaning', label: 'Cleaning Studio Transformations' },
                  { id: 'eda', label: 'EDA Statistics & Distributions' },
                  { id: 'hypotheses', label: 'Hypothesis Tests & Effect Sizes' },
                  { id: 'models', label: 'Model Benchmarking & Metrics' },
                  { id: 'recommendations', label: 'AI Guided Takeaways' },
                ].map(sec => {
                  const isChecked = sections.includes(sec.id);
                  return (
                    <div
                      key={sec.id}
                      onClick={() => toggleSection(sec.id)}
                      className={`p-2.5 rounded-lg border flex items-center gap-2 cursor-pointer transition-colors ${
                        isChecked
                          ? 'border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/30 text-indigo-900 dark:text-indigo-300 font-semibold'
                          : 'border-slate-200 dark:border-slate-800 text-slate-500'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {}}
                        className="rounded accent-indigo-600"
                      />
                      <span className="truncate">{sec.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={generating}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-colors"
            >
              <FileCheck className="w-4 h-4" />
              <span>{generating ? 'Compiling Report...' : `Generate & Compile ${selectedFormat.toUpperCase()} Report`}</span>
            </button>
          </form>

          {/* Generated Report Card */}
          {generatedReport && (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <div>
                  <div className="font-bold text-emerald-900 dark:text-emerald-200">{generatedReport.title}</div>
                  <span className="text-[11px] text-emerald-700 dark:text-emerald-400">Ready for download ({generatedReport.format.toUpperCase()})</span>
                </div>
              </div>
              <a
                href={generatedReport.download_url}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Report</span>
              </a>
            </div>
          )}
        </div>

        {/* Right Artifacts Center (Col 8-12) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Download Cleaned Datasets */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Download className="w-4 h-4 text-emerald-600" />
              <span>Download Cleaned Dataset</span>
            </h3>
            <p className="text-xs text-slate-500">
              Export the current version of the cleaned and transformed dataset directly.
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
              <a
                href={ReportAPI.exportDatasetUrl(currentDataset?.id, 'csv')}
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-indigo-600" />
                <span>CSV File</span>
              </a>
              <a
                href={ReportAPI.exportDatasetUrl(currentDataset?.id, 'xlsx')}
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span>Excel (.xlsx)</span>
              </a>
              <a
                href={ReportAPI.exportDatasetUrl(currentDataset?.id, 'parquet')}
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5"
              >
                <Layers className="w-3.5 h-3.5 text-purple-600" />
                <span>Parquet File</span>
              </a>
              <a
                href={ReportAPI.exportDatasetUrl(currentDataset?.id, 'json')}
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5"
              >
                <FileCode className="w-3.5 h-3.5 text-amber-600" />
                <span>JSON Records</span>
              </a>
            </div>
          </div>

          {/* Download Trained Models */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-indigo-600" />
              <span>Trained Model Artifacts ({modelsList.length})</span>
            </h3>
            {modelsList.length === 0 ? (
              <p className="text-xs text-slate-400">No trained model artifacts available yet.</p>
            ) : (
              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {modelsList.map(m => (
                  <div
                    key={m.model_id}
                    className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block">{m.model_name}</span>
                      <span className="text-[10px] text-slate-400">Score: {m.test_score?.toFixed(3)}</span>
                    </div>
                    <a
                      href={ModelAPI.downloadModelUrl(m.model_id)}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 hover:text-indigo-600 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                    >
                      <Download className="w-3 h-3" />
                      <span>.joblib</span>
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
