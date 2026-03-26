import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { errorHandler } from './middleware/errorHandler';
import { query } from './db';
import authRouter from './routes/auth';
import componentsRouter from './routes/components';
import incidentsRouter from './routes/incidents';
import metricsRouter from './routes/metrics';
import subscriptionsRouter from './routes/subscriptions';
import sseRouter from './routes/sse';
import healthChecksRouter from './routes/health_checks';
import webhooksRouter from './routes/webhooks';

const app = express();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

app.use('/auth', authRouter);
app.use('/components', componentsRouter);
app.use('/incidents', incidentsRouter);
app.use('/metrics', metricsRouter);
app.use('/subscriptions', subscriptionsRouter);
app.use('/sse', sseRouter);
app.use('/health-checks', healthChecksRouter);
app.use('/webhooks', webhooksRouter);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', ts: new Date().toISOString() });
});

// Public summary endpoint used by frontend SSR
app.get('/status', async (_req, res, next) => {
  try {
    const components = await query(
      'SELECT id, name, status, display_order FROM components ORDER BY display_order ASC'
    );
    const incidents = await query(
      `SELECT i.*, array_agg(c.name) FILTER (WHERE c.name IS NOT NULL) AS component_names
       FROM incidents i
       LEFT JOIN incident_components ic ON ic.incident_id = i.id
       LEFT JOIN components c ON c.id = ic.component_id
       WHERE i.status != 'resolved'
       GROUP BY i.id
       ORDER BY i.created_at DESC`
    );
    res.json({
      components,
      active_incidents: incidents,
    });
  } catch (err) {
    next(err);
  }
});

app.use(errorHandler);

export default app;
