const { Pool } = require("pg");

// Render gives us a single DATABASE_URL (safe to parse as a URL — it never
// has special characters in the password). Locally, a plain password often
// does have characters like @ or # that break URL parsing, so local dev
// uses separate PGHOST/PGUSER/etc. fields instead, which never need
// encoding.
const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_URL.includes("localhost") ? false : { rejectUnauthorized: false },
    })
  : new Pool({
      host: process.env.PGHOST || "localhost",
      port: process.env.PGPORT ? Number(process.env.PGPORT) : 5432,
      database: process.env.PGDATABASE || "watchtower",
      user: process.env.PGUSER || "postgres",
      password: process.env.PGPASSWORD || "",
    });

const SCHEMA = `
CREATE TABLE IF NOT EXISTS checks (
  id BIGSERIAL PRIMARY KEY,
  target_name TEXT NOT NULL,
  target_url TEXT NOT NULL,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_up BOOLEAN NOT NULL,
  status_code INTEGER,
  response_ms INTEGER,
  cert_days_remaining INTEGER,
  security_score INTEGER,
  missing_headers TEXT[],
  error TEXT
);
CREATE INDEX IF NOT EXISTS checks_target_checked_at_idx ON checks (target_name, checked_at DESC);
`;

async function ensureSchema() {
  await pool.query(SCHEMA);
}

async function insertCheck(result) {
  await pool.query(
    `INSERT INTO checks
      (target_name, target_url, is_up, status_code, response_ms, cert_days_remaining, security_score, missing_headers, error)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [
      result.name,
      result.url,
      result.isUp,
      result.statusCode ?? null,
      result.responseMs ?? null,
      result.certDaysRemaining ?? null,
      result.securityScore ?? null,
      result.missingHeaders ?? null,
      result.error ?? null,
    ]
  );
}

// The latest check for every target, plus the last 24h of response times
// for the little sparkline on the dashboard.
async function latestStatus() {
  const { rows: latest } = await pool.query(`
    SELECT DISTINCT ON (target_name) *
    FROM checks
    ORDER BY target_name, checked_at DESC
  `);

  const { rows: history } = await pool.query(`
    SELECT target_name, checked_at, response_ms, is_up
    FROM checks
    WHERE checked_at > now() - interval '24 hours'
    ORDER BY checked_at ASC
  `);

  return { latest, history };
}

module.exports = { pool, ensureSchema, insertCheck, latestStatus };
