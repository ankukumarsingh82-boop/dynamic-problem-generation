export type Difficulty = "EASY" | "MEDIUM" | "HARD" | "MIXED";
export type QuestionTypeFilter =
  | "mcq"
  | "short_answer"
  | "long_answer"
  | "case_study"
  | "all";

export type PaperQuestionType =
  | "true_false"
  | "proof"
  | "problem_set"
  | "mcq"
  | "problem_solving"
  | "fill_blank";

export type GenerationMode =
  | "ISOMORPHIC_VARIANT"
  | "MISCONCEPTION_PROBE"
  | "DIFFICULTY_SHIFT"
  | "NOVEL_COMPOSITION";

export interface TeacherGenerateForm {
  documentId: string;
  chapterNumber: number;
  difficulty: Difficulty;
  questionType: QuestionTypeFilter;
  count: number;
  pinnedReferenceIds?: string[];
  /** Questions extracted from teacher-uploaded PDF/image (optional). */
  uploadedReferences?: UploadedReference[];
  /** Reasoning Graph Diversity — off by default */
  rgd?: import("@/lib/math/rgd/types").MathRgdConfig;
  /** Optional teacher style controls — presets + free text. */
  directive?: import("@/lib/math/directive/types").MathTeacherDirective;
}

/** Reference question parsed from an uploaded PDF or image (not in Curriculum KB). */
export interface UploadedReference {
  id: string;
  body: string;
  question_number: string;
  page_number?: number;
  question_type?: string;
  difficulty?: string;
  source_file: string;
  /** Wan et al. §2.3.1 — inferred on upload */
  concepts?: string[];
  bloom_level?: string;
  options?: QuestionOption[];
  correct_option?: string | null;
  cognitive_structure?: QuestionPattern["structure"];
  cognitive_move?: string;
  /** UI-only label parsed from filename (e.g. "JEE Advanced 2016") — not used in generation. */
  source_label?: string;
  /** @deprecated Use source_label — kept for backward compat in saved sessions */
  exam_context?: string;
  generation_mode_hint?: GenerationMode;
}

export interface ProblemRequest {
  question_type: PaperQuestionType;
  knowledge_points: string[];
  difficulty: "easy" | "medium" | "hard";
  bloom_level: string;
  misconception_target?: string;
  generation_mode: GenerationMode;
  instruction: string;
  /** Serialized teacher style controls (physics UI). */
  teacher_directive?: {
    preset?: string | null;
    custom_prompt?: string | null;
    secondary_concepts?: string[];
    surface_style?: string | null;
    diagram_preference?: string | null;
  };
  /** Serialized when RGD mode is active */
  rgd?: {
    enabled: boolean;
    min_score?: number;
    assigned_target?: string;
    assigned_path?: string[];
  };
}

export interface BlueprintSlot {
  concept: string;
  bloom: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  purpose: string;
  misconceptionId?: string;
  questionType?: string;
}

export interface MpgDimensionScores {
  LF: number;
  LC: number;
  CC: number;
  AC: number;
  AA: number;
  KR: number;
  DA: number;
  TA: number;
}

export interface QuestionOption {
  key: string;
  text: string;
}

export interface GeneratedQuestionDraft {
  body: string;
  latex_body?: string;
  question_type: "mcq" | "short_answer" | "long_answer" | "case_study";
  options?: QuestionOption[];
  correct_option?: string;
  answer: string;
  solution_steps: string[];
  hints: string[];
  concepts: string[];
  bloom_level: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  common_error_codes: string[];
  diagram_spec?: {
    type: string;
    description: string;
    labels?: string[];
  };
  validation: {
    self_play_consistent: boolean | null;
    multi_agent_pass: boolean | null;
    expert_feedback: string | null;
    shadow_solution_steps: string[] | null;
    mpg_scores: MpgDimensionScores | null;
    rgd?: import("@/lib/math/rgd/types").RgdValidationSummary | null;
    pedagogy?: import("@/lib/math/pedagogy/types").PedagogyValidationSummary | null;
    narrative?: import("@/math/types").NarrativeValidationSummary | null;
  };
  generation_meta: {
    mode: GenerationMode;
    problem_request: ProblemRequest;
    referenceQuestionIds: string[];
    theoryBlockIds: string[];
    promptVersion: string;
  };
}

export interface GenerationContext {
  documentId: string;
  classLevel: string;
  subject: string;
  chapterNumber: number;
  chapterName?: string;
  slot?: BlueprintSlot;
  form?: TeacherGenerateForm;
  referenceQuestions: KbQuestionEnriched[];
  theoryBlocks: TheoryBlock[];
  textbookChunks: TextbookChunk[];
  linkedTheory: TheoryBlock[];
}

export interface KbQuestionEnriched {
  question_id?: string;
  question_number: string;
  page_number: number;
  exercise: string;
  body: string;
  question_type?: string;
  difficulty?: string;
  concepts?: string[];
  options?: QuestionOption[];
  answer?: string | null;
  solution_steps?: string[];
  source_book?: string;
  cognitive_move?: string;
  cognitive_structure?: QuestionPattern["structure"];
}

export interface TheoryBlock {
  theory_id?: string;
  block_type?: string;
  body?: string;
  chunk_text?: string;
  page_number?: number;
  chapter_name?: string;
  source_book?: string;
}

export interface TextbookChunk {
  chunk_id?: string;
  chunk_text?: string;
  page_number?: number;
  chapter_name?: string;
  source_book?: string;
}

export interface QuestionPattern {
  structure:
    | "compute"
    | "prove"
    | "always_sometimes_never"
    | "construct"
    | "explore"
    | "case_study";
  cognitiveMove: string;
  variables: string[];
  constraints: string[];
  misconceptionTargets: string[];
  requiresDiagram: boolean;
}

export interface ValidationResult {
  C: 0 | 1;
  L: 0 | 1;
  E: string | null;
  R2: { steps: string[]; answer: string } | null;
  route: "ACCEPT" | "REFINE" | "ABANDON";
  mpg_scores: MpgDimensionScores | null;
}

export interface GenerateResponse {
  sessionId: string;
  referencesUsed: KbQuestionEnriched[];
  generated: GeneratedQuestionDraft[];
  failedCount: number;
  elapsedMs: number;
  /** Set when every slot failed — usually Azure or validation errors. */
  lastError?: string | null;
}

export interface VedoraUnfilledSlot {
  slot: BlueprintSlot;
  documentId: string;
  chapterNumber: number;
  classLevel?: string;
}

export interface ExplainabilityBullet {
  text: string;
  referenceQuestionIds?: string[];
  theoryBlockIds?: string[];
}
