import { Router } from 'express';
import { randomUUID } from 'crypto';
import { query, queryOne } from '../db';
import { requireAuth } from '../middleware/auth';
import { sendConfirmation } from '../services/emailService';

const router = Router();

// Public: subscribe
router.post('/', async (req, res, next) => {
  try {
    const { email, component_id } = req.body as { email: string; component_id?: string };

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Valid email is required' });
      return;
    }

    const token = randomUUID();

    // Upsert — if already subscribed but not confirmed, resend confirmation
    const existing = await queryOne<{ confirmed: boolean; token: string }>(
      `SELECT confirmed, token FROM subscriptions
       WHERE email = $1 AND (component_id = $2 OR (component_id IS NULL AND $2 IS NULL))`,
      [email, component_id || null]
    );

    if (existing?.confirmed) {
      res.json({ message: 'Already subscribed' });
      return;
    }

    if (existing) {
      sendConfirmation({ to: email, token: existing.token }).catch((e) =>
        console.error('[email]', e)
      );
      res.json({ message: 'Confirmation email resent' });
      return;
    }

    await query(
      `INSERT INTO subscriptions (email, component_id, token)
       VALUES ($1, $2, $3)`,
      [email, component_id || null, token]
    );

    sendConfirmation({ to: email, token }).catch((e) => console.error('[email]', e));
    res.status(201).json({ message: 'Check your email to confirm your subscription' });
  } catch (err) {
    next(err);
  }
});

// Public: confirm via email link
router.get('/confirm', async (req, res, next) => {
  try {
    const { token } = req.query as { token?: string };
    if (!token) {
      res.status(400).send('Missing token');
      return;
    }

    const result = await query(
      `UPDATE subscriptions SET confirmed = TRUE WHERE token = $1 AND confirmed = FALSE RETURNING id`,
      [token]
    );

    if (!result.length) {
      res.status(400).send('Invalid or already confirmed token');
      return;
    }

    res.redirect(`${process.env.APP_URL || 'http://localhost:3000'}/?subscribed=true`);
  } catch (err) {
    next(err);
  }
});

// Public: unsubscribe via token
router.delete('/unsubscribe', async (req, res, next) => {
  try {
    const { token } = req.query as { token?: string };
    if (!token) {
      res.status(400).json({ error: 'Token required' });
      return;
    }
    await query('DELETE FROM subscriptions WHERE token = $1', [token]);
    res.json({ message: 'Unsubscribed successfully' });
  } catch (err) {
    next(err);
  }
});

// Admin: list subscriptions
router.get('/', requireAuth, async (_req, res, next) => {
  try {
    const subs = await query(`
      SELECT s.*, c.name AS component_name
      FROM subscriptions s
      LEFT JOIN components c ON c.id = s.component_id
      ORDER BY s.created_at DESC
    `);
    res.json(subs);
  } catch (err) {
    next(err);
  }
});

export default router;
