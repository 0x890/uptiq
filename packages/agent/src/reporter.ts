export interface Metric {
  component_id: string;
  metric_type: string;
  value: number;
  unit?: string;
}

export async function pushMetrics(
  apiUrl: string,
  serviceKey: string,
  metrics: Metric[]
): Promise<void> {
  const res = await fetch(`${apiUrl}/metrics/bulk`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-service-key': serviceKey,
    },
    body: JSON.stringify(metrics),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`API ${res.status}: ${body || res.statusText}`);
  }
}
