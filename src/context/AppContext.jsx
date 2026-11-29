import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { DatasetAPI, AIAPI } from '../services/api';

const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  const [currentDataset, setCurrentDataset] = useState(() => {
    const saved = localStorage.getItem('datalens_current_dataset');
    return saved ? JSON.parse(saved) : null;
  });

  const [datasetsList, setDatasetsList] = useState([]);
  const [aiStatus, setAiStatus] = useState({ gemini_available: false, model: 'gemini-2.5-flash', message: 'Checking AI...' });
  const [theme, setTheme] = useState(() => localStorage.getItem('datalens_theme') || 'light');
  const [toasts, setToasts] = useState([]);
  const [workflowStatus, setWorkflowStatus] = useState({
    uploaded: !!currentDataset,
    cleaned: false,
    eda: false,
    hypotheses: false,
    features: false,
    trained: false,
    evaluated: false,
  });

  // Apply dark mode class to root HTML
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('datalens_theme', theme);
  }, [theme]);

  // Persist current dataset
  useEffect(() => {
    if (currentDataset) {
      localStorage.setItem('datalens_current_dataset', JSON.stringify(currentDataset));
      setWorkflowStatus(prev => ({ ...prev, uploaded: true }));
    } else {
      localStorage.removeItem('datalens_current_dataset');
    }
  }, [currentDataset]);

  // Check AI status and fetch datasets on mount
  useEffect(() => {
    AIAPI.getStatus()
      .then(res => setAiStatus(res.data))
      .catch(() => setAiStatus({ gemini_available: false, model: 'None', message: 'Offline Mode' }));

    DatasetAPI.list()
      .then(res => setDatasetsList(res.data))
      .catch(() => {});
  }, []);

  const addToast = useCallback((message, type = 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const refreshCurrentDataset = useCallback(async () => {
    if (!currentDataset?.id) return;
    try {
      const res = await DatasetAPI.get(currentDataset.id);
      setCurrentDataset(res.data);
      const listRes = await DatasetAPI.list();
      setDatasetsList(listRes.data);
    } catch (err) {
      console.error('Failed to refresh dataset:', err);
    }
  }, [currentDataset?.id]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  const markWorkflowStep = (step) => {
    setWorkflowStatus(prev => ({ ...prev, [step]: true }));
  };

  return (
    <AppContext.Provider
      value={{
        currentDataset,
        setCurrentDataset,
        datasetsList,
        setDatasetsList,
        aiStatus,
        theme,
        toggleTheme,
        toasts,
        addToast,
        removeToast,
        refreshCurrentDataset,
        workflowStatus,
        markWorkflowStep,
      }}
    >
      {children}
      {/* Toast Notification Container */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className={`pointer-events-auto px-4 py-3 rounded-lg shadow-lg text-sm flex items-center gap-3 transition-all transform translate-y-0 ${
              toast.type === 'error'
                ? 'bg-rose-600 text-white'
                : toast.type === 'success'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
            }`}
          >
            <span>{toast.message}</span>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-xs opacity-75 hover:opacity-100 ml-2 font-bold"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
