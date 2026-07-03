/**
 * Path A — Reference → executable spec → mutate → verify
 * No pre-mined template library required for generation.
 */

export type MutationKind = "numeric" | "unknown_swap" | "context_reword";

export interface ReferenceVariable {
  symbol: string;
  quantity_kind: string;
  unit: string;
  role: "given" | "unknown" | "constant";
  value?: number;
}

export interface ReferenceSpec {
  id: string;
  source_label: string;
  exam_tier: string;
  topic: string;
  subtopic: string;
  concept_family: "incline_friction" | "central_force_harmonic" | "projectile" | "pulley" | "generic";
  question_text: string;
  variables: ReferenceVariable[];
  unknown_symbol: string;
  equations_latex: string[];
  symbolic_solution: string;
  /** Python-like formula for forward eval after mutation */
  solve_expression: string;
  answer: { value: number | string; unit?: string; text?: string };
  solution_steps: string[];
  /** Allowed mutations for this reference */
  mutations: MutationKind[];
}

export interface MutatedInstance {
  variables: ReferenceVariable[];
  answer: ReferenceSpec["answer"];
  mutation: MutationKind;
}

export interface PathAGenerationResult {
  spec_id: string;
  mutation: MutationKind;
  question_text: string;
  answer: string;
  solution_steps: string[];
  novelty_score: number;
  verification_passed: boolean;
  reference_id: string;
  /** Variables after mutation — used for symbolic R2 verification */
  mutated_variables?: ReferenceVariable[];
  concept_family?: ReferenceSpec["concept_family"];
  solve_expression?: string;
}
