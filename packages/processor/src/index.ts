import 'dotenv/config';
import pool from './db';
import { run } from './engine';

const POLL_INTERVAL = parseInt(process.env.POLL_INTERVAL_MS || '30000');

async function waitForDb(retries = 20): Promise<void> {
  for (let i = 0; i < retries; i++) {
    try {
      await pool.query('SELECT 1');
      console.log('[processor] Database connected');
      return;
    } catch {
      console.log(`[processor] Waiting for database... (${i + 1}/${retries})`);
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
  throw new Error('Database not available');
}

async function waitForApi(retries = 20): Promise<void> {
  const apiUrl = process.env.API_URL || 'http://localhost:4000';
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(`${apiUrl}/health`);
      if (res.ok) {
        console.log('[processor] API ready');
        return;
      }
    } catch {}
    console.log(`[processor] Waiting for API... (${i + 1}/${retries})`);
    await new Promise((r) => setTimeout(r, 5000));
  }
  console.warn('[processor] API not reachable, proceeding anyway');
}

async function main() {
  await waitForDb();
  await waitForApi();

  console.log(`[processor] Starting anomaly detection loop (interval: ${POLL_INTERVAL}ms)`);

  // Run immediately on startup
  run().catch((e) => console.error('[processor] Run error:', e));

  // Then on interval
  setInterval(() => {
    run().catch((e) => console.error('[processor] Run error:', e));
  }, POLL_INTERVAL);
}

main().catch((err) => {
  console.error('[processor] Fatal:', err);
  process.exit(1);
});
