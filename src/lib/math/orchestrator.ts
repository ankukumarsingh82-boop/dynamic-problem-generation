import { v4 as uuidv4 } from "uuid";
import { analyzeExemplars } from "@/generation/analyze/exemplar-analyzer";
import {
  buildProblemRequestFromExemplars,
  violatesMcqContract,
} from "@/generation/request/problem-request-from-exemplars";
import { isNearDuplicate, isNearDuplicateSession } from "@/generation/validate/duplicate-check";
import type { KbQuestionEnriched, ProblemRequest, TeacherGenerateForm } from "@/generation/types";
import {
  applyMathTeacherDirective,
  enrichProblemRequestWithNarrative,
  mathDirectiveSnapshot,
} from "@/lib/math/directive/compiler";
import {
  buildMathGenerationContext,
  extractMathKnowledgePoints,
} from "@/lib/math/context-builder";
import {
  mathDraftToMathQuestion,
  refToMathReferenceUsed,
  validationFromMathDraft,
} from "@/lib/math/convert";
import { generateMathQuestionDraft } from "@/lib/math/generate/generator";
import {
  applyRgdToProblemRequest,
  buildReferenceGraph,
  checkRgdGate,
  pickReasoningVariant,
  sanitizeRgdConfig,
  scoreGeneratedRgd,
} from "@/lib/math/rgd";
import type { ReasoningGraph, RgdValidationSummary } from "@/lib/math/rgd";
import { validateAndRefineMathDraft } from "@/lib/math/validate/wan-router";
import { listQuestions } from "@/lib/kb/client";
import { buildReferencePool } from "@/lib/references/reference-pool";
import { saveGenerationSession } from "@/lib/db/generation-store";
import { noveltyScore } from "@physgen/layer3-engine/path-a/reference-spec";
import type { GeneratedQuestionDraft } from "@/generation/types";
import type { MathGenerateResponse, MathGeneratedQuestion } from "@/math/types";

const MAX_ATTEMPTS = Math.min(
  2,
  Math.max(1, parseInt(process.env.GENERATION_MAX_ATTEMPTS ?? "2", 10))
);

const RGD_STRICT = process.env.MATH_RGD_STRICT === "true";

function referenceSolutionSteps(ref: KbQuestionEnriched): string[] {
  return ref.solution_steps?.length ? ref.solution_steps : [];
}

function toRgdSummary(scores: ReturnType<typeof scoreGeneratedRgd>): RgdValidationSummary {
  return {
    rgd: scores.rgd,
    cps: scores.cps,
    wms: scores.wms,
    assigned_target: scores.assigned_target,
    reference_path: scores.reference_graph.node_order,
    generated_path: scores.generated_graph.node_order,
  };
}

function draftForPersist(
  q: MathGeneratedQuestion,
  problemRequest: ProblemRequest
): GeneratedQuestionDraft {
  return {
    body: q.body,
    question_type: q.question_type,
    options: q.options,
    correct_option: q.correct_option,
    answer: q.answer,
    solution_steps: q.solution_steps,
    hints: [],
    concepts: q.concepts ?? [],
    bloom_level: q.bloom_level ?? "apply",
    difficulty:
      q.difficulty === "EASY" || q.difficulty === "HARD" ? q.difficulty : "MEDIUM",
    common_error_codes: [],
    diagram_spec: q.diagram_spec,
    validation: {
      self_play_consistent: q.validation.C === 1,
      multi_agent_pass: q.validation.L === 1,
      expert_feedback: q.validation.E,
      shadow_solution_steps: q.validation.R2?.steps ?? null,
      mpg_scores: q.validation.mpg_scores,
      pedagogy: q.validation.pedagogy ?? null,
      rgd: q.validation.rgd ?? null,
      narrative: q.validation.narrative ?? null,
    },
    generation_meta: {
      mode: problemRequest.generation_mode,
      problem_request: problemRequest,
      referenceQuestionIds: [q.reference_id],
      theoryBlockIds: [],
      promptVersion: "wan2025-math-v1",
    },
  };
}

export async function generateMathFromTeacherForm(
  form: TeacherGenerateForm
): Promise<MathGenerateResponse> {
  const start = Date.now();
  const sessionId = uuidv4();

  let allQuestions: Awaited<ReturnType<typeof listQuestions>> = [];
  if (form.documentId !== "upload") {
    try {
      allQuestions = await listQuestions({
        documentId: form.documentId,
        chapterNumber: form.chapterNumber,
        limit: 100,
      });
    } catch (err) {
      if (!form.uploadedReferences?.length) throw err;
      console.warn("KB listQuestions failed; continuing with uploaded references only:", err);
    }
  }

  const references = buildReferencePool({
    kbQuestions: allQuestions,
    uploadedReferences: form.uploadedReferences,
    difficulty: form.difficulty === "MIXED" ? "MIXED" : form.difficulty,
    questionType: form.questionType,
    generateCount: form.count,
    pinnedReferenceIds: form.pinnedReferenceIds,
  });

  if (!references.length) {
    throw new Error(
      "No reference questions found. Select a chapter with KB questions and/or upload a worksheet."
    );
  }

  const knowledgePoints = extractMathKnowledgePoints(references);
  let baseProblemRequest = buildProblemRequestFromExemplars({
    form,
    knowledgePoints,
    references,
  });
  baseProblemRequest = applyMathTeacherDirective({
    problemRequest: baseProblemRequest,
    directive: form.directive,
    formDifficulty: form.difficulty,
  });
  baseProblemRequest.teacher_directive = mathDirectiveSnapshot(form.directive);

  const pattern = analyzeExemplars(references);
  const rgdConfig = sanitizeRgdConfig(form.rgd);
  const refGraphCache = new Map<string, ReasoningGraph>();

  const generated: MathGeneratedQuestion[] = [];
  const sessionBodies: string[] = [];
  const referenceBodies = references.map((r) => r.body);
  let failedCount = 0;
  let lastError: string | null = null;

  for (let i = 0; i < form.count; i++) {
    const ref = references[i % references.length];
    const refKey = ref.question_id ?? `${ref.question_number}-${ref.page_number}`;
    const refSteps = referenceSolutionSteps(ref);
    let success = false;
    let lastRgdFeedback: string | null = null;

    let refGraph = refGraphCache.get(refKey);
    if (!refGraph) {
      refGraph = buildReferenceGraph({
        body: ref.body,
        solution_steps: refSteps,
        concepts: ref.concepts ?? [],
      });
      refGraphCache.set(refKey, refGraph);
    }

    const ctx = buildMathGenerationContext({
      form,
      references,
      activeReferences: [ref],
    });

    let lastDraft: GeneratedQuestionDraft | null = null;

    for (let attempt = 0; attempt < MAX_ATTEMPTS && !success; attempt++) {
      try {
        let problemRequest: ProblemRequest = enrichProblemRequestWithNarrative({
          problemRequest: baseProblemRequest,
          directive: form.directive,
          referenceBody: ref.body,
          referenceConcepts: ref.concepts,
        });
        let rgdMode = false;

        if (rgdConfig) {
          const variant = pickReasoningVariant({
            refGraph,
            body: ref.body,
            attemptIndex: attempt + i,
          });
          problemRequest = applyRgdToProblemRequest({
            problemRequest,
            variant,
            config: rgdConfig,
          });
          rgdMode = true;
        }

        let draft = await generateMathQuestionDraft({
          ctx,
          problemRequest,
          pattern,
          rgdMode,
          refineContext: lastRgdFeedback
            ? { R2Summary: "", expertFeedback: lastRgdFeedback }
            : undefined,
        });

        if (draft.body?.trim()) {
          lastDraft = draft;
        }

        const { draft: validated, abandoned, validation } = await validateAndRefineMathDraft({
          draft,
          ctx,
          problemRequest,
          pattern,
          referenceBody: ref.body,
          referenceSteps: refSteps,
          referenceConcepts: ref.concepts,
          referenceOptions: ref.options,
        });

        if (validated.body?.trim()) {
          lastDraft = validated;
        }

        let rgdSummary: RgdValidationSummary | null = null;
        if (rgdConfig && lastDraft) {
          const scores = scoreGeneratedRgd({
            referenceBody: ref.body,
            referenceSteps: refSteps,
            referenceConcepts: ref.concepts ?? [],
            draft: validated,
            refGraph,
          });
          rgdSummary = toRgdSummary(scores);
          if (RGD_STRICT) {
            const gate = checkRgdGate({ scores, config: rgdConfig });
            if (!gate.pass) {
              lastRgdFeedback = gate.feedback;
              lastError = gate.feedback;
              continue;
            }
          }
        }

        const duplicate =
          isNearDuplicate(validated.body, referenceBodies) ||
          isNearDuplicateSession(validated.body, sessionBodies);

        const novelty = noveltyScore(ref.body, validated.body, ref.answer ?? "", validated.answer);
        const mathValidation = validationFromMathDraft({
          draft: validated,
          route: validation.route,
          C: validation.C,
          L: validation.L,
          E: validation.E,
          R2: validation.R2,
          novelty_score: novelty,
          duplicate,
          P: validation.P,
          math_consistency: validation.math_consistency,
          pedagogy: validation.pedagogy,
          rgd: rgdSummary,
          narrative: validation.narrative,
        });

        if (
          !abandoned &&
          validation.route === "ACCEPT" &&
          !duplicate &&
          !violatesMcqContract(validated, problemRequest)
        ) {
          const question = mathDraftToMathQuestion({
            draft: validated,
            ref,
            form,
            validation: mathValidation,
            referenceText: ref.body,
            referenceAnswer: ref.answer ?? "",
            mutation: rgdConfig ? "rgd_variant" : "llm_isomorphic",
            rgdEnabled: Boolean(rgdConfig),
          });
          generated.push(question);
          sessionBodies.push(question.body);
          success = true;
        }
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
      }
    }

    if (!success && lastDraft?.body?.trim()) {
      const novelty = noveltyScore(ref.body, lastDraft.body, ref.answer ?? "", lastDraft.answer);
      const mathValidation = validationFromMathDraft({
        draft: lastDraft,
        route: lastDraft.validation.self_play_consistent === false ? "ABANDON" : "ACCEPT",
        C: lastDraft.validation.self_play_consistent === false ? 0 : 1,
        L: lastDraft.validation.multi_agent_pass === false ? 0 : 1,
        E: lastDraft.validation.expert_feedback,
        R2: lastDraft.validation.shadow_solution_steps
          ? { steps: lastDraft.validation.shadow_solution_steps, answer: lastDraft.answer }
          : null,
        novelty_score: novelty,
        duplicate: false,
        P: lastDraft.validation.pedagogy?.pass === false ? 0 : 1,
        pedagogy: lastDraft.validation.pedagogy,
        rgd: lastDraft.validation.rgd,
        narrative: lastDraft.validation.narrative,
      });
      const question = mathDraftToMathQuestion({
        draft: lastDraft,
        ref,
        form,
        validation: mathValidation,
        referenceText: ref.body,
        referenceAnswer: ref.answer ?? "",
        mutation: rgdConfig ? "rgd_variant" : "llm_isomorphic",
        rgdEnabled: Boolean(rgdConfig),
      });
      generated.push(question);
      sessionBodies.push(question.body);
      success = true;
    }

    if (!success) failedCount++;
  }

  const elapsedMs = Date.now() - start;
  const referencesUsed = references.map(refToMathReferenceUsed);

  try {
    await saveGenerationSession({
      sessionId,
      form,
      referencesUsed: references,
      generated: generated.map((q) => draftForPersist(q, baseProblemRequest)),
      failedCount,
      elapsedMs,
    });
  } catch (saveErr) {
    const saveMessage = saveErr instanceof Error ? saveErr.message : String(saveErr);
    console.error("Failed to save generation session:", saveMessage);
  }

  return {
    sessionId,
    generated,
    failedCount,
    referencesUsed,
    elapsedMs,
    lastError: generated.length
      ? null
      : lastError ??
          (failedCount > 0 ? "All generation attempts failed validation or duplicate checks." : null),
  };
}
