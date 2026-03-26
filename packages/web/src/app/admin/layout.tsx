'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import clsx from 'clsx';
import { useTheme } from 'next-themes';
import { 
  LayoutDashboard, 
  AlertTriangle, 
  Component, 
  Zap, 
  Mail, 
  LogOut, 
  Globe,
  Sun,
  Moon,
  ActivitySquare,
  BellRing,
  Terminal
} from 'lucide-react';

const NAV = [
  { href: '/admin', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
  { href: '/admin/incidents', label: 'Incidents', icon: <AlertTriangle className="w-5 h-5" /> },
  { href: '/admin/components', label: 'Components', icon: <Component className="w-5 h-5" /> },
  { href: '/admin/rules', label: 'Alert Rules', icon: <Zap className="w-5 h-5" /> },
  { href: '/admin/subscriptions', label: 'Subscriptions', icon: <Mail className="w-5 h-5" /> },
  { href: '/admin/health-checks', label: 'Health Checks', icon: <ActivitySquare className="w-5 h-5" /> },
  { href: '/admin/alerts', label: 'Alerts & Webhooks', icon: <BellRing className="w-5 h-5" /> },
  { href: '/admin/agent-setup', label: 'Agent Setup', icon: <Terminal className="w-5 h-5" /> },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [checking, setChecking] = useState(true);
  
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const token = localStorage.getItem('uptiq_token');
    if (!token && pathname !== '/admin/login') {
      router.push('/admin/login');
    } else {
      setChecking(false);
    }
  }, [pathname, router]);

  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  if (checking || !mounted) {
    return (
      <div className="min-h-screen relative flex items-center justify-center bg-slate-50 dark:bg-[#020617]">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-brand-500/20 rounded-full blur-[100px] animate-pulse" />
        </div>
        <div className="text-slate-500 dark:text-slate-400 text-sm flex items-center gap-3 relative z-10">
          <Globe className="w-5 h-5 animate-spin text-brand-500" /> Loading configuration...
        </div>
      </div>
    );
  }

  function handleLogout() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    const token = localStorage.getItem('uptiq_token');
    fetch(`${apiUrl}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }).catch(() => {});
    localStorage.removeItem('uptiq_token');
    router.push('/admin/login');
  }

  return (
    <div className="min-h-screen relative flex text-slate-800 dark:text-slate-200">
      {/* Dynamic Animated Background Matching Status Page */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-20 bg-slate-50 dark:bg-[#020617] transition-colors duration-700">
        <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-emerald-500/10 dark:bg-emerald-500/5 blur-[120px] mix-blend-multiply dark:mix-blend-screen animate-blob" />
        <div className="absolute top-[-10%] right-[-10%] w-[40vw] h-[40vw] rounded-full bg-brand-500/10 dark:bg-brand-500/5 blur-[120px] mix-blend-multiply dark:mix-blend-screen animate-blob animation-delay-2000" />
        <div className="absolute bottom-[-20%] left-[20%] w-[60vw] h-[60vw] rounded-full bg-blue-500/10 dark:bg-blue-500/5 blur-[120px] mix-blend-multiply dark:mix-blend-screen animate-blob animation-delay-4000" />
      </div>

      {/* Glassmorphic Sidebar */}
      <aside className="w-68 bg-white/60 dark:bg-[#0f172a]/60 backdrop-blur-3xl border-r border-slate-200/50 dark:border-white/5 flex flex-col min-h-screen fixed top-0 left-0 z-20 shadow-2xl transition-all duration-500">
        <div className="px-6 py-8 border-b border-slate-200/50 dark:border-white/5">
          <div className="flex items-center gap-3 group cursor-pointer">
            <img src="/logo.png" alt="Uptiq Logo" className="w-10 h-10 object-contain group-hover:scale-105 transition-transform drop-shadow-sm" />
            <div className="flex flex-col">
              <span className="font-extrabold text-slate-900 dark:text-white tracking-tight leading-none text-xl transition-colors">Uptiq</span>
              <span className="text-[10px] text-brand-500 dark:text-brand-400 uppercase tracking-[0.2em] font-bold mt-1">Admin Portal</span>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-4 py-8 space-y-2 overflow-y-auto">
          {NAV.map((item) => {
            const active = item.href === '/admin'
              ? pathname === '/admin'
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  'flex items-center gap-3 px-4 py-3 rounded-2xl text-[14px] font-semibold transition-all duration-300 group relative overflow-hidden',
                  active
                    ? 'text-brand-600 dark:text-white shadow-md bg-white/80 dark:bg-white/10 ring-1 ring-slate-900/5 dark:ring-white/10'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/40 dark:hover:bg-white/5'
                )}
              >
                {active && (
                  <div className="absolute inset-0 bg-gradient-to-r from-brand-500/10 to-transparent dark:from-brand-500/20 pointer-events-none" />
                )}
                <span className={clsx("relative z-10 transition-transform duration-300", active ? "scale-110 text-brand-500 dark:text-brand-400" : "group-hover:scale-110")}>
                  {item.icon}
                </span>
                <span className="relative z-10 tracking-wide">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="px-4 pb-6 space-y-3">
          <div className="h-px w-full bg-slate-200/50 dark:bg-white/5 my-4" />
          
          <div className="flex items-center justify-between px-4 py-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Theme</span>
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-xl bg-white/50 dark:bg-slate-800/50 border border-slate-200/50 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:text-amber-500 dark:hover:text-brand-400 transition-all focus:outline-none"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/40 dark:hover:bg-white/5 transition-all group"
          >
            <Globe className="w-5 h-5 group-hover:text-emerald-500 transition-colors" />
            <span className="tracking-wide">Public Status</span>
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all group focus:outline-none"
          >
            <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
            <span className="tracking-wide">Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 ml-68 min-h-screen relative z-10 pl-68">
        <div className="max-w-[1400px] mx-auto animate-fade-in p-6 sm:p-10">
          {children}
        </div>
      </main>
    </div>
  );
}
