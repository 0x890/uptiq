'use client';

import { useEffect, useState } from 'react';
import { adminApi } from '@/lib/api';
import type { Webhook } from '@/lib/api';
import { BellRing, Plus, Trash2, Code, Zap } from 'lucide-react';
import { showConfirm, showAlert } from '@/lib/alerts';
import clsx from 'clsx';

export default function AdminWebhooksPage() {
  const [token, setToken] = useState('');
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<Partial<Webhook>>({ name: '', url: '', enabled: true });

  useEffect(() => { setToken(localStorage.getItem('uptiq_token') || ''); }, []);

  useEffect(() => {
    if (!token) return;
    adminApi(token).getWebhooks()
      .then(setWebhooks)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [token]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !form.name || !form.url) return;
    setCreating(true);
    try {
      const hook = await adminApi(token).createWebhook(form);
      setWebhooks((prev) => [hook, ...prev]);
      setShowCreate(false);
      setForm({ name: '', url: '', enabled: true });
    } catch (err) { showAlert((err as Error).message, 'error'); }
    finally { setCreating(false); }
  }

  async function handleToggle(id: string, enabled: boolean) {
    if (!token) return;
    try {
      const updated = await adminApi(token).updateWebhook(id, { enabled });
      setWebhooks((prev) => prev.map((w) => w.id === id ? updated : w));
    } catch (err) { showAlert((err as Error).message, 'error'); }
  }

  async function handleDelete(id: string) {
    if (!token) return;
    const confirmed = await showConfirm('Delete Webhook', 'Are you sure you want to remove this endpoint?');
    if (!confirmed) return;
    await adminApi(token).deleteWebhook(id);
    setWebhooks((prev) => prev.filter((w) => w.id !== id));
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-3">
            <BellRing className="w-8 h-8 text-brand-500" />
            Alerts & Webhooks
          </h1>
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mt-2">Manage programmatic notification endpoints</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="pr-5 pl-4 py-2.5 bg-brand-500 hover:bg-brand-600 shadow-lg shadow-brand-500/20 text-white font-bold rounded-xl flex items-center gap-2 transition-all hover:-translate-y-0.5">
          <Plus className="w-5 h-5" /> New Endpoint
        </button>
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-slate-900/40 dark:bg-[#020617]/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#0f172a] border border-slate-200/50 dark:border-white/10 p-8 rounded-[2rem] shadow-2xl dark:shadow-none animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6">Add New Endpoint</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Identifier *</label>
                <input 
                  className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50" 
                  value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Slack Incident Channel" required autoFocus />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Payload URL *</label>
                <input 
                  type="url"
                  className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50" 
                  value={form.url} onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))} placeholder="https://hooks.slack.com/services/..." required />
              </div>
              <div className="flex items-center gap-3 pt-4">
                <input type="checkbox" id="enabledHook" className="w-5 h-5 rounded text-brand-500 focus:ring-brand-500/50 border-slate-300 dark:border-white/20 bg-slate-50 dark:bg-white/5" checked={form.enabled} onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))} />
                <label htmlFor="enabledHook" className="text-sm font-bold text-slate-700 dark:text-slate-300">Enable endpoint immediately</label>
              </div>
              <div className="flex justify-end gap-3 pt-6 border-t border-slate-100 dark:border-white/10 mt-6">
                <button type="button" className="px-5 py-2.5 rounded-xl font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="px-5 py-2.5 rounded-xl font-bold bg-brand-500 text-white shadow-lg hover:bg-brand-600 transition-colors" disabled={creating}>{creating ? 'Saving...' : 'Add Endpoint'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-slate-900 dark:bg-[#0f172a] rounded-3xl p-6 text-white shadow-xl flex items-start gap-4 col-span-1 md:col-span-3">
          <div className="p-3 bg-brand-500/20 text-brand-400 rounded-2xl">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-lg mb-1">JSON Payloads</h3>
            <p className="text-slate-400 text-sm font-medium leading-relaxed max-w-4xl">
              Webhooks trigger simultaneously when an incident is opened or resolved, either by proactive health checks or standard metric monitoring. The payload consists of <code className="bg-slate-800 text-brand-300 px-1.5 py-0.5 rounded-md text-xs">event</code>, <code className="bg-slate-800 text-brand-300 px-1.5 py-0.5 rounded-md text-xs">incident.title</code>, and <code className="bg-slate-800 text-brand-300 px-1.5 py-0.5 rounded-md text-xs">incident.impact</code> properties.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white/60 dark:bg-[#1e293b]/60 backdrop-blur-2xl border border-slate-200/50 dark:border-white/5 rounded-3xl overflow-hidden shadow-lg shadow-slate-200/20 dark:shadow-none min-h-[300px]">
        {loading ? (
          <div className="p-16 text-center text-slate-400 dark:text-slate-500 text-sm font-bold animate-pulse">Loading endpoints...</div>
        ) : webhooks.length === 0 ? (
          <div className="p-16 text-center flex flex-col items-center">
            <Code className="w-16 h-16 text-slate-200 dark:text-slate-700 mb-6" />
            <p className="text-slate-600 dark:text-slate-400 font-bold text-lg">No endpoints configured</p>
            <p className="text-slate-500 dark:text-slate-500 text-sm mt-2">Add webhooks to instantly notify external services like Slack, Discord, or generic APIs.</p>
            <button onClick={() => setShowCreate(true)} className="mt-6 text-brand-600 dark:text-brand-400 font-bold hover:underline text-sm">Add your first webhook</button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100/60 dark:divide-white/5">
            {webhooks.map((hook) => (
              <div key={hook.id} className="p-6 flex flex-col md:flex-row md:items-center gap-6 hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors group">
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-inner ${hook.enabled ? 'bg-indigo-500/10 text-indigo-500' : 'bg-slate-100 text-slate-400 dark:bg-white/5 dark:text-slate-600'}`}>
                    <BellRing className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white truncate">{hook.name}</h3>
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400 truncate mt-1 max-w-[300px] xl:max-w-[500px] overflow-hidden whitespace-nowrap text-ellipsis">{hook.url}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-6">
                  <button
                    onClick={() => handleToggle(hook.id, !hook.enabled)}
                    className={clsx(
                      "relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                      hook.enabled ? "bg-indigo-500" : "bg-slate-300 dark:bg-slate-700"
                    )}
                  >
                    <span className={clsx("pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out", hook.enabled ? "translate-x-5" : "translate-x-0")} />
                  </button>

                  <button
                    onClick={() => handleDelete(hook.id)}
                    className="p-2.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-colors md:opacity-0 group-hover:opacity-100"
                    title="Delete webhook"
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
