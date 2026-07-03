import type { PhysicsCognitiveProfile, PhysicsProblemRequest, PhysicsTeacherForm } from "@/physics/types";
import type { PhysicsReference } from "@/lib/physics/reference-pool";

export function buildPhysicsProblemRequest(opts: {
  profile: PhysicsCognitiveProfile;
  form: PhysicsTeacherForm;
  ref: PhysicsReference;
}): PhysicsProblemRequest {
  const { profile, form } = opts;
  const formatLabel =
    profile.question_format === "mcq"
      ? "multiple-choice (preserve option structure)"
      : profile.question_format === "yes_no"
        ? "yes/no or short reasoning"
        : "numeric";

  const instruction = [
    `Generate a novel ${formatLabel} physics problem at ${form.examTier} level.`,
    `Topic: ${profile.knowledge_points.join(", ") || form.topicSlug}.`,
    `Difficulty: ${form.difficulty}.`,
    `Use the same cognitive approach: ${profile.cognitive_move}.`,
    profile.generation_mode === "MISCONCEPTION_PROBE"
      ? "If MCQ, distractors must reflect common formula errors."
      : "Change numeric parameters and surface wording; preserve reasoning structure.",
    "Do not copy the reference verbatim.",
  ].join(" ");

  return {
    question_format: profile.question_format,
    knowledge_points: profile.knowledge_points,
    difficulty: form.difficulty,
    exam_tier: form.examTier,
    topic_slug: form.topicSlug,
    generation_mode: profile.generation_mode,
    cognitive_move: profile.cognitive_move,
    concept_family: profile.concept_family,
    instruction,
  };
}
