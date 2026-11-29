import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { HypothesisAPI, ProfilingAPI } from '../services/api';
import { MarkdownRenderer } from '../components/common/MarkdownRenderer';
import {
  Sparkles,
  PlusCircle,
  Play,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Sliders,
  ShieldCheck,
  Bot,
  RefreshCw,
  ArrowRight,
  TrendingUp,
  FileCheck2
} from 'lucide-react';

export const HypothesisLab = () => {
  const { currentDataset, addToast, markWorkflowStep } = useApp();
  const navigate = useNavigate();

  const [hypotheses, setHypotheses] = useState([]);
  const [columnsList, setColumnsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  // Manual builder state
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualQuestion, setManualQuestion] = useState('');
  const [manualH0, setManualH0] = useState('');
  const [manualH1, setManualH1] = useState('');
  const [manualIV, setManualIV] = useState('');
  const [manualDV, setManualDV] = useState('');
  const [manualDirection, setManualDirection] = useState('two-tailed');
  const [manualAlpha, setManualAlpha] = useState(0.05);
  const [manualTest, setManualTest] = useState("Welch's t-test");

  // Selected test execution state
  const [runningTestId, setRunningTestId] = useState(null);
  const [selectedHypo, setSelectedHypo] = useState(null);
  const [testResult, setTestResult] = useState(null);

  // Multiple testing correction state
  const [selectedForCorrection, setSelectedForCorrection] = useState([]);
  const [correctionMethod, setCorrectionMethod] = useState('benjamini-hochberg');

  useEffect(() => {
    if (!currentDataset?.id) {
      navigate('/');
      return;
    }
    loadData();
  }, [currentDataset?.id]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [hypoRes, colRes] = await Promise.all([
        HypothesisAPI.list(currentDataset.id),
        ProfilingAPI.getColumns(currentDataset.id)
      ]);
      setHypotheses(hypoRes.data || []);
      setColumnsList(colRes.data.columns || []);
      if (hypoRes.data?.length > 0) {
        setSelectedHypo(hypoRes.data[0]);
        if (hypoRes.data[0].last_test_result) {
          setTestResult(hypoRes.data[0].last_test_result);
        }
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await HypothesisAPI.generate(currentDataset.id);
      setHypotheses(res.data);
      if (res.data.length > 0) {
        setSelectedHypo(res.data[0]);
      }
      addToast(`Generated ${res.data.length} candidate research hypotheses based on actual variable types & correlations!`, 'success');
      markWorkflowStep('hypotheses');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleManualCreate = async (e) => {
    e.preventDefault();
    if (!manualQuestion || !manualIV || !manualDV) {
      addToast('Please provide a research question, independent variable, and dependent variable.', 'error');
      return;
    }

    try {
      const res = await HypothesisAPI.create(currentDataset.id, {
        title: manualTitle || manualQuestion.slice(0, 40),
        research_question: manualQuestion,
        h0: manualH0 || `There is no significant relationship between '${manualIV}' and '${manualDV}'.`,
        h1: manualH1 || `There is a statistically significant relationship between '${manualIV}' and '${manualDV}'.`,
        independent_var: manualIV,
        dependent_var: manualDV,
        hypothesis_direction: manualDirection,
        significance_level: manualAlpha,
        suggested_test: manualTest
      });
      setShowManualModal(false);
      addToast('Manual hypothesis registered!', 'success');
      loadData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleRunTest = async (hypo) => {
    setRunningTestId(hypo.id);
    setSelectedHypo(hypo);
    try {
      const res = await HypothesisAPI.test(hypo.id, {
        test_name: hypo.suggested_test,
        alpha: hypo.significance_level,
        alternative: hypo.hypothesis_direction
      });
      setTestResult(res.data);
      addToast(`Statistical test '${res.data.test_name}' computed: ${res.data.decision}`, 'success');
      markWorkflowStep('hypotheses');
      loadData();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setRunningTestId(null);
    }
  };

  const handleApplyCorrection = async () => {
    if (selectedForCorrection.length < 2) {
      addToast('Select at least 2 hypotheses to apply multiple testing correction.', 'info');
      return;
    }
    try {
      await HypothesisAPI.multipleCorrection({
        hypothesis_ids: selectedForCorrection,
        method: correctionMethod
      });
      addToast(`Applied ${correctionMethod} false discovery rate / family-wise error rate correction.`, 'success');
      loadData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Header & Main Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Hypothesis Lab & Statistical Inference
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Formulate candidate research hypotheses, execute exact statistical hypothesis tests, calculate effect sizes, and receive grounded AI interpretations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowManualModal(true)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-indigo-500 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <PlusCircle className="w-3.5 h-3.5 text-indigo-600" />
            <span>Manual Hypothesis</span>
          </button>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-2 shadow-xs cursor-pointer transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>{generating ? 'Formulating...' : 'Generate Research Hypotheses'}</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Hypothesis List & Test Results Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Hypotheses List (Col 1-5) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Candidate Hypotheses ({hypotheses.length})
            </span>
            <span className="text-[10px] text-slate-400">
              Requires confirmation to run
            </span>
          </div>

          {hypotheses.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <Sparkles className="w-6 h-6 text-indigo-400 mx-auto mb-2 opacity-50" />
              Click "Generate Research Hypotheses" to analyze dataset structure and suggest testable empirical questions.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
              {hypotheses.map(hypo => {
                const isSelected = selectedHypo?.id === hypo.id;
                const hasResult = !!hypo.last_test_result;
                const isReject = hypo.last_test_result?.decision?.includes('Reject the null');
                return (
                  <div
                    key={hypo.id}
                    onClick={() => { setSelectedHypo(hypo); if (hypo.last_test_result) setTestResult(hypo.last_test_result); }}
                    className={`p-3.5 rounded-xl border text-xs cursor-pointer transition-all ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/50 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-850'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-white line-clamp-1">
                        {hypo.title}
                      </span>
                      {hasResult && (
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full whitespace-nowrap ${
                          isReject ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                        }`}>
                          {isReject ? 'Reject H0' : 'Fail to Reject H0'}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2 mt-1">
                      {hypo.research_question}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between text-[11px]">
                      <span className="text-indigo-600 dark:text-indigo-400 font-semibold font-mono">
                        {hypo.suggested_test}
                      </span>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleRunTest(hypo); }}
                        disabled={runningTestId === hypo.id}
                        className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] flex items-center gap-1 shadow-xs cursor-pointer"
                      >
                        <Play className="w-2.5 h-2.5" />
                        <span>{runningTestId === hypo.id ? 'Testing...' : 'Run Test'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Hypothesis Execution & Grounded Results (Col 6-12) */}
        <div className="lg:col-span-7 space-y-4">
          {selectedHypo ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {selectedHypo.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Research Question: <em>{selectedHypo.research_question}</em>
                  </p>
                </div>
                <button
                  onClick={() => handleRunTest(selectedHypo)}
                  disabled={runningTestId === selectedHypo.id}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{runningTestId === selectedHypo.id ? 'Running Test...' : 'Execute Statistical Test'}</span>
                </button>
              </div>

              {/* H0 / H1 definition boxes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
                  <div className="font-bold text-slate-500 uppercase text-[10px]">Null Hypothesis (H0)</div>
                  <div className="text-slate-800 dark:text-slate-200 mt-1 font-medium">{selectedHypo.h0}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
                  <div className="font-bold text-indigo-500 uppercase text-[10px]">Alternative Hypothesis (H1)</div>
                  <div className="text-slate-800 dark:text-slate-200 mt-1 font-medium">{selectedHypo.h1}</div>
                </div>
              </div>

              {/* Computed Test Result Card */}
              {testResult ? (
                <div className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/30 dark:bg-indigo-950/20 space-y-4">
                  <div className="flex items-center justify-between border-b border-indigo-100 dark:border-indigo-900/60 pb-3">
                    <div>
                      <div className="text-[10px] font-bold uppercase text-slate-400">Statistical Test Performed</div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">{testResult.test_name}</div>
                    </div>
                    <div className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                      testResult.decision.includes('Reject the null')
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}>
                      {testResult.decision}
                    </div>
                  </div>

                  {/* Statistics Metric Row */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                    <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] text-slate-400 uppercase font-sans block">p-value</span>
                      <strong className={`text-sm ${testResult.p_value < 0.05 ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-900 dark:text-white'}`}>
                        {testResult.p_value !== null ? testResult.p_value.toFixed(5) : 'N/A'}
                      </strong>
                    </div>
                    <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] text-slate-400 uppercase font-sans block">Test Statistic</span>
                      <strong className="text-sm text-slate-900 dark:text-white">
                        {testResult.test_statistic !== null ? testResult.test_statistic.toFixed(4) : 'N/A'}
                      </strong>
                    </div>
                    <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] text-slate-400 uppercase font-sans block">Effect Size ({testResult.effect_size_type})</span>
                      <strong className="text-sm text-emerald-600 dark:text-emerald-400">
                        {testResult.effect_size_value !== null ? testResult.effect_size_value.toFixed(4) : 'N/A'}
                      </strong>
                    </div>
                    <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] text-slate-400 uppercase font-sans block">Degrees of Freedom</span>
                      <strong className="text-sm text-slate-900 dark:text-white">
                        {testResult.degrees_of_freedom !== null ? testResult.degrees_of_freedom : 'N/A'}
                      </strong>
                    </div>
                  </div>

                  {/* Gemini Statistical Interpretation Box */}
                  {testResult.gemini_interpretation && (
                    <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-indigo-100 dark:border-indigo-900/60 text-xs space-y-1.5">
                      <div className="flex items-center gap-1.5 font-bold text-indigo-700 dark:text-indigo-400">
                        <Bot className="w-4 h-4" />
                        <span>AI Statistical Interpretation</span>
                      </div>
                      <div className="text-slate-700 dark:text-slate-300 leading-relaxed text-[11px]">
                        <MarkdownRenderer content={testResult.gemini_interpretation} />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  Click "Execute Statistical Test" to compute exact test statistics, p-values, and effect size metrics.
                </div>
              )}
            </div>
          ) : (
            <div className="p-12 text-center text-xs text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
              Select or generate a candidate hypothesis to review and test.
            </div>
          )}
        </div>
      </div>

      {/* Manual Hypothesis Modal */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 max-w-lg w-full shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Manual Research Hypothesis Builder
            </h3>
            <form onSubmit={handleManualCreate} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Research Question</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Does average order value differ by marketing channel?"
                  value={manualQuestion}
                  onChange={(e) => setManualQuestion(e.target.value)}
                  className="w-full p-2 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block mb-1">Grouping / Independent Variable</label>
                  <select
                    value={manualIV}
                    onChange={(e) => setManualIV(e.target.value)}
                    className="w-full p-2 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
                    required
                  >
                    <option value="">Select IV...</option>
                    {columnsList.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="font-semibold block mb-1">Outcome / Dependent Variable</label>
                  <select
                    value={manualDV}
                    onChange={(e) => setManualDV(e.target.value)}
                    className="w-full p-2 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
                    required
                  >
                    <option value="">Select DV...</option>
                    {columnsList.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block mb-1">Statistical Test</label>
                  <select
                    value={manualTest}
                    onChange={(e) => setManualTest(e.target.value)}
                    className="w-full p-2 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
                  >
                    <option value="Welch's t-test">Welch's t-test</option>
                    <option value="Independent samples t-test">Independent samples t-test</option>
                    <option value="One-way ANOVA">One-way ANOVA</option>
                    <option value="Mann-Whitney U test">Mann-Whitney U test</option>
                    <option value="Kruskal-Wallis test">Kruskal-Wallis test</option>
                    <option value="Chi-square test of independence">Chi-square test of independence</option>
                    <option value="Pearson correlation test">Pearson correlation test</option>
                    <option value="Spearman rank correlation test">Spearman rank correlation test</option>
                    <option value="Two-proportion z-test">Two-proportion z-test</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold block mb-1">Significance Level (α)</label>
                  <select
                    value={manualAlpha}
                    onChange={(e) => setManualAlpha(Number(e.target.value))}
                    className="w-full p-2 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
                  >
                    <option value={0.05}>0.05 (Standard)</option>
                    <option value={0.01}>0.01 (Conservative)</option>
                    <option value={0.10}>0.10 (Exploratory)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-500 hover:text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                >
                  Save Hypothesis
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
