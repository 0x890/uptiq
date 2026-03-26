import pool from './db';
import bcrypt from 'bcryptjs';

const schema = `
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email       VARCHAR(255) NOT NULL UNIQUE,
  password    TEXT NOT NULL,
  role        VARCHAR(20) NOT NULL DEFAULT 'admin',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS components (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(255) NOT NULL,
  description   TEXT,
  hardware_details TEXT,
  status        VARCHAR(30) NOT NULL DEFAULT 'operational',
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS incidents (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title           VARCHAR(500) NOT NULL,
  status          VARCHAR(30) NOT NULL DEFAULT 'investigating',
  impact          VARCHAR(30) NOT NULL DEFAULT 'minor',
  auto_generated  BOOLEAN NOT NULL DEFAULT FALSE,
  rule_type       VARCHAR(50),
  visibility      VARCHAR(20) NOT NULL DEFAULT 'public',
  resolved_at     TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS incident_components (
  incident_id   UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  component_id  UUID NOT NULL REFERENCES components(id) ON DELETE CASCADE,
  PRIMARY KEY (incident_id, component_id)
);

CREATE TABLE IF NOT EXISTS incident_updates (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id  UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  status       VARCHAR(30) NOT NULL,
  body         TEXT NOT NULL,
  created_by   UUID REFERENCES users(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS metrics (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  component_id  UUID NOT NULL REFERENCES components(id) ON DELETE CASCADE,
  metric_type   VARCHAR(50) NOT NULL,
  value         NUMERIC(10, 4) NOT NULL,
  unit          VARCHAR(20),
  recorded_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_metrics_component_time
  ON metrics (component_id, recorded_at DESC);

CREATE TABLE IF NOT EXISTS alert_rules (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  component_id    UUID REFERENCES components(id) ON DELETE CASCADE,
  metric_type     VARCHAR(50) NOT NULL,
  operator        VARCHAR(5) NOT NULL DEFAULT '>',
  threshold       NUMERIC(10, 4) NOT NULL,
  window_minutes  INTEGER NOT NULL,
  severity        VARCHAR(50) NOT NULL,
  enabled         BOOLEAN DEFAULT true,
  visibility      VARCHAR(20) DEFAULT 'private',
  created_at      TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         VARCHAR(255) NOT NULL,
  component_id  UUID REFERENCES components(id) ON DELETE SET NULL,
  confirmed     BOOLEAN NOT NULL DEFAULT FALSE,
  token         TEXT NOT NULL UNIQUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(email, component_id)
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS health_checks (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  component_id     UUID REFERENCES components(id) ON DELETE CASCADE,
  name             VARCHAR(255) NOT NULL,
  url              TEXT NOT NULL,
  interval_minutes INTEGER NOT NULL DEFAULT 5,
  timeout_seconds  INTEGER NOT NULL DEFAULT 10,
  enabled          BOOLEAN DEFAULT true,
  status           VARCHAR(30) NOT NULL DEFAULT 'up',
  last_checked_at  TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS webhooks (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(255) NOT NULL,
  url         TEXT NOT NULL,
  enabled     BOOLEAN DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE components ADD COLUMN IF NOT EXISTS hardware_details TEXT;
`;

async function seed() {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin1234!';

  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [adminEmail]);
  if (existing.rows.length === 0) {
    const hash = await bcrypt.hash(adminPassword, 10);
    await pool.query(
      'INSERT INTO users (email, password, role) VALUES ($1, $2, $3)',
      [adminEmail, hash, 'admin']
    );
    console.log(`[migrate] Admin user created: ${adminEmail}`);
  }

  // Seed sample components
  const compCount = await pool.query('SELECT COUNT(*) FROM components');
  if (parseInt(compCount.rows[0].count) === 0) {
    await pool.query(`
      INSERT INTO components (name, description, status, display_order) VALUES
        ('API Gateway',     'Main API entry point',       'operational', 0),
        ('Web App',         'Customer-facing application', 'operational', 1),
        ('Database',        'Primary PostgreSQL cluster',  'operational', 2),
        ('Background Jobs', 'Async processing workers',    'operational', 3)
    `);
    console.log('[migrate] Sample components seeded');

    // Seed alert rules for each component
    const components = await pool.query('SELECT id FROM components');
    // The original loop is replaced by specific inserts using the first two component IDs
    if (components.rows.length >= 2) {
      await pool.query(`
        INSERT INTO alert_rules (component_id, metric_type, operator, threshold, window_minutes, severity, visibility) VALUES
        ('${components.rows[0].id}', 'cpu', '>', 80, 5, 'major', 'private'),
        ('${components.rows[0].id}', 'error_rate', '>', 5, 2, 'critical', 'public'),
        ('${components.rows[1].id}', 'response_time', '>', 1000, 10, 'minor', 'public')
      `);
    } else {
      console.warn('[migrate] Not enough components to seed specific alert rules. At least 2 components are needed.');
    }
    console.log('[migrate] Sample alert rules seeded');
  }
}

async function main() {
  console.log('[migrate] Running schema migrations...');
  await pool.query(schema);
  console.log('[migrate] Schema applied');
  await seed();
  console.log('[migrate] Done');
  await pool.end();
}

main().catch((err) => {
  console.error('[migrate] Failed:', err);
  process.exit(1);
});
