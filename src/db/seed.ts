import { readFile } from "node:fs/promises";
import pg from "pg";
import { ADMIN_DATABASE_URL } from "../config/config.ts";

// The only place the admin connection is used: loading data.sql.
const sql = await readFile(new URL("../../data.sql", import.meta.url), "utf8");
const client = new pg.Client({ connectionString: ADMIN_DATABASE_URL });
await client.connect();
try {
  await client.query(sql);
  console.log("data.sql loaded");
} finally {
  await client.end();
}
