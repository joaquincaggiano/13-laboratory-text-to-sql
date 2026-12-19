import { llm } from "./llm.ts";
import { draftPrompt } from "./prompts.ts";
import type { Column, Draft } from "../types.ts";

const DRAFT_FORMAT = {
  type: "json_schema",
  json_schema: {
    name: "sql_draft",
    strict: true,
    schema: {
      type: "object",
      additionalProperties: false,
      required: ["route", "reason", "sql"],
      properties: {
        route: { type: "string", enum: ["sql", "documents"] },
        reason: { type: "string" },
        sql: { type: ["string", "null"] },
      },
    },
  },
} as const;

const REPAIR_FORMAT = {
  type: "json_schema",
  json_schema: {
    name: "sql_repair",
    strict: true,
    schema: {
      type: "object",
      additionalProperties: false,
      required: ["sql"],
      properties: { sql: { type: "string" } },
    },
  },
} as const;

// Some models wrap the JSON in a ```json block.
function parseJson(text: string): Record<string, unknown> {
  try {
    return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    throw new Error(`LLM reply is not JSON: ${text.slice(0, 120)}`);
  }
}

export async function draftSql(
  question: string,
  schema: Column[],
): Promise<Draft> {
  const today = new Date().toISOString().slice(0, 10);

  const text = await llm(draftPrompt(schema, today), question, DRAFT_FORMAT);
  const { route, reason, sql } = parseJson(text);

  const why = typeof reason === "string" ? reason : "";
  if (route === "documents") return { route, reason: why, sql: null };
  if (route === "sql" && typeof sql === "string" && sql.trim())
    return { route, reason: why, sql: sql.trim() };

  throw new Error(`LLM draft has no usable route: ${text.slice(0, 120)}`);
}

export async function repairSql(
  question: string,
  sql: string,
  error: string,
  schema: Column[],
): Promise<string> {
  const today = new Date().toISOString().slice(0, 10);
  const user = `Question: ${question}\n\nYour previous query:\n${sql}\n\nIt was rejected: ${error}\nReturn a corrected query.`;

  const text = await llm(draftPrompt(schema, today), user, REPAIR_FORMAT);
  const { sql: repaired } = parseJson(text);

  if (typeof repaired !== "string" || !repaired.trim())
    throw new Error(`LLM repair has no SQL: ${text.slice(0, 120)}`);

  return repaired.trim();
}
