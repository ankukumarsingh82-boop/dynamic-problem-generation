import { v4 as uuidv4 } from "uuid";
import { noveltyScore } from "@physgen/layer3-engine/path-a/reference-spec";
import type { GeneratedQuestionDraft, MpgDimensionScores } from "@/generation/types";
import type { TeacherGenerateForm } from "@/generation/types";
import type { KbQuestionEnriched } from "@/generation/types";
import type { MathGeneratedQuestion, MathValidationResult } from "@/math/types";
import type { RgdValidationSummary } from "@/lib/math/rgd/types";
import type { PedagogyValidationSummary } from "@/lib/math/pedagogy/types";
import { isUploadedReferenceId } from "@/lib/references/uploaded-to-kb";

function mpgToMath(scores: MpgDimensionScores | null) {
  return scores;
}

export function validationFromMathDraft(opts: {
  draft: GeneratedQuestionDraft;
  route: MathValidationResult["route"];
  C: 0 | 1;
  L: 0 | 1;
  E: string | null;
  R2: { steps: string[]; answer: string } | null;
  novelty_score: number;
  duplicate: boolean;
  P?: 0 | 1;
  math_consistency?: MathValidationResult["math_consistency"];
  pedagogy?: PedagogyValidationSummary | null;
  rgd?: RgdValidationSummary | null;
  narrative?: import("@/math/types").NarrativeValidationSummary | null;
}): MathValidationResult {
  return {
    C: opts.C,
    L: opts.L,
    P: opts.P ?? 1,
    E: opts.E,
    R2: opts.R2,
    route: opts.route,
    mpg_scores: mpgToMath(opts.draft.validation.mpg_scores),
    novelty_score: opts.novelty_score,
    duplicate_of_reference: opts.duplicate,
    math_consistency: opts.math_consistency ?? null,
    pedagogy: opts.pedagogy ?? opts.draft.validation.pedagogy ?? null,
    rgd: opts.rgd ?? opts.draft.validation.rgd ?? null,
    narrative: opts.narrative ?? opts.draft.validation.narrative ?? null,
  };
}

export function mathDraftToMathQuestion(opts: {
  draft: GeneratedQuestionDraft;
  ref: KbQuestionEnriched;
  form: TeacherGenerateForm;
  validation: MathValidationResult;
  referenceText: string;
  referenceAnswer: string;
  mutation?: string;
  rgdEnabled?: boolean;
}): MathGeneratedQuestion {
  const { draft, ref, form, validation, referenceText, referenceAnswer, mutation, rgdEnabled } =
    opts;
  const refId = ref.question_id ?? `${ref.question_number}-${ref.page_number}`;
  const novelty = validation.novelty_score ?? noveltyScore(referenceText, draft.body, referenceAnswer, draft.answer);

  return {
    id: uuidv4(),
    body: draft.body,
    question_type: draft.question_type ?? "short_answer",
    options: draft.options?.map((o) => ({ key: o.key, text: o.text })),
    correct_option: draft.correct_option,
    answer: draft.answer,
    solution_steps: draft.solution_steps,
    difficulty: draft.difficulty ?? form.difficulty,
    reference_id: refId,
    reference_label: ref.source_book ?? ref.question_number ?? refId,
    mutation: mutation ?? (rgdEnabled ? "rgd_variant" : "llm_isomorphic"),
    novelty_score: novelty,
    verification_passed: validation.C === 1 && validation.L === 1 && validation.P === 1,
    validation: { ...validation, novelty_score: novelty },
    cognitive_move: ref.cognitive_move ?? draft.generation_meta.problem_request.instruction,
    concept_family: rgdEnabled ? "wan_rgd" : "wan_llm",
    diagram_spec: draft.diagram_spec,
    teacher_directive: draft.generation_meta.problem_request.teacher_directive,
    rgd_enabled: rgdEnabled,
    concepts: draft.concepts,
    bloom_level: draft.bloom_level,
  };
}

export function refToMathReferenceUsed(ref: KbQuestionEnriched): {
  id: string;
  label: string;
  source: "kb" | "upload";
} {
  const id = ref.question_id ?? `${ref.question_number}-${ref.page_number}`;
  return {
    id,
    label: ref.source_book ?? ref.question_number ?? id,
    source: ref.question_id && isUploadedReferenceId(ref.question_id) ? "upload" : "kb",
  };
}
