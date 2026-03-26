import 'dotenv/config';
import pool from './db';
import app from './app';

const PORT = parseInt(process.env.PORT || '4000');

async function waitForDb(retries = 10): Promise<void> {
  for (let i = 0; i < retries; i++) {
    try {
      await pool.query('SELECT 1');
      console.log('[api] Database connected');
      return;
    } catch (err) {
      console.log(`[api] Waiting for database... (${i + 1}/${retries})`);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
  throw new Error('Database connection failed after retries');
}

async function main() {
  await waitForDb();

  // Run migrations inline on startup
  const { default: runMigrations } = await import('./migrate-run');
  await runMigrations();

  app.listen(PORT, () => {
    console.log(`[api] Listening on port ${PORT}`);
  });
}

main().catch((err) => {
  console.error('[api] Fatal:', err);
  process.exit(1);
});
