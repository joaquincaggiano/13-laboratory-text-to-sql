import type { Column } from "../types.ts";

// What the business means by its words. The schema says which columns exist; this says how to count.
export const BUSINESS_RULES = [
  "Sales, revenue (facturación) and units sold exclude orders whose status is 'canceled'.",
  "Revenue is SUM(order_items.amount * order_items.unit_price), in Argentine pesos (ARS).",
  "Anything sold uses order_items.unit_price (the price on the sale date); products.price is today's list price.",
  "An order's total is the revenue of its items; the average ticket is the average of order totals, not of items.",
  "An order's date is orders.order_date. Quarters are calendar quarters.",
  "orders.status is one of: paid, sent, canceled.",
  "Data values (product names, categories, provinces, client names) are in Spanish, e.g. 'Buenos Aires', 'Córdoba'.",
];

export function formatSchema(columns: Column[]): string {
  const tables = Map.groupBy(columns, (column) => column.table);
  return [...tables]
    .map(([table, cols]) =>
      [table, ...cols.map((c) => `  ${c.column} ${c.type}`)].join("\n"),
    )
    .join("\n\n");
}

export function draftPrompt(schema: Column[], today: string): string {
  return [
    `You translate questions about a store's sales into one PostgreSQL query. Today is ${today}.`,
    "Schema (these are the only tables you can use):",
    formatSchema(schema),
    "Business rules:",
    ...BUSINESS_RULES.map((rule) => `- ${rule}`),
    "Choose the route first:",
    '- "sql" when the answer must be computed from these tables: count, sum, average, filter, sort or rank.',
    '- "documents" when the answer is written text (policies, returns, warranties, shipping, how-tos) or these tables cannot answer it. Then sql is null.',
    "Query rules: a single read-only SELECT (WITH is allowed), no comments, no semicolons. Alias every output column. Return only the columns the question asks for. Do not round numbers.",
  ].join("\n");
}

export const ANSWER_PROMPT = [
  "Answer the question only with the query result, in the user's language.",
  "Copy every number exactly as it appears in the result: do not recompute, convert or round it.",
  "If the result has no rows, say that no data matched.",
  "If the result is truncated, say that only the first rows are shown.",
  "Do not write the SQL.",
].join(" ");
