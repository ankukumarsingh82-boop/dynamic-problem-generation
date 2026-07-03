import { v4 as uuidv4 } from "uuid";
import type { PathAGenerationResult } from "@physgen/layer3-engine/path-a/index";
import type {
  GeneratedQuestionDraft,
  MpgDimensionScores,
  ProblemRequest,
} from "@/generation/types";
import type {
  PhysicsGeneratedQuestion,
  PhysicsMpgScores,
  PhysicsTeacherForm,
  PhysicsValidationResult,
  RgdValidationSummary,
} from "@/physics/types";
import type { PhysicsReference } from "@/lib/physics/reference-pool";
import { noveltyScore } from "@physgen/layer3-engine/path-a/reference-spec";

function mpgToPhysics(scores: MpgDimensionScores | null): PhysicsMpgScores | null {
  if (!scores) return null;
  return { ...scores };
}

export function pathACandidateToDraft(
  candidate: PathAGenerationResult,
  problemRequest: ProblemRequest
): GeneratedQuestionDraft {
  const isMcq = /\(a\)/i.test(candidate.question_text);
  return {
    body: candidate.question_text,
    question_type: isMcq ? "mcq" : "short_answer",
    answer: candidate.answer,
    solution_steps: candidate.solution_steps,
    hints: [],
    concepts: problemRequest.knowledge_points,
    bloom_level: problemRequest.bloom_level,
    difficulty:
      problemRequest.difficulty === "easy"
        ? "EASY"
        : problemRequest.difficulty === "hard"
          ? "HARD"
          : "MEDIUM",
    common_error_codes: [],
    validation: {
      self_play_consistent: null,
      multi_agent_pass: null,
      expert_feedback: null,
      shadow_solution_steps: null,
      mpg_scores: null,
    },
    generation_meta: {
      mode: problemRequest.generation_mode,
      problem_request: problemRequest,
      referenceQuestionIds: candidate.reference_id ? [candidate.reference_id] : [],
      theoryBlockIds: [],
      promptVersion: "physgen-path-a",
    },
  };
}

export function mathDraftToPhysicsQuestion(opts: {
  draft: GeneratedQuestionDraft;
  ref: PhysicsReference;
  form: PhysicsTeacherForm;
  validation: PhysicsValidationResult;
  referenceText: string;
  referenceAnswer: string;
  engine: "llm" | "path-a";
  mutation?: string;
}): PhysicsGeneratedQuestion {
  const { draft, ref, form, validation, referenceText, referenceAnswer, engine, mutation } = opts;
  const novelty = noveltyScore(referenceText, draft.body, referenceAnswer, draft.answer);

  return {
    id: uuidv4(),
    body: draft.body,
    question_type: draft.question_type ?? "short_answer",
    options: draft.options?.map((o) => ({ key: o.key, text: o.text })),
    correct_option: draft.correct_option,
    answer: draft.answer,
    solution_steps: draft.solution_steps,
    difficulty: form.difficulty,
    exam_tier: form.examTier,
    topic: form.topicSlug,
    reference_id: ref.id,
    reference_label: ref.label,
    mutation: mutation ?? (engine === "llm" ? "llm_isomorphic" : "numeric"),
    novelty_score: validation.novelty_score ?? novelty,
    verification_passed: validation.C === 1 && validation.L === 1 && validation.P === 1,
    validation,
    cognitive_move: ref.uploaded?.cognitive_move ?? draft.generation_meta.problem_request.instruction,
    concept_family: engine === "path-a" ? (mutation ?? "symbolic") : "llm_fallback",
    diagram_spec: draft.diagram_spec,
    teacher_directive: draft.generation_meta.problem_request.teacher_directive,
    rgd_enabled: Boolean(draft.generation_meta.problem_request.rgd?.enabled),
  };
}

export function validationFromMathDraft(
  draft: GeneratedQuestionDraft,
  route: PhysicsValidationResult["route"],
  C: 0 | 1,
  L: 0 | 1,
  E: string | null,
  R2: { steps: string[]; answer: string } | null,
  novelty_score: number,
  duplicate: boolean,
  P: 0 | 1 = 1,
  physics_consistency?: PhysicsValidationResult["physics_consistency"],
  rgd?: RgdValidationSummary | null
): PhysicsValidationResult {
  return {
    C,
    L,
    P,
    E,
    R2,
    route,
    mpg_scores: mpgToPhysics(draft.validation.mpg_scores),
    novelty_score,
    duplicate_of_reference: duplicate,
    physics_consistency,
    rgd: rgd ?? null,
  };
}
