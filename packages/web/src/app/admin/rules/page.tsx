'use client';

import { useEffect, useState } from 'react';
import { adminApi, api } from '@/lib/api';
import type { AlertRule, Component } from '@/lib/api';
import { Trash2, Edit2, Zap, Plus } from 'lucide-react';
import { showConfirm } from '@/lib/alerts';
import clsx from 'clsx';

export default function AdminRulesPage() {
  const [token, setToken] = useState('');
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);

  const defaultForm = {
    component_id: '',
    metric_type: 'cpu',
    operator: '>',
    threshold: '85',
    window_minutes: '5',
    severity: 'minor',
    visibility: 'private',
  };
  const [form, setForm] = useState(defaultForm);

  useEffect(() => { setToken(localStorage.getItem('uptiq_token') || ''); }, []);

  useEffect(() => {
    if (!token) return;
    const admin = adminApi(token);
    Promise.all([admin.getRules(), api.getComponents()])
      .then(([r, c]) => { setRules(r); setComponents(c); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [token]);

  function openCreate() {
    setEditingRuleId(null);
    setForm(defaultForm);
    setShowModal(true);
  }

  function openEdit(r: AlertRule) {
    setEditingRuleId(r.id);
    setForm({
      component_id: r.component_id || '',
      metric_type: r.metric_type,
      operator: r.operator,
      threshold: r.threshold.toString(),
      window_minutes: r.window_minutes.toString(),
      severity: r.severity,
      visibility: r.visibility || 'private',
    });
    setShowModal(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    
    const payload = {
      component_id: form.component_id || undefined,
      metric_type: form.metric_type,
      operator: form.operator,
      threshold: parseFloat(form.threshold),
      window_minutes: parseInt(form.window_minutes),
      severity: form.severity,
      visibility: form.visibility as 'public' | 'private',
    };

    if (editingRuleId) {
      const updated = await adminApi(token).updateRule(editingRuleId, payload);
      setRules((prev) => prev.map((r) => r.id === editingRuleId ? { ...updated, component_name: components.find(c => c.id === updated.component_id)?.name } : r));
    } else {
      const created = await adminApi(token).createRule(payload);
      setRules((prev) => [...prev, { ...created, component_name: components.find(c => c.id === created.component_id)?.name }]);
    }
    setShowModal(false);
  }

  async function handleToggle(id: string, enabled: boolean) {
    if (!token) return;
    const updated = await adminApi(token).updateRule(id, { enabled });
    setRules((prev) => prev.map((r) => r.id === id ? { ...r, enabled: updated.enabled } : r));
  }

  async function handleDelete(id: string) {
    if (!token) return;
    const confirmed = await showConfirm('Delete Rule', 'Are you sure you want to delete this rule?');
    if (!confirmed) return;
    await adminApi(token).deleteRule(id);
    setRules((prev) => prev.filter((r) => r.id !== id));
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-3">
            <Zap className="w-8 h-8 text-brand-500" />
            Alert Rules
          </h1>
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mt-2">Configure automated incident triggers and public metric charts</p>
        </div>
        <button onClick={openCreate} className="pr-5 pl-4 py-2.5 bg-brand-500 hover:bg-brand-600 shadow-lg shadow-brand-500/20 text-white font-bold rounded-xl flex items-center gap-2 transition-all hover:-translate-y-0.5">
          <Plus className="w-5 h-5" /> New Rule
        </button>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 dark:bg-[#020617]/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-white dark:bg-[#0f172a] border border-slate-200/50 dark:border-white/10 p-8 rounded-[2rem] shadow-2xl dark:shadow-none animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6">{editingRuleId ? 'Edit Alert Rule' : 'New Alert Rule'}</h2>
            <form onSubmit={handleSave} className="grid grid-cols-2 gap-5">
              <div className="col-span-2">
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Component</label>
                <select className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 appearance-none" value={form.component_id} onChange={(e) => setForm((f) => ({ ...f, component_id: e.target.value }))}>
                  <option value="">All components (Global)</option>
                  {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Metric Type</label>
                <select className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 appearance-none" value={form.metric_type} onChange={(e) => setForm((f) => ({ ...f, metric_type: e.target.value }))}>
                  <option value="cpu">CPU %</option>
                  <option value="memory">Memory Usage %</option>
                  <option value="disk">Disk Usage %</option>
                  <option value="error_rate">Error Rate %</option>
                  <option value="response_time">Response Time (ms)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Visibility</label>
                <select className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 appearance-none" value={form.visibility} onChange={(e) => setForm((f) => ({ ...f, visibility: e.target.value }))}>
                  <option value="private">Private (Alerts Only)</option>
                  <option value="public">Public (Shows chart on Status Page)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Threshold Operator & Value</label>
                <div className="flex gap-2">
                  <select className="w-24 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 appearance-none" value={form.operator} onChange={(e) => setForm((f) => ({ ...f, operator: e.target.value }))}>
                    <option value=">">&gt;</option>
                    <option value=">=">&gt;=</option>
                    <option value="<">&lt;</option>
                    <option value="<=">&lt;=</option>
                  </select>
                  <input className="flex-1 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50" type="number" step="0.01" required value={form.threshold} onChange={(e) => setForm((f) => ({ ...f, threshold: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Duration Window (mins)</label>
                <input className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50" type="number" min="1" required value={form.window_minutes} onChange={(e) => setForm((f) => ({ ...f, window_minutes: e.target.value }))} />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Incident Severity</label>
                <select className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 appearance-none" value={form.severity} onChange={(e) => setForm((f) => ({ ...f, severity: e.target.value }))}>
                  <option value="minor">Minor Incident</option>
                  <option value="major">Major Outage</option>
                  <option value="critical">Critical Failure</option>
                </select>
              </div>
              
              <div className="col-span-2 flex justify-end gap-3 pt-6 border-t border-slate-100 dark:border-white/10 mt-6">
                <button type="button" className="px-5 py-2.5 rounded-xl font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="px-5 py-2.5 rounded-xl font-bold bg-brand-500 text-white shadow-lg hover:bg-brand-600 transition-colors">{editingRuleId ? 'Save Changes' : 'Create Rule'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="bg-white/60 dark:bg-[#1e293b]/60 backdrop-blur-2xl border border-slate-200/50 dark:border-white/5 rounded-3xl overflow-hidden shadow-lg shadow-slate-200/20 dark:shadow-none min-h-[400px]">
        {loading ? (
          <div className="p-16 text-center text-slate-400 dark:text-slate-500 text-sm font-bold animate-pulse">Loading rules...</div>
        ) : (
          <div className="divide-y divide-slate-100/60 dark:divide-white/5">
            {rules.map((rule) => (
              <div key={rule.id} className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors group">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2 flex-wrap">
                    <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-lg border ${rule.severity === 'critical' ? 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20' : rule.severity === 'major' ? 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20' : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'}`}>
                      {rule.severity}
                    </span>
                    {rule.visibility === 'public' && (
                      <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-lg border bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">Public Chart</span>
                    )}
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white truncate">
                      {rule.component_name || 'Global'}
                    </h3>
                  </div>
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-400 flex items-center gap-2 flex-wrap">
                    <span className="text-brand-700 dark:text-brand-300 bg-brand-500/10 dark:bg-brand-500/20 px-2 py-1 rounded-md text-xs font-mono font-bold">{rule.metric_type} {rule.operator} {rule.threshold}</span>
                    <span className="text-slate-500 dark:text-slate-500 text-xs font-semibold">for {rule.window_minutes} mins</span>
                  </p>
                </div>

                <div className="flex items-center gap-6 md:gap-8">
                  <button
                    onClick={() => handleToggle(rule.id, !rule.enabled)}
                    className={clsx(
                      "relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                      rule.enabled ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-700"
                    )}
                  >
                    <span className={clsx("pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out", rule.enabled ? "translate-x-5" : "translate-x-0")} />
                  </button>

                  <div className="flex items-center gap-2 md:opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEdit(rule)} className="p-2.5 text-slate-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-500/10 rounded-xl transition-colors" title="Edit Rule">
                      <Edit2 className="w-5 h-5" />
                    </button>
                    <button onClick={() => handleDelete(rule.id)} className="p-2.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-colors" title="Delete Rule">
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {rules.length === 0 && (
              <div className="p-16 text-center flex flex-col items-center">
                <Zap className="w-16 h-16 text-slate-200 dark:text-slate-700 mb-6" />
                <p className="text-slate-600 dark:text-slate-400 font-bold text-lg">No alert rules configured</p>
                <p className="text-slate-500 dark:text-slate-500 text-sm mt-2 max-w-sm">Set up custom triggers to monitor performance degradation and actively evaluate metrics.</p>
                <button onClick={openCreate} className="mt-6 text-brand-600 dark:text-brand-400 font-bold hover:underline text-sm">Create your first rule</button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
