import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { FeatureAPI, ProfilingAPI } from '../services/api';
import {
  Sliders,
  PlusCircle,
  Eye,
  Check,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Table
} from 'lucide-react';

export const FeatureEngineering = () => {
  const { currentDataset, refreshCurrentDataset, addToast, markWorkflowStep } = useApp();
  const navigate = useNavigate();

  const [columnsList, setColumnsList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [transformType, setTransformType] = useState('polynomial');
  const [sourceCol1, setSourceCol1] = useState('');
  const [sourceCol2, setSourceCol2] = useState('');
  const [polyDegree, setPolyDegree] = useState(2);
  const [interactionOp, setInteractionOp] = useState('multiply');
  const [datetimePart, setDatetimePart] = useState('month');
  const [binCount, setBinCount] = useState(4);
  const [binStrategy, setBinStrategy] = useState('uniform');
  const [outputName, setOutputName] = useState('');

  const [creating, setCreating] = useState(false);
  const [createdSummary, setCreatedSummary] = useState(null);

  useEffect(() => {
    if (!currentDataset?.id) {
      navigate('/');
      return;
    }

    const loadCols = async () => {
      setLoading(true);
      try {
        const res = await ProfilingAPI.getColumns(currentDataset.id);
        const cols = res.data.columns || [];
        setColumnsList(cols);
        if (cols.length > 0) {
          setSourceCol1(cols[0].name);
          if (cols.length > 1) setSourceCol2(cols[1].name);
        }
      } catch (err) {
        addToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    };

    loadCols();
  }, [currentDataset?.id]);

  useEffect(() => {
    // Generate intelligent default output column name
    if (transformType === 'polynomial') {
      setOutputName(`${sourceCol1}_deg${polyDegree}`);
    } else if (transformType === 'interaction') {
      setOutputName(`${sourceCol1}_${interactionOp}_${sourceCol2}`);
    } else if (transformType === 'log') {
      setOutputName(`log_${sourceCol1}`);
    } else if (transformType === 'sqrt') {
      setOutputName(`sqrt_${sourceCol1}`);
    } else if (transformType === 'datetime_extract') {
      setOutputName(`${sourceCol1}_${datetimePart}`);
    } else if (transformType === 'text_length') {
      setOutputName(`${sourceCol1}_len`);
    } else if (transformType === 'binning') {
      setOutputName(`${sourceCol1}_bin${binCount}`);
    }
  }, [transformType, sourceCol1, sourceCol2, polyDegree, interactionOp, datetimePart, binCount]);

  const handleCreateFeature = async (e) => {
    e.preventDefault();
    if (!outputName) {
      addToast('Please specify an output column name.', 'error');
      return;
    }

    setCreating(true);
    let sources = [sourceCol1];
    let params = {};

    if (transformType === 'polynomial') {
      params = { degree: polyDegree };
    } else if (transformType === 'interaction') {
      sources = [sourceCol1, sourceCol2];
      params = { operator: interactionOp };
    } else if (transformType === 'datetime_extract') {
      params = { part: datetimePart };
    } else if (transformType === 'binning') {
      params = { n_bins: binCount, strategy: binStrategy };
    }

    try {
      const res = await FeatureAPI.create(currentDataset.id, {
        source_columns: sources,
        transformation_type: transformType,
        parameters: params,
        output_column_name: outputName
      });
      setCreatedSummary(res.data.summary);
      addToast(`Engineered feature '${outputName}' created and added to pipeline!`, 'success');
      markWorkflowStep('features');
      await refreshCurrentDataset();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-slate-500">
        <RefreshCw className="w-6 h-6 animate-spin text-indigo-600 mb-2" />
        <span className="text-sm font-medium">Loading feature engineering workspace...</span>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Feature Engineering Studio
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Construct interaction terms, non-linear polynomial features, datetime components, and quantile bins reproducibly.
          </p>
        </div>

        <button
          onClick={() => navigate('/feature-selection')}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-2 shadow-xs cursor-pointer"
        >
          <span>Feature Selection</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Form: Operation Selector (Col 1-5) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Construct New Feature
          </h3>

          <form onSubmit={handleCreateFeature} className="space-y-3.5 text-xs">
            <div>
              <label className="font-semibold block mb-1">Transformation Type</label>
              <select
                value={transformType}
                onChange={(e) => setTransformType(e.target.value)}
                className="w-full p-2 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
              >
                <option value="polynomial">Polynomial Feature (X^n)</option>
                <option value="interaction">Interaction (A &times; B, A / B, A + B)</option>
                <option value="log">Logarithmic (log(1+x))</option>
                <option value="sqrt">Square Root</option>
                <option value="datetime_extract">Date & Time Extraction</option>
                <option value="text_length">Text String Length</option>
                <option value="binning">Numerical Binning</option>
              </select>
            </div>

            <div>
              <label className="font-semibold block mb-1">Primary Source Column</label>
              <select
                value={sourceCol1}
                onChange={(e) => setSourceCol1(e.target.value)}
                className="w-full p-2 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
              >
                {columnsList.map(c => <option key={c.name} value={c.name}>{c.name} ({c.inferred_type})</option>)}
              </select>
            </div>

            {transformType === 'polynomial' && (
              <div>
                <label className="font-semibold block mb-1">Degree (Exponent)</label>
                <select
                  value={polyDegree}
                  onChange={(e) => setPolyDegree(Number(e.target.value))}
                  className="w-full p-2 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
                >
                  <option value={2}>Degree 2 (Squared: X²)</option>
                  <option value={3}>Degree 3 (Cubed: X³)</option>
                  <option value={4}>Degree 4 (X⁴)</option>
                </select>
              </div>
            )}

            {transformType === 'interaction' && (
              <>
                <div>
                  <label className="font-semibold block mb-1">Secondary Column (B)</label>
                  <select
                    value={sourceCol2}
                    onChange={(e) => setSourceCol2(e.target.value)}
                    className="w-full p-2 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
                  >
                    {columnsList.map(c => <option key={c.name} value={c.name}>{c.name} ({c.inferred_type})</option>)}
                  </select>
                </div>
                <div>
                  <label className="font-semibold block mb-1">Arithmetic Operator</label>
                  <select
                    value={interactionOp}
                    onChange={(e) => setInteractionOp(e.target.value)}
                    className="w-full p-2 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
                  >
                    <option value="multiply">Multiply (A &times; B)</option>
                    <option value="divide">Divide (A / B)</option>
                    <option value="add">Add (A + B)</option>
                    <option value="subtract">Subtract (A - B)</option>
                  </select>
                </div>
              </>
            )}

            {transformType === 'datetime_extract' && (
              <div>
                <label className="font-semibold block mb-1">Component to Extract</label>
                <select
                  value={datetimePart}
                  onChange={(e) => setDatetimePart(e.target.value)}
                  className="w-full p-2 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
                >
                  <option value="year">Year</option>
                  <option value="month">Month (1 - 12)</option>
                  <option value="day">Day of Month</option>
                  <option value="dayofweek">Day of Week (0 = Mon)</option>
                  <option value="hour">Hour of Day</option>
                </select>
              </div>
            )}

            {transformType === 'binning' && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold block mb-1">Number of Bins</label>
                  <input
                    type="number"
                    min="2"
                    max="20"
                    value={binCount}
                    onChange={(e) => setBinCount(Number(e.target.value))}
                    className="w-full p-2 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Strategy</label>
                  <select
                    value={binStrategy}
                    onChange={(e) => setBinStrategy(e.target.value)}
                    className="w-full p-2 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
                  >
                    <option value="uniform">Uniform (Equal Width)</option>
                    <option value="quantile">Quantile (Equal Frequency)</option>
                  </select>
                </div>
              </div>
            )}

            <div>
              <label className="font-semibold block mb-1">Output Feature Name</label>
              <input
                type="text"
                required
                value={outputName}
                onChange={(e) => setOutputName(e.target.value)}
                className="w-full p-2 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 font-mono text-indigo-600 dark:text-indigo-400 font-bold"
              />
            </div>

            <button
              type="submit"
              disabled={creating}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{creating ? 'Engineering...' : 'Apply & Save Feature'}</span>
            </button>
          </form>
        </div>

        {/* Right Panel: Output Preview (Col 6-12) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Feature Inspection & Output Sample
          </h3>

          {createdSummary ? (
            <div className="space-y-3">
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>Feature <strong>{createdSummary.output_column}</strong> successfully engineered and saved to version history.</span>
              </div>

              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
                    <tr>
                      <th className="p-2.5">#</th>
                      {Object.keys(createdSummary.preview[0] || {}).map(k => (
                        <th key={k} className={`p-2.5 whitespace-nowrap ${k === createdSummary.output_column ? 'text-indigo-600 font-black' : ''}`}>
                          {k}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                    {createdSummary.preview.map((r, i) => (
                      <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="p-2.5 text-slate-400">{i + 1}</td>
                        {Object.keys(r).map(k => (
                          <td key={k} className={`p-2.5 whitespace-nowrap ${k === createdSummary.output_column ? 'text-indigo-600 dark:text-indigo-400 font-bold' : ''}`}>
                            {String(r[k])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
              Construct a feature using the left panel. After applying, generated column values and pipeline parameters will render here.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
