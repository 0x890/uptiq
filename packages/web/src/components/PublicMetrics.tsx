'use client';

import React from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Activity } from 'lucide-react';

interface MetricData {
  recorded_at: string;
  value: string;
}

interface ChartInfo {
  rule_id: string;
  component_id: string;
  component_name: string;
  metric_type: string;
  data: MetricData[];
}

export default function PublicMetrics({ charts }: { charts: ChartInfo[] }) {
  if (!charts || charts.length === 0) return null;

  return (
    <section className="animate-fade-in" style={{ animationDelay: '0.25s' }}>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-2">
          <Activity className="w-4 h-4" /> System Metrics Performance
        </h2>
        <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">Last 24 hours of data.</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        {charts.map((chart) => {
          const formattedData = chart.data.map(d => ({
            time: new Date(d.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            value: parseFloat(d.value)
          }));

          const isErrorRate = chart.metric_type === 'error_rate';
          const isCPU = chart.metric_type === 'cpu';
          const colorClass = isErrorRate ? '#f43f5e' : isCPU ? '#3b82f6' : '#10b981';

          return (
            <div key={chart.rule_id} className="card p-5 border border-slate-100 dark:border-slate-800 dark:bg-slate-900/40">
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200 uppercase tracking-wide">
                  {chart.component_name || 'Global'}
                </h3>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {chart.metric_type.replace('_', ' ')}
                </p>
              </div>
              <div className="h-48 w-full group">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={formattedData} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id={`color-${chart.rule_id}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={colorClass} stopOpacity={0.3}/>
                        <stop offset="95%" stopColor={colorClass} stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" strokeOpacity={0.2} className="dark:stroke-slate-700/50" />
                    <XAxis
                      dataKey="time"
                      tick={{fontSize: 10, fill: '#94a3b8'}}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={30}
                    />
                    <YAxis
                      tick={{fontSize: 10, fill: '#94a3b8'}}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(val) => isErrorRate || isCPU ? `${val}%` : chart.metric_type === 'response_time' ? `${val}ms` : val}
                    />
                    <Tooltip
                      contentStyle={{ borderRadius: '8px', backgroundColor: '#1e293b', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontSize: '12px', color: '#f8fafc' }}
                      itemStyle={{ color: '#e2e8f0' }}
                      labelStyle={{ color: '#94a3b8', marginBottom: '4px' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke={colorClass}
                      strokeWidth={2}
                      fillOpacity={1}
                      fill={`url(#color-${chart.rule_id})`}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
