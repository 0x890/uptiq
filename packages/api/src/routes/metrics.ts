import { Router, Request, Response, NextFunction } from 'express';
import { query, queryOne } from '../db';
import { requireAuth, requireServiceKey } from '../middleware/auth';

const router = Router();

// Processor / agents push metrics here (service key auth)
router.post('/', requireServiceKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { component_id, metric_type, value, unit } = req.body as {
      component_id: string;
      metric_type: string;
      value: number;
      unit?: string;
    };

    if (!component_id || !metric_type || value === undefined) {
      res.status(400).json({ error: 'component_id, metric_type, and value are required' });
      return;
    }

    await query(
      `INSERT INTO metrics (component_id, metric_type, value, unit)
       VALUES ($1, $2, $3, $4)`,
      [component_id, metric_type, value, unit || null]
    );

    res.status(201).json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Bulk ingestion (array of metrics)
router.post('/bulk', requireServiceKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const metrics = req.body as Array<{
      component_id: string;
      metric_type: string;
      value: number;
      unit?: string;
    }>;

    if (!Array.isArray(metrics) || metrics.length === 0) {
      res.status(400).json({ error: 'Expected array of metrics' });
      return;
    }

    for (const m of metrics) {
      await query(
        `INSERT INTO metrics (component_id, metric_type, value, unit)
         VALUES ($1, $2, $3, $4)`,
        [m.component_id, m.metric_type, m.value, m.unit || null]
      );
    }

    res.status(201).json({ ok: true, count: metrics.length });
  } catch (err) {
    next(err);
  }
});

// Admin: Check Agent Setup Status
router.get('/agent-status', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const row = await queryOne<{ recorded_at: Date }>('SELECT recorded_at FROM metrics ORDER BY recorded_at DESC LIMIT 1');
    if (!row) {
      res.json({ connected: false, last_seen: null });
      return;
    }
    const diff = Date.now() - new Date(row.recorded_at).getTime();
    res.json({ connected: diff < 6 * 60 * 1000, last_seen: row.recorded_at }); // 6 mins threshold
  } catch (err) {
    next(err);
  }
});

// Admin: query metrics for a component
router.get('/', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { component_id, metric_type, from, to, limit = '100' } = req.query as Record<string, string>;

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (component_id) {
      params.push(component_id);
      conditions.push(`component_id = $${params.length}`);
    }
    if (metric_type) {
      params.push(metric_type);
      conditions.push(`metric_type = $${params.length}`);
    }
    if (from) {
      params.push(from);
      conditions.push(`recorded_at >= $${params.length}`);
    }
    if (to) {
      params.push(to);
      conditions.push(`recorded_at <= $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const metrics = await query(
      `SELECT * FROM metrics ${where}
       ORDER BY recorded_at DESC
       LIMIT $${params.length + 1}`,
      [...params, parseInt(limit)]
    );

    res.json(metrics);
  } catch (err) {
    next(err);
  }
});

// Admin: get alert rules
router.get('/rules', requireAuth, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const rules = await query(`
      SELECT ar.*, c.name AS component_name
      FROM alert_rules ar
      LEFT JOIN components c ON c.id = ar.component_id
      ORDER BY ar.created_at ASC
    `);
    res.json(rules);
  } catch (err) {
    next(err);
  }
});

// Public: get historical metrics for public rules
router.get('/public', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const publicRules = await query(`
      SELECT ar.id, ar.component_id, ar.metric_type, c.name as component_name
      FROM alert_rules ar
      LEFT JOIN components c ON c.id = ar.component_id
      WHERE ar.visibility = 'public' AND ar.enabled = true
    `);
    
    const charts = [];
    for (const rule of publicRules) {
      if (!rule.component_id) continue;
      const data = await query(`
        SELECT recorded_at, value
        FROM metrics
        WHERE component_id = $1 AND metric_type = $2
          AND recorded_at >= NOW() - INTERVAL '24 HOURS'
        ORDER BY recorded_at ASC
      `, [rule.component_id, rule.metric_type]);
      
      charts.push({
        rule_id: rule.id,
        component_id: rule.component_id,
        component_name: rule.component_name,
        metric_type: rule.metric_type,
        data: data,
      });
    }
    res.json(charts);
  } catch (err) {
    next(err);
  }
});

// Admin: create alert rule
router.post('/rules', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { component_id, metric_type, operator, threshold, window_minutes, severity, visibility } = req.body as {
      component_id?: string;
      metric_type: string;
      operator: string;
      threshold: number;
      window_minutes?: number;
      severity?: string;
      visibility?: string;
    };

    const rule = await query(
      `INSERT INTO alert_rules (component_id, metric_type, operator, threshold, window_minutes, severity, visibility)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [component_id || null, metric_type, operator, threshold, window_minutes || 5, severity || 'minor', visibility || 'private']
    );

    res.status(201).json(rule[0]);
  } catch (err) {
    next(err);
  }
});

// Admin: toggle or edit alert rule
router.patch('/rules/:id', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { enabled, threshold, window_minutes, severity, component_id, metric_type, operator, visibility } = req.body as {
      enabled?: boolean;
      threshold?: number;
      window_minutes?: number;
      severity?: string;
      component_id?: string;
      metric_type?: string;
      operator?: string;
      visibility?: string;
    };

    const rule = await query(
      `UPDATE alert_rules
       SET
         component_id   = COALESCE($2, component_id),
         metric_type    = COALESCE($3, metric_type),
         operator       = COALESCE($4, operator),
         visibility     = COALESCE($5, visibility),
         enabled        = COALESCE($6, enabled),
         threshold      = COALESCE($7, threshold),
         window_minutes = COALESCE($8, window_minutes),
         severity       = COALESCE($9, severity)
       WHERE id = $1
       RETURNING *`,
      [req.params.id, component_id, metric_type, operator, visibility, enabled, threshold, window_minutes, severity]
    );

    if (!rule.length) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.json(rule[0]);
  } catch (err) {
    next(err);
  }
});

// Admin: delete alert rule
router.delete('/rules/:id', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rule = await query('DELETE FROM alert_rules WHERE id = $1 RETURNING *', [req.params.id]);
    if (!rule.length) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.json({ ok: true, deleted: rule[0] });
  } catch (err) {
    next(err);
  }
});

export default router;
