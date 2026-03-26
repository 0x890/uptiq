import 'dotenv/config';
import { cpuUsage, memoryUsage, diskUsage, httpCheck } from './collect';
import { pushMetrics, type Metric } from './reporter';

// ─── Config ───────────────────────────────────────────────────────────────────

const API_URL       = process.env.UPTIQ_API_URL      || 'http://localhost:4000';
const SERVICE_KEY   = process.env.UPTIQ_SERVICE_KEY  || '';
const COMPONENT_ID  = process.env.UPTIQ_COMPONENT_ID || '';
const INTERVAL_SEC  = parseInt(process.env.UPTIQ_INTERVAL || '30');
const HTTP_URL      = process.env.UPTIQ_HTTP_CHECK_URL || '';
const ENABLED       = new Set(
  (process.env.UPTIQ_METRICS || 'cpu,memory').split(',').map((s) => s.trim()).filter(Boolean)
);

if (!SERVICE_KEY) {
  console.error('[agent] UPTIQ_SERVICE_KEY is required');
  process.exit(1);
}
if (!COMPONENT_ID) {
  console.error('[agent] UPTIQ_COMPONENT_ID is required');
  process.exit(1);
}

// ─── Collection ───────────────────────────────────────────────────────────────

async function collect(): Promise<Metric[]> {
  const metrics: Metric[] = [];

  if (ENABLED.has('cpu')) {
    metrics.push({ component_id: COMPONENT_ID, metric_type: 'cpu', value: cpuUsage(), unit: '%' });
  }
  if (ENABLED.has('memory')) {
    metrics.push({ component_id: COMPONENT_ID, metric_type: 'memory', value: memoryUsage(), unit: '%' });
  }
  if (ENABLED.has('disk')) {
    metrics.push({ component_id: COMPONENT_ID, metric_type: 'disk', value: diskUsage(), unit: '%' });
  }
  if (ENABLED.has('http') && HTTP_URL) {
    const { responseTime, errorRate } = await httpCheck(HTTP_URL);
    metrics.push({ component_id: COMPONENT_ID, metric_type: 'response_time', value: responseTime, unit: 'ms' });
    metrics.push({ component_id: COMPONENT_ID, metric_type: 'error_rate', value: errorRate, unit: '%' });
  }

  return metrics;
}

// ─── Main loop ────────────────────────────────────────────────────────────────

async function tick() {
  try {
    const metrics = await collect();
    if (metrics.length === 0) return;
    await pushMetrics(API_URL, SERVICE_KEY, metrics);
    const summary = metrics.map((m) => `${m.metric_type}=${m.value}${m.unit ?? ''}`).join('  ');
    console.log(`[agent] ${new Date().toISOString()}  ${summary}`);
  } catch (err) {
    console.error('[agent] push failed:', err instanceof Error ? err.message : err);
  }
}

const metricList = [...ENABLED].join(', ') + (ENABLED.has('http') && HTTP_URL ? ` (check: ${HTTP_URL})` : '');
console.log(`[agent] component=${COMPONENT_ID}  interval=${INTERVAL_SEC}s  metrics=${metricList}`);

// Wait 1 second so the first CPU delta has a proper baseline before the first tick.
setTimeout(() => {
  tick();
  setInterval(tick, INTERVAL_SEC * 1000);
}, 1000);
