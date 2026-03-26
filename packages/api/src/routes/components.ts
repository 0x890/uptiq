import { Router } from 'express';
import { query, queryOne } from '../db';
import { requireAuth } from '../middleware/auth';
import { sseManager } from '../services/sseManager';

const router = Router();

// Public: list all components with current status
router.get('/', async (_req, res, next) => {
  try {
    const components = await query(`
      SELECT id, name, description, hardware_details, status, display_order, created_at, updated_at
      FROM components
      ORDER BY display_order ASC, name ASC
    `);
    res.json(components);
  } catch (err) {
    next(err);
  }
});

// Public: get single component
router.get('/:id', async (req, res, next) => {
  try {
    const component = await queryOne(
      'SELECT * FROM components WHERE id = $1',
      [req.params.id]
    );
    if (!component) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.json(component);
  } catch (err) {
    next(err);
  }
});

// Admin: create component
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { name, description, hardware_details, display_order } = req.body as {
      name: string;
      description?: string;
      hardware_details?: string;
      display_order?: number;
    };

    if (!name) {
      res.status(400).json({ error: 'name is required' });
      return;
    }

    const maxOrder = await queryOne<{ max: string }>(
      'SELECT MAX(display_order) AS max FROM components'
    );
    const order = display_order ?? (parseInt(maxOrder?.max || '0') + 1);

    const component = await queryOne(
      `INSERT INTO components (name, description, hardware_details, display_order)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [name, description || null, hardware_details || null, order]
    );

    sseManager.broadcast('component.created', component);
    res.status(201).json(component);
  } catch (err) {
    next(err);
  }
});

// Admin: update component (status, name, etc.)
router.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    const { name, description, hardware_details, status, display_order } = req.body as {
      name?: string;
      description?: string;
      hardware_details?: string;
      status?: string;
      display_order?: number;
    };

    const validStatuses = ['operational', 'degraded_performance', 'partial_outage', 'major_outage', 'maintenance'];
    if (status && !validStatuses.includes(status)) {
      res.status(400).json({ error: `Invalid status. Valid: ${validStatuses.join(', ')}` });
      return;
    }

    const component = await queryOne(
      `UPDATE components
       SET
         name             = COALESCE($2, name),
         description      = COALESCE($3, description),
         hardware_details = COALESCE($4, hardware_details),
         status           = COALESCE($5, status),
         display_order    = COALESCE($6, display_order),
         updated_at       = NOW()
       WHERE id = $1
       RETURNING *`,
      [req.params.id, name, description, hardware_details, status, display_order]
    );

    if (!component) {
      res.status(404).json({ error: 'Not found' });
      return;
    }

    sseManager.broadcast('component.updated', component);
    res.json(component);
  } catch (err) {
    next(err);
  }
});

// Admin: delete component
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const result = await queryOne(
      'DELETE FROM components WHERE id = $1 RETURNING id',
      [req.params.id]
    );
    if (!result) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    sseManager.broadcast('component.deleted', { id: req.params.id });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
