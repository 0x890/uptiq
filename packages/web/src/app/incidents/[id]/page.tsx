import { api } from '@/lib/api';
import { INCIDENT_STATUS_COLORS, INCIDENT_STATUS_LABELS, IMPACT_LABELS, STATUS_BADGE, STATUS_LABELS } from '@/lib/constants';
import type { ComponentStatus } from '@/lib/api';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Search, Eye, CheckCircle2, AlertTriangle, Clock, ArrowRight, Activity, Zap } from 'lucide-react';

export const revalidate = 0;

function formatDate(d: string) {
  return new Date(d).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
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

export default async function IncidentDetailPage({ params }: { params: { id: string } }) {
  let incident;
  try {
    incident = await api.getIncident(params.id);
  } catch {
    notFound();
  }

  return (
    <div className="min-h-screen bg-slate-50 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-brand-500/10 rounded-full blur-[120px] -z-10 pointer-events-none" />
      <div className="absolute top-1/2 left-0 w-80 h-80 bg-emerald-500/5 rounded-full blur-[100px] -z-10 pointer-events-none" />

      <header className="sticky top-0 z-50 bg-white/60 backdrop-blur-xl border-b border-white/20 shadow-sm">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-3 group cursor-pointer">
              <img src="/logo.png" alt="Uptiq Logo" className="w-9 h-9 object-contain transform group-hover:scale-105 transition-all" />
              <span className="font-bold text-lg text-slate-800 tracking-tight">Uptiq Status</span>
            </Link>
          </div>
          <div className="flex flex-col items-end">
             <Link href="/incidents" className="text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors flex items-center gap-1 group">
              Incidents
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-6 py-12 space-y-10 relative z-10 animate-fade-in">
        {/* Incident header */}
        <div className="card p-8 bg-gradient-to-r from-white to-slate-50/50 border-white relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-slate-100 rounded-full blur-[120px] -z-10" />
          <div className="flex items-start justify-between gap-4 mb-6">
            <div className="w-full">
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <span className={`badge ${INCIDENT_STATUS_COLORS[incident.status]} px-3 py-1 shadow-sm text-xs`}>
                  {INCIDENT_STATUS_LABELS[incident.status]}
                </span>
                <span className="badge bg-white text-slate-600 border border-slate-200/60 shadow-sm text-xs">
                  Impact: {IMPACT_LABELS[incident.impact]}
                </span>
                {incident.auto_generated && (
                  <span className="badge bg-purple-50 text-purple-700 border border-purple-200 shadow-sm text-xs flex items-center gap-1">
                    <Zap className="w-3 h-3" /> Auto-detected
                  </span>
                )}
              </div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight leading-tight">{incident.title}</h1>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 text-sm font-medium text-slate-500 pt-2 border-t border-slate-100">
            <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" /> Created {formatDate(incident.created_at)}</span>
            {incident.resolved_at && (
              <span className="text-emerald-600 flex items-center gap-1.5 relative before:content-[''] before:hidden sm:before:block before:w-1.5 before:h-1.5 before:bg-slate-300 before:rounded-full before:-left-3 before:absolute ml-0 sm:ml-4">
                <CheckCircle2 className="w-4 h-4" /> Resolved {formatDate(incident.resolved_at)}
              </span>
            )}
          </div>
        </div>

        {/* Affected components */}
        {incident.components && incident.components.length > 0 && (
          <section className="animate-fade-in" style={{ animationDelay: '0.1s' }}>
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
               <Activity className="w-4 h-4" /> Affected Components
            </h2>
            <div className="card divide-y divide-slate-100/60">
              {incident.components.map((comp) => (
                <div key={comp.id} className="flex flex-col sm:flex-row sm:items-center justify-between px-6 py-4 gap-3 bg-white hover:bg-slate-50/50 transition-colors">
                  <span className="text-[15px] font-semibold text-slate-800">{comp.name}</span>
                  <span className={`badge shadow-sm shrink-0 ${STATUS_BADGE[comp.status as ComponentStatus]}`}>
                    {STATUS_LABELS[comp.status as ComponentStatus]}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Timeline */}
        <section className="animate-fade-in" style={{ animationDelay: '0.2s' }}>
          <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
            <Clock className="w-4 h-4" /> Full Timeline
          </h2>
          <div className="relative border-l-2 border-slate-200/60 ml-4 space-y-8 pb-4">
            {incident.updates?.map((upd, i) => (
              <div key={upd.id} className="relative pl-10 group">
                <div className={`absolute -left-[17px] top-0 w-8 h-8 rounded-full border-4 border-slate-50 shadow-sm flex items-center justify-center ${
                  upd.status === 'resolved' ? 'bg-emerald-100' :
                  upd.status === 'monitoring' ? 'bg-blue-100' :
                  upd.status === 'identified' ? 'bg-amber-100' :
                  'bg-red-100'
                }`}>
                  <StatusIcon status={upd.status} />
                </div>
                
                <div className="card p-6 bg-white hover:shadow-md transition-all duration-300">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200/60">
                      {INCIDENT_STATUS_LABELS[upd.status]}
                    </span>
                    <time className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {formatDate(upd.created_at)}
                    </time>
                  </div>
                  <p className="text-[15px] text-slate-700 leading-relaxed whitespace-pre-wrap">{upd.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <footer className="border-t border-slate-200/60 mt-12 py-8 relative z-10 bg-white/40 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs font-medium text-slate-400">
            &copy; {new Date().getFullYear()} Uptiq. All rights reserved.
          </p>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            Powered by <span className="text-slate-800 bg-slate-200/50 px-2 py-0.5 rounded-md">Uptiq Engine</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
