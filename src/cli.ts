import { closePool } from "./db/pool.ts";
import { answerQuestion } from "./pipeline/answerQuestion.ts";

const question = process.argv.slice(2).join(" ").trim();
if (!question) {
  console.error('Usage: npm run ask -- "¿cuánto facturamos en 2025?"');
  process.exit(1);
}

try {
  const run = await answerQuestion(question);
  console.log(`\nRoute:    ${run.route}`);
  console.log(`Attempts: ${run.attempts}`);

  for (const r of run.rejections)
    console.log(`Rejected: [${r.layer}] ${r.reason}`);

  if (run.sql) console.log(`\nSQL:\n${run.sql}`);
  if (run.result) {
    console.log(
      `\nRows (${run.result.rows.length}${run.result.truncated ? ", truncated" : ""}):`,
    );
    console.log(run.result.columns.join(" | "));
    for (const row of run.result.rows.slice(0, 20))
      console.log(row.join(" | "));
  }
  console.log(`\nAnswer:\n${run.answer}`);
} finally {
  await closePool();
}
