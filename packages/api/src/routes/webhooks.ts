import { Router, Request, Response, NextFunction } from 'express';
import { query, queryOne } from '../db';
import { requireAuth } from '../middleware/auth';

const router = Router();

// Admin: list all webhooks
router.get('/', requireAuth, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const webhooks = await query(`
      SELECT * FROM webhooks
      ORDER BY created_at DESC
    `);
    res.json(webhooks);
  } catch (err) {
    next(err);
  }
});

// Admin: create webhook
router.post('/', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, url, enabled } = req.body;

    if (!name || !url) {
      res.status(400).json({ error: 'name and url are required' });
      return;
    }

    const hook = await queryOne(
      `INSERT INTO webhooks (name, url, enabled)
       VALUES ($1, $2, COALESCE($3, true))
       RETURNING *`,
      [name, url, enabled]
    );

    res.status(201).json(hook);
  } catch (err) {
    next(err);
  }
});

// Admin: update webhook
router.patch('/:id', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, url, enabled } = req.body;

    const hook = await queryOne(
      `UPDATE webhooks
       SET
         name    = COALESCE($2, name),
         url     = COALESCE($3, url),
         enabled = COALESCE($4, enabled)
       WHERE id = $1
       RETURNING *`,
      [req.params.id, name, url, enabled]
    );

    if (!hook) {
      res.status(404).json({ error: 'Not found' });
      return;
    }

    res.json(hook);
  } catch (err) {
    next(err);
  }
});

// Admin: delete webhook
router.delete('/:id', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await queryOne(
      'DELETE FROM webhooks WHERE id = $1 RETURNING id',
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
