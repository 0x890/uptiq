import { query } from './db';
import { sendIncidentCreated, sendIncidentResolved } from './emailService';

interface AlertRule {
  id: string;
  component_id: string | null;
  metric_type: string;
  operator: string;
  threshold: number;
  window_minutes: number;
  severity: string;
  visibility: string;
  enabled: boolean;
}

interface Metric {
  value: number;
  recorded_at: string;
}

interface Component {
  id: string;
  name: string;
}

interface Incident {
  id: string;
  title: string;
  rule_type: string;
  component_id: string;
}

interface Webhook {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
}

interface HealthCheck {
  id: string;
  component_id: string | null;
  name: string;
  url: string;
  timeout_seconds: number;
  status: string;
}

function evaluate(value: number, operator: string, threshold: number): boolean {
  switch (operator) {
    case '>':  return value > threshold;
    case '>=': return value >= threshold;
    case '<':  return value < threshold;
    case '<=': return value <= threshold;
    default:   return false;
  }
}

async function dispatchWebhooks(payload: any): Promise<void> {
  const hooks = await query<Webhook>(`SELECT * FROM webhooks WHERE enabled = TRUE`);
  for (const hook of hooks) {
    try {
      let bodyPayload = payload;
      
      const isResolved = payload.event === 'incident_resolved';
      const emote = isResolved ? '✅' : '🔴';
      const title = payload.incident?.title || 'Unknown Incident';
      const impact = payload.incident?.impact || 'unknown';
      const component = payload.incident?.component || 'Global System';
      const incidentUrl = payload.incident?.id ? `${process.env.APP_URL || 'http://localhost:3000'}/incidents/${payload.incident.id}` : '';

      // Auto-adapt for Discord
      if (hook.url.includes('discord.com/api/webhooks')) {
        bodyPayload = {
          embeds: [{
            title: `${emote} ${isResolved ? 'Resolved' : 'Incident Alert'}`,
            description: `**${title}**`,
            color: isResolved ? 65280 : 16711680,
            fields: [
              { name: "Component", value: component, inline: true },
              { name: "Impact", value: impact.toUpperCase(), inline: true },
              { name: "Link", value: incidentUrl ? `[View Details](${incidentUrl})` : "N/A", inline: false }
            ],
            footer: { text: "Uptiq Monitoring" },
            timestamp: new Date().toISOString()
          }]
        };
      } 
      // Auto-adapt for Slack
      else if (hook.url.includes('hooks.slack.com')) {
        bodyPayload = {
          text: `${emote} ${isResolved ? 'Resolved' : 'Alert'}: ${title}`,
          blocks: [
            {
              type: "header",
              text: { type: "plain_text", text: `${emote} ${isResolved ? 'System Restored' : 'Incident Detected'}`, emoji: true }
            },
            {
              type: "section",
              text: { type: "mrkdwn", text: `*${title}*` }
            },
            {
              type: "section",
              fields: [
                { type: "mrkdwn", text: `*Component:*\n${component}` },
                { type: "mrkdwn", text: `*Impact:*\n${impact.toUpperCase()}` }
              ]
            },
            ...(incidentUrl ? [{
              type: "actions",
              elements: [{
                type: "button",
                text: { type: "plain_text", text: "View Details", emoji: true },
                url: incidentUrl,
                value: "view_incident"
              }]
            }] : [])
          ]
        };
      }

      await fetch(hook.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload)
      });
    } catch (e) {
      console.error(`[webhook] Failed to send to ${hook.url}:`, e);
    }
  }
}

async function getAdminEmails(): Promise<string[]> {
  const rows = await query<{ email: string }>("SELECT email FROM users WHERE role = 'admin'");
  return rows.map((r) => r.email);
}

async function getSubscriberEmails(componentId?: string | null): Promise<string[]> {
  const rows = await query<{ email: string }>(
    `SELECT DISTINCT email FROM subscriptions
     WHERE confirmed = TRUE
       AND (component_id IS NULL OR component_id = $1)`,
    [componentId || null]
  );
  return rows.map((r) => r.email);
}

async function createIncident(
  component: { id: string | null; name: string },
  ruleType: string,
  severity: string,
  title: string,
  body: string,
  visibility: string = 'public'
): Promise<void> {
  const impactMap: Record<string, string> = { critical: 'critical', major: 'major', minor: 'minor' };
  const impact = impactMap[severity] || 'minor';

  const [incident] = await query<{ id: string }>(
    `INSERT INTO incidents (title, impact, auto_generated, rule_type, status, visibility)
     VALUES ($1, $2, TRUE, $3, 'investigating', $4)
     RETURNING id`,
    [title, impact, ruleType, visibility]
  );

  if (component.id) {
    await query(
      `INSERT INTO incident_components (incident_id, component_id)
       VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [incident.id, component.id]
    );

    const statusMap: Record<string, string> = {
      critical: 'major_outage',
      major: 'partial_outage',
      minor: 'degraded_performance',
    };
    await query(
      'UPDATE components SET status = $1, updated_at = NOW() WHERE id = $2',
      [statusMap[severity] || 'degraded_performance', component.id]
    );
  }

  await query(
    `INSERT INTO incident_updates (incident_id, status, body) VALUES ($1, 'investigating', $2)`,
    [incident.id, body]
  );

  console.log(`[engine] Created incident: ${title}`);

  // Notify subscribers and admins
  const subscriberEmails = component.id ? await getSubscriberEmails(component.id) : [];
  const adminEmails = await getAdminEmails();
  const allEmails = Array.from(new Set([...subscriberEmails, ...adminEmails]));

  sendIncidentCreated({
    to: allEmails,
    incidentTitle: title,
    incidentId: incident.id,
    impact,
    componentName: component.id ? component.name : undefined,
  }).catch((e) => console.error('[email]', e));

  dispatchWebhooks({
    event: 'incident_created',
    incident: { id: incident.id, title, impact, component: component.name }
  }).catch((e) => console.error('[webhook dispatch]', e));
}

async function resolveIncident(incident: Incident, componentId: string | null): Promise<void> {
  await query(
    `UPDATE incidents
     SET status = 'resolved', resolved_at = NOW(), updated_at = NOW()
     WHERE id = $1`,
    [incident.id]
  );

  await query(
    `INSERT INTO incident_updates (incident_id, status, body)
     VALUES ($1, 'resolved', 'System recovered and returned to normal. Incident auto-resolved.')`,
    [incident.id]
  );

  if (componentId) {
    await query(
      `UPDATE components SET status = 'operational', updated_at = NOW() WHERE id = $1`,
      [componentId]
    );
  }

  console.log(`[engine] Auto-resolved incident: ${incident.title}`);

  const subscriberEmails = componentId ? await getSubscriberEmails(componentId) : [];
  const adminEmails = await getAdminEmails();
  const allEmails = Array.from(new Set([...subscriberEmails, ...adminEmails]));

  sendIncidentResolved({
    to: allEmails,
    incidentTitle: incident.title,
    incidentId: incident.id,
  }).catch((e) => console.error('[email]', e));

  dispatchWebhooks({
    event: 'incident_resolved',
    incident: { id: incident.id, title: incident.title }
  }).catch((e) => console.error('[webhook dispatch]', e));
}

async function runHealthChecks(): Promise<void> {
  const checks = await query<HealthCheck>(`SELECT * FROM health_checks WHERE enabled = TRUE`);
  
  if (checks.length === 0) return;

  const components = await query<Component>(`SELECT id, name FROM components`);
  const compMap = new Map(components.map((c) => [c.id, c]));

  for (const check of checks) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), check.timeout_seconds * 1000);
      
      let isUp = false;
      try {
        const res = await fetch(check.url, { signal: controller.signal });
        isUp = res.ok;
      } catch (e) {
        isUp = false;
      } finally {
        clearTimeout(timeout);
      }
      
      const newStatus = isUp ? 'up' : 'down';
      const existingComponent = check.component_id ? compMap.get(check.component_id) : undefined;
      const componentRep = existingComponent || { id: null, name: 'Global System' };
      const ruleType = `health_check_${check.id}`;

      // Update DB
      await query(
        `UPDATE health_checks SET status = $1, last_checked_at = NOW() WHERE id = $2`,
        [newStatus, check.id]
      );
      
      const existingIncident = await query<Incident>(
        `SELECT id, title, rule_type FROM incidents 
         WHERE rule_type = $1 AND auto_generated = TRUE AND status != 'resolved' LIMIT 1`,
        [ruleType]
      );

      if (newStatus === 'down' && existingIncident.length === 0) {
        // Create Incident
        const title = `System Down: ${check.name} Health Check Failed`;
        const body = `Health check monitor "${check.name}" failed to reach ${check.url}.`;
        await createIncident(componentRep, ruleType, 'critical', title, body, 'public');
      } else if (newStatus === 'up' && existingIncident.length > 0) {
        // Resolve Incident
        await resolveIncident(existingIncident[0], check.component_id);
      }
    } catch (err) {
      console.error(`[engine] Error processing health check ${check.name}:`, err);
    }
  }
}

export async function run(): Promise<void> {
  // Run passive metric evaluations
  try {
    const rules = await query<AlertRule>(`SELECT * FROM alert_rules WHERE enabled = TRUE`);
    const components = await query<Component>(`SELECT id, name FROM components`);
    const compMap = new Map(components.map((c) => [c.id, c]));

    for (const rule of rules) {
      const targetComponents = rule.component_id
        ? [compMap.get(rule.component_id)].filter(Boolean) as Component[]
        : components;

      for (const component of targetComponents) {
        try {
          const windowStart = new Date(Date.now() - rule.window_minutes * 60 * 1000);
          const metrics = await query<Metric>(
            `SELECT value, recorded_at FROM metrics
             WHERE component_id = $1 AND metric_type = $2 AND recorded_at >= $3
             ORDER BY recorded_at DESC`,
            [component.id, rule.metric_type, windowStart]
          );

          if (metrics.length === 0) continue;

          const avg = metrics.reduce((sum, m) => sum + Number(m.value), 0) / metrics.length;
          const triggered = evaluate(avg, rule.operator, Number(rule.threshold));

          const ruleType = `${rule.metric_type}_threshold`;
          const existing = await query<Incident>(
            `SELECT i.id, i.title, i.rule_type
             FROM incidents i
             JOIN incident_components ic ON ic.incident_id = i.id
             WHERE ic.component_id = $1 AND i.auto_generated = TRUE AND i.rule_type = $2 AND i.status != 'resolved'
             LIMIT 1`,
            [component.id, ruleType]
          );

          if (triggered && existing.length === 0) {
            const metricLabels: Record<string, string> = {
              cpu: `CPU usage at ${avg.toFixed(1)}%`,
              error_rate: `Error rate at ${avg.toFixed(1)}%`,
              response_time: `Response time at ${avg.toFixed(0)}ms`,
            };
            const metricLabel = metricLabels[rule.metric_type] || `${rule.metric_type} = ${avg.toFixed(2)}`;
            const title = `${component.name} — ${metricLabel} (threshold: ${rule.operator}${rule.threshold})`;
            const body = `Anomaly auto-detected: ${metricLabel} exceeded threshold (${rule.operator}${rule.threshold}).`;

            await createIncident(component, ruleType, rule.severity, title, body, rule.visibility);
          } else if (!triggered && existing.length > 0) {
            await resolveIncident({ ...existing[0], component_id: component.id }, component.id);
          }
        } catch (err) {
          console.error(`[engine] Error processing rule ${rule.id} for component ${component.id}:`, err);
        }
      }
    }
  } catch (err) {
    console.error(`[engine] Metrics evaluation failed:`, err);
  }

  // Run active URL health checks
  await runHealthChecks();
}
