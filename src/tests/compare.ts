import type { Rows } from "../types.ts";

// Numbers compare to 2 decimals, text case-insensitively: "same numbers", not "same SQL text".
const normalize = (value: unknown): string => {
  if (value === null || value === undefined) return "null";
  const text = String(value).trim();
  const number = Number(text);
  return text !== "" && Number.isFinite(number)
    ? number.toFixed(2)
    : text.toLowerCase();
};

// Every expected value must be in its row; extra columns in the actual rows are fine.
const covers = (actual: string[], expected: string[]): boolean => {
  const pool = [...actual];
  return expected.every((value) => {
    const index = pool.indexOf(value);
    if (index < 0) return false;
    pool.splice(index, 1);
    return true;
  });
};

export function sameAnswer(
  expected: Rows,
  actual: Rows,
  ordered: boolean,
): boolean {
  if (expected.length !== actual.length) return false;

  const want = expected.map((row) => row.map(normalize));
  const got = actual.map((row) => row.map(normalize));

  if (ordered) return want.every((row, i) => covers(got[i], row));

  const remaining = [...got];

  return want.every((row) => {
    const index = remaining.findIndex((candidate) => covers(candidate, row));
    if (index < 0) return false;
    remaining.splice(index, 1);
    return true;
  });
}
