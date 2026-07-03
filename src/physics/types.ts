export type PhysicsExamTier = "CBSE" | "JEE_MAIN" | "JEE_ADVANCED" | "INPHO" | "IPHO";

export type PhysicsDifficulty = "easy" | "medium" | "hard";

export interface PhysicsTopic {
  slug: string;
  label: string;
  subtopic: string;
}

export const PHYSICS_TOPICS: PhysicsTopic[] = [
  {
    slug: "incline-friction",
    label: "Inclined Plane + Friction",
    subtopic: "inclined_plane_friction",
  },
];

export const PHYSICS_EXAM_TIERS: { value: PhysicsExamTier; label: string }[] = [
  { value: "CBSE", label: "CBSE" },
  { value: "JEE_MAIN", label: "JEE Main" },
  { value: "JEE_ADVANCED", label: "JEE Advanced" },
  { value: "INPHO", label: "INPhO" },
  { value: "IPHO", label: "IPhO" },
];

export interface PhysicsLayer1Question {
  id: string;
  source: string;
  exam_tier: PhysicsExamTier;
  topic: string;
  subtopic: string;
  difficulty: PhysicsDifficulty;
  format: string;
  tags: string[];
  body: string;
  given?: Record<string, number>;
  official_answer: string;
  computed_answer?: string;
  solution_steps?: string[];
  ppcf_id?: string;
}

export interface PhysicsTeacherForm {
  examTier: PhysicsExamTier;
  topicSlug: string;
  difficulty: PhysicsDifficulty;
  count: number;
  pinnedReferenceIds?: string[];
  uploadedReferences?: import("@/generation/types").UploadedReference[];
  /** Optional teacher style controls — presets + free text. */
  directive?: TeacherGenerationDirective;
  /** Opt-in Reasoning Graph Diversity workflow */
  rgd?: PhysicsRgdConfig;
}

export interface PhysicsRgdConfig {
  enabled: boolean;
  minScore?: number;
  mutations?: {
    target?: boolean;
    world?: boolean;
    constraint?: boolean;
    representation?: boolean;
  };
}

export interface RgdValidationSummary {
  rgd: number;
  cps: number;
  wms: number;
  assigned_target?: string;
  reference_path: string[];
  generated_path: string[];
}

export type TeacherDirectivePreset =
  | "easier"
  | "harder"
  | "narrative"
  | "jee_advanced_fusion"
  | "exam_mimic";

export type TeacherSurfaceStyle = "compact" | "narrative" | "multi_part";

export type TeacherDiagramPreference = "auto" | "text_only" | "prefer_diagram";

export interface TeacherGenerationDirective {
  preset?: TeacherDirectivePreset | null;
  customPrompt?: string | null;
  secondaryConcepts?: string[];
  surfaceStyle?: TeacherSurfaceStyle | null;
  diagramPreference?: TeacherDiagramPreference | null;
}

export const TEACHER_DIRECTIVE_PRESETS: {
  id: TeacherDirectivePreset;
  label: string;
  description: string;
}[] = [
  {
    id: "easier",
    label: "Easier",
    description: "Fewer steps, more scaffolding, simpler numbers",
  },
  {
    id: "harder",
    label: "Harder",
    description: "Multi-step reasoning, less hand-holding",
  },
  {
    id: "narrative",
    label: "Story / passage",
    description: "Long situational paragraph before the question (JEE language style)",
  },
  {
    id: "jee_advanced_fusion",
    label: "JEE Adv fusion",
    description: "Blend primary exemplar concept with extra syllabus topics",
  },
  {
    id: "exam_mimic",
    label: "Match exam style",
    description: "Stay close to pinned exemplar wording and structure",
  },
];

export const FUSION_CONCEPT_OPTIONS = [
  "Work-energy theorem",
  "Rotational dynamics",
  "SHM / oscillations",
  "Relative motion",
  "Electrostatics",
  "Magnetism",
  "Thermodynamics",
  "Fluid mechanics",
  "Central force / gravitation",
  "Collision / impulse",
] as const;

export type PhysicsGenerationMode =
  | "ISOMORPHIC_VARIANT"
  | "MISCONCEPTION_PROBE"
  | "DIFFICULTY_SHIFT"
  | "NOVEL_COMPOSITION";

export interface PhysicsCognitiveProfile {
  concept_family: string;
  cognitive_move: string;
  reasoning_chain: string[];
  generation_mode: PhysicsGenerationMode;
  question_format: "mcq" | "numeric" | "yes_no";
  misconception_targets: string[];
  laws_invoked: string[];
  knowledge_points: string[];
  difficulty: string;
  exam_tier: string;
  topic: string;
  subtopic: string;
}

export interface PhysicsProblemRequest {
  question_format: PhysicsCognitiveProfile["question_format"];
  knowledge_points: string[];
  difficulty: PhysicsDifficulty;
  exam_tier: PhysicsExamTier;
  topic_slug: string;
  generation_mode: PhysicsGenerationMode;
  cognitive_move: string;
  concept_family: string;
  instruction: string;
}

export interface PhysicsMpgScores {
  LF: number;
  LC: number;
  CC: number;
  AC: number;
  AA: number;
  KR: number;
  DA: number;
  TA: number;
}

export interface PhysicsFatalViolation {
  code: string;
  claim: string;
  reason: string;
  fix_hint: string;
}

export interface PhysicsConsistencyChecklist {
  internally_consistent: boolean;
  constraints_realizable: boolean;
  forces_available: boolean;
  geometry_valid: boolean;
  wording_clear: boolean;
  solvable_without_extra_assumptions: boolean;
  appropriate_difficulty: boolean;
  pedagogically_sound: boolean;
}

export interface PhysicsConsistencyAudit {
  pass: boolean;
  fatal_violations: PhysicsFatalViolation[];
  warnings: { code: string; message: string }[];
  checklist: PhysicsConsistencyChecklist;
  independent_solve_sketch: string;
}

export interface PhysicsValidationResult {
  C: 0 | 1;
  L: 0 | 1;
  P: 0 | 1;
  E: string | null;
  R2: { steps: string[]; answer: string } | null;
  route: "ACCEPT" | "REMUTATE" | "ABANDON" | "CONSISTENCY_REJECT";
  mpg_scores: PhysicsMpgScores | null;
  novelty_score: number;
  duplicate_of_reference: boolean;
  physics_consistency?: PhysicsConsistencyAudit | null;
  rgd?: RgdValidationSummary | null;
}

export interface PhysicsGeneratedQuestion {
  id: string;
  body: string;
  question_type: "mcq" | "short_answer" | "long_answer" | "case_study";
  options?: { key: string; text: string }[];
  correct_option?: string;
  answer: string;
  solution_steps: string[];
  difficulty: string;
  exam_tier: string;
  topic: string;
  reference_id: string;
  reference_label: string;
  mutation: string;
  novelty_score: number;
  verification_passed: boolean;
  validation: PhysicsValidationResult;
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
}

export interface PhysicsGenerateResponse {
  sessionId: string;
  generated: PhysicsGeneratedQuestion[];
  failedCount: number;
  referencesUsed: { id: string; label: string; source: string }[];
  elapsedMs: number;
  lastError: string | null;
}
