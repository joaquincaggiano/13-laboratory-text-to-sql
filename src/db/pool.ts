import pg from "pg";
import { DATABASE_URL } from "../config/config.ts";

// The pipeline only ever connects as the read-only user (DATABASE_URL). Never the admin.
let pool: pg.Pool | undefined;

export function getPool(): pg.Pool {
  pool ??= new pg.Pool({ connectionString: DATABASE_URL });
  return pool;
}

export async function closePool(): Promise<void> {
  await pool?.end();
  pool = undefined;
}

// SQLSTATE of a database error, or null for anything else (network, bug).
export function sqlState(error: unknown): string | null {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" && /^[0-9A-Z]{5}$/.test(code) ? code : null;
}
