import "dotenv/config";

// Only these tables may appear in a query plan.
export const ALLOWED_TABLES = [
  "products",
  "clients",
  "orders",
  "order_items",
] as const;

export const MAX_ROWS = 500;
// Planner "Total Cost" units: legitimate grouped joins stay far below, a cartesian product does not.
export const MAX_COST = 1_000;
export const MAX_REPAIRS = 2;
export const STATEMENT_TIMEOUT = "3s";

export const MODEL = process.env.MODEL ?? "fast";
export const DATABASE_URL = process.env.DATABASE_URL;
export const ADMIN_DATABASE_URL = process.env.ADMIN_DATABASE_URL;
