'use client';

import { useEffect, useState } from 'react';
import { adminApi, api } from '@/lib/api';
import type { Component, Incident, Subscription } from '@/lib/api';
import { INCIDENT_STATUS_COLORS, INCIDENT_STATUS_LABELS, STATUS_BADGE, STATUS_LABELS, overallStatus } from '@/lib/constants';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  Users,
  Server,
  ArrowRight,
  Clock,
  ShieldCheck,
  Zap
} from 'lucide-react';

function StatCard({ 
  label, 
  value, 
  sub, 
  icon: Icon, 
  colorClass 
}: { 
  label: string; 
  value: string | number; 
  sub?: string;
  icon: any;
  colorClass: string;
}) {
  return (
    <div className="bg-white/60 dark:bg-[#1e293b]/60 backdrop-blur-2xl border border-slate-200/50 dark:border-white/5 p-6 rounded-3xl flex items-start justify-between group overflow-hidden relative shadow-lg shadow-slate-200/20 dark:shadow-none hover:-translate-y-1 transition-all duration-300">
      <div className={`absolute top-0 right-0 w-32 h-32 opacity-10 dark:opacity-[0.15] rounded-bl-[100px] transition-transform duration-500 group-hover:scale-110 ${colorClass}`} />
      <div className="relative z-10">
        <p className="text-sm font-bold text-slate-500 dark:text-slate-400 tracking-wider uppercase">{label}</p>
        <p className="text-3xl font-black text-slate-900 dark:text-white mt-2 tracking-tight">{value}</p>
        {sub && <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 mt-2 flex items-center gap-1.5"><Activity className="w-3 h-3" /> {sub}</p>}
      </div>
      <div className={`relative z-10 p-4 rounded-2xl ${colorClass} bg-opacity-10 dark:bg-opacity-20 shadow-inner group-hover:rotate-6 transition-transform duration-300`}>
        <Icon className={`w-7 h-7 ${colorClass.replace('bg-', 'text-')} dark:text-white`} />
      </div>
    </div>
  );
}

function formatDate(d: string) {
  return new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function AdminDashboard() {
  const [token, setToken] = useState('');
  const [components, setComponents] = useState<Component[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = localStorage.getItem('uptiq_token') || '';
    setToken(t);
  }, []);

  useEffect(() => {
    if (!token) return;
    const admin = adminApi(token);
    Promise.all([
      api.getComponents(),
      api.getIncidents(),
      admin.getSubscriptions(),
    ]).then(([c, i, s]) => {
      setComponents(c);
      setIncidents(i);
      setSubscriptions(s);
    }).catch(console.error).finally(() => setLoading(false));
  }, [token]);

  const openIncidents = incidents.filter((i) => i.status !== 'resolved');
  const degradedComponents = components.filter((c) => c.status !== 'operational');
  const confirmedSubs = subscriptions.filter((s) => s.confirmed);
  const overall = overallStatus(components.map((c) => c.status));

  if (loading) {
    return (
      <div className="p-10 max-w-7xl mx-auto">
        <div className="animate-pulse space-y-8">
          <div className="h-10 bg-slate-200/50 rounded-lg w-1/4" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => <div key={i} className="h-32 bg-white/40 rounded-3xl border border-slate-200/50" />)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-10 max-w-7xl mx-auto space-y-10">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Overview Dashboard</h1>
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mt-2 flex items-center gap-2">
            <Zap className="w-4 h-4 text-emerald-500" /> Real-time system pulse
          </p>
        </div>
        <div className={`px-4 py-2.5 rounded-xl text-sm font-bold shadow-lg flex items-center gap-2 border ${overall === 'operational' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'}`}>
          {overall === 'operational' ? <ShieldCheck className="w-5 h-5 animate-pulse" /> : <AlertTriangle className="w-5 h-5 animate-pulse" />}
          {STATUS_LABELS[overall]}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          label="Open Incidents" 
          value={openIncidents.length} 
          sub={`${incidents.length} total`} 
          icon={AlertTriangle}
          colorClass="bg-red-500 text-red-600"
        />
        <StatCard 
          label="Components" 
          value={components.length} 
          sub={`${degradedComponents.length} degraded`} 
          icon={Server}
          colorClass="bg-brand-500 text-brand-600"
        />
        <StatCard 
          label="Subscribers" 
          value={confirmedSubs.length} 
          sub={`${subscriptions.length} total`} 
          icon={Users}
          colorClass="bg-emerald-500 text-emerald-600"
        />
        <StatCard
          label="System Health"
          value={openIncidents.length === 0 ? 'Optimal' : `Degraded`}
          sub={openIncidents.length === 0 ? 'No active alerts' : `${openIncidents.length} issues active`}
          icon={ShieldCheck}
          colorClass={openIncidents.length === 0 ? 'bg-emerald-500 text-emerald-600' : 'bg-orange-500 text-orange-600'}
        />
      </div>

      {/* Main Panels */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        
        {/* Recent Incidents */}
        <section className="flex flex-col">
          <div className="flex items-center justify-between mb-4 px-2">
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <Clock className="w-5 h-5 text-slate-400 dark:text-slate-500" /> Recent Alerts
            </h2>
            <Link href="/admin/incidents" className="text-sm font-bold text-brand-500 dark:text-brand-400 hover:text-brand-600 dark:hover:text-brand-300 flex items-center gap-1 group">
              View all <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
          <div className="bg-white/60 dark:bg-[#1e293b]/60 backdrop-blur-2xl border border-slate-200/50 dark:border-white/5 rounded-3xl p-3 flex-1 flex flex-col shadow-lg shadow-slate-200/20 dark:shadow-none w-full">
            <div className="divide-y divide-slate-100/60 dark:divide-white/5 flex-1 flex flex-col">
              {incidents.slice(0, 5).length === 0 ? (
                <div className="flex-1 min-h-[250px] p-10 text-center flex flex-col items-center justify-center">
                  <ShieldCheck className="w-12 h-12 text-emerald-500/30 dark:text-emerald-500/20 mb-4" />
                  <p className="text-sm font-bold text-slate-500 dark:text-slate-400">No active alerts recorded.</p>
                </div>
              ) : (
                incidents.slice(0, 5).map((inc) => (
                  <Link key={inc.id} href={`/admin/incidents/${inc.id}`} className="block p-4 hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors rounded-2xl m-1 group">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0 pr-4">
                        <p className="text-[15px] font-bold text-slate-800 dark:text-slate-200 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors truncate">{inc.title}</p>
                        <time className="text-xs font-semibold text-slate-400 dark:text-slate-500 mt-1.5 flex items-center gap-1.5 whitespace-nowrap">
                          {formatDate(inc.created_at)}
                        </time>
                      </div>
                      <span className={`px-3 py-1 text-[11px] font-bold uppercase tracking-wider rounded-lg border flex-shrink-0 ${
                        inc.status === 'resolved' 
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' 
                          : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                      }`}>
                        {INCIDENT_STATUS_LABELS[inc.status]}
                      </span>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Components status */}
        <section className="flex flex-col">
          <div className="flex items-center justify-between mb-4 px-2">
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <Server className="w-5 h-5 text-slate-400 dark:text-slate-500" /> Services Status
            </h2>
            <Link href="/admin/components" className="text-sm font-bold text-brand-500 dark:text-brand-400 hover:text-brand-600 dark:hover:text-brand-300 flex items-center gap-1 group">
              Manage <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
          <div className="bg-white/60 dark:bg-[#1e293b]/60 backdrop-blur-2xl border border-slate-200/50 dark:border-white/5 rounded-3xl p-3 flex-1 flex flex-col shadow-lg shadow-slate-200/20 dark:shadow-none w-full">
            <div className="divide-y divide-slate-100/60 dark:divide-white/5 flex-1 flex flex-col">
              {components.length === 0 ? (
                <div className="flex-1 min-h-[250px] p-10 text-center flex flex-col items-center justify-center">
                  <Server className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-4" />
                  <p className="text-sm font-bold text-slate-500 dark:text-slate-400">No components provisioned yet.</p>
                </div>
              ) : (
                components.map((comp) => (
                  <div key={comp.id} className="flex items-center justify-between p-4 hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors rounded-2xl m-1">
                    <div className="flex items-center gap-3">
                      <div className={`w-2.5 h-2.5 rounded-full ${comp.status === 'operational' ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]' : 'bg-red-500 animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.5)]'}`} />
                      <p className="text-[15px] font-bold text-slate-800 dark:text-slate-200">{comp.name}</p>
                    </div>
                    <span className={`px-3 py-1 text-[11px] font-bold uppercase tracking-wider rounded-lg border flex-shrink-0 ${
                      comp.status === 'operational'
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                        : 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'
                    }`}>
                      {STATUS_LABELS[comp.status]}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}
