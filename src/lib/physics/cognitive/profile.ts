import type { ReferenceSpec } from "@physgen/layer3-engine/path-a/index";
import type { PhysicsCognitiveProfile } from "@/physics/types";
import type { PhysicsReference } from "@/lib/physics/reference-pool";
import type { PhysicsTeacherForm } from "@/physics/types";

const COGNITIVE_MOVES: Record<string, string> = {
  incline_acceleration_down: "resolve forces on incline and apply Newton's second law along the plane",
  incline_static_slide: "compare tan θ with μ_s to determine if sliding begins",
  incline_min_angle: "use tan θ_min = μ for minimum sliding angle",
  central_force_harmonic_orbit: "derive central force from potential and equate to centripetal force",
};

const REASONING_CHAINS: Record<string, string[]> = {
  incline_acceleration_down: [
    "Resolve weight along and perpendicular to the incline",
    "Apply friction law f = μN",
    "Newton II along plane: ma = mg sin θ − f",
  ],
  incline_static_slide: [
    "Compute tan θ",
    "Compare with μ_s",
    "Conclude slide or remain at rest",
  ],
  incline_min_angle: ["Use tan θ_min = μ", "θ_min = arctan(μ)"],
  central_force_harmonic_orbit: [
    "F = −dU/dr = −kr",
    "Centripetal: kR = mv²/R",
    "Angular momentum L = mvR",
  ],
};

const LAWS: Record<string, string[]> = {
  incline_friction: ["newton_second_law", "coulomb_friction"],
  central_force_harmonic: ["energy_potential", "newton_second_law", "circular_motion"],
  generic: ["newton_second_law"],
};

export function analyzePhysicsExemplar(
  spec: ReferenceSpec,
  ref: PhysicsReference
): PhysicsCognitiveProfile {
  const solveExpr = spec.solve_expression;
  const cognitive_move =
    COGNITIVE_MOVES[solveExpr] ??
    (spec.concept_family === "central_force_harmonic"
      ? COGNITIVE_MOVES.central_force_harmonic_orbit
      : "apply physics laws to a new numeric instance");

  const reasoning_chain =
    REASONING_CHAINS[solveExpr] ??
    (spec.solution_steps.length ? spec.solution_steps.slice(0, 4) : ["Apply governing equations"]);

  const body = ref.body.toLowerCase();
  const question_format: PhysicsCognitiveProfile["question_format"] =
    /which of the following|\(a\)|\(b\)|\(c\)|\(d\)/i.test(ref.body)
      ? "mcq"
      : /will it slide|remains at rest/i.test(ref.body)
        ? "yes_no"
        : "numeric";

  const misconception_targets =
    spec.concept_family === "central_force_harmonic"
      ? ["wrong_factor_of_2_in_sqrt", "confuse_L_with_I"]
      : spec.concept_family === "incline_friction"
        ? ["forget_cos_on_normal", "sign_error_along_plane"]
        : [];

  const knowledge_points = [
    spec.subtopic.replace(/_/g, " "),
    spec.concept_family.replace(/_/g, " "),
    ...(ref.uploaded?.concepts ?? ref.layer1?.tags ?? []).slice(0, 2),
  ].filter(Boolean);

  return {
    concept_family: spec.concept_family,
    cognitive_move,
    reasoning_chain,
    generation_mode:
      question_format === "mcq" ? "MISCONCEPTION_PROBE" : "ISOMORPHIC_VARIANT",
    question_format,
    misconception_targets,
    laws_invoked: LAWS[spec.concept_family] ?? LAWS.generic,
    knowledge_points: [...new Set(knowledge_points)].slice(0, 3),
    difficulty: ref.uploaded?.difficulty?.toLowerCase() ?? ref.layer1?.difficulty ?? "medium",
    exam_tier: spec.exam_tier,
    topic: spec.topic,
    subtopic: spec.subtopic,
  };
}

export function buildPhysicsCognitiveProfile(opts: {
  spec: ReferenceSpec;
  ref: PhysicsReference;
  form: PhysicsTeacherForm;
}): PhysicsCognitiveProfile {
  const profile = analyzePhysicsExemplar(opts.spec, opts.ref);
  return {
    ...profile,
    difficulty: opts.form.difficulty,
    exam_tier: opts.form.examTier,
  };
}
