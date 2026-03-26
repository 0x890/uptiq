'use client';

import { useEffect, useState } from 'react';
import { adminApi } from '@/lib/api';
import { Terminal, Copy, CheckCircle2, XCircle, Clock, Zap, Server, AlertTriangle } from 'lucide-react';

export default function AgentSetupPage() {
  const [token, setToken] = useState('');
  const [status, setStatus] = useState<{ connected: boolean; last_seen: string | null } | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const t = localStorage.getItem('uptiq_token') || '';
    setToken(t);
  }, []);

  useEffect(() => {
    if (!token) return;
    const fetchStatus = () => {
      adminApi(token).getAgentStatus()
        .then((s) => { setStatus(s); setFetchError(false); })
        .catch(() => setFetchError(true))
        .finally(() => { setLoading(false); setRefreshing(false); });
    };
    fetchStatus();
    const interval = setInterval(fetchStatus, 15000); // Check every 15s
    return () => clearInterval(interval);
  }, [token]);

  function manualRefresh() {
    if (!token || refreshing) return;
    setRefreshing(true);
    adminApi(token).getAgentStatus()
      .then((s) => { setStatus(s); setFetchError(false); })
      .catch(() => setFetchError(true))
      .finally(() => setRefreshing(false));
  }

  function handleCopy(text: string, isKey: boolean) {
    navigator.clipboard.writeText(text);
    if (isKey) {
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    } else {
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2000);
    }
  }

  const sampleApiKey = typeof window !== 'undefined' ? (process.env.NEXT_PUBLIC_SERVICE_API_KEY || 'your_secure_api_key_here') : 'your_secure_api_key_here';
  const apiUrl = typeof window !== 'undefined' ? (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000') : 'http://localhost:4000';

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-3">
          <Terminal className="w-8 h-8 text-brand-500" />
          Agent Configuration
        </h1>
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mt-2">
          Deploy the Uptiq Agent to your infrastructure to stream live telemetry metrics securely.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Status Card */}
        <div className="md:col-span-1 bg-white/60 dark:bg-[#1e293b]/60 backdrop-blur-2xl border border-slate-200/50 dark:border-white/5 p-8 rounded-[2rem] shadow-xl shadow-slate-200/20 dark:shadow-none flex flex-col justify-center items-center text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-brand-500/10 dark:bg-brand-500/5 rounded-full blur-3xl -z-10" />

          {loading ? (
            <div className="animate-pulse space-y-4 flex flex-col items-center">
              <div className="w-16 h-16 bg-slate-200 dark:bg-white/10 rounded-full" />
              <div className="h-4 w-24 bg-slate-200 dark:bg-white/10 rounded" />
            </div>
          ) : fetchError ? (
            <>
              <div className="w-20 h-20 bg-amber-100 dark:bg-amber-500/20 rounded-full flex items-center justify-center border border-amber-200 dark:border-amber-500/30 mb-6">
                <AlertTriangle className="w-10 h-10 text-amber-600 dark:text-amber-400" />
              </div>
              <h2 className="text-xl font-black mb-2 tracking-tight text-amber-600 dark:text-amber-400">Auth Error</h2>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Could not fetch status. Re-login and try again.</p>
            </>
          ) : (
            <>
              {status?.connected ? (
                <div className="relative">
                  <div className="absolute inset-0 bg-emerald-500/20 rounded-full blur-xl animate-pulse" />
                  <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-500/20 rounded-full flex items-center justify-center relative border border-emerald-200 dark:border-emerald-500/30 mb-6 shadow-lg shadow-emerald-500/20">
                    <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400" />
                  </div>
                </div>
              ) : (
                <div className="w-20 h-20 bg-red-100 dark:bg-red-500/20 rounded-full flex items-center justify-center border border-red-200 dark:border-red-500/30 mb-6 relative">
                  <div className="absolute inset-0 border-2 border-red-500/50 rounded-full animate-ping opacity-20" />
                  <XCircle className="w-10 h-10 text-red-600 dark:text-red-400 relative z-10" />
                </div>
              )}
              <h2 className={`text-2xl font-black mb-2 tracking-tight ${status?.connected ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                {status?.connected ? 'Connected' : 'Disconnected'}
              </h2>
              <p className="text-sm font-bold text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1.5 mb-4">
                <Clock className="w-4 h-4" />
                {status?.last_seen ? 'Last seen: ' + new Date(status.last_seen).toLocaleTimeString() : 'Never connected'}
              </p>
              <button onClick={manualRefresh} className={`text-xs font-bold px-3 py-1.5 rounded-lg border transition-all ${refreshing
                ? 'text-slate-400 border-slate-200 dark:border-white/5 cursor-wait'
                : 'text-brand-600 dark:text-brand-400 border-brand-200 dark:border-brand-500/30 hover:bg-brand-50 dark:hover:bg-brand-500/10'
                }`}>
                {refreshing ? 'Checking...' : '↻ Refresh'}
              </button>
            </>
          )}
        </div>

        {/* Credentials Card */}
        <div className="md:col-span-2 bg-white/60 dark:bg-[#1e293b]/60 backdrop-blur-2xl border border-slate-200/50 dark:border-white/5 p-8 rounded-[2rem] shadow-xl shadow-slate-200/20 dark:shadow-none space-y-8">
          <div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 tracking-widest uppercase mb-4 flex items-center gap-2">
              <div className="w-1.5 h-5 bg-brand-500 rounded-full" /> Connection Details
            </h3>
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Target API Origin</label>
                <code className="block w-full bg-slate-100 dark:bg-[#0f172a] text-brand-600 dark:text-brand-400 px-4 py-3 rounded-xl text-sm font-medium border border-slate-200 dark:border-white/5 truncate">
                  {apiUrl}
                </code>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 flex items-center justify-between">
                  <span>Service API Key</span>
                </label>
                <div className="relative group">
                  <input
                    disabled
                    type="password"
                    value={sampleApiKey}
                    className="block w-full bg-slate-100 dark:bg-[#0f172a] text-slate-900 dark:text-white px-4 py-3 rounded-xl text-sm font-mono border border-slate-200 dark:border-white/5 opacity-70"
                  />
                  <button
                    onClick={() => handleCopy(sampleApiKey, true)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg shadow-sm border border-slate-200 dark:border-white/10 transition-colors flex items-center gap-2 cursor-pointer focus:outline-none"
                  >
                    {copiedKey ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                    <span className="text-xs font-bold">{copiedKey ? 'Copied!' : 'Copy'}</span>
                  </button>
                </div>
                <p className="text-xs font-medium text-amber-600 dark:text-amber-500 mt-2 flex items-center gap-1.5 bg-amber-50 dark:bg-amber-500/10 py-1.5 px-3 rounded-lg border border-amber-200/50 dark:border-amber-500/20 w-fit">
                  <AlertTriangle className="w-3.5 h-3.5" /> Keep this key secret. Do not expose it in client-side code.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Instructions */}
      <div className="bg-slate-900 dark:bg-[#020617] p-8 sm:p-10 rounded-[2rem] shadow-2xl relative overflow-hidden group">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-brand-500 via-purple-500 to-brand-500" />
        <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
          <Server className="w-6 h-6 text-brand-400" /> Installation Guide
        </h2>

        <div className="space-y-6">
          <div>
            <p className="text-sm font-medium text-slate-400 mb-3">1. Download and run the Uptiq Agent installer script</p>
            <div className="relative">
              <pre className="bg-black/50 border border-white/10 rounded-xl p-4 text-sm font-mono text-emerald-400 overflow-x-auto shadow-inner">
                curl -sL https://raw.githubusercontent.com/0x890/uptiq/main/packages/agent/install.sh -o install.sh
                chmod +x install.sh
                ./install.sh
              </pre>
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-slate-400 mb-3">2. Follow the interactive prompts</p>
            <div className="relative">
              <pre className="bg-black/50 border border-white/10 rounded-xl p-4 text-sm font-mono text-slate-300 overflow-x-auto shadow-inner">
                The installer will automatically detect your OS and securely provision systemd or launchd services.
                You will be asked to provide:
                • Uptiq API URL (${apiUrl})
                • Service API Key (copy from above)
                • Target Component ID
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
