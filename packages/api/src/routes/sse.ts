import { Router } from 'express';
import { sseManager } from '../services/sseManager';

const router = Router();

router.get('/', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  // Initial ping to confirm connection
  res.write('event: connected\ndata: {}\n\n');

  sseManager.addClient(res);

  // Keepalive ping every 30s
  const interval = setInterval(() => {
    try {
      res.write(':ping\n\n');
    } catch {
      clearInterval(interval);
    }
  }, 30_000);

  req.on('close', () => {
    clearInterval(interval);
    sseManager.removeClient(res);
  });
});

export default router;
