export type MathReasoningNodeTag =
  | "definition"
  | "theorem"
  | "algebra"
  | "factorization"
  | "substitution"
  | "completing_square"
  | "derivative"
  | "integral"
  | "limit"
  | "critical_points"
  | "second_derivative_test"
  | "sign_chart"
  | "am_gm"
  | "inequality"
  | "induction"
  | "coordinate_geometry"
  | "similarity"
  | "congruence"
  | "modular_arithmetic"
  | "divisibility"
  | "prime_factorization"
  | "sequence"
  | "series"
  | "recurrence"
  | "proof"
  | "contradiction"
  | "graph_sketch"
  | "comparison"
  | "ratio"
  | "other";

export interface ReasoningGraph {
  nodes: MathReasoningNodeTag[];
  node_order: MathReasoningNodeTag[];
  target: string;
  concepts: string[];
  world_hint?: string;
}

export interface RgdMutationFlags {
  target?: boolean;
  world?: boolean;
  constraint?: boolean;
  representation?: boolean;
}

export interface MathRgdConfig {
  enabled: boolean;
  minScore?: number;
  mutations?: RgdMutationFlags;
}

export interface RgdScores {
  rgd: number;
  cps: number;
  wms: number;
  reference_graph: ReasoningGraph;
  generated_graph: ReasoningGraph;
  assigned_target?: string;
  assigned_path?: string[];
}

export interface ReasoningVariant {
  id: string;
  label: string;
  target: string;
  path: MathReasoningNodeTag[];
  world_hint?: string;
  instruction: string;
}

export interface RgdValidationSummary {
  rgd: number;
  cps: number;
  wms: number;
  assigned_target?: string;
  reference_path: string[];
  generated_path: string[];
}
