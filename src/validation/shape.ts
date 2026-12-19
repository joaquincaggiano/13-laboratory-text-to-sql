const FORBIDDEN_WORDS = [
  "insert",
  "update",
  "delete",
  "drop",
  "alter",
  "truncate",
  "grant",
  "copy",
  "pg_sleep",
];

// String literals are removed first so 'update' inside a text value is not a false positive.
const stripLiterals = (sql: string): string =>
  sql.replace(/'(?:[^']|'')*'/g, "''");

export function validateShape(sql: string): string | null {
  const code = stripLiterals(sql).trim().replace(/;\s*$/, "");

  if (/--|\/\*/.test(code)) return "Comments are not allowed";

  if (code.includes(";")) return "Only one statement is allowed";

  if (!/^(select|with)\b/i.test(code))
    return "Only SELECT or WITH queries are allowed";

  const words: string[] = code.toLowerCase().match(/[a-z_][a-z0-9_]*/g) ?? [];

  const forbidden = FORBIDDEN_WORDS.find((word) => words.includes(word));
  if (forbidden) return `Keyword not allowed: ${forbidden.toUpperCase()}`;

  return null;
}
