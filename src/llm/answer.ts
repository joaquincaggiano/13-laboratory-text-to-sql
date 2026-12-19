import { MAX_ROWS } from "../config/config.ts";
import { llm } from "./llm.ts";
import { ANSWER_PROMPT } from "./prompts.ts";
import type { SandboxResult } from "../types.ts";

export async function answerFromRows(
  question: string,
  sql: string,
  result: SandboxResult,
): Promise<string> {
  const note = result.truncated
    ? `\nThe result is truncated: only the first ${MAX_ROWS} rows are shown; say so.`
    : "";

  const user = `Question: ${question}\n\nQuery:\n${sql}\n\nColumns: ${result.columns.join(", ")}\nRows (JSON): ${JSON.stringify(result.rows)}${note}`;

  return llm(ANSWER_PROMPT, user);
}
