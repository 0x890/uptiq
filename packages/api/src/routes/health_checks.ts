import { Router, Request, Response, NextFunction } from 'express';
import { query, queryOne } from '../db';
import { requireAuth } from '../middleware/auth';

const router = Router();

// Admin: list all health checks
router.get('/', requireAuth, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const checks = await query(`
      SELECT * FROM health_checks
      ORDER BY created_at DESC
    `);
    res.json(checks);
  } catch (err) {
    next(err);
  }
});

// Admin: create health check
router.post('/', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { component_id, name, url, interval_minutes, timeout_seconds, enabled } = req.body;

    if (!name || !url) {
      res.status(400).json({ error: 'name and url are required' });
      return;
    }

    const check = await queryOne(
      `INSERT INTO health_checks (component_id, name, url, interval_minutes, timeout_seconds, enabled)
       VALUES ($1, $2, $3, $4, $5, COALESCE($6, true))
       RETURNING *`,
      [component_id || null, name, url, interval_minutes || 5, timeout_seconds || 10, enabled]
    );

    res.status(201).json(check);
  } catch (err) {
    next(err);
  }
});

// Admin: update health check
router.patch('/:id', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { component_id, name, url, interval_minutes, timeout_seconds, enabled, status } = req.body;

    const check = await queryOne(
      `UPDATE health_checks
       SET
         component_id     = COALESCE($2, component_id),
         name             = COALESCE($3, name),
         url              = COALESCE($4, url),
         interval_minutes = COALESCE($5, interval_minutes),
         timeout_seconds  = COALESCE($6, timeout_seconds),
         enabled          = COALESCE($7, enabled),
         status           = COALESCE($8, status)
       WHERE id = $1
       RETURNING *`,
      [req.params.id, component_id === '' ? null : component_id, name, url, interval_minutes, timeout_seconds, enabled, status]
    );

    if (!check) {
      res.status(404).json({ error: 'Not found' });
      return;
    }

    res.json(check);
  } catch (err) {
    next(err);
  }
});

// Admin: delete health check
router.delete('/:id', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await queryOne(
      'DELETE FROM health_checks WHERE id = $1 RETURNING id',
      [req.params.id]
    );
    if (!result) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
