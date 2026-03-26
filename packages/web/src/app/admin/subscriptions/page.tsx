'use client';

import { useEffect, useState } from 'react';
import { adminApi } from '@/lib/api';
import type { Subscription } from '@/lib/api';
import { Mail } from 'lucide-react';

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function AdminSubscriptionsPage() {
  const [token, setToken] = useState('');
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { setToken(localStorage.getItem('uptiq_token') || ''); }, []);

  useEffect(() => {
    if (!token) return;
    adminApi(token).getSubscriptions()
      .then(setSubscriptions)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [token]);

  const confirmed = subscriptions.filter((s) => s.confirmed);
  const pending = subscriptions.filter((s) => !s.confirmed);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-3">
            <Mail className="w-8 h-8 text-brand-500" />
            Subscriptions
          </h1>
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mt-2">Manage email notifications for system status updates</p>
        </div>
        <div className="px-4 py-2.5 rounded-xl text-sm font-bold shadow-lg flex items-center gap-3 bg-slate-900 text-white dark:bg-white dark:text-slate-900 border border-slate-700/50 dark:border-white/20">
          <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-emerald-500" /> {confirmed.length} Confirmed</span>
          <span className="w-px h-4 bg-slate-700 dark:bg-slate-300" />
          <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-amber-500" /> {pending.length} Pending</span>
        </div>
      </div>

      <div className="bg-white/60 dark:bg-[#1e293b]/60 backdrop-blur-2xl border border-slate-200/50 dark:border-white/5 rounded-3xl overflow-hidden shadow-lg shadow-slate-200/20 dark:shadow-none min-h-[400px]">
        {loading ? (
          <div className="p-16 text-center text-slate-400 dark:text-slate-500 text-sm font-bold animate-pulse">Loading subscriptions...</div>
        ) : subscriptions.length === 0 ? (
          <div className="p-16 text-center flex flex-col items-center">
            <Mail className="w-16 h-16 text-slate-200 dark:text-slate-700 mb-6" />
            <p className="text-slate-600 dark:text-slate-400 font-bold text-lg">No active subscriptions</p>
            <p className="text-slate-500 dark:text-slate-500 text-sm mt-2 max-w-sm">Users who subscribe to system updates on the public status page will appear here.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100/60 dark:divide-white/5">
            {subscriptions.map((sub) => (
              <div key={sub.id} className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors group">
                <div className="flex-1 min-w-0">
                  <p className="text-lg font-bold text-slate-900 dark:text-white truncate">{sub.email}</p>
                  <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mt-1 truncate">
                    {sub.component_name ? `Component: ${sub.component_name}` : 'All components'} · {formatDate(sub.created_at)}
                  </p>
                </div>
                <span className={`px-3 py-1 text-[11px] font-bold uppercase tracking-wider rounded-lg border flex-shrink-0 ${
                  sub.confirmed 
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' 
                    : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                }`}>
                  {sub.confirmed ? 'Confirmed' : 'Pending'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
