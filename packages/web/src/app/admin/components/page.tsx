'use client';

import { useEffect, useState } from 'react';
import { adminApi, api } from '@/lib/api';
import type { Component } from '@/lib/api';
import { showConfirm, showAlert } from '@/lib/alerts';
import { STATUS_BADGE, STATUS_LABELS } from '@/lib/constants';
import { CheckCircle2, Activity, AlertTriangle, AlertOctagon, Wrench, Trash2, Plus, Server, Copy, Edit3 } from 'lucide-react';

type ComponentStatus = 'operational' | 'degraded_performance' | 'partial_outage' | 'major_outage' | 'maintenance';

const STATUS_OPTIONS: { value: ComponentStatus; label: string; icon: React.ReactNode; color: string }[] = [
  { value: 'operational', label: 'Operational', icon: <CheckCircle2 className="w-3.5 h-3.5" />, color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  { value: 'degraded_performance', label: 'Degraded', icon: <Activity className="w-3.5 h-3.5" />, color: 'text-amber-600 bg-amber-50 border-amber-200' },
  { value: 'partial_outage', label: 'Partial Outage', icon: <AlertTriangle className="w-3.5 h-3.5" />, color: 'text-orange-600 bg-orange-50 border-orange-200' },
  { value: 'major_outage', label: 'Major Outage', icon: <AlertOctagon className="w-3.5 h-3.5" />, color: 'text-red-600 bg-red-50 border-red-200' },
  { value: 'maintenance', label: 'Maintenance', icon: <Wrench className="w-3.5 h-3.5" />, color: 'text-blue-600 bg-blue-50 border-blue-200' },
];

function StatusSelector({ status, onChange }: { status: string; onChange: (s: ComponentStatus) => void }) {
  const [open, setOpen] = useState(false);
  const current = STATUS_OPTIONS.find(o => o.value === status) ?? STATUS_OPTIONS[0];
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors ${current.color}`}
      >
        {current.icon}
        {current.label}
        <svg className="w-3 h-3 ml-0.5 opacity-60" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" /></svg>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-1.5 w-48 bg-white border border-slate-200 rounded-xl shadow-xl z-20 overflow-hidden py-1">
            {STATUS_OPTIONS.map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => { onChange(opt.value); setOpen(false); }}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold transition-colors hover:bg-slate-50 ${status === opt.value ? 'bg-slate-50 opacity-100' : 'opacity-70'}`}
              >
                <span className={`flex items-center justify-center w-5 h-5 rounded-full border ${opt.color}`}>{opt.icon}</span>
                {opt.label}
                {status === opt.value && <CheckCircle2 className="w-3 h-3 ml-auto text-slate-400" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function AdminComponentsPage() {
  const [token, setToken] = useState('');
  const [components, setComponents] = useState<Component[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalMode, setModalMode] = useState<'none' | 'create' | 'edit'>('none');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', description: '', hardware_details: '' });
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => { setToken(localStorage.getItem('uptiq_token') || ''); }, []);

  useEffect(() => {
    if (!token) return;
    api.getComponents()
      .then(setComponents)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !form.name) return;
    setCreating(true);
    try {
      if (modalMode === 'create') {
        const comp = await adminApi(token).createComponent(form);
        setComponents((prev) => [...prev, comp]);
      } else if (modalMode === 'edit' && editingId) {
        const updated = await adminApi(token).updateComponent(editingId, form);
        setComponents((prev) => prev.map((c) => c.id === editingId ? updated : c));
      }
      setModalMode('none');
      setEditingId(null);
      setForm({ name: '', description: '', hardware_details: '' });
    } catch (err) { showAlert((err as Error).message, 'error'); }
    finally { setCreating(false); }
  }

  function openEditModal(comp: Component) {
    setForm({ 
      name: comp.name, 
      description: comp.description || '', 
      hardware_details: comp.hardware_details || '' 
    });
    setEditingId(comp.id);
    setModalMode('edit');
  }

  function handleCopy(id: string) {
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  async function handleStatusChange(id: string, status: string) {
    if (!token) return;
    try {
      const updated = await adminApi(token).updateComponent(id, { status } as Partial<Component>);
      setComponents((prev) => prev.map((c) => c.id === id ? updated : c));
    } catch (err) { showAlert((err as Error).message, 'error'); }
  }

  async function handleDelete(id: string) {
    if (!token) return;
    const confirmed = await showConfirm('Delete Component', 'Are you sure you want to delete this component?');
    if (!confirmed) return;
    await adminApi(token).deleteComponent(id);
    setComponents((prev) => prev.filter((c) => c.id !== id));
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-3">
            <Server className="w-8 h-8 text-brand-500" />
            Components
          </h1>
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mt-2">Manage your monitored services and their statuses</p>
        </div>
        <button onClick={() => { setForm({ name: '', description: '', hardware_details: '' }); setModalMode('create'); }} className="pr-5 pl-4 py-2.5 bg-brand-500 hover:bg-brand-600 shadow-lg shadow-brand-500/20 text-white font-bold rounded-xl flex items-center gap-2 transition-all hover:-translate-y-0.5">
          <Plus className="w-5 h-5" /> New Component
        </button>
      </div>

      {modalMode !== 'none' && (
        <div className="fixed inset-0 bg-slate-900/40 dark:bg-[#020617]/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#0f172a] border border-slate-200/50 dark:border-white/10 p-8 rounded-[2rem] shadow-2xl dark:shadow-none animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6">
              {modalMode === 'create' ? 'New Component' : 'Edit Component'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Name *</label>
                <input className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. API Gateway" required autoFocus />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Description</label>
                <input className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Optional description" />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Hardware Details</label>
                <textarea rows={3} className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 resize-none" value={form.hardware_details} onChange={(e) => setForm((f) => ({ ...f, hardware_details: e.target.value }))} placeholder={`e.g. EC2 t3.medium\nUS-East-1 Zone\n2GB RAM / 2vCPU`} />
              </div>
              <div className="flex justify-end gap-3 pt-6 border-t border-slate-100 dark:border-white/10 mt-6">
                <button type="button" className="px-5 py-2.5 rounded-xl font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors" onClick={() => { setModalMode('none'); setEditingId(null); }}>Cancel</button>
                <button type="submit" className="px-5 py-2.5 rounded-xl font-bold bg-brand-500 text-white shadow-lg hover:bg-brand-600 transition-colors" disabled={creating}>{creating ? 'Saving...' : (modalMode === 'create' ? 'Create' : 'Save Changes')}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="bg-white/60 dark:bg-[#1e293b]/60 backdrop-blur-2xl border border-slate-200/50 dark:border-white/5 rounded-3xl overflow-hidden shadow-lg shadow-slate-200/20 dark:shadow-none min-h-[400px]">
        {loading ? (
          <div className="p-16 text-center text-slate-400 dark:text-slate-500 text-sm font-bold animate-pulse">Loading components...</div>
        ) : components.length === 0 ? (
          <div className="p-16 text-center flex flex-col items-center">
            <Server className="w-16 h-16 text-slate-200 dark:text-slate-700 mb-6" />
            <p className="text-slate-600 dark:text-slate-400 font-bold text-lg">No components yet.</p>
            <button onClick={() => { setForm({ name: '', description: '', hardware_details: '' }); setModalMode('create'); }} className="mt-6 text-brand-600 dark:text-brand-400 font-bold hover:underline text-sm">Add your first component</button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100/60 dark:divide-white/5">
            {components.map((comp) => (
              <div key={comp.id} className="p-6 flex items-center gap-6 hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors group">
                {/* Status indicator dot */}
                <div className={`w-3 h-3 rounded-full flex-shrink-0 ${
                  comp.status === 'operational' ? 'bg-emerald-500' :
                  comp.status === 'degraded_performance' ? 'bg-amber-500 animate-pulse' :
                  comp.status === 'partial_outage' ? 'bg-orange-500 animate-pulse' :
                  comp.status === 'major_outage' ? 'bg-red-500 animate-pulse' :
                  'bg-blue-500'
                }`} />
                <div className="flex-1 min-w-0">
                  <p className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-3">
                     {comp.name}
                     <button onClick={() => handleCopy(comp.id)} className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[10px] font-mono font-bold tracking-widest text-slate-500 dark:text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-500/20 transition-all">
                        {copiedId === comp.id ? <CheckCircle2 className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                        {copiedId === comp.id ? 'COPIED' : 'ID'}
                     </button>
                  </p>
                  {comp.description && <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{comp.description}</p>}
                  {comp.hardware_details && (
                     <div className="mt-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg p-3 border border-slate-200/50 dark:border-white/5 inline-block">
                        <pre className="text-[11px] font-mono leading-relaxed text-slate-600 dark:text-slate-400 whitespace-pre-wrap">{comp.hardware_details}</pre>
                     </div>
                  )}
                </div>
                <div className="flex items-center gap-4">
                  <StatusSelector
                    status={comp.status}
                    onChange={(s) => handleStatusChange(comp.id, s)}
                  />
                  <button
                    onClick={() => openEditModal(comp)}
                    className="p-2.5 text-slate-400 hover:text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-500/10 rounded-xl transition-colors opacity-0 group-hover:opacity-100"
                    title="Edit component"
                  >
                    <Edit3 className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => handleDelete(comp.id)}
                    className="p-2.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-colors opacity-0 group-hover:opacity-100"
                    title="Delete component"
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
