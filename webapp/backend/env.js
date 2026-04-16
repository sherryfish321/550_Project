import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const backendEnvPath = path.join(__dirname, '.env');

dotenv.config({ path: backendEnvPath });

export function getRequiredEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function getOptionalEnv(name, fallback = undefined) {
  return process.env[name] || fallback;
}

export function getSafeDbConfigSummary() {
  return {
    envPath: backendEnvPath,
    host: process.env.PGHOST || null,
    database: process.env.PGDATABASE || null,
    user: process.env.PGUSER || null,
    port: process.env.PGPORT ? Number(process.env.PGPORT) : 5432,
    sslMode: process.env.PGSSLMODE || null,
    nodeEnv: process.env.NODE_ENV || null
  };
}
