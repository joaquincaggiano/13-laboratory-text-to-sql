import { ALLOWED_TABLES } from "../config/config.ts";
import { getPool } from "./pool.ts";
import type { Column } from "../types.ts";

// Written by hand, never by the LLM: the model only sees what is really in the database.
export async function describeTables(): Promise<Column[]> {
  const { rows } = await getPool().query<Column>(
    `SELECT table_name AS "table", column_name AS "column", data_type AS type
     FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = ANY($1::text[])
     ORDER BY array_position($1::text[], table_name::text), ordinal_position`,
    [ALLOWED_TABLES],
  );
  const missing = ALLOWED_TABLES.filter(
    (table) => !rows.some((row) => row.table === table),
  );
  if (missing.length > 0)
    throw new Error(
      `Missing tables: ${missing.join(", ")}. Load the data first: npm run db:load`,
    );
  return rows;
}
