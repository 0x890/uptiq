import type { ComponentStatus, IncidentStatus, IncidentImpact } from './api';

export const STATUS_LABELS: Record<ComponentStatus, string> = {
  operational: 'Operational',
  degraded_performance: 'Degraded Performance',
  partial_outage: 'Partial Outage',
  major_outage: 'Major Outage',
  maintenance: 'Under Maintenance',
};

export const STATUS_COLORS: Record<ComponentStatus, string> = {
  operational: 'text-emerald-500',
  degraded_performance: 'text-amber-500',
  partial_outage: 'text-orange-500',
  major_outage: 'text-red-500',
  maintenance: 'text-blue-500',
};

export const STATUS_BG: Record<ComponentStatus, string> = {
  operational: 'bg-emerald-500',
  degraded_performance: 'bg-amber-400',
  partial_outage: 'bg-orange-500',
  major_outage: 'bg-red-500',
  maintenance: 'bg-blue-500',
};

export const STATUS_BADGE: Record<ComponentStatus, string> = {
  operational: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
  degraded_performance: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
  partial_outage: 'bg-orange-500/10 text-orange-600 border-orange-500/20',
  major_outage: 'bg-red-500/10 text-red-600 border-red-500/20',
  maintenance: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
};

export const INCIDENT_STATUS_LABELS: Record<IncidentStatus, string> = {
  investigating: 'Investigating',
  identified: 'Identified',
  monitoring: 'Monitoring',
  resolved: 'Resolved',
};

export const INCIDENT_STATUS_COLORS: Record<IncidentStatus, string> = {
  investigating: 'bg-red-500/10 text-red-600 border-red-500/20',
  identified: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
  monitoring: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
  resolved: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
};

export const IMPACT_LABELS: Record<IncidentImpact, string> = {
  none: 'None',
  minor: 'Minor',
  major: 'Major',
  critical: 'Critical',
};

export function overallStatus(statuses: ComponentStatus[]): ComponentStatus {
  if (statuses.includes('major_outage')) return 'major_outage';
  if (statuses.includes('partial_outage')) return 'partial_outage';
  if (statuses.includes('degraded_performance')) return 'degraded_performance';
  if (statuses.includes('maintenance')) return 'maintenance';
  return 'operational';
}
