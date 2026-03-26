'use client';

import * as React from 'react';
import { useDashboard } from './DashboardProvider';
import { useTheme } from 'next-themes';
import { Settings, Moon, Sun, LayoutPanelTop, Activity, ShieldCheck, Clock } from 'lucide-react';

export default function HeaderControls() {
  const [isOpen, setIsOpen] = React.useState(false);
  const { theme, setTheme } = useTheme();
  const { 
    showServices, setShowServices, 
    showIncidents, setShowIncidents,
    showBanner, setShowBanner,
    showMetrics, setShowMetrics
  } = useDashboard();
  const menuRef = React.useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={menuRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 bg-white/50 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800 rounded-lg transition-all border border-slate-200/50 dark:border-slate-700/50 shadow-sm"
        aria-label="Settings Menu"
      >
        <Settings className="w-5 h-5" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-slate-200/60 dark:border-slate-800 py-2 z-50 animate-fade-in text-sm">
          <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800/60 mb-2 flex items-center justify-between">
            <span className="font-semibold text-slate-800 dark:text-slate-200">Dashboard View</span>
            <button 
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400"
              title="Toggle Dark Mode"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
          
          <div className="px-2 space-y-1">
            <label className="flex items-center justify-between px-2 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg cursor-pointer transition-colors">
              <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <LayoutPanelTop className="w-4 h-4 text-brand-500" />
                Status Banner
              </span>
              <input type="checkbox" className="sr-only peer" checked={showBanner} onChange={(e) => setShowBanner(e.target.checked)} />
              <div className="relative w-9 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 dark:after:border-slate-600 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
            </label>

            <label className="flex items-center justify-between px-2 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg cursor-pointer transition-colors">
              <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <ShieldCheck className="w-4 h-4 text-brand-500" />
                System Components
              </span>
              <input type="checkbox" className="sr-only peer" checked={showServices} onChange={(e) => setShowServices(e.target.checked)} />
              <div className="relative w-9 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 dark:after:border-slate-600 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
            </label>

            <label className="flex items-center justify-between px-2 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg cursor-pointer transition-colors">
              <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <Activity className="w-4 h-4 text-brand-500" />
                System Metrics
              </span>
              <input type="checkbox" className="sr-only peer" checked={showMetrics} onChange={(e) => setShowMetrics(e.target.checked)} />
              <div className="relative w-9 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 dark:after:border-slate-600 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
            </label>

            <label className="flex items-center justify-between px-2 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg cursor-pointer transition-colors">
              <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <Clock className="w-4 h-4 text-brand-500" />
                Incident History
              </span>
              <input type="checkbox" className="sr-only peer" checked={showIncidents} onChange={(e) => setShowIncidents(e.target.checked)} />
              <div className="relative w-9 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 dark:after:border-slate-600 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
