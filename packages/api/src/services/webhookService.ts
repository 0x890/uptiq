import { query } from '../db';

interface Webhook {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
}

export async function dispatchWebhooks(payload: any): Promise<void> {
  try {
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
  } catch (err) {
    console.error(`[webhook] Failed to fetch webhooks from DB:`, err);
  }
}
