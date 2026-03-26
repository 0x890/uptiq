import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'localhost',
  port: parseInt(process.env.SMTP_PORT || '1025'),
  secure: false,
  auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
});

export async function sendIncidentCreated(opts: {
  to: string[];
  incidentTitle: string;
  incidentId: string;
  impact: string;
  componentName?: string;
}): Promise<void> {
  if (opts.to.length === 0) return;
  const url = `${process.env.APP_URL || 'http://localhost:3000'}/incidents/${opts.incidentId}`;
  await transporter.sendMail({
    from: process.env.SMTP_FROM || 'noreply@uptiq.local',
    to: opts.to,
    subject: `[Uptiq] Incident: ${opts.incidentTitle}`,
    text: `A new incident has been detected.\n\nTitle: ${opts.incidentTitle}\nImpact: ${opts.impact}${opts.componentName ? `\nAffected: ${opts.componentName}` : ''}\n\nView details: ${url}`,
    html: `<div style="font-family:sans-serif;max-width:560px;margin:auto"><h2 style="color:#ef4444">🔴 New Incident Detected</h2><p><strong>${opts.incidentTitle}</strong></p><p>Impact: <strong>${opts.impact}</strong></p>${opts.componentName ? `<p>Affected: ${opts.componentName}</p>` : ''}<a href="${url}" style="display:inline-block;padding:10px 20px;background:#0f172a;color:#fff;border-radius:6px;text-decoration:none;margin-top:12px">View Incident</a></div>`,
  });
}

export async function sendIncidentResolved(opts: {
  to: string[];
  incidentTitle: string;
  incidentId: string;
}): Promise<void> {
  if (opts.to.length === 0) return;
  const url = `${process.env.APP_URL || 'http://localhost:3000'}/incidents/${opts.incidentId}`;
  await transporter.sendMail({
    from: process.env.SMTP_FROM || 'noreply@uptiq.local',
    to: opts.to,
    subject: `[Uptiq] Resolved: ${opts.incidentTitle}`,
    text: `The following incident has been automatically resolved.\n\nTitle: ${opts.incidentTitle}\n\nView details: ${url}`,
    html: `<div style="font-family:sans-serif;max-width:560px;margin:auto"><h2 style="color:#22c55e">✅ Incident Resolved</h2><p><strong>${opts.incidentTitle}</strong> has been automatically resolved.</p><a href="${url}" style="display:inline-block;padding:10px 20px;background:#0f172a;color:#fff;border-radius:6px;text-decoration:none;margin-top:12px">View Details</a></div>`,
  });
}
