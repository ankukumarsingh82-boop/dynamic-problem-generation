import { v4 as uuidv4 } from "uuid";
import { analyzeExemplars } from "@/generation/analyze/exemplar-analyzer";
import {
  buildProblemRequestFromExemplars,
  looksLikeMcqStem,
  violatesMcqContract,
} from "@/generation/request/problem-request-from-exemplars";
import { isNearDuplicate, isNearDuplicateSession } from "@/generation/validate/duplicate-check";
import type {
  PhysicsGenerateResponse,
  PhysicsGeneratedQuestion,
  PhysicsTeacherForm,
  RgdValidationSummary,
} from "@/physics/types";
import type { KbQuestionEnriched, ProblemRequest } from "@/generation/types";
import {
  buildPhysicsGenerationContext,
  extractPhysicsKnowledgePoints,
} from "@/lib/physics/context-builder";
import { physicsFormToTeacherForm } from "@/lib/physics/form-adapter";
import { generatePhysicsQuestionDraft } from "@/lib/physics/generate/generator";
import { mathDraftToPhysicsQuestion, validationFromMathDraft } from "@/lib/physics/convert";
import { buildPhysicsReferencePoolEnriched, type PhysicsReference } from "@/lib/physics/reference-pool";
import { savePhysicsGenerationSession } from "@/lib/physics/store";
import { validateAndRefinePhysicsDraft } from "@/lib/physics/validate/wan-router";
import {
  applyPhysicsTeacherDirective,
  directiveSnapshot,
} from "@/lib/physics/directive/compiler";
import {
  applyRgdToProblemRequest,
  buildReferenceGraph,
  checkRgdGate,
  pickReasoningVariant,
  sanitizeRgdConfig,
  scoreGeneratedRgd,
} from "@/lib/physics/rgd";
import type { ReasoningGraph } from "@/lib/physics/rgd";
import { noveltyScore } from "@physgen/layer3-engine/path-a/index";

const MAX_RETRIES = parseInt(process.env.PHYSICS_GENERATION_MAX_RETRIES ?? "3", 10);

function symbolicPathAEnabled(): boolean {
  return process.env.PHYSICS_USE_PATH_A === "true";
}

function referenceSolutionSteps(
  ref: PhysicsReference,
  enriched: KbQuestionEnriched[]
): string[] {
  const match = enriched.find((q) => q.question_id === ref.id || q.question_number === ref.id);
  if (match?.solution_steps?.length) return match.solution_steps;
  if (ref.layer1?.solution_steps?.length) return ref.layer1.solution_steps;
  return [];
}

function referenceConcepts(ref: PhysicsReference, enriched: KbQuestionEnriched[]): string[] {
  const match = enriched.find((q) => q.question_id === ref.id);
  return [
    ...(ref.uploaded?.concepts ?? []),
    ...(ref.layer1?.tags ?? []),
    ...(match?.concepts ?? []),
  ].filter(Boolean);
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

export async function generatePhysicsFromTeacherForm(
  form: PhysicsTeacherForm
): Promise<PhysicsGenerateResponse> {
  const start = Date.now();
  const sessionId = uuidv4();

  const { enriched: references, physicsRefs } = buildPhysicsReferencePoolEnriched(form);
  if (!references.length) {
    throw new Error(
      "No reference questions for this topic. Add Layer 1 seeds or upload a PDF/image."
    );
  }

  const ctx = buildPhysicsGenerationContext({ form, references });
  const knowledgePoints = extractPhysicsKnowledgePoints(references);
  const teacherForm = physicsFormToTeacherForm(form);
  let baseProblemRequest = buildProblemRequestFromExemplars({
    form: teacherForm,
    knowledgePoints,
    references,
  });
  baseProblemRequest = applyPhysicsTeacherDirective({
    problemRequest: baseProblemRequest,
    directive: form.directive,
    formDifficulty: form.difficulty,
  });
  baseProblemRequest.teacher_directive = directiveSnapshot(form.directive);

  const rgdConfig = sanitizeRgdConfig(form.rgd);
  const pattern = analyzeExemplars(references);
  const refGraphCache = new Map<string, ReasoningGraph>();

  const generated: PhysicsGeneratedQuestion[] = [];
  const sessionBodies: string[] = [];
  const referenceBodies = references.map((r) => r.body);
  let failedCount = 0;
  let lastError: string | null = null;

  if (symbolicPathAEnabled()) {
    const { generatePhysicsPathA } = await import("@/lib/physics/path-a-generate");
    return generatePhysicsPathA({
      form,
      sessionId,
      start,
      references,
      physicsRefs,
      referenceBodies,
      problemRequest: baseProblemRequest,
      pattern,
      ctx,
    });
  }

  for (let i = 0; i < form.count; i++) {
    const ref = physicsRefs[i % physicsRefs.length];
    let success = false;
    let lastRgdFeedback: string | null = null;

    const refSteps = referenceSolutionSteps(ref, references);
    const refConcepts = referenceConcepts(ref, references);
    let refGraph = refGraphCache.get(ref.id);
    if (!refGraph) {
      refGraph = buildReferenceGraph({
        body: ref.body,
        solution_steps: refSteps,
        concepts: refConcepts,
      });
      refGraphCache.set(ref.id, refGraph);
    }

    for (let attempt = 0; attempt <= MAX_RETRIES && !success; attempt++) {
      try {
        let problemRequest: ProblemRequest = { ...baseProblemRequest };
        let rgdMode = false;

        if (rgdConfig) {
          const variant = pickReasoningVariant({
            refGraph,
            body: ref.body,
            attemptIndex: attempt + i,
          });
          problemRequest = applyRgdToProblemRequest({
            problemRequest: baseProblemRequest,
            variant,
            config: rgdConfig,
          });
          rgdMode = true;
        }

        let draft = await generatePhysicsQuestionDraft({
          ctx,
          problemRequest,
          pattern,
          examTier: form.examTier,
          rgdMode,
          refineContext: lastRgdFeedback
            ? { R2Summary: "", expertFeedback: "", rgdBlock: lastRgdFeedback }
            : undefined,
        });

        if (
          isNearDuplicate(draft.body, referenceBodies) ||
          isNearDuplicateSession(draft.body, sessionBodies)
        ) {
          lastError = "Generated question was too similar to a reference or prior output.";
          continue;
        }

        const { draft: validated, abandoned, validation } = await validateAndRefinePhysicsDraft({
          draft,
          ctx,
          problemRequest,
          pattern,
          examTier: form.examTier,
        });

        if (abandoned) {
          lastError =
            validation.route === "CONSISTENCY_REJECT"
              ? (validation.E ??
                  "Physics consistency gate rejected the draft (contradictory assumptions or impossible setup).")
              : (validation.E ??
                  "Validation rejected the draft (self-play consistency or expert review failed).");
          continue;
        }

        if (violatesMcqContract(validated, problemRequest)) {
          lastError = looksLikeMcqStem(validated.body)
            ? "Generated MCQ-style stem but missing 4 options (A–D) and correct_option."
            : "Generated output did not match MCQ format (4 options + correct_option required).";
          continue;
        }

        draft = validated;

        let rgdSummary: RgdValidationSummary | null = null;
        if (rgdConfig) {
          const scores = scoreGeneratedRgd({
            referenceBody: ref.body,
            referenceSteps: refSteps,
            referenceConcepts: refConcepts,
            draft,
            refGraph,
          });
          const gate = checkRgdGate({
            scores,
            config: rgdConfig,
            examMimicPreset: form.directive?.preset === "exam_mimic",
          });
          if (!gate.pass) {
            lastRgdFeedback = gate.feedback;
            lastError = gate.feedback;
            continue;
          }
          rgdSummary = toRgdSummary(scores);
        }

        const novelty = noveltyScore(ref.body, draft.body, "", draft.answer);
        const physicsValidation = validationFromMathDraft(
          draft,
          validation.route === "CONSISTENCY_REJECT" ? "CONSISTENCY_REJECT" : "ACCEPT",
          validation.C,
          validation.L,
          validation.E,
          validation.R2,
          novelty,
          false,
          validation.P,
          validation.physics_consistency,
          rgdSummary
        );

        const question = mathDraftToPhysicsQuestion({
          draft,
          ref,
          form,
          validation: physicsValidation,
          referenceText: ref.body,
          referenceAnswer: "",
          engine: "llm",
        });
        question.concept_family = rgdConfig ? "wan_rgd" : "wan_llm";
        question.mutation = rgdConfig ? "rgd_variant" : "llm_isomorphic";
        question.rgd_enabled = Boolean(rgdConfig);

        generated.push(question);
        sessionBodies.push(question.body);
        success = true;
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
      }
    }

    if (!success) failedCount++;
  }

  const elapsedMs = Date.now() - start;

  await savePhysicsGenerationSession({
    sessionId,
    form,
    generated,
    referencesUsed: physicsRefs.map((r) => ({ id: r.id, label: r.label, source: r.source })),
    failedCount,
    elapsedMs,
  });

  return {
    sessionId,
    generated,
    failedCount,
    referencesUsed: physicsRefs.map((r) => ({ id: r.id, label: r.label, source: r.source })),
    elapsedMs,
    lastError: generated.length
      ? null
      : lastError ??
          (failedCount > 0
            ? "All generation attempts failed validation or duplicate checks."
            : null),
  };
}
