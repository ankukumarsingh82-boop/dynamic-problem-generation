import type { StructuralProfile } from "@/lib/math/pedagogy/types";

const ABSTRACT_PROOF_TOPICS = new Set([
  "jordan",
  "characteristic_polynomial",
  "eigenvector",
  "commute",
]);

const ABSTRACT_BODY_PATTERNS: RegExp[] = [
  /\bprove\s+that\b/i,
  /\bshow\s+that\b/i,
  /\bgroup\s+theory\b/i,
  /\babstract\s+algebra\b/i,
  /\bset\s+theory\b/i,
  /\bfunction\s+composition\s+is\s+associative\b/i,
];

export interface NarrativeEligibility {
  eligible: boolean;
  reason?: string;
}

export function isNarrativeEligible(
  profile: StructuralProfile,
  body: string
): NarrativeEligibility {
  if (profile.isProofProblem) {
    return {
      eligible: false,
      reason: "Proof-style problems work best with a direct mathematical statement.",
    };
  }

  for (const re of ABSTRACT_BODY_PATTERNS) {
    if (re.test(body)) {
      return {
        eligible: false,
        reason: "Abstract or proof-focused topic — narrative would feel artificial.",
      };
    }
  }

  const abstractTopics = profile.topics.filter((t) => ABSTRACT_PROOF_TOPICS.has(t));
  if (abstractTopics.length > 0 && !profile.topics.some((t) => t === "probability" || t === "integral")) {
    return {
      eligible: false,
      reason: `Advanced abstract topic (${abstractTopics.join(", ")}) — use compact mathematical wording.`,
    };
  }

  if (
    profile.topics.includes("determinant") &&
    profile.topics.includes("matrices") &&
    /\bprove\b|\bshow\s+that\b/i.test(body) &&
    !/\b(area|volume|network|schedule|transform)\b/i.test(body)
  ) {
    return {
      eligible: false,
      reason: "Pure matrix/determinant proof — narrative not recommended.",
    };
  }

  return { eligible: true };
}
