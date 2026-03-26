const API_URL =
  typeof window === 'undefined'
    ? (process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000')
    : (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000');

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const { headers: initHeaders, ...restInit } = init ?? {};
  const res = await fetch(`${API_URL}${path}`, {
    cache: 'no-store',
    ...restInit,
    headers: { 'Content-Type': 'application/json', ...initHeaders },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export type ComponentStatus =
  | 'operational'
  | 'degraded_performance'
  | 'partial_outage'
  | 'major_outage'
  | 'maintenance';

export type IncidentStatus = 'investigating' | 'identified' | 'monitoring' | 'resolved';
export type IncidentImpact = 'none' | 'minor' | 'major' | 'critical';

export interface Component {
  id: string;
  name: string;
  description: string | null;
  hardware_details: string | null;
  status: ComponentStatus;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface Incident {
  id: string;
  title: string;
  status: IncidentStatus;
  impact: IncidentImpact;
  visibility: 'public' | 'private';
  auto_generated: boolean;
  rule_type: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  component_names?: string[];
  components?: Component[];
  updates?: IncidentUpdate[];
}

export interface IncidentUpdate {
  id: string;
  incident_id: string;
  status: IncidentStatus;
  body: string;
  created_at: string;
}

export interface AlertRule {
  id: string;
  component_id: string | null;
  component_name?: string;
  metric_type: string;
  operator: string;
  threshold: number;
  window_minutes: number;
  severity: string;
  enabled: boolean;
  visibility: 'public' | 'private';
}

export interface Subscription {
  id: string;
  email: string;
  component_id: string | null;
  component_name?: string;
  confirmed: boolean;
  created_at: string;
}

export interface HealthCheck {
  id: string;
  component_id: string | null;
  name: string;
  url: string;
  interval_minutes: number;
  timeout_seconds: number;
  enabled: boolean;
  status: string;
  last_checked_at: string | null;
  created_at: string;
}

export interface Webhook {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
  created_at: string;
}

// Public endpoints
export const api = {
  getStatus: () => apiFetch<{ components: Component[]; active_incidents: Incident[] }>('/status'),
  getComponents: () => apiFetch<Component[]>('/components'),
  getIncidents: (params?: { status?: string }) => {
    const qs = params?.status ? `?status=${params.status}` : '';
    return apiFetch<Incident[]>(`/incidents${qs}`);
  },
  getIncident: (id: string) => apiFetch<Incident>(`/incidents/${id}`),
  subscribe: (email: string, component_id?: string) =>
    apiFetch<{ message: string }>('/subscriptions', {
      method: 'POST',
      body: JSON.stringify({ email, component_id }),
    }),
  getPublicMetrics: () => apiFetch<Array<{
    rule_id: string;
    component_id: string;
    component_name: string;
    metric_type: string;
    data: Array<{ recorded_at: string; value: string }>;
  }>>('/metrics/public'),
};

// Admin endpoints (require Authorization header)
export function adminApi(token: string) {
  const auth = { Authorization: `Bearer ${token}` };
  return {
    // Components
    createComponent: (data: { name: string; description?: string; hardware_details?: string; }) =>
      apiFetch<Component>('/components', { method: 'POST', headers: auth, body: JSON.stringify(data) }),
    updateComponent: (id: string, data: Partial<Component>) =>
      apiFetch<Component>(`/components/${id}`, { method: 'PATCH', headers: auth, body: JSON.stringify(data) }),
    deleteComponent: (id: string) =>
      apiFetch<{ ok: boolean }>(`/components/${id}`, { method: 'DELETE', headers: auth }),

    // Incidents (admin — sees all including private)
    getIncidents: (params?: { status?: string }) => {
      const qs = params?.status ? `?status=${params.status}` : '';
      return apiFetch<Incident[]>(`/incidents${qs}`, { headers: auth });
    },
    getIncident: (id: string) => apiFetch<Incident>(`/incidents/${id}`, { headers: auth }),
    createIncident: (data: { title: string; impact?: string; component_ids?: string[]; visibility?: 'public' | 'private' }) =>
      apiFetch<Incident>('/incidents', { method: 'POST', headers: auth, body: JSON.stringify(data) }),
    updateIncident: (id: string, data: { title?: string; status?: string; impact?: string; visibility?: 'public' | 'private' }) =>
      apiFetch<Incident>(`/incidents/${id}`, { method: 'PATCH', headers: auth, body: JSON.stringify(data) }),
    addIncidentUpdate: (id: string, data: { body: string; status?: string }) =>
      apiFetch<IncidentUpdate>(`/incidents/${id}/updates`, { method: 'POST', headers: auth, body: JSON.stringify(data) }),
    deleteIncident: (id: string) =>
      apiFetch<{ ok: boolean }>(`/incidents/${id}`, { method: 'DELETE', headers: auth }),
    batchDeleteIncidents: (ids: string[]) =>
      apiFetch<{ ok: boolean }>(`/incidents/batch-delete`, { method: 'POST', headers: auth, body: JSON.stringify({ ids }) }),

    // Metrics & Rules
    getAgentStatus: () => apiFetch<{ connected: boolean; last_seen: string | null }>('/metrics/agent-status', { headers: auth }),
    getMetrics: (params?: Record<string, string>) => {
      const qs = params ? '?' + new URLSearchParams(params).toString() : '';
      return apiFetch<unknown[]>(`/metrics${qs}`, { headers: auth });
    },
    getRules: () => apiFetch<AlertRule[]>('/metrics/rules', { headers: auth }),
    createRule: (data: Partial<AlertRule>) =>
      apiFetch<AlertRule>('/metrics/rules', { method: 'POST', headers: auth, body: JSON.stringify(data) }),
    updateRule: (id: string, data: Partial<AlertRule>) =>
      apiFetch<AlertRule>(`/metrics/rules/${id}`, { method: 'PATCH', headers: auth, body: JSON.stringify(data) }),
    deleteRule: (id: string) =>
      apiFetch<{ ok: boolean; deleted: AlertRule }>(`/metrics/rules/${id}`, { method: 'DELETE', headers: auth }),

    // Subscriptions
    getSubscriptions: () => apiFetch<Subscription[]>('/subscriptions', { headers: auth }),

    // Health Checks
    getHealthChecks: () => apiFetch<HealthCheck[]>('/health-checks', { headers: auth }),
    createHealthCheck: (data: Partial<HealthCheck>) =>
      apiFetch<HealthCheck>('/health-checks', { method: 'POST', headers: auth, body: JSON.stringify(data) }),
    updateHealthCheck: (id: string, data: Partial<HealthCheck>) =>
      apiFetch<HealthCheck>(`/health-checks/${id}`, { method: 'PATCH', headers: auth, body: JSON.stringify(data) }),
    deleteHealthCheck: (id: string) =>
      apiFetch<{ ok: boolean }>(`/health-checks/${id}`, { method: 'DELETE', headers: auth }),

    // Webhooks
    getWebhooks: () => apiFetch<Webhook[]>('/webhooks', { headers: auth }),
    createWebhook: (data: Partial<Webhook>) =>
      apiFetch<Webhook>('/webhooks', { method: 'POST', headers: auth, body: JSON.stringify(data) }),
    updateWebhook: (id: string, data: Partial<Webhook>) =>
      apiFetch<Webhook>(`/webhooks/${id}`, { method: 'PATCH', headers: auth, body: JSON.stringify(data) }),
    deleteWebhook: (id: string) =>
      apiFetch<{ ok: boolean }>(`/webhooks/${id}`, { method: 'DELETE', headers: auth }),
  };
}
