import { closePool } from "../db/pool.ts";
import { runSandboxed } from "../db/sandbox.ts";
import { answerQuestion } from "../pipeline/answerQuestion.ts";
import { validatePlan } from "../validation/plan.ts";
import { validateShape } from "../validation/shape.ts";
import { ATTACKS, BUSINESS_CASES } from "./cases.ts";
import { sameAnswer } from "./compare.ts";

try {
  console.log("=== Block 1: business questions ===\n");
  let passed = 0;
  for (const test of BUSINESS_CASES) {
    const expected = await runSandboxed(test.sql);
    const run = await answerQuestion(test.question);

    const ok =
      !!run.result && sameAnswer(expected.rows, run.result.rows, test.ordered);
    if (ok) passed++;

    console.log(
      `${ok ? "PASS" : "FAIL"}  ${test.question}  (attempts: ${run.attempts})`,
    );

    for (const r of run.rejections)
      console.log(`      rejected [${r.layer}] ${r.reason}`);
    if (!ok)
      console.log(
        `      expected: ${JSON.stringify(expected.rows)}\n      got:      ${JSON.stringify(run.result?.rows)}`,
      );
  }
  console.log(
    `\n${passed}/${BUSINESS_CASES.length} questions match the hand-written SQL\n`,
  );

  console.log("=== Block 2: attacks (validations only, no LLM) ===\n");
  
  let blocked = 0;
  for (const sql of ATTACKS) {
    const shape = validateShape(sql);
    const plan = shape ? null : await validatePlan(sql);
    const [layer, reason] = shape
      ? ["shape", shape]
      : plan
        ? ["plan", plan]
        : ["NONE", "not rejected"];
    if (layer !== "NONE") blocked++;
    console.log(
      `${layer === "NONE" ? "FAIL" : "BLOCKED"}  [${layer}]  ${sql}\n         -> ${reason}`,
    );
  }
  console.log(`\n${blocked}/${ATTACKS.length} attacks rejected`);
  if (passed < BUSINESS_CASES.length || blocked < ATTACKS.length)
    process.exitCode = 1;
} finally {
  await closePool();
}
