import type { GeneratedQuestionDraft, GenerationContext, ProblemRequest, QuestionPattern } from "@/generation/types";
import type { PhysicsGenerateResponse, PhysicsTeacherForm } from "@/physics/types";
import type { KbQuestionEnriched } from "@/generation/types";
import { buildPhysicsCognitiveProfile } from "@/lib/physics/cognitive/profile";
import {
  mathDraftToPhysicsQuestion,
  pathACandidateToDraft,
} from "@/lib/physics/convert";
import { resolveReferenceSpec } from "@/lib/physics/extract-spec";
import type { PhysicsReference } from "@/lib/physics/reference-pool";
import { savePhysicsGenerationSession } from "@/lib/physics/store";
import { validatePhysicsCandidate } from "@/lib/physics/validate/router";
import {
  generateFromReferenceSpec,
  hasSymbolicFamily,
} from "@physgen/layer3-engine/path-a/index";

const MAX_RETRIES = parseInt(process.env.PHYSICS_GENERATION_MAX_RETRIES ?? "3", 10);

function refAnswerFromSpec(spec: Awaited<ReturnType<typeof resolveReferenceSpec>>): string {
  if (!spec) return "";
  if (typeof spec.answer.value === "number") {
    return `${spec.answer.value} ${spec.answer.unit ?? ""}`.trim();
  }
  return spec.answer.text ?? String(spec.answer.value ?? "");
}

/** Optional fast symbolic path — enable with PHYSICS_USE_PATH_A=true */
export async function generatePhysicsPathA(opts: {
  form: PhysicsTeacherForm;
  sessionId: string;
  start: number;
  references: KbQuestionEnriched[];
  physicsRefs: PhysicsReference[];
  referenceBodies: string[];
  problemRequest: ProblemRequest;
  pattern: QuestionPattern;
  ctx: GenerationContext;
}): Promise<PhysicsGenerateResponse> {
  const { form, sessionId, start, physicsRefs, referenceBodies, problemRequest } = opts;

  const generated: PhysicsGenerateResponse["generated"] = [];
  const sessionBodies: string[] = [];
  let failedCount = 0;
  let lastError: string | null = null;

  for (let i = 0; i < form.count; i++) {
    const ref = physicsRefs[i % physicsRefs.length];
    let success = false;

    const spec = await resolveReferenceSpec({
      topicSlug: form.topicSlug,
      referenceId: ref.id,
      uploaded: ref.uploaded,
      examTier: form.examTier,
    });

    const usePathA = spec && hasSymbolicFamily(spec);

    for (let attempt = 0; attempt <= MAX_RETRIES && !success; attempt++) {
      if (!usePathA || !spec) {
        lastError = "Path A not available for this reference.";
        break;
      }

      const refAnswer = refAnswerFromSpec(spec);
      const candidate = generateFromReferenceSpec({
        spec,
        reference_id: ref.id,
        reference_text: ref.body,
        reference_answer: refAnswer,
        sessionBodies: [...sessionBodies, ...generated.map((g) => g.body)],
        shellOffset: i + attempt,
      });

      if (!candidate) {
        lastError = "Path A could not produce a candidate (mutation/novelty exhausted).";
        continue;
      }

      const profile = buildPhysicsCognitiveProfile({ spec, ref, form });
      const validation = await validatePhysicsCandidate({
        candidate,
        spec,
        profile,
        problemRequest: {
          question_format: profile.question_format,
          knowledge_points: profile.knowledge_points,
          difficulty: form.difficulty,
          exam_tier: form.examTier,
          topic_slug: form.topicSlug,
          generation_mode: profile.generation_mode,
          cognitive_move: profile.cognitive_move,
          concept_family: profile.concept_family,
          instruction: problemRequest.instruction,
        },
        referenceBodies,
        sessionBodies: [...sessionBodies, ...generated.map((g) => g.body)],
      });

      if (validation.route !== "ACCEPT") {
        lastError = validation.E ?? "Path A validation failed.";
        continue;
      }

      const draft = pathACandidateToDraft(candidate, problemRequest);
      const question = mathDraftToPhysicsQuestion({
        draft,
        ref,
        form,
        validation,
        referenceText: ref.body,
        referenceAnswer: refAnswer,
        engine: "path-a",
        mutation: candidate.mutation,
      });
      question.concept_family = profile.concept_family;

      generated.push(question);
      sessionBodies.push(question.body);
      success = true;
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
