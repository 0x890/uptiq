import { api } from '@/lib/api';
import type { Incident } from '@/lib/api';
import { INCIDENT_STATUS_COLORS, INCIDENT_STATUS_LABELS, IMPACT_LABELS } from '@/lib/constants';
import Link from 'next/link';

export const revalidate = 0;

function formatDate(d: string) {
  return new Date(d).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export default async function IncidentsPage() {
  let incidents: Incident[] = [];
  try {
    incidents = await api.getIncidents();
  } catch {}

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2 group">
            <img src="/logo.png" alt="Uptiq Logo" className="w-7 h-7 object-contain group-hover:scale-105 transition-transform" />
            <span className="font-semibold text-slate-900">Uptiq</span>
          </Link>
          <span className="text-slate-300">/</span>
          <span className="text-sm text-slate-500">Incident History</span>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-xl font-semibold text-slate-900 mb-6">Incident History</h1>
        <div className="space-y-3">
          {incidents.length === 0 ? (
            <div className="card p-8 text-center text-slate-400">No incidents recorded.</div>
          ) : (
            incidents.map((inc) => (
              <Link key={inc.id} href={`/incidents/${inc.id}`} className="block">
                <div className="card p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className={`badge ${INCIDENT_STATUS_COLORS[inc.status]}`}>
                          {INCIDENT_STATUS_LABELS[inc.status]}
                        </span>
                        <span className="text-xs text-slate-400">
                          Impact: {IMPACT_LABELS[inc.impact]}
                        </span>
                      </div>
                      <p className="font-medium text-slate-900 truncate">{inc.title}</p>
                      {inc.component_names?.filter(Boolean).length ? (
                        <p className="text-xs text-slate-400 mt-0.5">
                          Affected: {inc.component_names.filter(Boolean).join(', ')}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex-shrink-0 text-right">
                      <time className="text-xs text-slate-400">{formatDate(inc.created_at)}</time>
                      {inc.resolved_at && (
                        <p className="text-xs text-emerald-600 mt-0.5">
                          Resolved {formatDate(inc.resolved_at)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
