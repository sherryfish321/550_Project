import pg from 'pg';
import { getOptionalEnv, getRequiredEnv, getSafeDbConfigSummary } from './env.js';

const { Pool } = pg;

const host = getRequiredEnv('PGHOST');
const sslMode = getOptionalEnv('PGSSLMODE');
const shouldUseSsl =
  sslMode === 'require' ||
  getOptionalEnv('NODE_ENV') === 'production' ||
  host.includes('amazonaws.com');

export const dbConfig = {
  host,
  database: getRequiredEnv('PGDATABASE'),
  user: getRequiredEnv('PGUSER'),
  password: getRequiredEnv('PGPASSWORD'),
  port: Number(getOptionalEnv('PGPORT', '5432')),
  ssl: shouldUseSsl ? { rejectUnauthorized: false } : false,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 30000,
  max: 10,
  allowExitOnIdle: false,
  keepAlive: true,
  application_name: 'eatatpenn-webapp',
  query_timeout: 10000,
  statement_timeout: 10000
};

export const pool = new Pool(dbConfig);

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

export async function getDbDiagnostics() {
  const summary = getSafeDbConfigSummary();

  try {
    const result = await pool.query(`
      SELECT
        current_database() AS current_database,
        current_user AS current_user,
        current_schema() AS current_schema
    `);

    return {
      ok: true,
      config: summary,
      connection: result.rows[0]
    };
  } catch (error) {
    return {
      ok: false,
      config: summary,
      error: error.message
    };
  }
}
