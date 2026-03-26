'use client';

import { useMemo, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { Component, Incident } from '@/lib/api';

interface UptimeGraphProps {
  component: Component;
  incidents: Incident[];
}

interface TooltipData {
  date: string;
  status: string;
  incidents: Incident[];
  x: number;
  y: number;
}

type DayStatus = 'operational' | 'partial' | 'major';

// Per-day computed data
interface DayBar {
  date: Date;
  status: DayStatus;
  incidents: Incident[];
}

export default function UptimeGraph({ component, incidents }: UptimeGraphProps) {
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const { bars, uptimePercentage } = useMemo(() => {
    const days = 90;
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const relevantIncidents = incidents.filter(inc => {
      const isGlobal = !inc.components?.length && !inc.component_names?.length;
      const isNamed = inc.component_names?.includes(component.name);
      const isLinked = inc.components?.some(c => c.id === component.id);
      return isGlobal || isNamed || isLinked;
    });

    let operationalDays = 0;
    const generatedBars: DayBar[] = [];

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(startOfToday);
      date.setDate(date.getDate() - i);
      const dayStart = date.getTime();
      const dayEnd = dayStart + 24 * 60 * 60 * 1000 - 1;

      const overlappingIncidents = relevantIncidents.filter(inc => {
        const incStart = new Date(inc.created_at).getTime();
        const incEnd = inc.resolved_at
          ? new Date(inc.resolved_at).getTime()
          : inc.status === 'resolved'
            ? new Date(inc.updated_at).getTime()
            : now.getTime();
        return incStart <= dayEnd && incEnd >= dayStart;
      });

      let status: DayStatus = 'operational';
      if (overlappingIncidents.length > 0) {
        const hasMajor = overlappingIncidents.some(inc => inc.impact === 'critical' || inc.impact === 'major');
        status = hasMajor ? 'major' : 'partial';
      } else {
        operationalDays++;
      }

      generatedBars.push({ date, status, incidents: overlappingIncidents });
    }

    return { bars: generatedBars, uptimePercentage: ((operationalDays / days) * 100).toFixed(2) };
  }, [component, incidents]);

  const currentStatusColor =
    component.status === 'operational' ? 'text-emerald-400' :
    component.status === 'major_outage' ? 'text-red-400' : 'text-amber-400';

  const currentStatusText =
    component.status === 'operational' ? 'Operational' :
    component.status === 'major_outage' ? 'Major Outage' :
    component.status === 'partial_outage' || component.status === 'degraded_performance' ? 'Degraded' : 'Maintenance';

  // Streak: count consecutive operational days from the right
  let streak = 0;
  for (let i = bars.length - 1; i >= 0; i--) {
    if (bars[i].status === 'operational') streak++;
    else break;
  }

  return (
    <div className="py-4 px-4 sm:px-6 border-b border-slate-100/60 dark:border-white/5 last:border-0 group relative">
      {/* Row header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          {/* Live pulse dot */}
          <span className="relative flex h-2 w-2">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-60 ${
              component.status === 'operational' ? 'bg-emerald-400' :
              component.status === 'major_outage' ? 'bg-red-400' : 'bg-amber-400'
            }`}/>
            <span className={`relative inline-flex rounded-full h-2 w-2 ${
              component.status === 'operational' ? 'bg-emerald-400' :
              component.status === 'major_outage' ? 'bg-red-400' : 'bg-amber-400'
            }`}/>
          </span>
          <h3 className="text-[14px] font-bold text-slate-800 dark:text-slate-100 tracking-tight">{component.name}</h3>
        </div>
        <span className={`text-[11px] font-bold tracking-wide ${currentStatusColor}`}>{currentStatusText}</span>
      </div>

      {/* The bar timeline */}
      <div className="flex items-end gap-[2px] h-8 w-full">
        {bars.map((bar, idx) => {
          const isRecent = idx >= bars.length - 7;
          const isToday = idx === bars.length - 1;

          // Height: operational = short, partial = medium, major = tall
          const heightClass =
            bar.status === 'major' ? 'h-8' :
            bar.status === 'partial' ? 'h-5' :
            'h-4';

          // Color + glow
          const colorStyle: React.CSSProperties =
            bar.status === 'major'
              ? { background: 'linear-gradient(to top, #ef4444, #f87171)', boxShadow: isRecent ? '0 0 6px 1px rgba(239,68,68,0.5)' : undefined }
              : bar.status === 'partial'
              ? { background: 'linear-gradient(to top, #d97706, #fcd34d)', boxShadow: isRecent ? '0 0 5px 1px rgba(251,191,36,0.4)' : undefined }
              : { background: isToday
                    ? 'linear-gradient(to top, #10b981, #6ee7b7)'
                    : `linear-gradient(to top, rgba(16,185,129,${0.4 + (idx / bars.length) * 0.5}), rgba(110,231,183,${0.3 + (idx / bars.length) * 0.4}))`,
                  boxShadow: isToday ? '0 0 8px 2px rgba(16,185,129,0.5)' : undefined,
              };

          return (
            <div
              key={idx}
              className={`relative flex-1 self-end rounded-[2px] cursor-pointer transition-all duration-150 hover:brightness-125 hover:scale-y-110 origin-bottom ${heightClass}`}
              style={colorStyle}
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setTooltip({
                  date: `${bar.date.getUTCFullYear()}-${String(bar.date.getUTCMonth()+1).padStart(2,'0')}-${String(bar.date.getUTCDate()).padStart(2,'0')}`,
                  status: bar.status === 'operational' ? 'Operational' : bar.status === 'partial' ? 'Partial Outage' : 'Major Outage',
                  incidents: bar.incidents,
                  x: rect.left + rect.width / 2,
                  y: rect.top - 8,
                });
              }}
              onMouseLeave={() => setTooltip(null)}
            />
          );
        })}
      </div>

      {/* Footer */}
      <div className="flex justify-between items-center mt-2">
        <span className="text-[10px] font-mono text-slate-400 dark:text-slate-600 tracking-widest">90 days ago</span>
        <div className="flex items-center gap-3">
          {streak > 0 && (
            <span className="text-[10px] font-mono text-emerald-500 dark:text-emerald-400 tracking-wider">
              {streak}d streak
            </span>
          )}
          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 tracking-widest">{uptimePercentage}% uptime</span>
        </div>
        <span className="text-[10px] font-mono text-slate-400 dark:text-slate-600 tracking-widest">Today</span>
      </div>

      {/* Tooltip Portal */}
      {mounted && tooltip && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed z-[9999] pointer-events-none -translate-x-1/2 -translate-y-full"
          style={{ left: tooltip.x, top: tooltip.y }}
        >
          <div className="bg-[#0f172a] border border-white/10 text-white text-[11px] font-semibold px-3.5 py-3 rounded-xl shadow-2xl shadow-black/50 backdrop-blur-xl min-w-[160px]">
            <div className="text-[10px] font-mono text-slate-500 mb-1.5 tracking-widest">{tooltip.date}</div>
            <div className="flex items-center gap-2 mb-1">
              <span className={`w-1.5 h-1.5 rounded-full ${
                tooltip.status === 'Operational' ? 'bg-emerald-400' :
                tooltip.status === 'Major Outage' ? 'bg-red-400' : 'bg-amber-400'
              }`} style={{ boxShadow: tooltip.status === 'Operational' ? '0 0 4px rgba(52,211,153,0.8)' : tooltip.status === 'Major Outage' ? '0 0 4px rgba(248,113,113,0.8)' : '0 0 4px rgba(251,191,36,0.8)' }} />
              <span className="font-bold text-[12px] text-white">{tooltip.status}</span>
            </div>
            {tooltip.incidents.length > 0 && (
              <div className="border-t border-white/10 pt-2 mt-2 space-y-1.5">
                {tooltip.incidents.map(inc => (
                  <div key={inc.id}>
                    <div className="text-[9px] uppercase tracking-[0.15em] font-bold text-slate-500">{inc.status}</div>
                    <div className="text-[11px] font-medium leading-tight text-slate-200">{inc.title}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
          {/* Arrow */}
          <div className="absolute left-1/2 -bottom-1 w-2.5 h-2.5 bg-[#0f172a] border-r border-b border-white/10 -translate-x-1/2 rotate-45" />
        </div>,
        document.body
      )}
    </div>
  );
}
