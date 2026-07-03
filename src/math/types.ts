import type { MpgDimensionScores } from "@/generation/types";
import type { RgdValidationSummary } from "@/lib/math/rgd/types";
import type { PedagogyValidationSummary } from "@/lib/math/pedagogy/types";

export interface NarrativeValidationSummary {
  nqs: number;
  pass: boolean;
  skipped?: boolean;
  skip_reason?: string;
  stripped_core?: string;
  violations?: string[];
}

export interface MathFatalViolation {
  code: string;
  claim: string;
  reason: string;
  fix_hint: string;
}

export interface MathConsistencyChecklist {
  internally_consistent: boolean;
  domain_restrictions_clear: boolean;
  isomorphic_to_exemplar: boolean;
  mcq_format_valid: boolean;
  solvable_without_extra_assumptions: boolean;
  appropriate_difficulty: boolean;
  pedagogically_sound: boolean;
}

export interface MathConsistencyAudit {
  pass: boolean;
  fatal_violations: MathFatalViolation[];
  warnings: { code: string; message: string }[];
  checklist: MathConsistencyChecklist;
  independent_solve_sketch: string;
}

export interface MathValidationResult {
  C: 0 | 1;
  L: 0 | 1;
  P: 0 | 1;
  E: string | null;
  R2: { steps: string[]; answer: string } | null;
  route: "ACCEPT" | "ABANDON" | "CONSISTENCY_REJECT";
  mpg_scores: MpgDimensionScores | null;
  novelty_score: number;
  duplicate_of_reference: boolean;
  math_consistency?: MathConsistencyAudit | null;
  pedagogy?: PedagogyValidationSummary | null;
  rgd?: RgdValidationSummary | null;
  narrative?: NarrativeValidationSummary | null;
}

export interface MathGeneratedQuestion {
  id: string;
  body: string;
  question_type: "mcq" | "short_answer" | "long_answer" | "case_study";
  options?: { key: string; text: string }[];
  correct_option?: string;
  answer: string;
  solution_steps: string[];
  difficulty: string;
  reference_id: string;
  reference_label: string;
  mutation: string;
  novelty_score: number;
  verification_passed: boolean;
  validation: MathValidationResult;
  cognitive_move?: string;
  concept_family?: string;
  diagram_spec?: {
    type: string;
    description: string;
    labels?: string[];
  };
  teacher_directive?: {
    preset?: string | null;
    custom_prompt?: string | null;
    secondary_concepts?: string[];
    surface_style?: string | null;
    diagram_preference?: string | null;
  };
  rgd_enabled?: boolean;
  concepts?: string[];
  bloom_level?: string;
}

export interface MathReferenceUsed {
  id: string;
  label: string;
  source: "kb" | "upload";
}

export interface MathGenerateResponse {
  sessionId: string;
  generated: MathGeneratedQuestion[];
  failedCount: number;
  referencesUsed: MathReferenceUsed[];
  elapsedMs: number;
  lastError: string | null;
}
