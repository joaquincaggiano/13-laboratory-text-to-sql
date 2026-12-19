import pg from "pg";
import { MAX_ROWS, STATEMENT_TIMEOUT } from "../config/config.ts";
import { getPool } from "./pool.ts";
import type { PlanNode, SandboxResult } from "../types.ts";

const DATE_OID = 1082;
// Dates stay as 'YYYY-MM-DD' text: pg would turn them into a local-time Date and shift the day.
const RAW_DATES = {
  getTypeParser: (oid: number, format?: "text" | "binary") =>
    oid === DATE_OID
      ? (value: string) => value
      : pg.types.getTypeParser(oid, format),
};

export const trimStatement = (sql: string): string =>
  sql.trim().replace(/;\s*$/, "");

// Read-only transaction with a timeout. ROLLBACK always, whether it went well or not.
async function inReadOnlyTransaction<T>(
  run: (client: pg.PoolClient) => Promise<T>,
): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN READ ONLY");
    await client.query(`SET LOCAL statement_timeout = '${STATEMENT_TIMEOUT}'`);
    return await run(client);
  } finally {
    await client.query("ROLLBACK").catch(() => undefined);
    client.release();
  }
}

// EXPLAIN without ANALYZE plans the query but never executes it.
export async function explainQuery(sql: string): Promise<PlanNode> {
  return inReadOnlyTransaction(async (client) => {
    const { rows } = await client.query<{ "QUERY PLAN": { Plan: PlanNode }[] }>(
      `EXPLAIN (FORMAT JSON) ${trimStatement(sql)}`,
    );
    return rows[0]["QUERY PLAN"][0].Plan;
  });
}

export async function runSandboxed(sql: string): Promise<SandboxResult> {
  return inReadOnlyTransaction(async (client) => {
    const result = await client.query({
      text: `SELECT * FROM (${trimStatement(sql)}) AS sandbox LIMIT ${MAX_ROWS + 1}`,
      rowMode: "array",
      types: RAW_DATES,
    });

    const truncated = result.rows.length > MAX_ROWS;

    return {
      columns: result.fields.map((field) => field.name),
      rows: result.rows.slice(0, MAX_ROWS),
      truncated,
    };
  });
}
