'use client';

import { useEffect, useState } from 'react';
import { adminApi, api } from '@/lib/api';
import type { Incident, Component } from '@/lib/api';
import { INCIDENT_STATUS_COLORS, INCIDENT_STATUS_LABELS, IMPACT_LABELS } from '@/lib/constants';
import { showConfirm, showAlert } from '@/lib/alerts';
import Link from 'next/link';
import { AlertTriangle, Plus, Trash2, CheckSquare } from 'lucide-react';

function formatDate(d: string) {
  return new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function AdminIncidentsPage() {
  const [token, setToken] = useState('');
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [form, setForm] = useState<{ title: string; impact: string; component_ids: string[]; visibility: 'public' | 'private' }>({ title: '', impact: 'minor', component_ids: [], visibility: 'public' });

  useEffect(() => {
    const t = localStorage.getItem('uptiq_token') || '';
    setToken(t);
  }, []);

  useEffect(() => {
    if (!token) return;
    Promise.all([adminApi(token).getIncidents(), api.getComponents()])
      .then(([i, c]) => { setIncidents(i); setComponents(c); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [token]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title || !token) return;
    setCreating(true);
    try {
      const inc = await adminApi(token).createIncident(form);
      setIncidents((prev) => [inc, ...prev]);
      setShowCreate(false);
      setForm({ title: '', impact: 'minor', component_ids: [], visibility: 'public' });
    } catch (err) {
      showAlert((err as Error).message);
    } finally {
      setCreating(false);
    }
  }

  async function handleUpdateStatus(id: string, status: string) {
    if (!token) return;
    try {
      const updated = await adminApi(token).updateIncident(id, { status });
      setIncidents((prev) => prev.map((i) => (i.id === id ? updated : i)));
    } catch (err) {
      showAlert((err as Error).message);
    }
  }

  function toggleComponent(id: string) {
    setForm((f) => ({
      ...f,
      component_ids: f.component_ids.includes(id)
        ? f.component_ids.filter((c) => c !== id)
        : [...f.component_ids, id],
    }));
  }

  function toggleSelection(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (selectedIds.size === incidents.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(incidents.map((i) => i.id)));
  }

  async function handleBatchDelete() {
    if (!token || selectedIds.size === 0) return;
    const confirmed = await showConfirm('Delete Incidents', `Are you sure you want to completely delete ${selectedIds.size} incidents? This cannot be undone.`);
    if (!confirmed) return;
    setDeleting(true);
    try {
      await adminApi(token).batchDeleteIncidents(Array.from(selectedIds));
      setIncidents((prev) => prev.filter((i) => !selectedIds.has(i.id)));
      setSelectedIds(new Set());
    } catch (err) {
      showAlert((err as Error).message);
    } finally {
      setDeleting(false);
    }
  }

  async function handleDeleteSingle(id: string) {
    if (!token) return;
    const confirmed = await showConfirm('Delete Incident', `Are you sure you want to delete this incident?`);
    if (!confirmed) return;
    try {
      await adminApi(token).deleteIncident(id);
      setIncidents((prev) => prev.filter((i) => i.id !== id));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    } catch (err) {
      showAlert((err as Error).message);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-3">
            <AlertTriangle className="w-8 h-8 text-brand-500" />
            Incidents
          </h1>
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mt-2">Manage and track system incidents</p>
        </div>
        <button onClick={() => setShowCreate(!showCreate)} className="pr-5 pl-4 py-2.5 bg-brand-500 hover:bg-brand-600 shadow-lg shadow-brand-500/20 text-white font-bold rounded-xl flex items-center gap-2 transition-all hover:-translate-y-0.5">
          <Plus className={`w-5 h-5 transition-transform duration-300 ${showCreate ? 'rotate-45' : ''}`} /> New Incident
        </button>
      </div>

      {/* Create form */}
      {showCreate && (
        <div className="bg-white/60 dark:bg-[#1e293b]/60 backdrop-blur-2xl border border-slate-200/50 dark:border-white/5 p-8 rounded-[2rem] shadow-2xl dark:shadow-none mb-8 animate-in slide-in-from-top-4 duration-300">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6">Create New Incident</h2>
          <form onSubmit={handleCreate} className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Title *</label>
              <input
                className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Describe the incident..."
                required
                autoFocus
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Impact Level</label>
              <select
                className="w-full md:w-1/2 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 appearance-none"
                value={form.impact}
                onChange={(e) => setForm((f) => ({ ...f, impact: e.target.value }))}
              >
                <option value="none">None</option>
                <option value="minor">Minor</option>
                <option value="major">Major</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Visibility</label>
              <select
                className="w-full md:w-1/2 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 appearance-none"
                value={form.visibility}
                onChange={(e) => setForm((f) => ({ ...f, visibility: e.target.value as 'public' | 'private' }))}
              >
                <option value="public">Public (Show on Status Page)</option>
                <option value="private">Private (Webhooks & Admin Only)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Affected Components</label>
              <div className="flex flex-wrap gap-2">
                {components.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleComponent(c.id)}
                    className={`px-4 py-2 rounded-xl text-sm font-bold border transition-all ${
                      form.component_ids.includes(c.id)
                        ? 'bg-brand-500 text-white border-brand-500 shadow-md shadow-brand-500/20'
                        : 'bg-white/50 dark:bg-white/5 text-slate-700 dark:text-slate-300 border-slate-200/50 dark:border-white/10 hover:border-brand-500/50'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
                {components.length === 0 && <span className="text-sm font-semibold text-slate-400">No components available.</span>}
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-6 border-t border-slate-100 dark:border-white/10 mt-6">
              <button type="button" className="px-5 py-2.5 rounded-xl font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors" onClick={() => setShowCreate(false)}>
                Cancel
              </button>
              <button type="submit" className="px-5 py-2.5 rounded-xl font-bold bg-brand-500 text-white shadow-lg shadow-brand-500/20 hover:bg-brand-600 transition-colors" disabled={creating}>
                {creating ? 'Creating...' : 'Create Incident'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Incidents table */}
      <div className="bg-white/60 dark:bg-[#1e293b]/60 backdrop-blur-2xl border border-slate-200/50 dark:border-white/5 rounded-3xl overflow-hidden shadow-lg shadow-slate-200/20 dark:shadow-none min-h-[400px]">
        {loading ? (
          <div className="p-16 text-center text-slate-400 dark:text-slate-500 text-sm font-bold animate-pulse">Loading incidents...</div>
        ) : incidents.length === 0 ? (
          <div className="p-16 text-center flex flex-col items-center">
            <AlertTriangle className="w-16 h-16 text-slate-200 dark:text-slate-700 mb-6" />
            <p className="text-slate-600 dark:text-slate-400 font-bold text-lg">No incidents recorded</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100/60 dark:divide-white/5">
            {/* Table Header / Select All */}
            <div className="bg-slate-50/50 dark:bg-white/5 p-4 flex items-center justify-between border-b border-slate-100 dark:border-white/5">
              <div className="flex items-center gap-3">
                 <button onClick={toggleAll} className="p-1 text-slate-400 hover:text-brand-500 transition-colors">
                    {selectedIds.size === incidents.length && incidents.length > 0 ? <CheckSquare className="w-5 h-5 text-brand-500" /> : <div className="w-5 h-5 border-2 border-slate-300 dark:border-slate-600 rounded" />}
                 </button>
                 <span className="text-xs font-bold text-slate-500 uppercase tracking-widest px-2">Select All</span>
              </div>
            </div>

            {incidents.map((inc) => (
              <div key={inc.id} className={`p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors group ${selectedIds.has(inc.id) ? 'bg-brand-50/50 dark:bg-brand-500/10' : 'hover:bg-slate-50/80 dark:hover:bg-white/5'}`}>
                <div className="flex items-start gap-4 flex-1 min-w-0">
                  <button onClick={() => toggleSelection(inc.id)} className="mt-1 flex-shrink-0 p-1 text-slate-400 hover:text-brand-500 transition-colors">
                    {selectedIds.has(inc.id) ? <CheckSquare className="w-5 h-5 text-brand-500" /> : <div className="w-5 h-5 border-2 border-slate-300 dark:border-slate-600 rounded" />}
                  </button>
                  <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-lg border flex-shrink-0 ${INCIDENT_STATUS_COLORS[inc.status]}`}>
                      {INCIDENT_STATUS_LABELS[inc.status]}
                    </span>
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded-md">
                      {IMPACT_LABELS[inc.impact]}
                    </span>
                    {inc.auto_generated && (
                      <span className="text-[11px] font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/20 px-2 py-0.5 rounded-md uppercase tracking-widest">Auto</span>
                    )}
                    {inc.visibility === 'private' && (
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest bg-slate-200/50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-2 py-0.5 rounded-md">Private</span>
                    )}
                  </div>
                  <p className="text-lg font-bold text-slate-900 dark:text-white truncate">{inc.title}</p>
                  <time className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1 block">{formatDate(inc.created_at)}</time>
                </div>
                </div>
                <div className="flex items-center gap-4 flex-shrink-0 mt-2 md:mt-0">
                  {inc.status !== 'resolved' && (
                    <select
                      className="text-sm font-bold border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 bg-white dark:bg-[#0f172a] text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/50 appearance-none shadow-sm cursor-pointer"
                      value={inc.status}
                      onChange={(e) => handleUpdateStatus(inc.id, e.target.value)}
                    >
                      <option value="investigating">Investigating</option>
                      <option value="identified">Identified</option>
                      <option value="monitoring">Monitoring</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  )}
                  <button
                    onClick={() => handleDeleteSingle(inc.id)}
                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                  <Link href={`/admin/incidents/${inc.id}`} className="px-4 py-2 font-bold text-sm bg-white dark:bg-white/10 border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/20 text-slate-800 dark:text-white rounded-xl shadow-sm transition-colors">
                    View Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Floating Batch Delete Bar */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-6 left-[calc(50%+136px)] -translate-x-1/2 bg-slate-900/90 dark:bg-white/10 backdrop-blur-xl border border-white/10 shadow-2xl rounded-2xl p-4 flex items-center gap-6 z-50 animate-in slide-in-from-bottom-8">
          <span className="text-white font-bold tracking-wide">
            {selectedIds.size} incident{selectedIds.size > 1 ? 's' : ''} selected
          </span>
          <button
            onClick={handleBatchDelete}
            disabled={deleting}
            className="px-5 py-2.5 bg-red-500 hover:bg-red-600 shadow-lg shadow-red-500/20 text-white font-bold rounded-xl flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" /> {deleting ? 'Deleting...' : 'Delete Selected'}
          </button>
        </div>
      )}
    </div>
  );
}
