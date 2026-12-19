import { MAX_REPAIRS } from "../config/config.ts";
import { sqlState } from "../db/pool.ts";
import { runSandboxed, trimStatement } from "../db/sandbox.ts";
import { describeTables } from "../db/schema.ts";
import { answerFromRows } from "../llm/answer.ts";
import { draftSql, repairSql } from "../llm/draft.ts";
import { validatePlan } from "../validation/plan.ts";
import { validateShape } from "../validation/shape.ts";
import type { PipelineResult, Rejection, SandboxResult } from "../types.ts";

type Check =
  | { ok: true; result: SandboxResult }
  | { ok: false; rejection: Rejection };

// Layers, cheapest first: shape (regex) -> plan (EXPLAIN) -> sandbox (read-only execution).
async function check(sql: string): Promise<Check> {
  const shape = validateShape(sql);
  if (shape) return { ok: false, rejection: { layer: "shape", reason: shape } };

  const plan = await validatePlan(sql);
  if (plan) return { ok: false, rejection: { layer: "plan", reason: plan } };

  try {
    return { ok: true, result: await runSandboxed(sql) };
  } catch (error) {
    if (!sqlState(error)) throw error;
    return {
      ok: false,
      rejection: { layer: "sandbox", reason: (error as Error).message },
    };
  }
}

export async function answerQuestion(
  question: string,
): Promise<PipelineResult> {
  const schema = await describeTables();
  const draft = await draftSql(question, schema);

  if (draft.route === "documents" || !draft.sql)
    return {
      answer: `Esta pregunta se responde con documentos, no con la base de datos: va al RAG de documentos. (${draft.reason})`,
      route: "documents",
      sql: null,
      attempts: 1,
      rejections: [],
    };

  let sql = draft.sql;
  let attempts = 1;
  const rejections: Rejection[] = [];

  for (;;) {
    const checked = await check(sql);
    if (checked.ok) {
      const answer = await answerFromRows(
        question,
        trimStatement(sql),
        checked.result,
      );
      return {
        answer,
        route: "sql",
        sql: trimStatement(sql),
        attempts,
        rejections,
        result: checked.result,
      };
    }
    rejections.push(checked.rejection);
    if (attempts > MAX_REPAIRS)
      return {
        answer: "No se ha podido contestar la pregunta.",
        route: "sql",
        sql: trimStatement(sql),
        attempts,
        rejections,
      };
    sql = await repairSql(question, sql, checked.rejection.reason, schema);
    attempts++;
  }
}
