import { Router } from 'express';
import { query, queryOne } from '../db';
import jwt from 'jsonwebtoken';
import { requireAuth } from '../middleware/auth';
import { sseManager } from '../services/sseManager';
import { sendIncidentCreated, sendIncidentResolved } from '../services/emailService';
import { dispatchWebhooks } from '../services/webhookService';

const router = Router();

async function getSubscriberEmails(componentId?: string): Promise<string[]> {
  const rows = await query<{ email: string }>(
    `SELECT DISTINCT email FROM subscriptions
     WHERE confirmed = TRUE
       AND (component_id IS NULL OR component_id = $1)`,
    [componentId || null]
  );
  return rows.map((r) => r.email);
}

async function enrichIncident(incident: Record<string, unknown>) {
  const components = await query(
    `SELECT c.id, c.name, c.status
     FROM components c
     JOIN incident_components ic ON ic.component_id = c.id
     WHERE ic.incident_id = $1`,
    [incident.id as string]
  );
  const updates = await query(
    `SELECT * FROM incident_updates WHERE incident_id = $1 ORDER BY created_at ASC`,
    [incident.id as string]
  );
  return { ...incident, components, updates };
}

// Public: list incidents
router.get('/', async (req, res, next) => {
  try {
    const { status, limit = '20', offset = '0' } = req.query as Record<string, string>;
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (status) {
      params.push(status);
      conditions.push(`i.status = $${params.length}`);
    }

    const token = req.headers.authorization?.slice(7);
    let isAdmin = false;
    if (token) {
      try { isAdmin = !!jwt.verify(token, process.env.JWT_SECRET || 'secret'); } catch {/**/}
    }

    if (!isAdmin) {
      conditions.push(`i.visibility = 'public'`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const incidents = await query(
      `SELECT i.*,
        array_agg(DISTINCT c.name) FILTER (WHERE c.name IS NOT NULL) AS component_names
       FROM incidents i
       LEFT JOIN incident_components ic ON ic.incident_id = i.id
       LEFT JOIN components c ON c.id = ic.component_id
       ${where}
       GROUP BY i.id
       ORDER BY i.created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, parseInt(limit), parseInt(offset)]
    );
    res.json(incidents);
  } catch (err) {
    next(err);
  }
});

// Public: get single incident with timeline
router.get('/:id', async (req, res, next) => {
  try {
    const incident = await queryOne<Record<string, unknown>>(
      'SELECT * FROM incidents WHERE id = $1',
      [req.params.id]
    );
    if (!incident) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.json(await enrichIncident(incident));
  } catch (err) {
    next(err);
  }
});

// Admin + processor: create incident
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { title, impact, component_ids, auto_generated, rule_type, visibility } = req.body as {
      title: string;
      impact?: string;
      component_ids?: string[];
      auto_generated?: boolean;
      rule_type?: string;
      visibility?: string;
    };

    if (!title) {
      res.status(400).json({ error: 'title is required' });
      return;
    }

    const incident = await queryOne<Record<string, unknown>>(
      `INSERT INTO incidents (title, impact, auto_generated, rule_type, visibility)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [title, impact || 'minor', auto_generated || false, rule_type || null, visibility || 'public']
    );

    if (!incident) throw new Error('Insert failed');

    // Link components and update their status
    if (component_ids?.length) {
      for (const cid of component_ids) {
        await query(
          'INSERT INTO incident_components (incident_id, component_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [incident.id, cid]
        );
        const statusMap: Record<string, string> = {
          critical: 'major_outage',
          major: 'partial_outage',
          minor: 'degraded_performance',
        };
        const compStatus = statusMap[incident.impact as string] || 'degraded_performance';
        await query(
          'UPDATE components SET status = $1, updated_at = NOW() WHERE id = $2',
          [compStatus, cid]
        );
      }
    }

    // Auto-add initial timeline entry
    await query(
      `INSERT INTO incident_updates (incident_id, status, body)
       VALUES ($1, 'investigating', $2)`,
      [incident.id, `Incident detected: ${title}. We are investigating.`]
    );

    const enriched = await enrichIncident(incident);
    sseManager.broadcast('incident.created', enriched);

    // Send email notifications
    const emails = await getSubscriberEmails(component_ids?.[0]);
    const firstComp = enriched.components as Array<{ name: string }>;
    
    sendIncidentCreated({
      to: emails,
      incidentTitle: title,
      incidentId: incident.id as string,
      impact: incident.impact as string,
      componentName: firstComp[0]?.name,
    }).catch((e) => console.error('[email] send failed:', e));
    
    // Dispatch webhooks
    dispatchWebhooks({
      event: 'incident_created',
      incident: { 
        id: incident.id, 
        title, 
        impact: incident.impact || 'minor', 
        component: firstComp[0]?.name || 'Global System' 
      }
    }).catch((e) => console.error('[webhook dispatch]', e));

    res.status(201).json(enriched);
  } catch (err) {
    next(err);
  }
});

// Admin: update incident status / title
router.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    const { title, status, impact, visibility } = req.body as {
      title?: string;
      status?: string;
      impact?: string;
      visibility?: string;
    };

    const validStatuses = ['investigating', 'identified', 'monitoring', 'resolved'];
    if (status && !validStatuses.includes(status)) {
      res.status(400).json({ error: `Invalid status` });
      return;
    }

    const resolvedAt = status === 'resolved' ? new Date().toISOString() : undefined;

    const incident = await queryOne<Record<string, unknown>>(
      `UPDATE incidents
       SET
         title       = COALESCE($2, title),
         status      = COALESCE($3, status),
         impact      = COALESCE($4, impact),
         visibility  = COALESCE($5, visibility),
         resolved_at = CASE WHEN $3 = 'resolved' THEN NOW() ELSE resolved_at END,
         updated_at  = NOW()
       WHERE id = $1
       RETURNING *`,
      [req.params.id, title, status, impact, visibility]
    );

    if (!incident) {
      res.status(404).json({ error: 'Not found' });
      return;
    }

    // If resolved, restore component statuses to operational
    if (status === 'resolved') {
      await query(
        `UPDATE components SET status = 'operational', updated_at = NOW()
         WHERE id IN (
           SELECT component_id FROM incident_components WHERE incident_id = $1
         )`,
        [req.params.id]
      );
    }

    // Add timeline update
    if (status || title) {
      await query(
        `INSERT INTO incident_updates (incident_id, status, body)
         VALUES ($1, $2, $3)`,
        [
          req.params.id,
          status || incident.status,
          status === 'resolved'
            ? 'This incident has been resolved.'
            : `Status updated to ${status || incident.status}.`,
        ]
      );
    }

    const enriched = await enrichIncident(incident);
    sseManager.broadcast('incident.updated', enriched);

    // Send resolution email and dispatch webhooks
    if (status === 'resolved') {
      const components = enriched.components as Array<{ id: string, name: string }>;
      const emails = await getSubscriberEmails(components[0]?.id);
      
      sendIncidentResolved({
        to: emails,
        incidentTitle: incident.title as string,
        incidentId: incident.id as string,
      }).catch((e) => console.error('[email] send failed:', e));
      
      dispatchWebhooks({
        event: 'incident_resolved',
        incident: { 
          id: incident.id, 
          title: incident.title 
        }
      }).catch((e) => console.error('[webhook dispatch]', e));
    }

    res.json(enriched);
  } catch (err) {
    next(err);
  }
});

// Admin: add timeline update
router.post('/:id/updates', requireAuth, async (req, res, next) => {
  try {
    const { body, status } = req.body as { body: string; status?: string };
    if (!body) {
      res.status(400).json({ error: 'body is required' });
      return;
    }

    const incident = await queryOne<{ status: string }>(
      'SELECT status FROM incidents WHERE id = $1',
      [req.params.id]
    );
    if (!incident) {
      res.status(404).json({ error: 'Incident not found' });
      return;
    }

    const update = await queryOne(
      `INSERT INTO incident_updates (incident_id, status, body, created_by)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [req.params.id, status || incident.status, body, req.user?.sub]
    );

    if (status) {
      await query(
        'UPDATE incidents SET status = $1, updated_at = NOW() WHERE id = $2',
        [status, req.params.id]
      );
    }

    sseManager.broadcast('incident.update_added', { incidentId: req.params.id, update });
    res.status(201).json(update);
  } catch (err) {
    next(err);
  }
});

// Admin: delete single incident
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    await query('DELETE FROM incident_components WHERE incident_id = $1', [req.params.id]);
    await query('DELETE FROM incident_updates WHERE incident_id = $1', [req.params.id]);
    await query('DELETE FROM incidents WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// Admin: batch delete incidents
router.post('/batch-delete', requireAuth, async (req, res, next) => {
  try {
    const { ids } = req.body as { ids: string[] };
    if (!Array.isArray(ids) || ids.length === 0) {
       res.status(400).json({ error: 'ids array is required' });
       return;
    }
    // PostgreSQL array syntax with ANY
    await query('DELETE FROM incident_components WHERE incident_id = ANY($1::uuid[])', [ids]);
    await query('DELETE FROM incident_updates WHERE incident_id = ANY($1::uuid[])', [ids]);
    await query('DELETE FROM incidents WHERE id = ANY($1::uuid[])', [ids]);
    res.json({ success: true, count: ids.length });
  } catch (err) {
    next(err);
  }
});

export default router;
