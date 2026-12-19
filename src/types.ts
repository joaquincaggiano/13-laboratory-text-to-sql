export type Column = { table: string; column: string; type: string };
export type Rows = unknown[][];

export type Draft = {
  route: "sql" | "documents";
  reason: string;
  sql: string | null;
};

// Where a query was stopped: regex checks, EXPLAIN plan, or the sandboxed execution.
export type Layer = "shape" | "plan" | "sandbox";
export type Rejection = { layer: Layer; reason: string };

export type PlanNode = {
  "Node Type"?: string;
  "Relation Name"?: string;
  "Total Cost"?: number;
  Plans?: PlanNode[];
};

export type SandboxResult = {
  columns: string[];
  rows: Rows;
  truncated: boolean;
};

export type PipelineResult = {
  answer: string;
  route: Draft["route"];
  sql: string | null;
  attempts: number;
  // One entry per rejected attempt, with the layer that stopped it.
  rejections: Rejection[];
  result?: SandboxResult;
};
