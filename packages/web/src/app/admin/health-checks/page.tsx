'use client';

import { useEffect, useState } from 'react';
import { adminApi, api } from '@/lib/api';
import type { HealthCheck, Component } from '@/lib/api';
import { ActivitySquare, Plus, Trash2, Globe, Clock, ShieldCheck, AlertOctagon } from 'lucide-react';
import { showConfirm, showAlert } from '@/lib/alerts';
import clsx from 'clsx';

export default function AdminHealthChecksPage() {
  const [token, setToken] = useState('');
  const [checks, setChecks] = useState<HealthCheck[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<Partial<HealthCheck>>({ name: '', url: '', interval_minutes: 5, timeout_seconds: 10, enabled: true });

  useEffect(() => { setToken(localStorage.getItem('uptiq_token') || ''); }, []);

  useEffect(() => {
    if (!token) return;
    Promise.all([
      adminApi(token).getHealthChecks(),
      api.getComponents()
    ])
      .then(([h, c]) => {
        setChecks(h);
        setComponents(c);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [token]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !form.name || !form.url) return;
    setCreating(true);
    try {
      const check = await adminApi(token).createHealthCheck(form);
      setChecks((prev) => [check, ...prev]);
      setShowCreate(false);
      setForm({ name: '', url: '', interval_minutes: 5, timeout_seconds: 10, enabled: true });
    } catch (err) { showAlert((err as Error).message, 'error'); }
    finally { setCreating(false); }
  }

  async function handleToggle(id: string, enabled: boolean) {
    if (!token) return;
    try {
      const updated = await adminApi(token).updateHealthCheck(id, { enabled });
      setChecks((prev) => prev.map((c) => c.id === id ? updated : c));
    } catch (err) { showAlert((err as Error).message, 'error'); }
  }

  async function handleDelete(id: string) {
    if (!token) return;
    const confirmed = await showConfirm('Delete Probe', 'Are you sure you want to delete this automated monitor?');
    if (!confirmed) return;
    await adminApi(token).deleteHealthCheck(id);
    setChecks((prev) => prev.filter((c) => c.id !== id));
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-3">
            <ActivitySquare className="w-8 h-8 text-brand-500" />
            Active Probes
          </h1>
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mt-2">Manage automated URL ping monitors</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="pr-5 pl-4 py-2.5 bg-brand-500 hover:bg-brand-600 shadow-lg shadow-brand-500/20 text-white font-bold rounded-xl flex items-center gap-2 transition-all hover:-translate-y-0.5">
          <Plus className="w-5 h-5" /> New Monitor
        </button>
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-slate-900/40 dark:bg-[#020617]/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#0f172a] border border-slate-200/50 dark:border-white/10 p-8 rounded-[2rem] shadow-2xl dark:shadow-none animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6">Add New Monitor</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Name *</label>
                <input 
                  className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50" 
                  value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Primary DB Cluster URL" required autoFocus />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Endpoint URL *</label>
                <input 
                  type="url"
                  className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50" 
                  value={form.url} onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))} placeholder="https://api.example.com/ping" required />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Link to Component</label>
                <select 
                  className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 appearance-none"
                  value={form.component_id || ''} onChange={(e) => setForm((f) => ({ ...f, component_id: e.target.value || null }))}>
                  <option value="">Global / Unlinked</option>
                  {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Interval (mins)</label>
                  <input type="number" min="1" className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50" value={form.interval_minutes} onChange={(e) => setForm((f) => ({ ...f, interval_minutes: parseInt(e.target.value) }))} />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Timeout (secs)</label>
                  <input type="number" min="1" className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50" value={form.timeout_seconds} onChange={(e) => setForm((f) => ({ ...f, timeout_seconds: parseInt(e.target.value) }))} />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-6 border-t border-slate-100 dark:border-white/10 mt-6">
                <button type="button" className="px-5 py-2.5 rounded-xl font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="px-5 py-2.5 rounded-xl font-bold bg-brand-500 text-white shadow-lg hover:bg-brand-600 transition-colors" disabled={creating}>{creating ? 'Saving...' : 'Create Monitor'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="bg-white/60 dark:bg-[#1e293b]/60 backdrop-blur-2xl border border-slate-200/50 dark:border-white/5 rounded-3xl overflow-hidden shadow-lg shadow-slate-200/20 dark:shadow-none min-h-[400px]">
        {loading ? (
          <div className="p-16 text-center text-slate-400 dark:text-slate-500 text-sm font-bold animate-pulse">Loading probes...</div>
        ) : checks.length === 0 ? (
          <div className="p-16 text-center flex flex-col items-center">
            <Globe className="w-16 h-16 text-slate-200 dark:text-slate-700 mb-6" />
            <p className="text-slate-600 dark:text-slate-400 font-bold text-lg">No monitors active</p>
            <p className="text-slate-500 dark:text-slate-500 text-sm mt-2 max-w-sm">Automatically check your endpoints to verify uptime and response times, triggering incidents when failures occur.</p>
            <button onClick={() => setShowCreate(true)} className="mt-6 text-brand-600 dark:text-brand-400 font-bold hover:underline text-sm">Create your first monitor</button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100/60 dark:divide-white/5">
            {checks.map((check) => (
              <div key={check.id} className="p-6 flex flex-col md:flex-row md:items-center gap-6 hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors group">
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-inner ${check.status === 'up' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}`}>
                    {check.status === 'up' ? <ShieldCheck className="w-6 h-6" /> : <AlertOctagon className="w-6 h-6 animate-pulse" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white truncate">{check.name}</h3>
                      {check.component_id && (
                        <span className="px-2 py-0.5 text-[10px] font-bold tracking-widest uppercase rounded-lg bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
                          {components.find(c => c.id === check.component_id)?.name || 'Linked'}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400 truncate">{check.url}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-6 md:gap-8">
                  <div className="hidden sm:block">
                    <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Interval</p>
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2"><Clock className="w-4 h-4 text-brand-500" /> {check.interval_minutes}m</p>
                  </div>
                  
                  <button
                    onClick={() => handleToggle(check.id, !check.enabled)}
                    className={clsx(
                      "relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                      check.enabled ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-700"
                    )}
                  >
                    <span className={clsx("pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out", check.enabled ? "translate-x-5" : "translate-x-0")} />
                  </button>

                  <button
                    onClick={() => handleDelete(check.id)}
                    className="p-2.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-colors md:opacity-0 group-hover:opacity-100"
                    title="Delete monitor"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
