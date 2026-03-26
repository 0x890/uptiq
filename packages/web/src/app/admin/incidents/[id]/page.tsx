'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { adminApi, api } from '@/lib/api';
import type { Incident } from '@/lib/api';
import { INCIDENT_STATUS_COLORS, INCIDENT_STATUS_LABELS, IMPACT_LABELS, STATUS_BADGE, STATUS_LABELS } from '@/lib/constants';
import type { ComponentStatus } from '@/lib/api';
import { showConfirm, showAlert } from '@/lib/alerts';
import Link from 'next/link';
import { Search, Eye, CheckCircle2, AlertTriangle, Clock, ArrowRight, Zap, Edit, Trash2, X } from 'lucide-react';

function formatDate(d: string) {
  return new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function StatusIcon({ status, className = "w-4 h-4" }: { status: string, className?: string }) {
  switch (status) {
    case 'investigating': return <Search className={`${className} text-red-500`} />;
    case 'identified': return <AlertTriangle className={`${className} text-amber-500`} />;
    case 'monitoring': return <Eye className={`${className} text-blue-500`} />;
    case 'resolved': return <CheckCircle2 className={`${className} text-emerald-500`} />;
    default: return <Clock className={`${className} text-slate-400`} />;
  }
}

export default function AdminIncidentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [token, setToken] = useState('');
  const [incident, setIncident] = useState<Incident | null>(null);
  const [loading, setLoading] = useState(true);
  const [updateBody, setUpdateBody] = useState('');
  const [updateStatus, setUpdateStatus] = useState('');
  const [posting, setPosting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<{ title: string; impact: string; visibility: 'public' | 'private' }>({ title: '', impact: 'minor', visibility: 'public' });

  useEffect(() => {
    const t = localStorage.getItem('uptiq_token') || '';
    setToken(t);
  }, []);

  useEffect(() => {
    if (!id) return;
    api.getIncident(id)
      .then((inc) => {
        setIncident(inc);
        setEditForm({ title: inc.title, impact: inc.impact || 'minor', visibility: inc.visibility || 'public' });
      })
      .catch(() => router.push('/admin/incidents'))
      .finally(() => setLoading(false));
  }, [id, router]);

  async function handleUpdateStatus(status: string) {
    if (!token || !incident) return;
    const updated = await adminApi(token).updateIncident(incident.id, { status });
    setIncident(updated);
  }

  async function handleAddUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !incident || !updateBody) return;
    setPosting(true);
    try {
      const upd = await adminApi(token).addIncidentUpdate(incident.id, {
        body: updateBody,
        status: updateStatus || incident.status,
      });
      setIncident((prev) => prev ? { ...prev, updates: [...(prev.updates || []), upd] } : prev);
      setUpdateBody('');
      setUpdateStatus('');
    } finally {
      setPosting(false);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !incident) return;
    try {
      const updated = await adminApi(token).updateIncident(incident.id, editForm);
      setIncident((prev) => prev ? { ...prev, title: updated.title, impact: updated.impact, visibility: updated.visibility } : prev);
      setIsEditing(false);
    } catch (err) {
      showAlert((err as Error).message);
    }
  }

  async function handleDelete() {
    if (!token || !incident) return;
    const confirmed = await showConfirm('Delete Incident', 'Are you sure you want to permanently delete this incident along with its timelines?');
    if (!confirmed) return;
    try {
      await adminApi(token).deleteIncident(incident.id);
      router.push('/admin/incidents');
    } catch (err) {
      showAlert((err as Error).message);
    }
  }

  if (loading) return (
    <div className="p-8 max-w-7xl mx-auto flex items-center gap-2 text-slate-400 animate-pulse">
      <Clock className="w-4 h-4 animate-spin" /> Loading Incident Details...
    </div>
  );
  if (!incident) return null;

  return (
    <div className="p-6 sm:p-10 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 text-sm font-bold text-slate-500 dark:text-slate-400">
        <Link href="/admin/incidents" className="hover:text-brand-500 dark:hover:text-brand-400 transition-colors flex items-center gap-1.5 bg-slate-100 dark:bg-white/5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 w-fit">
          <AlertTriangle className="w-4 h-4" /> All Incidents
        </Link>
        <ArrowRight className="w-4 h-4 hidden sm:block opacity-50" />
        <span className="text-slate-900 dark:text-white truncate max-w-[300px]">{incident.title}</span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Main content */}
        <div className="xl:col-span-2 space-y-8">
          {/* Header */}
          <div className="bg-white/60 dark:bg-[#1e293b]/60 backdrop-blur-2xl border border-slate-200/50 dark:border-white/5 p-8 sm:p-10 rounded-[2rem] shadow-xl shadow-slate-200/20 dark:shadow-none relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500/10 dark:bg-brand-500/5 rounded-full blur-[100px] -z-10 pointer-events-none" />
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-xl border flex-shrink-0 shadow-sm ${INCIDENT_STATUS_COLORS[incident.status]}`}>
                  {INCIDENT_STATUS_LABELS[incident.status]}
                </span>
                <span className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-xl bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 border border-slate-200/50 dark:border-white/10 shadow-sm">
                  Impact: {IMPACT_LABELS[incident.impact]}
                </span>
                {incident.auto_generated && (
                  <span className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-xl bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-500/20 shadow-sm flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5" /> Auto
                  </span>
                )}
                <span className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-xl shadow-sm border ${incident.visibility === 'private' ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 border-slate-200/50 dark:border-white/10'}`}>
                  {incident.visibility}
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">{incident.title}</h1>
              <time className="text-sm font-bold text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <Clock className="w-4 h-4 text-brand-500" />
                {formatDate(incident.created_at)}
              </time>
            </div>
          </div>

          {/* Timeline */}
          <div className="bg-white/60 dark:bg-[#1e293b]/60 backdrop-blur-2xl border border-slate-200/50 dark:border-white/5 p-8 sm:p-10 rounded-[2rem] shadow-xl shadow-slate-200/20 dark:shadow-none">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-8 flex items-center gap-2">
              <Clock className="w-6 h-6 text-brand-500" /> Resolution Timeline
            </h2>
            <div className="relative border-l-2 border-slate-200 dark:border-white/10 ml-4 space-y-10 pb-4">
              {incident.updates?.map((upd, i) => (
                <div key={upd.id} className="relative pl-10 group">
                  <div className={`absolute -left-[17px] top-0 w-8 h-8 rounded-full border-[3px] border-white dark:border-[#1e293b] shadow-md flex items-center justify-center ${
                    upd.status === 'resolved' ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' :
                    upd.status === 'monitoring' ? 'bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400' :
                    upd.status === 'identified' ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400' :
                    'bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400'
                  }`}>
                    <StatusIcon status={upd.status} className="w-4 h-4" />
                  </div>
                  
                  <div className="bg-white/80 dark:bg-[#0f172a]/80 backdrop-blur-md border border-slate-200/80 dark:border-white/10 p-6 rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest bg-slate-100 dark:bg-white/10 border border-slate-200 dark:border-white/10 px-2.5 py-1 rounded-lg">
                        {INCIDENT_STATUS_LABELS[upd.status]}
                      </span>
                      <time className="text-xs font-bold text-slate-400 dark:text-slate-500 flex items-center gap-1.5 sm:ml-auto">
                        <Clock className="w-4 h-4" />
                        {formatDate(upd.created_at)}
                      </time>
                    </div>
                    <p className="text-[15px] font-medium text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{upd.body}</p>
                  </div>
                </div>
              ))}
              {!incident.updates?.length && (
                 <div className="pl-10 text-sm font-bold text-slate-400 dark:text-slate-500 italic">No updates have been posted yet.</div>
              )}
            </div>

            {/* Add update form */}
            {incident.status !== 'resolved' && (
              <form onSubmit={handleAddUpdate} className="mt-10 pt-8 border-t border-slate-200/50 dark:border-white/10 space-y-6">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 tracking-widest uppercase flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" /> Add New Update
                </h3>
                <div className="space-y-4">
                  <select
                    className="w-full md:w-1/2 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 appearance-none shadow-inner"
                    value={updateStatus}
                    onChange={(e) => setUpdateStatus(e.target.value)}
                  >
                    <option value="">Keep current status ({INCIDENT_STATUS_LABELS[incident.status]})</option>
                    <option value="investigating">Investigating</option>
                    <option value="identified">Identified</option>
                    <option value="monitoring">Monitoring</option>
                    <option value="resolved">Resolved</option>
                  </select>
                  <textarea
                    className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-4 text-[15px] font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 min-h-[140px] resize-y shadow-inner leading-relaxed"
                    value={updateBody}
                    onChange={(e) => setUpdateBody(e.target.value)}
                    placeholder="Describe the latest actions taken, impact updates, or estimated recovery time..."
                    required
                  />
                </div>
                <button type="submit" className="w-full sm:w-auto px-8 py-3.5 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-xl shadow-xl shadow-brand-500/20 transition-all hover:-translate-y-0.5" disabled={posting}>
                  {posting ? 'Publishing...' : 'Publish Update'}
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="space-y-6">
          {/* Actions panel */}
          <div className="bg-white/60 dark:bg-[#1e293b]/60 backdrop-blur-2xl border border-slate-200/50 dark:border-white/5 p-6 rounded-[2rem] shadow-xl shadow-slate-200/20 dark:shadow-none">
             <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 tracking-widest uppercase mb-4 flex items-center gap-2">
                 <div className="w-1.5 h-5 bg-slate-500 rounded-full" /> Manage Incident
             </h3>
             <div className="space-y-3">
               <button onClick={() => setIsEditing(true)} className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 font-bold rounded-xl transition-colors">
                 <Edit className="w-4 h-4" /> Edit Details
               </button>
               <button onClick={handleDelete} className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-red-50 hover:bg-red-100 dark:bg-red-500/10 dark:hover:bg-red-500/20 text-red-600 dark:text-red-400 font-bold rounded-xl transition-colors">
                 <Trash2 className="w-4 h-4" /> Delete Incident
               </button>
             </div>
          </div>
          {/* Health Check Context */}
          {incident.rule_type?.startsWith('health_check_') && (
            <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 p-6 rounded-[2rem] shadow-xl shadow-red-500/5 dark:shadow-none">
              <h3 className="text-sm font-bold text-red-700 dark:text-red-400 tracking-widest uppercase mb-3 flex items-center gap-2">
                 <AlertTriangle className="w-5 h-5" /> Health Check Failure
              </h3>
              <p className="text-sm font-medium text-red-600 dark:text-red-300 leading-relaxed">
                This incident was automatically generated because an active downtime probe failed to reach the target URL. The system will continue to probe and will automatically resolve this incident when the endpoint becomes reachable again.
              </p>
            </div>
          )}

          {/* Status control */}
          {incident.status !== 'resolved' && (
            <div className="bg-white/60 dark:bg-[#1e293b]/60 backdrop-blur-2xl border border-slate-200/50 dark:border-white/5 p-6 rounded-[2rem] shadow-xl shadow-slate-200/20 dark:shadow-none">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 tracking-widest uppercase mb-4 flex items-center gap-2">
                <div className="w-1.5 h-5 bg-brand-500 rounded-full" /> Overall Status
              </h3>
              <div className="space-y-2.5">
                {(['investigating', 'identified', 'monitoring', 'resolved'] as const).map((s) => (
                  <button
                    key={s}
                    className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-bold transition-all ${
                      incident.status === s
                        ? `bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-md ring-2 ring-slate-900/20 dark:ring-white/20`
                        : 'text-slate-600 dark:text-slate-400 bg-white/50 dark:bg-white/5 border border-slate-200/50 dark:border-white/10 hover:bg-white dark:hover:bg-white/10 hover:border-slate-300 dark:hover:border-white/20'
                    }`}
                    onClick={() => handleUpdateStatus(s)}
                  >
                    <div className={`p-1.5 rounded-lg ${incident.status === s ? 'bg-white/20 dark:bg-slate-900/20 shadow-inner' : 'bg-slate-100 dark:bg-[#0f172a]'}`}>
                      <StatusIcon status={s} className="w-4 h-4" />
                    </div>
                    {INCIDENT_STATUS_LABELS[s]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Affected components */}
          {incident.components && incident.components.length > 0 && (
            <div className="bg-white/60 dark:bg-[#1e293b]/60 backdrop-blur-2xl border border-slate-200/50 dark:border-white/5 p-6 rounded-[2rem] shadow-xl shadow-slate-200/20 dark:shadow-none">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 tracking-widest uppercase mb-4 flex items-center gap-2">
                 <div className="w-1.5 h-5 bg-brand-500 rounded-full" /> Components
              </h3>
              <div className="space-y-3">
                {incident.components.map((comp) => (
                  <div key={comp.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white/50 dark:bg-white/5 rounded-xl border border-slate-200/50 dark:border-white/10">
                    <span className="text-[15px] font-bold text-slate-800 dark:text-slate-200 break-words">{comp.name}</span>
                    <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-lg border flex-shrink-0 shadow-sm ${STATUS_BADGE[comp.status as ComponentStatus]}`}>
                      {STATUS_LABELS[comp.status as ComponentStatus]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Edit Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 max-w-lg w-full shadow-2xl border border-slate-200 dark:border-white/10 relative mt-[5vh]">
            <button onClick={() => setIsEditing(false)} className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
               <X className="w-6 h-6" />
            </button>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">Edit Incident</h2>
            <form onSubmit={handleSaveEdit} className="space-y-6">
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Title</label>
                <input value={editForm.title} onChange={e => setEditForm(f => ({...f, title: e.target.value}))} className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 shadow-inner" required />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Impact Level</label>
                <select value={editForm.impact} onChange={e => setEditForm(f => ({...f, impact: e.target.value}))} className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 shadow-inner appearance-none cursor-pointer">
                  <option value="none">None</option>
                  <option value="minor">Minor</option>
                  <option value="major">Major</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Visibility</label>
                <select value={editForm.visibility} onChange={e => setEditForm(f => ({...f, visibility: e.target.value as 'public' | 'private'}))} className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 shadow-inner appearance-none cursor-pointer">
                  <option value="public">Public (Show on Status Page)</option>
                  <option value="private">Private (Webhooks & Admin Only)</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-6 border-t border-slate-200/50 dark:border-white/10 mt-6">
                <button type="button" onClick={() => setIsEditing(false)} className="px-5 py-2.5 rounded-xl font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors">Cancel</button>
                <button type="submit" className="px-6 py-2.5 rounded-xl font-bold text-white bg-brand-500 hover:bg-brand-600 shadow-lg shadow-brand-500/20 transition-all hover:-translate-y-0.5">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
