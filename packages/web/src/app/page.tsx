import { api } from '@/lib/api';
import { overallStatus, STATUS_LABELS, STATUS_BG, STATUS_BADGE, INCIDENT_STATUS_COLORS, INCIDENT_STATUS_LABELS } from '@/lib/constants';
import StatusPageClient from '@/components/StatusPageClient';
import SubscribeForm from '@/components/SubscribeForm';
import UptimeGraph from '@/components/UptimeGraph';
import HeaderControls from '@/components/HeaderControls';
import PublicMetrics from '@/components/PublicMetrics';
import { DashboardProvider, ServicesSection, IncidentsSection, BannerSection, MetricsSection } from '@/components/DashboardProvider';
import Link from 'next/link';
import {
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Wrench,
  Activity,
  Clock,
  ShieldCheck,
} from 'lucide-react';

export const revalidate = 0; // always fresh

async function getPageData() {
  try {
    const [statusData, allIncidents, publicMetrics] = await Promise.all([
      api.getStatus(),
      api.getIncidents(),
      api.getPublicMetrics()
    ]);
    return { 
      components: statusData.components, 
      active_incidents: statusData.active_incidents,
      all_incidents: allIncidents,
      public_metrics: publicMetrics
    };
  } catch {
    return { components: [], active_incidents: [], all_incidents: [], public_metrics: [] };
  }
}

function formatDate(d: string) {
  return new Date(d).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function StatusIcon({ status, className = "w-5 h-5" }: { status: string, className?: string }) {
  switch(status) {
    case 'operational': return <CheckCircle2 className={`${className} text-emerald-500`} />;
    case 'degraded_performance': return <Activity className={`${className} text-amber-500`} />;
    case 'partial_outage': return <AlertTriangle className={`${className} text-orange-500`} />;
    case 'major_outage': return <AlertOctagon className={`${className} text-red-500`} />;
    case 'maintenance': return <Wrench className={`${className} text-blue-500`} />;
    default: return <CheckCircle2 className={`${className} text-emerald-500`} />;
  }
}

export default async function StatusPage() {
  const { components, active_incidents, all_incidents, public_metrics } = await getPageData();
  const overall = overallStatus(components.map((c) => c.status));

  const bannerDot: Record<string, string> = {
    operational: 'bg-emerald-500',
    degraded_performance: 'bg-amber-500',
    partial_outage: 'bg-orange-500',
    major_outage: 'bg-red-500',
    maintenance: 'bg-blue-500',
  };

  const bannerText: Record<string, string> = {
    operational: 'All Systems Operational',
    degraded_performance: 'Degraded Performance',
    partial_outage: 'Partial System Outage',
    major_outage: 'Major System Outage',
    maintenance: 'Scheduled Maintenance',
  };

  const bannerSubtext: Record<string, string> = {
    operational: 'No incidents reported across all services.',
    degraded_performance: 'Some services are experiencing slowdowns.',
    partial_outage: 'Some services are unavailable.',
    major_outage: 'Critical systems are down. We\'re working on it.',
    maintenance: 'Maintenance is in progress. Expect brief disruptions.',
  };

  // filter out active incidents for the history timeline, keeping the last 5
  const pastIncidents = all_incidents
    .filter(inc => !active_incidents.find(a => a.id === inc.id))
    .slice(0, 5);

  return (
    <DashboardProvider>
      <div className="min-h-screen relative overflow-hidden flex flex-col bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
        {/* Abstract Glowing Background Orbs */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-brand-500/10 dark:bg-brand-500/5 rounded-full blur-[120px] -z-10 pointer-events-none" />
        <div className="absolute top-1/3 right-0 w-80 h-80 bg-emerald-500/5 dark:bg-emerald-400/5 rounded-full blur-[100px] -z-10 pointer-events-none" />

        {/* Modern Header */}
        <header className="sticky top-0 z-50 bg-white/60 dark:bg-slate-900/60 backdrop-blur-xl border-b border-white/20 dark:border-slate-800/60 shadow-sm transition-colors duration-300">
          <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3 group cursor-pointer">
              <img src="/logo.png" alt="Uptiq Logo" className="w-9 h-9 object-contain transform group-hover:scale-105 transition-all" />
              <span className="font-bold text-lg text-slate-800 dark:text-slate-100 tracking-tight">Uptiq Status</span>
            </div>
            
            <HeaderControls />
          </div>
        </header>

        <main className="flex-1 max-w-4xl mx-auto px-6 py-12 space-y-10 w-full animate-fade-in relative z-10">
        
        {/* Redesigned Modern Minimalist Status Banner */}
        <BannerSection>
          <div className="relative overflow-hidden rounded-[2rem] p-8 sm:p-10 mb-4 flex flex-col items-center text-center gap-6 
            bg-white/60 dark:bg-slate-900/60 backdrop-blur-3xl border border-white/80 dark:border-slate-800/80 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.1)] transition-all duration-500 group">
            
            {/* Ambient background glow */}
            <div className={`absolute -top-16 left-1/2 -translate-x-1/2 w-[200px] h-[200px] blur-[80px] opacity-20 pointer-events-none rounded-full ${bannerDot[overall]}`} />
            
            {/* Premium Dynamic Status Icon */}
            <div className="relative flex items-center justify-center group-hover:scale-105 transition-transform duration-700 ease-out z-10">
              <div className={`absolute w-24 h-24 rounded-full ${bannerDot[overall]} opacity-5 animate-ping`} style={{ animationDuration: '4s' }} />
              <div className={`absolute w-20 h-20 rounded-full ${bannerDot[overall]} opacity-10`} />
              
              {/* Floating Center Platform */}
              <div className="relative z-10 w-12 h-12 rounded-xl bg-white dark:bg-slate-950 shadow-xl border border-slate-100 dark:border-slate-800/80 flex items-center justify-center rotate-3 group-hover:rotate-0 transition-transform duration-500">
                <div className="-rotate-3 group-hover:rotate-0 transition-transform duration-500">
                  <StatusIcon status={overall} className="w-6 h-6" />
                </div>
              </div>
            </div>

            {/* Status Information */}
            <div className="space-y-4 relative z-10 -mt-1 w-full">
              <div className="inline-flex flex-col items-center gap-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-700/50 shadow-sm">
                  <span className="relative flex h-2 w-2">
                    <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${bannerDot[overall]} opacity-80 duration-1000`} />
                    <span className={`relative inline-flex rounded-full h-2 w-2 ${bannerDot[overall]}`} />
                  </span>
                  <span className="text-xs font-semibold tracking-wide text-slate-700 dark:text-slate-200 uppercase">
                    {overall === 'operational' ? 'System Normal' : overall.replace('_', ' ')}
                  </span>
                </div>
              </div>
              
              <div className="space-y-2">
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.1]">
                  {bannerText[overall]}
                </h1>
                <p className="text-base text-slate-500 dark:text-slate-400 font-medium max-w-xl mx-auto leading-relaxed">
                  {bannerSubtext[overall]}
                </p>
              </div>
            </div>

            {/* Timestamp */}
            <p className="relative z-10 text-[11px] text-slate-400 dark:text-slate-500 font-medium flex items-center justify-center gap-1.5 bg-slate-100/50 dark:bg-slate-800/50 px-3 py-2 rounded-full mt-1 border border-slate-200/30 dark:border-slate-700/30">
              <Clock className="w-3 h-3" />
              <span>Updated: {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
            </p>
          </div>
        </BannerSection>

        {/* Active Incidents */}
        {active_incidents.length > 0 && (
          <section className="animate-fade-in" style={{ animationDelay: '0.1s' }}>
            <h2 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" /> Active Incidents
            </h2>
            <div className="space-y-4">
              {active_incidents.map((inc) => (
                <Link key={inc.id} href={`/incidents/${inc.id}`} className="block group">
                  <div className="card p-5 border-l-4 border-l-red-500 hover:border-l-red-400 dark:bg-slate-900/40 dark:border-slate-800 transition-colors">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <span className={`badge ${INCIDENT_STATUS_COLORS[inc.status]} shadow-sm`}>
                            {INCIDENT_STATUS_LABELS[inc.status]}
                          </span>
                          {inc.component_names?.filter(Boolean).map((name) => (
                            <span key={name} className="badge bg-white/50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700">
                              {name}
                            </span>
                          ))}
                        </div>
                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 group-hover:text-brand-500 dark:group-hover:text-brand-400 transition-colors">
                          {inc.title}
                        </h3>
                      </div>
                      <time className="text-xs font-medium text-slate-400 dark:text-slate-500 bg-slate-100/50 dark:bg-slate-800/50 px-3 py-1.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap">
                        <Clock className="w-3.5 h-3.5" />
                        {formatDate(inc.created_at)}
                      </time>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Components UI (90-Day Uptime Graphs) */}
        <ServicesSection>
          <section className="animate-fade-in" style={{ animationDelay: '0.2s' }}>
            <div className="flex items-center justify-between mb-4">
               <h2 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-2">
                 <ShieldCheck className="w-4 h-4" /> System Services
               </h2>
               <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">Uptime over the past 90 days.</span>
            </div>
            <div className="card w-full overflow-hidden bg-white dark:bg-slate-900/40 dark:border-slate-800">
              {components.length === 0 ? (
                <div className="p-8 text-center flex flex-col items-center justify-center text-slate-400 dark:text-slate-600">
                  <Activity className="w-8 h-8 mb-3 opacity-20" />
                  <p className="text-sm font-medium">No components configured yet.</p>
                </div>
              ) : (
                <div className="flex flex-col">
                  {components.map((comp) => (
                    <UptimeGraph key={comp.id} component={comp} incidents={all_incidents} />
                  ))}
                </div>
              )}
            </div>
          </section>
        </ServicesSection>

        {/* Public System Metrics (Charts) */}
        {public_metrics && public_metrics.length > 0 && (
          <MetricsSection>
            <PublicMetrics charts={public_metrics} />
          </MetricsSection>
        )}

        {/* Incidents Timeline History */}
        {pastIncidents.length > 0 && (
          <IncidentsSection>
            <section className="animate-fade-in" style={{ animationDelay: '0.3s' }}>
              <h2 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-6 flex items-center gap-2">
                <Clock className="w-4 h-4" /> Incident History
              </h2>
              <div className="relative border-l-2 border-slate-200/60 dark:border-slate-800 ml-3 md:ml-4 space-y-8 pb-4">
                {pastIncidents.map((inc, i) => (
                  <div key={inc.id} className="relative pl-8 md:pl-10">
                    {/* Timeline Icon Node */}
                    <div className={`absolute -left-[14px] top-0 w-8 h-8 rounded-full border-4 border-slate-50 dark:border-slate-950 shadow-sm flex items-center justify-center ${
                      inc.status === 'resolved' ? 'bg-emerald-100 text-emerald-500 dark:bg-emerald-500/20' :
                      inc.status === 'monitoring' ? 'bg-blue-100 text-blue-500 dark:bg-blue-500/20' :
                      inc.status === 'identified' ? 'bg-amber-100 text-amber-500 dark:bg-amber-500/20' :
                      'bg-red-100 text-red-500 dark:bg-red-500/20'
                    }`}>
                      {inc.status === 'resolved' ? <CheckCircle2 className="w-4 h-4" /> :
                       inc.status === 'monitoring' ? <Activity className="w-4 h-4" /> :
                       inc.status === 'identified' ? <AlertTriangle className="w-4 h-4" /> :
                       <AlertOctagon className="w-4 h-4" />}
                    </div>
                    
                    <div className="group card p-4 hover:shadow-md transition-all duration-300 ml-2 dark:bg-slate-900/40 dark:border-slate-800">
                      <Link href={`/incidents/${inc.id}`} className="block">
                        <time className="text-xs font-semibold text-slate-400 dark:text-slate-500 mb-1.5 flex items-center gap-1.5">
                          <Clock className="w-3 h-3" />
                          {new Date(inc.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </time>
                        <h3 className="text-[15px] font-semibold text-slate-700 dark:text-slate-300 group-hover:text-brand-500 dark:group-hover:text-brand-400 transition-colors mb-3">
                          {inc.title}
                        </h3>
                        <div className="flex items-center gap-2">
                          <span className={`badge ${INCIDENT_STATUS_COLORS[inc.status]} shadow-sm`}>
                            {INCIDENT_STATUS_LABELS[inc.status]}
                          </span>
                        </div>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="pt-4 flex justify-center">
                <Link href="/incidents" className="btn-secondary dark:bg-slate-800/80 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700 rounded-full shadow-sm text-xs px-5 py-2">
                  View All History
                </Link>
              </div>
            </section>
          </IncidentsSection>
        )}

        {/* Subscribe Widget */}
        <section className="animate-fade-in" style={{ animationDelay: '0.4s' }}>
          <div className="card p-8 bg-gradient-to-br from-white to-slate-50 border-white">
            <div className="max-w-md mx-auto text-center">
              <h2 className="text-lg font-bold text-slate-800 mb-2">Stay Updated</h2>
              <p className="text-sm text-slate-500 mb-6 leading-relaxed">
                Get notified whenever Uptiq creates, updates, or resolves an incident.
              </p>
              <SubscribeForm />
            </div>
          </div>
        </section>

      </main>

      {/* Real-time client island */}
      <StatusPageClient />

      <footer className="border-t border-slate-200/60 dark:border-slate-800/60 mt-8 py-8 relative z-10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-md transition-colors duration-300">
        <div className="max-w-4xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs font-medium text-slate-400 dark:text-slate-500">
            &copy; {new Date().getFullYear()} Uptiq. All rights reserved.
          </p>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            Powered by <span className="text-slate-800 dark:text-slate-200 bg-slate-200/50 dark:bg-slate-800/50 px-2 py-0.5 rounded-md">Uptiq Engine</span>
          </div>
        </div>
      </footer>
    </div>
    </DashboardProvider>
  );
}
