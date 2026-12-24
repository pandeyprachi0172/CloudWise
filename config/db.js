/**
 * Neon PostgreSQL Database Connection
 * Reads connection string strictly from process.env.DATABASE_URL.
 */
let pool = null;

function getPool() {
  if (!process.env.DATABASE_URL) {
    return null;
  }
  if (!pool) {
    const { Pool } = require("pg");
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    });
  }
  return pool;
}

const CREATE_SCENARIOS_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS scenarios (
    id SERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    variant_number INTEGER NOT NULL DEFAULT 27,
    workload_inputs JSONB NOT NULL,
    service_recommendation JSONB NOT NULL,
    deployment_recommendation JSONB NOT NULL,
    cost_breakdown JSONB NOT NULL,
    scaling_results JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  );
`;

async function ensureSchema() {
  const db = getPool();
  if (!db) {
    throw new Error("DATABASE_URL is not configured.");
  }
  await db.query(CREATE_SCENARIOS_TABLE_SQL);
}

module.exports = {
  getPool,
  ensureSchema,
  CREATE_SCENARIOS_TABLE_SQL,
};
