import React from 'react';
import { NavLink } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import {
  Upload,
  BarChart3,
  Search,
  Sparkles,
  Sliders,
  Filter,
  Cpu,
  Play,
  Award,
  Bot,
  FileText,
  Wand2,
  TableProperties
} from 'lucide-react';

export const Sidebar = () => {
  const { currentDataset } = useApp();

  const navItems = [
    { label: 'Data Ingestion', path: '/', icon: Upload, badge: 'Start' },
    { label: 'Data Overview', path: '/overview', icon: TableProperties, disabled: !currentDataset },
    { label: 'Data Profiling', path: '/profiling', icon: Search, disabled: !currentDataset },
    { label: 'Data Cleaning', path: '/cleaning', icon: Wand2, disabled: !currentDataset },
    { label: 'Exploratory Analysis', path: '/eda', icon: BarChart3, disabled: !currentDataset },
    { label: 'Hypothesis Lab', path: '/hypotheses', icon: Sparkles, badge: 'Core', disabled: !currentDataset },
    { label: 'Feature Engineering', path: '/features', icon: Sliders, disabled: !currentDataset },
    { label: 'Feature Selection', path: '/feature-selection', icon: Filter, disabled: !currentDataset },
    { label: 'Model Selection', path: '/models', icon: Cpu, disabled: !currentDataset },
    { label: 'Model Training', path: '/training', icon: Play, disabled: !currentDataset },
    { label: 'Model Evaluation', path: '/evaluation', icon: Award, disabled: !currentDataset },
    { label: 'AI Data Scientist', path: '/ai-assistant', icon: Bot, badge: 'Gemini', disabled: !currentDataset },
    { label: 'Reports & Export', path: '/reports', icon: FileText, disabled: !currentDataset },
  ];

  return (
    <aside className="w-64 flex-shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col h-[calc(100vh-65px)] transition-colors">
      <div className="p-4 flex-1 overflow-y-auto">
        <div className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider px-3 mb-2">
          Workspace Navigation
        </div>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            if (item.disabled) {
              return (
                <div
                  key={item.path}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-slate-300 dark:text-slate-700 cursor-not-allowed select-none"
                  title="Upload or select a dataset first"
                >
                  <Icon className="w-4 h-4" />
                  <span className="flex-1">{item.label}</span>
                </div>
              );
            }

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 shadow-xs font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="flex-1 truncate">{item.label}</span>
                {item.badge && (
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    item.badge === 'Gemini' 
                      ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/80 dark:text-purple-300' 
                      : item.badge === 'Core'
                      ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Dataset quick footer info */}
      {currentDataset && (
        <div className="p-3 m-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-600 dark:text-slate-400">
          <div className="font-semibold text-slate-900 dark:text-slate-200 truncate">
            {currentDataset.name}
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
            <span>{currentDataset.total_rows || currentDataset.row_count} rows &bull; {currentDataset.total_columns || currentDataset.column_count} cols</span>
            <span className="uppercase font-bold text-indigo-600 dark:text-indigo-400">{currentDataset.file_format}</span>
          </div>
        </div>
      )}
    </aside>
  );
};
