import type { PathAGenerationResult } from "@physgen/layer3-engine/path-a/index";
import type {
  PhysicsCognitiveProfile,
  PhysicsProblemRequest,
} from "@/physics/types";

const SUPPORTED_FAMILIES = new Set(["incline_friction", "central_force_harmonic"]);

export function physicsExpertCheck(opts: {
  candidate: PathAGenerationResult;
  profile: PhysicsCognitiveProfile;
  problemRequest: PhysicsProblemRequest;
}): { L: 0 | 1; E: string | null } {
  const issues: string[] = [];
  const { candidate, profile, problemRequest } = opts;

  if (!SUPPORTED_FAMILIES.has(profile.concept_family)) {
    issues.push(`Unsupported concept family: ${profile.concept_family}`);
  }

  const ans = candidate.answer?.trim().toLowerCase() ?? "";
  if (!ans || ans === "null" || ans === "undefined") {
    issues.push("Answer is empty or invalid");
  }

  if (profile.question_format === "mcq") {
    const hasOptions = /\(a\)|\(b\)|\(c\)|\(d\)/i.test(candidate.question_text);
    if (!hasOptions) {
      issues.push("MCQ format requires (A)–(D) options in question body");
    }
  }

  if (profile.question_format === "numeric" && /m\/s|°|N\/m|kg/.test(ans) === false) {
    if (!/slide|rest|\(b\)/i.test(ans)) {
      // soft check — numeric answers often have units
    }
  }

  if (candidate.novelty_score < 10) {
    issues.push("Novelty score too low — too similar to reference");
  }

  const diffOrder = { easy: 1, medium: 2, hard: 3 };
  const req = diffOrder[problemRequest.difficulty] ?? 2;
  const prof = diffOrder[profile.difficulty as keyof typeof diffOrder] ?? 2;
  if (Math.abs(req - prof) > 2) {
    issues.push("Difficulty may not match reference profile");
  }

  if (issues.length) {
    return { L: 0, E: issues.join("; ") };
  }
  return { L: 1, E: null };
}
