import { ALLOWED_TABLES, MAX_COST } from "../config/config.ts";
import { explainQuery } from "../db/sandbox.ts";
import { sqlState } from "../db/pool.ts";
import type { PlanNode } from "../types.ts";

export function relationsIn(node: PlanNode): string[] {
  const own = node["Relation Name"] ? [node["Relation Name"]] : [];
  return [...new Set([...own, ...(node.Plans ?? []).flatMap(relationsIn)])];
}

export async function validatePlan(sql: string): Promise<string | null> {
  let plan: PlanNode;
  try {
    plan = await explainQuery(sql);
  } catch (error) {
    // Syntax errors, unknown columns, missing permissions: the database refused to plan it.
    if (!sqlState(error)) throw error;
    return (error as Error).message;
  }
  const allowed: readonly string[] = ALLOWED_TABLES;
  const outside = relationsIn(plan).filter((table) => !allowed.includes(table));
  if (outside.length > 0)
    return `Tables outside the allowlist: ${outside.join(", ")}`;

  const cost = plan["Total Cost"] ?? 0;
  if (cost > MAX_COST) return `Estimated cost ${cost} exceeds ${MAX_COST}`;

  return null;
}
